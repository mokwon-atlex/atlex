import { fetchPosts } from '@/lib/api/posts';
import { fetchProfileByUserId } from '@/lib/api/profiles';
import { getRichTextPreviewText } from '@/lib/post-editor/rich-text-html';
import { getSiteUrl } from '@/lib/seo/site-url';
import { stripHandle } from '@/lib/url/handle';

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function toRfc822Date(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toUTCString() : date.toUTCString();
}

/**
 * 사용자 블로그별 RSS 2.0 피드(`/@username/rss.xml` → `/u/[username]/rss.xml`).
 */
export async function GET(_request, { params }) {
  const { username } = await params;
  const userId = stripHandle(username);
  const siteUrl = getSiteUrl();

  try {
    const [profile, postsData] = await Promise.all([
      fetchProfileByUserId(userId),
      fetchPosts({ userId, page: 0, size: 30, type: 'latest' }),
    ]);

    const displayName = profile?.name || userId;
    const blogUrl = `${siteUrl}/@${encodeURIComponent(userId)}`;
    const feedUrl = `${blogUrl}/rss.xml`;
    const channelDescription = profile?.info?.trim() || `${displayName}님의 기술 블로그입니다.`;
    const posts = Array.isArray(postsData?.content) ? postsData.content : [];

    const itemsXml = posts
      .map((post) => {
        const postUrl = `${blogUrl}/${post.id}`;
        const rawSummary = post.description?.trim() || getRichTextPreviewText(post.content);
        const summary = rawSummary.length > 240 ? `${rawSummary.slice(0, 239).trimEnd()}…` : rawSummary;
        const pubDate = toRfc822Date(post.createdAt || post.updatedAt);

        return `    <item>
      <title>${escapeXml(post.title || '제목 없음')}</title>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <description>${escapeXml(summary)}</description>
      <pubDate>${escapeXml(pubDate)}</pubDate>
    </item>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${displayName} (@${userId}) | Atlex`)}</title>
    <link>${escapeXml(blogUrl)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(channelDescription)}</description>
    <language>ko</language>
    <lastBuildDate>${escapeXml(toRfc822Date())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    if (error?.code === 'USER_NOT_FOUND' || error?.status === 404) {
      return new Response('User not found', { status: 404 });
    }
    return new Response('Failed to generate RSS feed', { status: 500 });
  }
}
