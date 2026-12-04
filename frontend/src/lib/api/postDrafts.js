import { apiClient } from '@/lib/api/client';

/** 내 게시글 임시 저장 목록 조회 (최근 수정순) */
export function fetchPostDrafts() {
  return apiClient.get('/post-drafts');
}

/** 새 게시글 임시 저장 생성 */
export function createPostDraft({ categoryId, title, description, content, tags, isPublic }) {
  return apiClient.post('/post-drafts', {
    ...(categoryId != null && { categoryId }),
    title,
    description,
    content,
    tags,
    isPublic,
  });
}

/** 기존 게시글 임시 저장 수정 */
export function updatePostDraft(
  draftId,
  { categoryId, title, description, content, tags, isPublic, expectedUpdatedAt, forceOverwrite },
) {
  return apiClient.put(`/post-drafts/${draftId}`, {
    categoryId: categoryId ?? null,
    title,
    description,
    content,
    tags,
    isPublic,
    ...(expectedUpdatedAt != null && { expectedUpdatedAt }),
    ...(typeof forceOverwrite === 'boolean' && { forceOverwrite }),
  });
}

/** 게시글 임시 저장 삭제 */
export function deletePostDraft(draftId) {
  return apiClient.delete(`/post-drafts/${draftId}`);
}
