'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import Header from '@/components/common/layout/Header';
import { OptionContent } from '@/components/domain/option/layout/OptionContent';
import { OPTION_MENU_IDS, OptionSidebar } from '@/components/domain/option/layout/OptionSidebar';
import { getUser } from '@/lib/api/users';
import { useAuthStore } from '@/store/authStore';

function resolveMenuFromSearchParams(searchParams) {
  if (searchParams.get('code')) {
    return 'github';
  }
  const tab = searchParams.get('tab');
  if (tab && OPTION_MENU_IDS.includes(tab)) {
    return tab;
  }
  return 'profile';
}

function OptionPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = useAuthStore((state) => state.user?.userId);

  const { data: user } = useQuery({
    queryKey: ['users', userId],
    queryFn: () => getUser(userId),
    enabled: Boolean(userId),
  });

  const hasPassword = user?.hasPassword ?? true;
  const activeMenu = resolveMenuFromSearchParams(searchParams);
  const resolvedMenu = !hasPassword && activeMenu === 'password' ? 'profile' : activeMenu;

  function handleChangeMenu(nextMenu) {
    const nextUrl = nextMenu === 'profile' ? '/option' : `/option?tab=${nextMenu}`;
    router.replace(nextUrl, { scroll: false });
  }

  return (
    <div className="mx-auto flex w-full max-w-content-narrow flex-1 flex-col px-5 pb-12 pt-7 sm:px-8 lg:px-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <OptionSidebar activeMenu={resolvedMenu} onChangeMenu={handleChangeMenu} hasPassword={hasPassword} />
        <OptionContent activeMenu={resolvedMenu} hasPassword={hasPassword} />
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top,var(--muted),var(--background)_45%)]">
      <Header />
      <Suspense fallback={null}>
        <OptionPageInner />
      </Suspense>
    </main>
  );
}
