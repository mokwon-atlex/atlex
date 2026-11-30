'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchProfileByUserId, updateProfile } from '@/lib/api/profiles';

/**
 * 사용자 공개 프로필 조회 훅.
 *
 * @param {string} userId - 조회할 사용자 ID
 * @param {object} [options] - React Query 옵션
 */
export function useProfile(userId, options = {}) {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => fetchProfileByUserId(userId),
    enabled: Boolean(userId) && (options.enabled ?? true),
    ...options,
  });
}

/**
 * 사용자 프로필 수정 훅.
 *
 * @param {string} userId - 수정 대상 사용자 ID
 */
export function useUpdateProfile(userId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => updateProfile(userId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
  });
}
