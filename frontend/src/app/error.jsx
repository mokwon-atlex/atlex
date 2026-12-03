'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/common/layout/Header';
import { Button } from '@/components/common/ui/button';

/**
 * 전역 라우트 에러 경계.
 * 예기치 못한 서버·네트워크 오류 시 복구 버튼과 홈 이동 경로를 제공한다.
 */
export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('[GlobalError]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="mx-auto flex w-full max-w-content-wide flex-col items-center justify-center px-5 py-28 text-center sm:px-8 lg:px-10">
        <p className="text-sm font-semibold tracking-wider text-destructive uppercase">Something went wrong</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          화면을 불러오는 중 문제가 발생했어요
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          일시적인 서버 또는 네트워크 오류일 수 있습니다. 잠시 후 다시 시도해 주세요.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <Button type="button" onClick={() => reset()} className="h-10 px-5 text-sm font-semibold">
            다시 시도
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-md border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
