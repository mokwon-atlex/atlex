import { notFound } from 'next/navigation';
import CategoryBlogHomeContent from '@/components/domain/category/feature/CategoryBlogHomeContent';
import Header from '@/components/common/layout/Header';
import { fetchProfileByUserId } from '@/lib/api/profiles';
import { loadBlogHomeData } from '@/lib/queries/blog-home';
import { stripHandle } from '@/lib/url/handle';

export async function generateMetadata({ params }) {
  const { username } = await params;
  const identifier = stripHandle(username);

  try {
    const profile = await fetchProfileByUserId(identifier);
    const displayName = profile?.name || identifier;
    const title = `${displayName} (@${identifier})`;
    const description = profile?.info?.trim() || `${displayName}님의 기술 블로그입니다.`;

    return {
      title,
      description,
      alternates: {
        types: {
          'application/rss+xml': `/@${encodeURIComponent(identifier)}/rss.xml`,
        },
      },
      openGraph: {
        type: 'profile',
        title: `${title} | Atlex`,
        description,
        ...(profile?.profileImage ? { images: [profile.profileImage] } : {}),
      },
      twitter: {
        card: 'summary',
        title: `${title} | Atlex`,
        description,
        ...(profile?.profileImage ? { images: [profile.profileImage] } : {}),
      },
    };
  } catch {
    return {
      title: `@${identifier}`,
      description: `@${identifier}님의 기술 블로그입니다.`,
    };
  }
}

export default async function BlogHomePage({ params }) {
  // 핸들(@) 검증은 proxy.js 에서 일원화한다(직접 /u/* 접근은 /@* 로 redirect).
  const { username } = await params;
  const identifier = stripHandle(username);

  let data;
  try {
    data = await loadBlogHomeData(identifier);
  } catch (error) {
    if (error?.code === 'USER_NOT_FOUND') {
      notFound();
    }
    console.error('[BlogHomePage] 데이터 로딩 실패:', error);
    throw error;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header blogUserId={identifier} />
      <div className="mx-auto w-full max-w-content-wide px-5 pb-12 pt-7 sm:px-8 lg:px-10">
        <CategoryBlogHomeContent
          categories={data.categories}
          feed={data.feed}
          profile={data.profile}
          tags={data.tags}
        />
      </div>
    </div>
  );
}
