import { Card, CardContent } from '@/components/common/ui/card';

const MENU_GROUPS = [
  {
    label: '계정 설정',
    menus: [
      {
        id: 'profile',
        title: '프로필 설정',
        description: '프로필 정보와 이메일을 관리합니다.',
      },
      {
        id: 'password',
        title: '비밀번호 변경',
        description: '비밀번호를 변경할 수 있습니다.',
      },
      {
        id: 'notification',
        title: '알림 설정',
        description: '이메일 및 알림 수신을 관리합니다.',
      },
    ],
  },
  {
    label: '블로그 설정',
    menus: [
      {
        id: 'blog',
        title: '블로그 관리',
        description: '소개글, 카테고리, 블로그 스킨을 설정합니다.',
      },
      {
        id: 'stats',
        title: '블로그 통계',
        description: '조회수, 인기 글, 월별 발행 추이를 확인합니다.',
      },
      {
        id: 'github',
        title: 'GitHub 백업',
        description: '저장소 연동 및 자동 백업을 관리합니다.',
      },
    ],
  },
  {
    label: '기타',
    menus: [
      {
        id: 'policy',
        title: '서비스 정책',
        description: '약관 및 정책 페이지를 확인합니다.',
      },
      {
        id: 'delete',
        title: '회원 탈퇴',
        description: '계정 삭제를 진행합니다.',
      },
    ],
  },
];

const OPTION_MENU_IDS = MENU_GROUPS.flatMap((group) => group.menus.map((menu) => menu.id));

function OptionSidebar({ activeMenu, onChangeMenu, hasPassword = true }) {
  return (
    <Card className="h-fit rounded-lg border-border/80 bg-card shadow-2xs">
      <CardContent className="p-2.5">
        <div className="mb-3 px-2.5 pt-1.5">
          <h2 className="text-sm font-semibold text-foreground">설정</h2>

          <p className="mt-1 text-xs leading-5 text-muted-foreground">계정과 블로그 환경을 한곳에서 관리합니다.</p>
        </div>

        <nav aria-label="설정 메뉴" className="space-y-4">
          {MENU_GROUPS.map((group) => {
            const visibleMenus = hasPassword ? group.menus : group.menus.filter((menu) => menu.id !== 'password');

            return (
              <div key={group.label} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold tracking-wide text-muted-foreground/80">{group.label}</p>

                {visibleMenus.map((menu) => {
                  const isActive = activeMenu === menu.id;

                  return (
                    <button
                      key={menu.id}
                      type="button"
                      onClick={() => onChangeMenu(menu.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full rounded-md border px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? 'border-border/70 bg-accent text-foreground shadow-2xs'
                          : 'border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                      }`}
                    >
                      <span className="block text-sm font-medium">{menu.title}</span>

                      <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{menu.description}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </CardContent>
    </Card>
  );
}

export { OPTION_MENU_IDS, OptionSidebar };
