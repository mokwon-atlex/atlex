'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchAdminUsers } from '@/lib/api/users';

/**
 * 관리자 전체 회원 목록 조회 훅.
 *
 * @param {object} [options] - React Query 옵션(enabled 등)
 */
export function useAdminUsers(options = {}) {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: fetchAdminUsers,
    ...options,
  });
}
