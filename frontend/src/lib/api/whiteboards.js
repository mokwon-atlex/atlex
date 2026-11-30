import { apiClient } from '@/lib/api/client';

/** 내 화이트보드 목록 조회 (최근 수정순) */
export function fetchWhiteboards() {
  return apiClient.get('/whiteboards');
}

/** 화이트보드 상세 조회 */
export function fetchWhiteboardById(whiteboardId) {
  return apiClient.get(`/whiteboards/${whiteboardId}`);
}

/** 새 화이트보드 생성 */
export function createWhiteboard({ title, nodesJson, edgesJson }) {
  return apiClient.post('/whiteboards', { title, nodesJson, edgesJson });
}

/** 화이트보드 저장 */
export function updateWhiteboard(whiteboardId, { title, nodesJson, edgesJson }) {
  return apiClient.put(`/whiteboards/${whiteboardId}`, { title, nodesJson, edgesJson });
}

/** 화이트보드 삭제 */
export function deleteWhiteboard(whiteboardId) {
  return apiClient.delete(`/whiteboards/${whiteboardId}`);
}
