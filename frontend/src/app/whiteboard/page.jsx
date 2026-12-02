import Header from '@/components/common/layout/Header';
import { WhiteboardPage } from '@/components/domain/whiteboard/feature/WhiteboardPage';

export const metadata = {
  title: '화이트보드 · 마인드맵',
  description: '마인드맵과 브레인스토밍을 그릴 수 있는 화이트보드 공간입니다.',
};

/**
 * 화이트보드 페이지(`/whiteboard`).
 */
export default function Page() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Header />
      <WhiteboardPage />
    </main>
  );
}
