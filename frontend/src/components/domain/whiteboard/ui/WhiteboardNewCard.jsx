'use client';

import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * 굿노트 스타일의 새 화이트보드 추가 카드.
 */
export function WhiteboardNewCard({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex h-full min-h-[208px] w-full cursor-pointer flex-col items-center justify-center gap-2.5',
        'rounded-xl border-2 border-dashed border-border/90 bg-card/40 px-4 py-6 text-center transition-all',
        'hover:border-primary/60 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-primary shadow-2xs transition-transform group-hover:scale-105 group-hover:border-primary/40">
        <Plus className="size-5" strokeWidth={2.25} />
      </span>
      <div>
        <p className="text-[15px] font-semibold text-foreground">새 보드</p>
        <p className="mt-0.5 text-[12px] text-muted-foreground">빈 보드 · 템플릿으로 시작</p>
      </div>
    </button>
  );
}
