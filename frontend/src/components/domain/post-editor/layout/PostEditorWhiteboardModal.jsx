'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, LoaderCircle, Network, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/common/ui/dialog';
import { WhiteboardPreviewThumbnail } from '@/components/domain/whiteboard/ui/WhiteboardPreviewThumbnail';
import { useWhiteboards } from '@/hooks/queries/whiteboards/useWhiteboards';
import { formatBoardDate, loadLocalWhiteboards, safeParseArray } from '@/lib/whiteboard/whiteboard-utils';

/**
 * 글쓰기 에디터에서 저장된 화이트보드 다이어그램을 선택해 본문에 이미지로 삽입하는 모달.
 */
export default function PostEditorWhiteboardModal({ isOpen, isLoggedIn = false, onClose, onSelectBoard }) {
  const [localBoards, setLocalBoards] = useState([]);
  const [insertingBoardId, setInsertingBoardId] = useState(null);

  const {
    data: serverBoards,
    isLoading: isServerLoading,
    isError: isServerError,
    refetch,
  } = useWhiteboards({ enabled: isOpen && isLoggedIn });

  useEffect(() => {
    if (!isOpen) return;
    setLocalBoards(loadLocalWhiteboards());
  }, [isOpen]);

  const resolvedServerBoards = Array.isArray(serverBoards) ? serverBoards : [];
  const boards = isLoggedIn && !isServerError ? resolvedServerBoards : localBoards;

  async function handlePickBoard(board) {
    if (!board || insertingBoardId !== null) return;
    setInsertingBoardId(board.id);
    try {
      await onSelectBoard?.(board);
    } finally {
      setInsertingBoardId(null);
    }
  }

  function handleRefreshBoards() {
    setLocalBoards(loadLocalWhiteboards());
    if (isLoggedIn) {
      refetch();
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(next) => (!next ? onClose?.() : undefined)}>
      <DialogContent size="xl" className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Network className="size-5 text-primary" />
              화이트보드 다이어그램 삽입
            </DialogTitle>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRefreshBoards}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <RefreshCw className="size-3.5" />
                새로고침
              </Button>
              <Link
                href="/whiteboard"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
              >
                새 화이트보드
                <ExternalLink className="size-3" />
              </Link>
            </div>
          </div>
          <DialogDescription>
            저장된 화이트보드를 선택하면 고해상도 다이어그램 이미지로 변환해 본문에 바로 삽입합니다.
          </DialogDescription>
        </DialogHeader>

        {isLoggedIn && isServerError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive"
          >
            <span>서버 화이트보드 목록을 불러오지 못했습니다. 로컬 보드만 표시하거나 다시 시도할 수 있습니다.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="h-7 px-2.5 text-xs">
              다시 시도
            </Button>
          </div>
        ) : null}

        {isLoggedIn && isServerLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" />
            화이트보드 목록을 불러오는 중입니다...
          </div>
        ) : boards.length > 0 ? (
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {boards.map((board) => {
              const nodes = safeParseArray(board.nodesJson, []);
              const edges = safeParseArray(board.edgesJson, []);
              const isInserting = insertingBoardId === board.id;

              return (
                <button
                  key={board.id}
                  type="button"
                  disabled={insertingBoardId !== null}
                  onClick={() => handlePickBoard(board)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-all hover:border-primary/50 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <div className="relative h-36 w-full overflow-hidden border-b border-border/70 bg-muted/30">
                    <WhiteboardPreviewThumbnail nodes={nodes} edges={edges} />
                    {isInserting ? (
                      <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-background/80 text-xs font-semibold text-foreground backdrop-blur-xs">
                        <LoaderCircle className="size-4 animate-spin" />
                        삽입 중...
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                        {board.title || '제목 없는 화이트보드'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        노드 {nodes.length} · 연결 {edges.length} · {formatBoardDate(board.updatedAt)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary">
                      삽입
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-sm text-muted-foreground">아직 저장된 화이트보드가 없습니다.</p>
            <Link
              href="/whiteboard"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              화이트보드 만들러 가기
              <ExternalLink className="size-3.5" />
            </Link>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
