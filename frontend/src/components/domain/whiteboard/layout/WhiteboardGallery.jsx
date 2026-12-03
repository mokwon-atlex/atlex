'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/common/ui/button';
import { Input } from '@/components/common/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/common/ui/tabs';
import { WhiteboardCard } from '@/components/domain/whiteboard/ui/WhiteboardCard';
import { WhiteboardNewCard } from '@/components/domain/whiteboard/ui/WhiteboardNewCard';
import { WHITEBOARD_SORT_OPTIONS, safeParseArray } from '@/lib/whiteboard/whiteboard-utils';
import { cn } from '@/lib/utils';

/**
 * 태그 목록 페이지와 통일된 구조에 굿노트 스타일의 새 보드 추가·저장된 보드 카드 그리드를 결합한 화이트보드 홈.
 */
export function WhiteboardGallery({
  boards = [],
  isLoading = false,
  isLoggedIn = false,
  errorMessage = '',
  onRetry,
  onOpenBoard,
  onOpenCreateModal,
  onDeleteBoard,
}) {
  const [sort, setSort] = useState('recent');
  const [keyword, setKeyword] = useState('');

  const normalizedKeyword = keyword.trim().toLowerCase();

  const visibleBoards = useMemo(() => {
    const filtered = normalizedKeyword
      ? boards.filter((board) => (board.title || '').toLowerCase().includes(normalizedKeyword))
      : [...boards];

    return filtered.sort((a, b) => {
      if (sort === 'name') {
        return (a.title || '').localeCompare(b.title || '', 'ko');
      }
      if (sort === 'nodes') {
        const diff = safeParseArray(b.nodesJson).length - safeParseArray(a.nodesJson).length;
        if (diff !== 0) return diff;
      }
      const timeA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const timeB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [boards, normalizedKeyword, sort]);

  return (
    <div className="mx-auto w-full max-w-content-wide px-5 pt-7 pb-12 sm:px-8 lg:px-10">
      <section className="mx-auto w-full max-w-[820px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-foreground">화이트보드</h1>
            <Tabs value={sort} onValueChange={setSort} className="mt-2">
              <TabsList variant="line" className="h-auto gap-5 p-0">
                {WHITEBOARD_SORT_OPTIONS.map((option) => (
                  <TabsTrigger
                    key={option.value}
                    value={option.value}
                    className={cn(
                      'px-0 pb-2 text-sm font-medium text-muted-foreground',
                      'hover:text-foreground',
                      'data-active:font-bold data-active:text-primary',
                      'data-[state=active]:font-bold data-[state=active]:text-primary',
                      'after:bg-primary',
                    )}
                  >
                    {option.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <Input
            type="text"
            placeholder="보드 검색..."
            aria-label="보드 검색"
            variant="filled"
            size="lg"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className={cn(
              'w-full border-border bg-muted text-[14px] text-foreground',
              'placeholder:text-muted-foreground',
              'focus-visible:border-ring focus-visible:bg-muted',
              'sm:w-[250px]',
            )}
          />
        </div>

        {!isLoggedIn ? (
          <p className="mb-4 rounded-lg border border-border/70 bg-muted/40 px-3.5 py-2 text-xs text-muted-foreground">
            비로그인 상태에서는 보드가 현재 브라우저에 저장됩니다. 로그인하면 계정에 안전하게 동기화됩니다.
          </p>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            <span>{errorMessage}</span>
            {onRetry ? (
              <Button type="button" variant="outline" size="xs" onClick={onRetry}>
                다시 시도
              </Button>
            ) : null}
          </div>
        ) : null}

        {isLoading ? (
          <p className="py-12 text-center text-[13px] text-muted-foreground">화이트보드를 불러오는 중입니다.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3">
              {!normalizedKeyword ? <WhiteboardNewCard onClick={onOpenCreateModal} /> : null}

              {visibleBoards.map((board) => (
                <WhiteboardCard key={board.id} board={board} onOpen={onOpenBoard} onDelete={onDeleteBoard} />
              ))}
            </div>

            {normalizedKeyword && visibleBoards.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted-foreground">
                &ldquo;{keyword.trim()}&rdquo;에 해당하는 보드가 없습니다.
              </p>
            ) : null}

            {!normalizedKeyword && boards.length === 0 ? (
              <p className="pt-8 text-center text-[13px] text-muted-foreground">
                저장된 보드가 아직 없습니다. 새 보드를 추가해 마인드맵이나 브레인스토밍을 시작해 보세요.
              </p>
            ) : null}

            {boards.length > 0 && visibleBoards.length > 0 ? (
              <p className="pt-8 text-center text-[13px] text-muted-foreground tabular-nums">
                총 {visibleBoards.length.toLocaleString()}개의 화이트보드
              </p>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
