'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Minus, Plus, RotateCcw, X } from 'lucide-react';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;

/**
 * 게시글 본문 이미지·화이트보드 다이어그램 클릭 시 확대/축소하며 볼 수 있는 라이트박스 모달.
 */
export default function BlogDetailImageLightbox({ image, onClose }) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!image) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
      } else if (event.key === '-') {
        event.preventDefault();
        setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
      } else if (event.key === '0') {
        event.preventDefault();
        setZoom(1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [image, onClose]);

  if (!image?.src) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.alt || '이미지 확대 보기'}
      onClick={() => onClose?.()}
      className="fixed inset-0 z-[80] flex flex-col bg-black/85 p-4 backdrop-blur-xs sm:p-6"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 pb-3 text-white"
      >
        <p className="truncate text-xs font-medium text-white/80 sm:text-sm">{image.alt || '이미지 미리보기'}</p>

        <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1">
          <button
            type="button"
            aria-label="이미지 축소"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))))}
            className="inline-flex size-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 disabled:opacity-40"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-[44px] text-center text-xs font-semibold tabular-nums text-white">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="이미지 확대"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))))}
            className="inline-flex size-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 disabled:opacity-40"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            aria-label="배율 초기화"
            onClick={() => setZoom(1)}
            className="inline-flex size-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15"
          >
            <RotateCcw className="size-3.5" />
          </button>
          <a
            href={image.src}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="새 탭에서 원본 이미지 열기"
            className="inline-flex size-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15"
          >
            <ExternalLink className="size-3.5" />
          </a>
          <button
            type="button"
            aria-label="이미지 확대 보기 닫기"
            onClick={() => onClose?.()}
            className="inline-flex size-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={image.alt || ''}
          onClick={(event) => event.stopPropagation()}
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          className="max-h-[82vh] max-w-[92vw] rounded-xl bg-white/95 object-contain shadow-2xl transition-transform duration-150"
        />
      </div>
    </div>
  );
}
