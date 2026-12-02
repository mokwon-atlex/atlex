'use client';

import { Trash2 } from 'lucide-react';
import { WhiteboardPreviewThumbnail } from '@/components/domain/whiteboard/ui/WhiteboardPreviewThumbnail';
import { formatBoardDate, safeParseArray } from '@/lib/whiteboard/whiteboard-utils';
import { cn } from '@/lib/utils';

/**
 * 저장된 화이트보드 항목을 태그 카드와 통일된 스타일 + 굿노트 썸네일로 보여 주는 카드.
 */
export function WhiteboardCard({ board, onOpen, onDelete }) {
  const nodes = safeParseArray(board.nodesJson);
  const edges = safeParseArray(board.edgesJson);
  const formattedDate = formatBoardDate(board.updatedAt);

  return (
    <div
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-2xs transition-colors',
        'hover:border-foreground/25 hover:bg-accent/40',
      )}
    >
      <button
        type="button"
        onClick={() => onOpen?.(board)}
        className="flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="aspect-[16/10] w-full overflow-hidden border-b border-border/60">
          <WhiteboardPreviewThumbnail nodes={nodes} edges={edges} />
        </div>

        <div className="px-4 py-3">
          <p className="truncate text-[15px] font-medium text-card-foreground">{board.title || '제목 없는 보드'}</p>
          <p className="mt-1 flex items-center justify-between gap-2 text-[12px] text-muted-foreground tabular-nums">
            <span>노드 {nodes.length.toLocaleString()}개</span>
            <span>{formattedDate}</span>
          </p>
        </div>
      </button>

      {onDelete ? (
        <button
          type="button"
          onClick={() => onDelete(board)}
          aria-label={`${board.title || '화이트보드'} 삭제`}
          className={cn(
            'absolute top-2.5 right-2.5 flex size-7 cursor-pointer items-center justify-center rounded-md',
            'border border-border/70 bg-background/90 text-muted-foreground opacity-0 shadow-2xs backdrop-blur transition-all',
            'hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive',
            'group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          )}
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
