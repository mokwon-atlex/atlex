import { fetchPosts } from '@/lib/api/posts';
import { getSiteUrl } from '@/lib/seo/site-url';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes = [
    { url: siteUrl, lastModified: now, changeFrequency: 'hourly', priority: 1.0 },
    { url: `${siteUrl}/graph`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteUrl}/tag_list`, lastModified: now, changeFrequency: 'daily', priority: 0.7 },
    { url: `${siteUrl}/whiteboard`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${siteUrl}/policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ];

  try {
    const data = await fetchPosts({ page: 0, size: 100, type: 'latest' });
    const posts = Array.isArray(data?.content) ? data.content : [];

    const authorMap = new Map();
    const postRoutes = [];

    for (const post of posts) {
      if (!post?.authorUserId || post?.id == null) continue;
      const lastModified = post.updatedAt || post.createdAt ? new Date(post.updatedAt || post.createdAt) : now;
      const safeDate = Number.isNaN(lastModified.getTime()) ? now : lastModified;

      postRoutes.push({
        url: `${siteUrl}/@${encodeURIComponent(post.authorUserId)}/${post.id}`,
        lastModified: safeDate,
        changeFrequency: 'weekly',
        priority: 0.8,
      });

      const prevAuthorDate = authorMap.get(post.authorUserId);
      if (!prevAuthorDate || safeDate > prevAuthorDate) {
        authorMap.set(post.authorUserId, safeDate);
      }
    }

    const authorRoutes = Array.from(authorMap.entries()).map(([authorUserId, lastModified]) => ({
      url: `${siteUrl}/@${encodeURIComponent(authorUserId)}`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.7,
    }));

    return [...staticRoutes, ...authorRoutes, ...postRoutes];
  } catch {
    return staticRoutes;
  }
}
