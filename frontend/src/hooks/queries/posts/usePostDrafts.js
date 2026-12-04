'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPostDraft, deletePostDraft, fetchPostDrafts, updatePostDraft } from '@/lib/api/postDrafts';

/** 로그인 사용자의 서버 임시 저장 목록 조회 훅 */
export function usePostDrafts(options = {}) {
  return useQuery({
    queryKey: ['post-drafts'],
    queryFn: fetchPostDrafts,
    ...options,
  });
}

/** 서버 임시 저장 생성 훅 */
export function useCreatePostDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPostDraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-drafts'] });
    },
  });
}

/** 서버 임시 저장 수정 훅 */
export function useUpdatePostDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ draftId, ...payload }) => updatePostDraft(draftId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-drafts'] });
    },
  });
}

/** 서버 임시 저장 삭제 훅 */
export function useDeletePostDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePostDraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-drafts'] });
    },
  });
}
