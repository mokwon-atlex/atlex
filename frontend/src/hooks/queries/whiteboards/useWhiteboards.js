'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createWhiteboard,
  deleteWhiteboard,
  fetchWhiteboardById,
  fetchWhiteboards,
  updateWhiteboard,
} from '@/lib/api/whiteboards';

/** 내 화이트보드 목록 조회 훅 */
export function useWhiteboards(options = {}) {
  return useQuery({
    queryKey: ['whiteboards'],
    queryFn: fetchWhiteboards,
    ...options,
  });
}

/** 화이트보드 단건 상세 조회 훅 */
export function useWhiteboard(whiteboardId, options = {}) {
  return useQuery({
    queryKey: ['whiteboards', whiteboardId],
    queryFn: () => fetchWhiteboardById(whiteboardId),
    enabled: Boolean(whiteboardId) && (options.enabled ?? true),
    ...options,
  });
}

/** 화이트보드 생성 훅 */
export function useCreateWhiteboard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createWhiteboard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whiteboards'] });
    },
  });
}

/** 화이트보드 저장 훅 */
export function useUpdateWhiteboard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ whiteboardId, ...payload }) => updateWhiteboard(whiteboardId, payload),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['whiteboards'] });
      queryClient.setQueryData(['whiteboards', variables.whiteboardId], data);
    },
  });
}

/** 화이트보드 삭제 훅 */
export function useDeleteWhiteboard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteWhiteboard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whiteboards'] });
    },
  });
}
