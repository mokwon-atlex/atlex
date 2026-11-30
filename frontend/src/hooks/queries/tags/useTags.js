'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchAllTags, fetchUserTags } from '@/lib/api/tags';

/** 플랫폼 전체 공개 태그 목록을 조회한다. */
export function useAllTags({ sort = 'trending', keyword = '', page = 0, size = 12 } = {}, options = {}) {
  return useQuery({
    queryKey: ['tags', 'all', { sort, keyword, page, size }],
    queryFn: () => fetchAllTags({ sort, keyword, page, size }),
    ...options,
  });
}

/** 특정 사용자의 태그 목록을 조회한다. */
export function useUserTags(userId, { limit = 50, cursor } = {}, options = {}) {
  return useQuery({
    queryKey: ['tags', 'user', userId, { limit, cursor }],
    queryFn: () => fetchUserTags(userId, { limit, cursor }),
    enabled: Boolean(userId) && (options.enabled ?? true),
    ...options,
  });
}
