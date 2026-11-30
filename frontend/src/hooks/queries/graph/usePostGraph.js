'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchPostGraph, fetchPostGraphByPostId } from '@/lib/api/graph';

/**
 * 게시글 관계 그래프 데이터 조회 훅.
 *
 * @param {object} params
 * @param {number} [params.categoryId] - 카테고리 필터 ID
 * @param {number} [params.minScore] - 최소 연결 점수
 * @param {number} [params.postId] - 중심 게시글 ID
 * @param {string|null} [params.userId] - 대상 사용자 ID
 * @param {Function} [params.loadGraph] - 테스트/스토리북용 커스텀 로더
 * @param {object} [options] - React Query 옵션
 */
export function usePostGraph({ categoryId, minScore, postId, userId, loadGraph } = {}, options = {}) {
  return useQuery({
    queryKey: ['post-graph', { categoryId, minScore, postId, userId }],
    queryFn: () => {
      const query = { categoryId, minScore, postId, userId };
      if (loadGraph) return loadGraph(query);
      return postId != null
        ? fetchPostGraphByPostId(postId, { minScore })
        : fetchPostGraph({ categoryId, minScore, userId });
    },
    ...options,
  });
}
