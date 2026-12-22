import { fetchPostGraphByPostId } from '@/lib/api/graph';
import { fetchPostById, fetchPosts } from '@/lib/api/posts';
import { toBlogDetail } from '@/lib/mappers/post';

function resolveAdjacentPosts(posts, currentPostId) {
  if (!Array.isArray(posts) || posts.length < 2) {
    return { prevPost: null, nextPost: null };
  }

  const index = posts.findIndex((item) => String(item.id) === String(currentPostId));
  if (index === -1) {
    return { prevPost: null, nextPost: null };
  }

  // 최신순 목록 기준: index - 1 이 더 최근 글(다음 글), index + 1 이 이전 글
  const newer = index > 0 ? posts[index - 1] : null;
  const older = index < posts.length - 1 ? posts[index + 1] : null;

  return {
    prevPost: older ? { id: older.id, title: older.title } : null,
    nextPost: newer ? { id: newer.id, title: newer.title } : null,
  };
}

export async function loadBlogDetailData(postId, authorUserId) {
  const [apiPost, relatedGraph, authorPostsData] = await Promise.all([
    fetchPostById(postId),
    fetchPostGraphByPostId(postId, { limit: 6 }).catch(() => null),
    fetchPosts({ userId: authorUserId, page: 0, size: 50, type: 'latest' }).catch(() => null),
  ]);
  // 작성자 소유 검증. 일치하지 않으면 null을 반환해 404 페이지로 유도한다.
  if (apiPost.authorUserId !== authorUserId) return null;

  const { prevPost, nextPost } = resolveAdjacentPosts(authorPostsData?.content, apiPost.id);

  return {
    ...toBlogDetail(apiPost),
    relatedGraph,
    prevPost,
    nextPost,
  };
}
