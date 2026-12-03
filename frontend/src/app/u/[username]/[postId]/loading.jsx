/**
 * 게시글 상세 페이지(`/u/[username]/[postId]`) 전용 스켈레톤 로딩 화면.
 */
export default function BlogDetailLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground" aria-busy="true" aria-label="게시글을 불러오는 중">
      <div className="h-[73px] w-full border-b border-border/80 bg-background/85" />
      <div className="mx-auto w-full max-w-content-wide px-5 pt-7 pb-12 sm:px-8 lg:px-10">
        <div className="mx-auto grid w-full max-w-[1328px] gap-10 xl:grid-cols-[214px_minmax(0,1fr)_214px]">
          <div className="hidden xl:block">
            <div className="h-28 w-16 animate-pulse rounded-xl bg-muted/50" />
          </div>
          <div className="space-y-5">
            <div className="h-4 w-24 animate-pulse rounded bg-muted/60" />
            <div className="h-10 w-4/5 animate-pulse rounded bg-muted/70" />
            <div className="flex gap-3">
              <div className="h-4 w-24 animate-pulse rounded bg-muted/50" />
              <div className="h-4 w-20 animate-pulse rounded bg-muted/50" />
            </div>
            <div className="h-px w-full bg-border/60" />
            <div className="space-y-3 pt-2">
              <div className="h-4 w-full animate-pulse rounded bg-muted/50" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-muted/50" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-muted/50" />
              <div className="h-44 w-full animate-pulse rounded-xl bg-muted/50" />
              <div className="h-4 w-full animate-pulse rounded bg-muted/50" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted/50" />
            </div>
          </div>
          <div className="hidden xl:block">
            <div className="space-y-2.5">
              <div className="h-4 w-20 animate-pulse rounded bg-muted/60" />
              <div className="h-3 w-36 animate-pulse rounded bg-muted/50" />
              <div className="h-3 w-28 animate-pulse rounded bg-muted/50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
