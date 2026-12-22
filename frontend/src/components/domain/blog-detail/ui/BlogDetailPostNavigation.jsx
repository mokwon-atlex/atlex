import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { postDetailHref } from '@/lib/url/handle';

/**
 * 같은 작성자의 이전 글·다음 글 이동 네비게이션 카드.
 */
export default function BlogDetailPostNavigation({ authorUserId, prevPost = null, nextPost = null }) {
  if (!authorUserId || (!prevPost && !nextPost)) {
    return null;
  }

  return (
    <nav aria-label="이전 글 및 다음 글" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {prevPost ? (
        <Link
          href={postDetailHref(authorUserId, prevPost.id)}
          className="group flex flex-col justify-between gap-1.5 rounded-xl border border-border/80 bg-card/70 px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-card"
        >
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
            <ChevronLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
            이전 글
          </span>
          <span className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-primary">
            {prevPost.title}
          </span>
        </Link>
      ) : (
        <div className="hidden sm:block" aria-hidden="true" />
      )}

      {nextPost ? (
        <Link
          href={postDetailHref(authorUserId, nextPost.id)}
          className="group flex flex-col items-end justify-between gap-1.5 rounded-xl border border-border/80 bg-card/70 px-4 py-3.5 text-right transition-colors hover:border-primary/40 hover:bg-card"
        >
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
            다음 글
            <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-primary">
            {nextPost.title}
          </span>
        </Link>
      ) : null}
    </nav>
  );
}
