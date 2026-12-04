'use client';

// write/수정 공용 orchestration 레이어.
// postId가 없으면 작성 모드, 있으면 수정 모드로 동작한다.
// 상태·훅을 여기서 한 곳에서 관리하고, 각 Section 컴포넌트에 props로 내려준다.
// 레이아웃 조합과 모달 열림 여부 외의 로직은 훅에 위임한다.

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Alert, AlertDescription } from '@/components/common/ui/alert';
import { Button } from '@/components/common/ui/button';
import PostEditorContentSection from '@/components/domain/post-editor/layout/PostEditorContentSection';
import PostEditorDraftModal from '@/components/domain/post-editor/layout/PostEditorDraftModal';
import PostEditorLeaveModal from '@/components/domain/post-editor/layout/PostEditorLeaveModal';
import PostEditorLinkModal from '@/components/domain/post-editor/layout/PostEditorLinkModal';
import PostEditorMathModal from '@/components/domain/post-editor/layout/PostEditorMathModal';
import PostEditorPublishModal from '@/components/domain/post-editor/layout/PostEditorPublishModal';
import PostEditorTableModal from '@/components/domain/post-editor/layout/PostEditorTableModal';
import PostEditorTitleSection from '@/components/domain/post-editor/layout/PostEditorTitleSection';
import PostEditorToolRail from '@/components/domain/post-editor/layout/PostEditorToolRail';
import PostEditorTopBar from '@/components/domain/post-editor/layout/PostEditorTopBar';
import PostEditorWhiteboardModal from '@/components/domain/post-editor/layout/PostEditorWhiteboardModal';
import PostEditorBottomBar from '@/components/domain/post-editor/layout/PostEditorBottomBar';
import PostEditorCanvasLayout from '@/components/domain/post-editor/layout/PostEditorCanvasLayout';
import PostEditorShell from '@/components/domain/post-editor/layout/PostEditorShell';
import { postEditorCopy } from '@/data/post-editor/post-editor-copy';
import { postEditorToolCategories } from '@/data/post-editor/post-editor-tool-categories';
import usePostEditorAiSuggestion from '@/hooks/post-editor/post-editor-ai-suggestion';
import usePostEditorRichText from '@/hooks/post-editor/post-editor-rich-text';
import usePostEditorTags from '@/hooks/post-editor/post-editor-tags';
import { useCreatePost } from '@/hooks/queries/posts/useCreatePost';
import {
  useCreatePostDraft,
  useDeletePostDraft,
  usePostDrafts,
  useUpdatePostDraft,
} from '@/hooks/queries/posts/usePostDrafts';
import { useUpdatePost } from '@/hooks/queries/posts/useUpdatePost';
import { usePost } from '@/hooks/queries/posts/usePost';
import { useAiTokens } from '@/hooks/queries/ai/useAiTokens';
import { createUserBlogCategory } from '@/lib/api/users';
import { loadUserBlogCategories } from '@/lib/category/blog-categories';
import { getRichTextPreviewText } from '@/lib/post-editor/rich-text-html';
import { isPlainEmptyDocument } from '@/lib/post-editor/rich-text-utils';
import { useAuthStore } from '@/store/authStore';

const DRAFTS_STORAGE_KEY = 'atlex_post_editor_drafts';

function loadStoredDrafts() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredDrafts(drafts) {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    return true;
  } catch {
    return false;
  }
}

function formatDraftDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return String(value ?? '');
  }
  return date.toLocaleDateString('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toDraftCardItem(serverDraft) {
  const html = serverDraft?.content ?? '';
  return {
    id: serverDraft.id,
    isServer: true,
    title: serverDraft.title?.trim() || '제목 없는 초안',
    body: getRichTextPreviewText(html).slice(0, 100),
    content: html,
    description: serverDraft.description ?? '',
    categoryId: serverDraft.categoryId ?? null,
    tags: Array.isArray(serverDraft.tags) ? serverDraft.tags : [],
    isPublic: serverDraft.isPublic ?? true,
    rawUpdatedAt: serverDraft.updatedAt ?? null,
    updatedAt: formatDraftDate(serverDraft.updatedAt),
  };
}

const AUTO_SAVE_DEBOUNCE_MS = 15_000;

/**
 * 게시글 작성/수정 공용 화면.
 *
 * @param {object} props
 * @param {string|number} [props.postId] - 수정할 게시글 ID. 없으면 작성 모드로 동작한다.
 */
export default function PostEditorPage({ postId }) {
  const isEditMode = Boolean(postId);
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.userId);

  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [localDrafts, setLocalDrafts] = useState([]);
  const [activeDraftId, setActiveDraftId] = useState(null);
  const [activeDraftUpdatedAt, setActiveDraftUpdatedAt] = useState(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle');
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState('');
  const [draftConflict, setDraftConflict] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [isPublic, setIsPublic] = useState(true);
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [isThumbnailDisabled, setIsThumbnailDisabled] = useState(false);
  // 게시/수정 직전 클라이언트 검증 메시지(빈 제목/본문 등). API 에러와 구분해 둔다.
  const [validationError, setValidationError] = useState('');
  // 수정 모드에서 기존 데이터를 폼에 이미 반영했는지 여부(중복 반영 방지용)
  const [isInitialized, setIsInitialized] = useState(!isEditMode);
  // 마지막 저장(또는 초기 로드) 기준 스냅샷 — 홈 이탈 시 임시 저장 확인 모달 노출 판단에 사용한다.
  const [savedSnapshot, setSavedSnapshot] = useState({ title: '', html: '<p></p>' });

  const isLoggedIn = Boolean(userId);
  const {
    data: serverDraftsData,
    isLoading: isServerDraftsLoading,
    isError: isServerDraftsError,
    refetch: refetchServerDrafts,
  } = usePostDrafts({ enabled: isLoggedIn });
  const createPostDraftMutation = useCreatePostDraft();
  const updatePostDraftMutation = useUpdatePostDraft();
  const deletePostDraftMutation = useDeletePostDraft();

  useEffect(() => {
    setLocalDrafts(loadStoredDrafts());
  }, []);

  const serverDrafts = Array.isArray(serverDraftsData) ? serverDraftsData.map(toDraftCardItem) : [];
  const drafts = isLoggedIn && !isServerDraftsError ? serverDrafts : localDrafts;

  // tiptap 에디터 인스턴스·본문 텍스트·툴바 실행을 한 번에 관리하는 훅
  const richText = usePostEditorRichText();

  // 수동 태그 입력 + 본문 #해시태그 자동 감지를 통합 관리하는 훅
  const tagField = usePostEditorTags(richText.bodyText);

  const { data: tokenStatusData } = useAiTokens();
  const tokenStatus = tokenStatusData;

  // AI 제목 자동완성 및 본문 단락 추천 훅
  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name;
  const aiSuggestion = usePostEditorAiSuggestion({
    category: selectedCategoryName,
    editor: richText.editor,
    remainingTokens: tokenStatus?.remainingTokens,
    tags: tagField.combinedTags,
    title,
  });

  const createPost = useCreatePost();
  const updatePost = useUpdatePost();

  // 수정 모드일 때만 기존 게시글을 조회한다.
  const {
    data: existingPost,
    isLoading: isPostLoading,
    isError: isPostError,
  } = usePost(isEditMode ? postId : undefined);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      if (!userId) {
        setCategories([]);
        return;
      }

      try {
        const nextCategories = await loadUserBlogCategories(userId);
        if (!cancelled) {
          setCategories(nextCategories);
        }
      } catch {
        if (!cancelled) {
          setCategories([]);
        }
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // 작성자 본인이 아니면 수정 화면 접근을 막고 상세 페이지로 돌려보낸다.
  // (PostResponse.authorUserId 기준 — backend PostResponse.java 확인 완료)
  useEffect(() => {
    if (!isEditMode || !existingPost || !userId) return;
    if (existingPost.authorUserId !== userId) {
      router.replace(`/@${existingPost.authorUserId}/${existingPost.id}`);
    }
  }, [isEditMode, existingPost, userId, router]);

  // 수정 모드: 기존 게시글 데이터를 폼 상태와 에디터에 최초 1회 반영.
  // existingPost가 richText.editor보다 먼저 준비될 수 있으므로, editor가 없으면
  // isInitialized를 설정하지 않고 보류한다(이후 editor가 준비되면 effect가 재실행된다).
  useEffect(() => {
    if (!isEditMode || !existingPost || isInitialized) return;
    if (!richText.editor) return;

    setTitle(existingPost.title ?? '');
    setDescription(existingPost.description ?? '');
    setCategoryId(existingPost.categoryId ?? null);
    setIsPublic(existingPost.isPublic ?? true);
    setThumbnailUrl(existingPost.thumbnailUrl ?? null);
    setIsThumbnailDisabled(!existingPost.thumbnailUrl && /<img\b/i.test(existingPost.content ?? ''));

    // tiptap 에디터에 기존 본문 HTML을 채워 넣는다(본문이 비어 있어도 명시적으로 적용).
    richText.editor.commands.setContent(existingPost.content ?? '');

    // 기존 태그를 수동 태그 목록에 반영한다.
    tagField.setManualTags(existingPost.tags ?? []);

    setSavedSnapshot({
      title: existingPost.title ?? '',
      html: richText.editor.getHTML(),
    });
    setIsInitialized(true);
  }, [isEditMode, existingPost, isInitialized, richText.editor]);

  // 사용자가 입력을 수정하기 시작하면 이전 검증/요청 에러를 지운다.
  // (createPost.isError/updatePost.isError는 의존성에서 제외 — mutation 실패 자체가 아니라
  //  입력값이 바뀔 때만 실행되어야 한다)
  const { clearAiError, abortParagraphSuggestion } = aiSuggestion;

  useEffect(() => {
    setValidationError('');
    if (createPost.isError) createPost.reset();
    if (updatePost.isError) updatePost.reset();
    clearAiError();
  }, [title, description, richText.bodyText, categoryId, isPublic, clearAiError]);

  const activeMutation = isEditMode ? updatePost : createPost;
  const selectedThumbnailUrl =
    richText.bodyImages.length === 0 || isThumbnailDisabled
      ? null
      : thumbnailUrl && richText.bodyImages.includes(thumbnailUrl)
        ? thumbnailUrl
        : richText.bodyImages[0];

  function handleSelectThumbnail(nextUrl) {
    if (nextUrl === null) {
      setIsThumbnailDisabled(true);
      setThumbnailUrl(null);
      return;
    }
    setIsThumbnailDisabled(false);
    setThumbnailUrl(nextUrl);
  }

  const currentHtml = richText.getHTML();
  const hasRichBlock = richText.editor ? !isPlainEmptyDocument(richText.editor.state.doc) : false;
  const hasWrittenContent = Boolean(title.trim() || !richText.isEditorEmpty || hasRichBlock);
  const hasUnsavedChanges = isEditMode
    ? isInitialized && (title !== savedSnapshot.title || currentHtml !== savedSnapshot.html)
    : hasWrittenContent && (title !== savedSnapshot.title || currentHtml !== savedSnapshot.html);

  // 미저장 변경사항이 있을 때 브라우저 탭 닫기·새로고침으로 인한 실수 이탈을 방지한다.
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  const handleSaveDraft = useCallback(
    async function handleSaveDraft({ silent = false, isAutoSave = false, forceOverwrite = false } = {}) {
      if (!hasWrittenContent) {
        if (!isAutoSave) {
          setValidationError('임시 저장할 제목이나 본문을 입력해 주세요.');
        }
        return false;
      }

      const htmlSnapshot = richText.getHTML();
      const draftPayload = {
        categoryId,
        title: title.trim() || '제목 없는 초안',
        description: description.trim() || undefined,
        content: htmlSnapshot,
        tags: tagField.combinedTags,
        isPublic,
      };

      if (isLoggedIn) {
        if (isAutoSave) {
          setAutoSaveStatus('saving');
        }
        try {
          const saved =
            activeDraftId != null
              ? await updatePostDraftMutation.mutateAsync({
                  draftId: activeDraftId,
                  ...draftPayload,
                  expectedUpdatedAt: activeDraftUpdatedAt,
                  forceOverwrite,
                })
              : await createPostDraftMutation.mutateAsync(draftPayload);
          if (saved?.id != null) {
            setActiveDraftId(saved.id);
          }
          if (saved?.updatedAt != null) {
            setActiveDraftUpdatedAt(saved.updatedAt);
          }
          setDraftConflict(false);
          setSavedSnapshot({ title, html: htmlSnapshot });
          const timeLabel = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
          setLastAutoSavedAt(timeLabel);
          setAutoSaveStatus('saved');
          if (!isAutoSave) {
            toast.success('임시 저장되었습니다.');
          }
          return true;
        } catch (error) {
          if (error?.status === 409 || error?.code === 'POST_DRAFT_CONFLICT') {
            setAutoSaveStatus('idle');
            setDraftConflict(true);
            toast.error('다른 탭이나 기기에서 임시 저장 글이 수정되었습니다.');
            return false;
          }
          setAutoSaveStatus('idle');
          if (isAutoSave) {
            return false;
          }
          // 수동 저장에서 서버 임시 저장 실패 시 브라우저 로컬 저장소로 폴백해 작성 내용 유실을 막는다.
        }
      }

      const newDraft = {
        id: `draft-${Date.now()}`,
        title: draftPayload.title,
        body: (getRichTextPreviewText(htmlSnapshot) || richText.bodyText || '').slice(0, 100),
        content: htmlSnapshot,
        description,
        categoryId,
        tags: tagField.combinedTags,
        isPublic,
        updatedAt: formatDraftDate(),
      };

      const nextDrafts = [newDraft, ...localDrafts.filter((d) => d.id !== newDraft.id)].slice(0, 30);
      const success = saveStoredDrafts(nextDrafts);
      if (success) {
        setLocalDrafts(nextDrafts);
        setSavedSnapshot({ title, html: htmlSnapshot });
        toast.success(silent || !isLoggedIn ? '임시 저장되었습니다.' : '브라우저에 임시 저장되었습니다.');
        return true;
      }
      setValidationError('임시 저장에 실패했습니다. 브라우저 저장소 용량을 확인해 주세요.');
      return false;
    },
    [
      activeDraftId,
      activeDraftUpdatedAt,
      categoryId,
      createPostDraftMutation,
      description,
      hasWrittenContent,
      isLoggedIn,
      isPublic,
      localDrafts,
      richText,
      tagField.combinedTags,
      title,
      updatePostDraftMutation,
    ],
  );

  // 작성 모드에서 로그인 사용자가 내용을 수정하면 15초 디바운스로 서버에 자동 임시 저장한다.
  useEffect(() => {
    if (isEditMode || !isLoggedIn || !hasWrittenContent || !hasUnsavedChanges) return;
    if (draftConflict || isPublishModalOpen || activeMutation.isPending) return;

    const timer = setTimeout(() => {
      handleSaveDraft({ silent: true, isAutoSave: true });
    }, AUTO_SAVE_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [
    isEditMode,
    isLoggedIn,
    hasWrittenContent,
    hasUnsavedChanges,
    draftConflict,
    isPublishModalOpen,
    activeMutation.isPending,
    currentHtml,
    title,
    description,
    categoryId,
    isPublic,
    handleSaveDraft,
  ]);

  function handleRequestExit() {
    if (hasUnsavedChanges) {
      setIsLeaveModalOpen(true);
      return;
    }
    router.push('/');
  }

  function handleLeaveWithoutSaving() {
    setIsLeaveModalOpen(false);
    router.push('/');
  }

  async function handleSaveDraftAndLeave() {
    const saved = await handleSaveDraft({ silent: true });
    if (saved) {
      setIsLeaveModalOpen(false);
      router.push('/');
    }
  }

  function handleLoadDraft(draft) {
    if (!draft) return;
    const nextTitle = draft.title ?? '';
    setActiveDraftId(draft.isServer ? draft.id : null);
    setActiveDraftUpdatedAt(draft.isServer ? (draft.rawUpdatedAt ?? null) : null);
    setDraftConflict(false);
    setTitle(nextTitle);
    setDescription(draft.description ?? '');
    setCategoryId(draft.categoryId ?? null);
    setIsPublic(draft.isPublic ?? true);
    if (richText.editor) {
      richText.editor.commands.setContent(draft.content ?? '');
    }
    if (tagField.setManualTags) {
      tagField.setManualTags(Array.isArray(draft.tags) ? draft.tags : []);
    }
    const fallbackHtml = draft.content ?? '<p></p>';
    setSavedSnapshot({
      title: nextTitle,
      html: richText.editor ? richText.editor.getHTML() : fallbackHtml,
    });
    setIsDraftModalOpen(false);
  }

  async function handleDeleteDraft(draft) {
    if (!draft?.id) return;

    if (draft.isServer && isLoggedIn) {
      try {
        await deletePostDraftMutation.mutateAsync(draft.id);
        if (activeDraftId === draft.id) {
          setActiveDraftId(null);
          setActiveDraftUpdatedAt(null);
          setDraftConflict(false);
        }
        toast.success('임시 저장 글을 삭제했습니다.');
      } catch (error) {
        toast.error(error?.message || '임시 저장 글 삭제에 실패했습니다.');
      }
      return;
    }

    const nextDrafts = localDrafts.filter((d) => d.id !== draft.id);
    setLocalDrafts(nextDrafts);
    saveStoredDrafts(nextDrafts);
  }

  /**
   * 게시/수정 버튼 핸들러. 제목·본문을 검증한 뒤 작성 모드면 createPost, 수정 모드면 updatePost 를 호출하고
   * 성공 시 게시글 상세로 이동한다.
   */
  function handleOpenPublishModal() {
    setValidationError('');
    if (!title.trim()) {
      setValidationError('제목을 입력해 주세요.');
      return;
    }
    if (richText.isEditorEmpty) {
      setValidationError('본문을 입력해 주세요.');
      return;
    }
    setIsPublishModalOpen(true);
  }

  function handlePublish() {
    // 중복 클릭 방지 — 같은 글이 여러 번 생성/수정되는 것을 막는다.
    if (activeMutation.isPending) return;

    setValidationError('');

    // 게시/수정 전 최소 검증: 제목/본문이 비어 있으면 막는다.
    if (!title.trim()) {
      setValidationError('제목을 입력해 주세요.');
      return;
    }
    if (richText.isEditorEmpty) {
      setValidationError('본문을 입력해 주세요.');
      return;
    }

    const payload = {
      title: title.trim(),
      content: richText.getHTML(), // 서식 보존을 위해 HTML 로 저장
      // 수정 모드에서는 빈 문자열도 보내야 기존 설명을 비울 수 있다(undefined 면 PATCH 에서 제외되어 기존 값 유지).
      description: isEditMode ? description.trim() : description.trim() || undefined,
      thumbnailUrl: selectedThumbnailUrl,
      categoryId, // 작성: null 이면 요청에서 제외 / 수정: null 이면 카테고리 해제(미분류)
      isPublic,
      tags: tagField.combinedTags, // 백엔드 미구현이라 현재는 무시될 수 있음
    };

    if (isEditMode) {
      updatePost.mutate(
        { postId, ...payload },
        {
          onSuccess: (data) => {
            const targetAuthorId = data?.authorUserId ?? existingPost?.authorUserId;
            const targetPostId = data?.id ?? postId;
            if (targetAuthorId && targetPostId) {
              router.push(`/@${targetAuthorId}/${targetPostId}`);
            }
          },
        },
      );
      return;
    }

    createPost.mutate(payload, {
      onSuccess: (data) => {
        if (activeDraftId != null && isLoggedIn) {
          deletePostDraftMutation.mutate(activeDraftId);
          setActiveDraftId(null);
        }
        // 작성된 글 상세(/@{authorUserId}/{postId})로 이동.
        // 응답에 필요한 필드가 없으면(예상치 못한 응답) 라우팅을 건너뛴다(런타임 에러 방지).
        if (data?.authorUserId && data?.id) {
          router.push(`/@${data.authorUserId}/${data.id}`);
        }
      },
    });
  }

  async function handleReloadConflictedDraft() {
    if (!isLoggedIn) return;
    try {
      const result = await refetchServerDrafts();
      const refreshedList = Array.isArray(result?.data) ? result.data.map(toDraftCardItem) : [];
      const latest = refreshedList.find((item) => item.id === activeDraftId);
      if (latest) {
        handleLoadDraft(latest);
        toast.success('최신 임시 저장 글을 불러왔습니다.');
      } else {
        setDraftConflict(false);
        setActiveDraftId(null);
        setActiveDraftUpdatedAt(null);
        toast.error('해당 임시 저장 글이 삭제되었거나 찾을 수 없습니다.');
      }
    } catch {
      toast.error('최신 임시 저장 글을 불러오지 못했습니다.');
    }
  }

  const autoSaveStatusLabel =
    autoSaveStatus === 'saving'
      ? '자동 저장 중…'
      : autoSaveStatus === 'saved' && lastAutoSavedAt
        ? `${lastAutoSavedAt} 자동 저장됨`
        : '';

  // 수정 모드에서 기존 글을 불러오는 중/실패했을 때는 폼 대신 상태 메시지를 보여준다.
  if (isEditMode && isPostLoading) {
    return <div className="p-7 text-center text-muted-foreground">불러오는 중…</div>;
  }
  if (isEditMode && isPostError) {
    return <div className="p-7 text-center text-destructive">게시글을 불러오지 못했습니다.</div>;
  }

  return (
    <>
      {/* PostEditorShell: 둥근 모서리·테두리·그림자로 에디터 전체를 감싸는 외곽 카드 */}
      <PostEditorShell>
        <PostEditorCanvasLayout
          topBar={
            <PostEditorTopBar
              logoLabel={postEditorCopy.logoLabel}
              autoSaveStatusLabel={autoSaveStatusLabel}
              onOpenDraftModal={() => setIsDraftModalOpen(true)}
              onRequestExit={handleRequestExit}
              remainingTokens={tokenStatus?.remainingTokens}
              maxTokens={tokenStatus?.maxTokens}
            />
          }
          toolRail={
            <PostEditorToolRail
              toolCategories={postEditorToolCategories}
              getItemState={richText.getToolbarItemState}
              onExecuteItem={richText.executeToolbarItem}
              isSuggestingParagraph={aiSuggestion.isSuggestingParagraph}
              onRequestParagraphAi={(mode = 'AUTO') => {
                richText.editor?.commands.focus();
                aiSuggestion.requestParagraphSuggestion({
                  insertDirectly: mode !== 'AUTO',
                  mode,
                });
              }}
            />
          }
          content={
            <>
              <PostEditorTitleSection
                categoryName={selectedCategoryName}
                isPublic={isPublic}
                title={title}
                titlePlaceholder={postEditorCopy.titlePlaceholder}
                onTitleChange={setTitle}
                titleSuggestion={aiSuggestion.titleSuggestion}
                isSuggestingTitle={aiSuggestion.isSuggestingTitle}
                onAcceptTitleSuggestion={(currentTitle) => {
                  const next = aiSuggestion.acceptTitleSuggestion(currentTitle);
                  if (next) setTitle(next);
                }}
                onDismissTitleSuggestion={aiSuggestion.dismissTitleSuggestion}
                onRequestTitleSuggestion={aiSuggestion.requestTitleSuggestion}
              />

              {draftConflict && (
                <div className="mx-auto w-full max-w-[820px] px-5 pt-4 sm:px-8">
                  <Alert variant="destructive">
                    <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                      <span>다른 탭이나 기기에서 이 임시 저장 글이 수정되었습니다.</span>
                      <div className="flex items-center gap-2">
                        <Button type="button" variant="outline" size="xs" onClick={handleReloadConflictedDraft}>
                          최신 초안 불러오기
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => handleSaveDraft({ forceOverwrite: true })}
                        >
                          현재 내용으로 덮어쓰기
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {(validationError || activeMutation.isError || aiSuggestion.aiError) && (
                <div className="mx-auto w-full max-w-[820px] px-5 pt-4 sm:px-8">
                  <Alert
                    variant={
                      aiSuggestion.aiError && !validationError && !activeMutation.isError ? 'default' : 'destructive'
                    }
                  >
                    <AlertDescription>
                      {validationError ||
                        activeMutation.error?.message ||
                        aiSuggestion.aiError ||
                        (isEditMode
                          ? '수정에 실패했습니다. 잠시 후 다시 시도해 주세요.'
                          : '게시에 실패했습니다. 잠시 후 다시 시도해 주세요.')}
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              <PostEditorContentSection
                bodyPlaceholder={postEditorCopy.bodyPlaceholder}
                editor={richText.editor}
                isEditorEmpty={richText.isEditorEmpty}
                isSuggestingParagraph={aiSuggestion.isSuggestingParagraph}
                onRequestParagraphAi={(mode = 'AUTO') => {
                  richText.editor?.commands.focus();
                  aiSuggestion.requestParagraphSuggestion({
                    insertDirectly: mode !== 'AUTO',
                    mode,
                  });
                }}
                onCancelParagraphAi={abortParagraphSuggestion}
                userId={userId}
              />
            </>
          }
        />

        <PostEditorBottomBar
          charCount={richText.bodyText.length}
          isPublic={isPublic}
          onSaveDraft={() => handleSaveDraft()}
          onPublish={handleOpenPublishModal}
          publishDisabled={activeMutation.isPending}
          publishButtonLabel={
            activeMutation.isPending ? (isEditMode ? '수정 중…' : '게시 중…') : isEditMode ? '수정 완료' : '게시'
          }
        />
      </PostEditorShell>
      {/* 모달들은 Dialog portal로 body에 마운트되므로 Shell 바깥에 위치해야 한다 */}
      <PostEditorPublishModal
        isOpen={isPublishModalOpen}
        isEditMode={isEditMode}
        isPending={activeMutation.isPending}
        onClose={() => setIsPublishModalOpen(false)}
        onConfirm={() => {
          setIsPublishModalOpen(false);
          handlePublish();
        }}
        metaProps={{
          description,
          onDescriptionChange: setDescription,
          categoryId,
          categories,
          onCategoryChange: setCategoryId,
          onCreateCategory: userId
            ? async (name) => {
                const created = await createUserBlogCategory(userId, name);
                const nextCategories = await loadUserBlogCategories(userId);
                setCategories(nextCategories);
                const matched =
                  nextCategories.find((item) => item.id === created?.id) ??
                  nextCategories.find((item) => item.name === name);
                if (matched?.id != null) {
                  setCategoryId(matched.id);
                }
              }
            : undefined,
          isPublic,
          onIsPublicChange: setIsPublic,
          tagField,
          tagPlaceholder: postEditorCopy.tagPlaceholder,
          isGeneratingDescription: aiSuggestion.isSuggestingDescription,
          images: richText.bodyImages,
          selectedThumbnailUrl,
          onSelectThumbnail: handleSelectThumbnail,
          onRequestGenerateDescription: async () => {
            const descriptionBeforeRequest = description;
            const summary = await aiSuggestion.requestDescriptionSuggestion({
              title,
              content: getRichTextPreviewText(richText.getHTML()) || richText.bodyText,
            });
            if (summary) {
              setDescription((current) => (current === descriptionBeforeRequest ? summary : current));
            }
          },
        }}
      />
      <PostEditorDraftModal
        drafts={drafts}
        isLoading={isLoggedIn && isServerDraftsLoading}
        syncNotice={isLoggedIn && !isServerDraftsError ? '계정에 동기화됨' : '브라우저 임시 저장'}
        isOpen={isDraftModalOpen}
        onClose={() => setIsDraftModalOpen(false)}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={handleDeleteDraft}
      />
      <PostEditorLeaveModal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        onLeaveWithoutSaving={handleLeaveWithoutSaving}
        onSaveDraftAndLeave={handleSaveDraftAndLeave}
      />
      <PostEditorMathModal
        isOpen={richText.mathModalState.isOpen}
        initialLatex={richText.mathModalState.initialLatex}
        onClose={richText.closeMathModal}
        onSubmit={richText.submitMathModal}
      />
      <PostEditorLinkModal
        isOpen={richText.linkModalState.isOpen}
        initialUrl={richText.linkModalState.initialUrl}
        initialText={richText.linkModalState.initialText}
        hasSelection={richText.linkModalState.hasSelection}
        isActiveLink={richText.linkModalState.isActiveLink}
        onClose={richText.closeLinkModal}
        onSubmit={richText.submitLinkModal}
        onRemove={richText.removeLinkModal}
      />
      <PostEditorTableModal
        isOpen={richText.tableModalState.isOpen}
        isTableActive={richText.tableModalState.isTableActive}
        onClose={richText.closeTableModal}
        onInsert={richText.submitTableModal}
        onDeleteTable={richText.deleteCurrentTable}
      />
      <PostEditorWhiteboardModal
        isOpen={richText.whiteboardModalState.isOpen}
        isLoggedIn={isLoggedIn}
        onClose={richText.closeWhiteboardModal}
        onSelectBoard={richText.submitWhiteboardModal}
      />
    </>
  );
}
