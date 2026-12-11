'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Bookmark, Check, Copy, Download, Heart, LoaderCircle, MessageSquare, Share2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/common/ui/dialog';
import { Input } from '@/components/common/ui/input';
import { useComments } from '@/hooks/queries/comments/useComments';
import { usePostFavorite } from '@/hooks/queries/posts/usePostFavorite';
import { usePostLike } from '@/hooks/queries/posts/usePostLike';
import { downloadPostMarkdown } from '@/lib/api/posts';

function ActionButton({ label, count, icon, onClick, disabled, pressed, 'aria-label': ariaLabel }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={ariaLabel}
      className="w-auto justify-between rounded-full gap-3 px-4 xl:w-full"
    >
      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      {count != null && <span className="text-sm font-bold tabular-nums text-foreground">{count}</span>}
      {icon}
    </Button>
  );
}

export default function BlogDetailActionRail({
  comments: propComments,
  initialLiked = false,
  likes = 0,
  onCommentClick,
  postId,
}) {
  const { commentCount: fetchedCommentCount } = useComments(postId);
  const commentCount = propComments ?? (postId ? fetchedCommentCount : 0);
  const [isDownloading, setIsDownloading] = useState(false);
  // 로그인이 필요한 동작 이름('좋아요' | '즐겨찾기'). null 이면 안내를 숨긴다.
  const [loginRequiredFor, setLoginRequiredFor] = useState(null);
  const [likeError, setLikeError] = useState(null);
  const [favoriteError, setFavoriteError] = useState(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const {
    isLoggedIn,
    isLiked,
    likes: likeCount,
    isStateReady,
    stateError,
    retryLikeState,
    isPending: isLikePending,
    toggleLike,
  } = usePostLike(postId, { initialLiked, initialLikes: likes });

  const {
    isFavorited,
    isStateReady: isFavoriteStateReady,
    stateError: favoriteStateError,
    retryFavoriteState,
    isPending: isFavoritePending,
    toggleFavorite,
  } = usePostFavorite(postId);

  const handleShareClick = () => {
    if (typeof window === 'undefined') return;
    setShareUrl(window.location.href);
    setIsCopied(false);
    setCopyError('');
    setIsShareModalOpen(true);
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setCopyError('클립보드 복사에 실패했습니다. 주소를 직접 복사해 주세요.');
    }
  };

  const handleLikeClick = async () => {
    setLikeError(null);
    setLoginRequiredFor(null);
    if (!isLoggedIn) {
      setLoginRequiredFor('좋아요');
      return;
    }

    try {
      await toggleLike();
    } catch (error) {
      setLikeError(error?.message ?? '좋아요 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleFavoriteClick = async () => {
    setFavoriteError(null);
    setLoginRequiredFor(null);
    if (!isLoggedIn) {
      setLoginRequiredFor('즐겨찾기');
      return;
    }

    try {
      await toggleFavorite();
    } catch (error) {
      setFavoriteError(error?.message ?? '즐겨찾기 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleScrollToComments = () => {
    if (onCommentClick) {
      onCommentClick();
      return;
    }
    const target = document.getElementById('comments');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDownloadMarkdown = async () => {
    if (!postId || isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadPostMarkdown(postId);
    } catch (err) {
      toast.error(err?.message ?? '마크다운 다운로드에 실패했습니다.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2 xl:w-fit xl:flex-col">
      <ActionButton
        label="Like"
        count={likeCount}
        icon={<Heart className={`size-3.5 ${isLiked ? 'fill-current text-foreground' : 'text-muted-foreground'}`} />}
        onClick={handleLikeClick}
        disabled={isLikePending || !isStateReady}
        pressed={isLiked}
        aria-label={isLiked ? '좋아요 취소하기' : '좋아요 하기'}
      />
      <ActionButton
        label="Save"
        icon={
          <Bookmark className={`size-3.5 ${isFavorited ? 'fill-current text-foreground' : 'text-muted-foreground'}`} />
        }
        onClick={handleFavoriteClick}
        disabled={isFavoritePending || !isFavoriteStateReady}
        pressed={isFavorited}
        aria-label={isFavorited ? '즐겨찾기 해제하기' : '즐겨찾기에 저장하기'}
      />
      <ActionButton
        label="Comment"
        count={commentCount}
        icon={<MessageSquare className="size-3.5 text-muted-foreground" />}
        onClick={handleScrollToComments}
        aria-label={`댓글 ${commentCount}개 확인하기`}
      />
      <ActionButton
        label=".MD"
        icon={
          isDownloading ? (
            <LoaderCircle className="size-3.5 animate-spin text-muted-foreground" />
          ) : (
            <Download className="size-3.5 text-muted-foreground" />
          )
        }
        onClick={handleDownloadMarkdown}
        disabled={isDownloading}
        aria-label="마크다운(.md) 파일 다운로드"
      />
      <ActionButton
        label="Share"
        icon={<Share2 className="size-3.5 text-muted-foreground" />}
        onClick={handleShareClick}
        aria-label="게시글 공유 링크 열기"
      />

      <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">게시글 공유</DialogTitle>
            <DialogDescription>아래 주소를 복사하여 게시글을 공유할 수 있습니다.</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2">
            <Input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.currentTarget.select()}
              aria-label="공유할 게시글 URL"
              className="flex-1 font-mono text-xs"
            />
            <Button type="button" onClick={handleCopyShareUrl} className="shrink-0 gap-1.5">
              {isCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {isCopied ? '복사됨' : 'URL 복사'}
            </Button>
          </div>

          {copyError ? (
            <p role="alert" className="text-xs text-destructive">
              {copyError}
            </p>
          ) : null}
        </DialogContent>
      </Dialog>

      {loginRequiredFor ? (
        <p role="alert" className="text-xs text-muted-foreground xl:w-full">
          {loginRequiredFor}는 로그인 후 사용할 수 있습니다.{' '}
          <Link href="/account" className={buttonVariants({ variant: 'link', size: 'sm' })}>
            로그인하기
          </Link>
        </p>
      ) : null}

      {stateError ? (
        <p role="alert" className="text-xs text-destructive xl:w-full">
          좋아요 상태를 불러오지 못했습니다.{' '}
          <button type="button" onClick={() => retryLikeState()} className="font-semibold underline">
            다시 시도
          </button>
        </p>
      ) : null}

      {favoriteStateError ? (
        <p role="alert" className="text-xs text-destructive xl:w-full">
          즐겨찾기 상태를 불러오지 못했습니다.{' '}
          <button
            type="button"
            onClick={() => retryFavoriteState()}
            aria-label="즐겨찾기 상태 다시 불러오기"
            className="font-semibold underline"
          >
            다시 시도
          </button>
        </p>
      ) : null}

      {likeError ? (
        <p role="alert" className="text-xs text-destructive xl:w-full">
          {likeError}
        </p>
      ) : null}

      {favoriteError ? (
        <p role="alert" className="text-xs text-destructive xl:w-full">
          {favoriteError}
        </p>
      ) : null}
    </div>
  );
}
