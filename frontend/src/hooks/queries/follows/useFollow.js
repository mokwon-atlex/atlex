'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchFollowers, fetchFollowing, followUser, unfollowUser } from '@/lib/api/follows';

/** 대상 사용자의 팔로워 목록을 조회한다. */
export function useFollowers(userId, options = {}) {
  return useQuery({
    queryKey: ['follows', 'followers', userId],
    queryFn: () => fetchFollowers(userId),
    enabled: Boolean(userId) && (options.enabled ?? true),
    ...options,
  });
}

/** 대상 사용자가 팔로우 중인 목록을 조회한다. */
export function useFollowing(userId, options = {}) {
  return useQuery({
    queryKey: ['follows', 'following', userId],
    queryFn: () => fetchFollowing(userId),
    enabled: Boolean(userId) && (options.enabled ?? true),
    ...options,
  });
}

/** 대상 사용자 팔로우 등록 훅. */
export function useFollowUser(userId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => followUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follows', 'followers', userId] });
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
  });
}

/** 대상 사용자 팔로우 해제 훅. */
export function useUnfollowUser(userId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unfollowUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follows', 'followers', userId] });
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
  });
}
