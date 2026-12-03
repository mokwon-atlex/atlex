import BlogMainSection from '@/components/domain/blog-main/feature/BlogMainSection';
import Header from '@/components/common/layout/Header';
import { blogMainFilters } from '@/data/blog-main/blog-main-posts';
import { loadGraphOverview, loadMainPosts, loadTagsByFilter } from '@/lib/queries/blog-main';
import { loadDevTrends } from '@/lib/queries/dev-trends';

export const metadata = {
  title: {
    absolute: 'Atlex — 지식 그래프로 연결되는 개발자 블로그',
  },
  description: '트렌딩 기술 글, 지식 그래프, 화이트보드를 한곳에서 탐색하세요.',
};

export default async function MainPage({ searchParams }) {
  // Next.js App Router 환경에서 searchParams 값을 안전하게 읽기 위해 await 처리합니다.
  const resolvedSearchParams = await searchParams;

  // URL query parameter 에서 현재 보기 필터를 읽습니다.
  const filterId = resolvedSearchParams?.filter ?? blogMainFilters[0].id;

  const activeFilter = blogMainFilters.find((filter) => filter.id === filterId) ?? blogMainFilters[0];

  const [{ posts, totalPages }, filterTags, graphStats, devTrends] = await Promise.all([
    loadMainPosts({
      filterId: activeFilter.id,
      size: 16,
    }),
    loadTagsByFilter(activeFilter.id, 12),
    loadGraphOverview(),
    loadDevTrends(4),
  ]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Header />

      <div className="mx-auto w-full max-w-content-wide px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        <BlogMainSection
          filters={blogMainFilters}
          activeFilterId={activeFilter.id}
          initialPosts={posts}
          totalPages={totalPages}
          filterTags={filterTags}
          graphStats={graphStats}
          devTrends={devTrends}
        />
      </div>
    </main>
  );
}
