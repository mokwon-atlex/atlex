/**
 * 전역 라우트 전환 시 표시되는 기본 스켈레톤 로딩 화면.
 */
export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground" aria-busy="true" aria-label="페이지를 불러오는 중">
      <div className="h-[73px] w-full border-b border-border/80 bg-background/85" />
      <div className="mx-auto w-full max-w-content-wide px-5 pt-7 pb-12 sm:px-8 lg:px-10">
        <div className="h-44 w-full animate-pulse rounded-xl bg-muted/60" />
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-xl border border-border/70 bg-card">
              <div className="aspect-[16/10] w-full animate-pulse bg-muted/60" />
              <div className="space-y-2.5 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-muted/70" />
                <div className="h-3 w-full animate-pulse rounded bg-muted/50" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted/50" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
