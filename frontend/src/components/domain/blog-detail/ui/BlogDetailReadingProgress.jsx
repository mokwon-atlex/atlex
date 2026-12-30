'use client';

import { useEffect, useState } from 'react';

/**
 * 게시글 상세 화면 최상단에 고정되어 본문 읽기 진행률(0~100%)을 표시하는 얇은 진행 바.
 */
export default function BlogDetailReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;

    function updateProgress() {
      rafId = null;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      const ratio = Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100));
      setProgress(ratio);
    }

    function handleScroll() {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateProgress);
    }

    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  if (progress <= 0) {
    return null;
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent">
      <div
        className="h-full bg-primary transition-[width] duration-75 ease-out"
        style={{ width: `${progress.toFixed(2)}%` }}
      />
    </div>
  );
}
