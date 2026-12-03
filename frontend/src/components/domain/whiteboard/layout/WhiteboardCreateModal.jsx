'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/common/ui/button';
import { Input } from '@/components/common/ui/input';
import { WhiteboardPreviewThumbnail } from '@/components/domain/whiteboard/ui/WhiteboardPreviewThumbnail';
import { WHITEBOARD_TEMPLATES, createTemplate } from '@/lib/whiteboard/whiteboard-utils';
import { cn } from '@/lib/utils';

/**
 * 굿노트 스타일의 새 화이트보드 생성 모달.
 * 제목과 시작 템플릿(빈 보드·마인드맵·브레인스토밍)을 선택해 즉시 보드를 생성한다.
 */
export function WhiteboardCreateModal({
  open,
  defaultTitle = '새 화이트보드',
  isCreating = false,
  errorMessage = '',
  onClose,
  onCreate,
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [selectedPreset, setSelectedPreset] = useState('blank');

  useEffect(() => {
    if (!open) return;
    setTitle(defaultTitle);
    setSelectedPreset('blank');
  }, [defaultTitle, open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  function handleSelectPreset(presetId) {
    setSelectedPreset(presetId);
    const tpl = createTemplate(presetId);
    const isPresetTitle = WHITEBOARD_TEMPLATES.some((t) => createTemplate(t.id).title === title);
    if (!title.trim() || title === defaultTitle || isPresetTitle) {
      setTitle(presetId === 'blank' ? defaultTitle : tpl.title);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    onCreate?.({
      title: title.trim() || defaultTitle,
      preset: selectedPreset,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whiteboard-create-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-[560px] rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="whiteboard-create-modal-title" className="text-lg font-bold tracking-tight text-foreground">
            새 화이트보드 만들기
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          <div>
            <label htmlFor="new-whiteboard-title" className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              보드 이름
            </label>
            <Input
              id="new-whiteboard-title"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 프로젝트 아키텍처 정리"
              maxLength={120}
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">템플릿 선택</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {WHITEBOARD_TEMPLATES.map((template) => {
                const preview = createTemplate(template.id);
                const isSelected = selectedPreset === template.id;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleSelectPreset(template.id)}
                    className={cn(
                      'flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left transition-all',
                      isSelected
                        ? 'border-primary ring-2 ring-primary/25'
                        : 'border-border/80 hover:border-foreground/30',
                    )}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-border/60">
                      <WhiteboardPreviewThumbnail nodes={preview.nodes} edges={preview.edges} />
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-semibold text-foreground">{template.label}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                        {template.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button type="submit" size="sm" disabled={isCreating}>
              {isCreating ? '만드는 중...' : '만들기'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
