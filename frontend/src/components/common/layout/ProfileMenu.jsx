'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/common/ui/popover';
import { fetchProfileByUserId } from '@/lib/api/profiles';
import { useAuthStore } from '@/store/authStore';
import { useLogout } from '@/hooks/queries/auth/useLogout';

export default function ProfileMenu() {
  const router = useRouter();
  const { isLoggedIn, user } = useAuthStore();
  const { mutateAsync: logout } = useLogout();
  const [mounted, setMounted] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const profileQuery = useQuery({
    queryKey: ['profile', user?.userId],
    queryFn: () => fetchProfileByUserId(user.userId),
    enabled: mounted && isLoggedIn && Boolean(user?.userId),
    staleTime: 60_000,
    retry: false,
  });

  const profileImageSrc =
    mounted && isLoggedIn ? (profileQuery.data?.profileImage ?? user?.profileImage ?? null) : null;

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout();
      router.push('/');
    } catch (err) {
      setLogoutError(err.message ?? '로그아웃 중 오류가 발생했습니다.');
    }
  }

  return (
    <Popover>
      <PopoverTrigger
        aria-label="프로필"
        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-primary/40 bg-card text-center text-[0.6rem] font-semibold leading-3.5 text-muted-foreground transition-colors hover:border-primary/70"
      >
        {profileImageSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={profileImageSrc} alt="프로필 사진" className="h-full w-full object-cover" />
        ) : (
          <>
            프로필
            <br />
            사진
          </>
        )}
      </PopoverTrigger>

      <PopoverContent side="bottom" align="end" sideOffset={8} className="w-44 p-1">
        {mounted && isLoggedIn ? (
          <>
            <Link
              href={`/@${user?.userId}`}
              className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              내 블로그
            </Link>
            <Link
              href="/favorites"
              className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              즐겨찾기
            </Link>
            <Link
              href="/option"
              className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              설정
            </Link>
            {/* 관리자 메뉴 노출 여부만 판단한다. 실제 접근 권한은 서버가 검사한다. */}
            {user?.role === 'ADMIN' && (
              <>
                <Link
                  href="/admin/reports"
                  className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
                >
                  신고 관리
                </Link>
                <Link
                  href="/admin/users"
                  className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
                >
                  회원 관리
                </Link>
              </>
            )}
          </>
        ) : (
          <Link
            href="/account"
            className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            로그인 / 회원가입
          </Link>
        )}
        <hr className="my-1 border-border" />
        <Link
          href="/graph"
          className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          그래프 뷰
        </Link>
        <Link
          href="/tag_list"
          className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          태그 목록
        </Link>
        <Link
          href="/whiteboard"
          className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          화이트보드
        </Link>
        {mounted && isLoggedIn && (
          <>
            <hr className="my-1 border-border" />
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              로그아웃
            </button>
            {logoutError && <p className="px-3 py-1 text-xs text-destructive">{logoutError}</p>}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
