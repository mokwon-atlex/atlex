'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  disconnectGitHub,
  fetchGitHubConfig,
  fetchGitHubRepositories,
  fetchGitHubSyncLogs,
  retryGitHubSync,
  updateGitHubConfig,
} from '@/lib/api/github';

/** 현재 사용자의 GitHub 연동 설정을 조회한다. */
export function useGitHubConfig(options = {}) {
  return useQuery({
    queryKey: ['github', 'config'],
    queryFn: fetchGitHubConfig,
    ...options,
  });
}

/** 연동된 GitHub 저장소 목록을 조회한다. */
export function useGitHubRepositories(options = {}) {
  return useQuery({
    queryKey: ['github', 'repositories'],
    queryFn: fetchGitHubRepositories,
    ...options,
  });
}

/** 최근 GitHub 동기화 이력을 조회한다. */
export function useGitHubSyncLogs(options = {}) {
  return useQuery({
    queryKey: ['github', 'logs'],
    queryFn: fetchGitHubSyncLogs,
    ...options,
  });
}

/** GitHub 동기화 설정을 수정한다. */
export function useUpdateGitHubConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateGitHubConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['github', 'config'] });
    },
  });
}

/** GitHub 연동을 해제한다. */
export function useDisconnectGitHub() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: disconnectGitHub,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['github'] });
    },
  });
}

/** 실패한 GitHub 동기화를 재시도한다. */
export function useRetryGitHubSync() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: retryGitHubSync,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['github', 'logs'] });
    },
  });
}
