'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  FilePlus2,
  GitBranch,
  Maximize2,
  Minus,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/common/ui/button';
import { Input } from '@/components/common/ui/input';

/**
 * 화이트보드 상단 툴바: 목록 복귀, 보드 전환, 제목 편집, 템플릿, 실행 취소/다시 실행, 줌, 저장 및 SVG 내보내기.
 */
export function WhiteboardToolbar({
  boards = [],
  activeBoardId,
  onBackToGallery,
  onSelectBoard,
  onCreateBoard,
  onDeleteBoard,
  title,
  onTitleChange,
  onApplyTemplate,
  onSave,
  isSaving = false,
  isDirty = false,
  isLoggedIn = false,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  zoom = 1,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onExportSvg,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        {onBackToGallery ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBackToGallery}
            className="h-8 gap-1.5 px-2.5 text-xs font-semibold"
          >
            <ArrowLeft className="size-3.5" />
            보드 목록
          </Button>
        ) : null}

        <Link
          href="/graph"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <GitBranch className="size-3.5" />
          그래프 뷰
        </Link>

        {boards.length > 0 ? (
          <select
            aria-label="화이트보드 선택"
            value={activeBoardId ?? ''}
            onChange={(e) => {
              const target = boards.find((board) => String(board.id) === e.target.value);
              if (target) onSelectBoard?.(target.id);
            }}
            className="h-8 max-w-[180px] rounded-md border border-border bg-background px-2 text-xs font-semibold text-foreground"
          >
            {boards.map((board) => (
              <option key={board.id} value={board.id}>
                {board.title}
              </option>
            ))}
          </select>
        ) : null}

        <Input
          aria-label="화이트보드 제목"
          value={title}
          onChange={(e) => onTitleChange?.(e.target.value)}
          placeholder="보드 제목"
          className="h-8 w-44 text-xs font-semibold sm:w-56"
        />

        {onCreateBoard ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCreateBoard}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <FilePlus2 className="size-3.5" />새 보드
          </Button>
        ) : null}

        {activeBoardId && onDeleteBoard ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDeleteBoard}
            aria-label="현재 보드 삭제"
            className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <div className="hidden items-center gap-1 rounded-md border border-border bg-background/70 p-0.5 sm:flex">
          <button
            type="button"
            onClick={() => onApplyTemplate?.('mindmap')}
            className="rounded px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            마인드맵 템플릿
          </button>
          <button
            type="button"
            onClick={() => onApplyTemplate?.('brainstorm')}
            className="rounded px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            브레인스토밍
          </button>
          <button
            type="button"
            onClick={() => onApplyTemplate?.('blank')}
            className="rounded px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            비우기
          </button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="실행 취소"
          className="h-8 w-8 p-0"
        >
          <Undo2 className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="다시 실행"
          className="h-8 w-8 p-0"
        >
          <Redo2 className="size-3.5" />
        </Button>

        <div className="flex items-center rounded-md border border-border bg-background/70">
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="축소"
            className="flex h-8 w-7 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="min-w-[42px] text-center text-xs font-semibold tabular-nums text-foreground">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="확대"
            className="flex h-8 w-7 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomReset}
            aria-label="화면 맞춤"
            className="flex h-8 w-7 items-center justify-center border-l border-border text-muted-foreground hover:text-foreground"
          >
            <Maximize2 className="size-3" />
          </button>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onExportSvg} className="h-8 gap-1 px-2.5 text-xs">
          <Download className="size-3.5" />
          SVG
        </Button>

        <Button type="button" size="sm" disabled={isSaving} onClick={onSave} className="h-8 gap-1 px-3 text-xs">
          <Save className="size-3.5" />
          {isSaving ? '저장 중...' : isDirty ? '저장*' : isLoggedIn ? '저장' : '로컬 저장'}
        </Button>
      </div>
    </div>
  );
}
