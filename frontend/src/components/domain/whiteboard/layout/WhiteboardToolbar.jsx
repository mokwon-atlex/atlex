'use client';

import { ArrowLeft, Download, Maximize2, Minus, Plus, Redo2, Save, Undo2 } from 'lucide-react';
import { Button } from '@/components/common/ui/button';
import { Input } from '@/components/common/ui/input';

/**
 * 화이트보드 편집기 상단 툴바: 목록 복귀, 제목 편집, 실행 취소/다시 실행, 줌, SVG 내보내기, 저장.
 * 보드 생성·전환·삭제 및 템플릿 선택은 갤러리 홈과 새 보드 모달로 일원화했다.
 */
export function WhiteboardToolbar({
  onBackToGallery,
  title,
  onTitleChange,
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
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/90 px-4 py-2 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2">
        {onBackToGallery ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBackToGallery}
            className="h-8 shrink-0 gap-1.5 px-2.5 text-xs font-semibold"
          >
            <ArrowLeft className="size-3.5" />
            보드 목록
          </Button>
        ) : null}

        <Input
          aria-label="화이트보드 제목"
          value={title}
          onChange={(e) => onTitleChange?.(e.target.value)}
          placeholder="보드 제목"
          className="h-8 w-48 text-xs font-semibold sm:w-64"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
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
