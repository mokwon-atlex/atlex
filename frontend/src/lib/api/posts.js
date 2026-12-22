// 게시글 엔드포인트를 직접 호출하는 API 레이어.
// 응답 데이터는 가공하지 않고 그대로 반환하고, 매핑/캐싱 정책은 상위 query/hook 에서 처리한다.
// 백엔드 스펙이 바뀌면 이 파일의 경로, 메서드, 쿼리 파라미터만 맞춰 주면 된다.

import { apiClient } from '@/lib/api/client';

// 게시글 목록 조회.
// page, size 로 페이지네이션하고 userId(또는 authorUserId), type 이 있으면 해당 조건으로 필터링한다.
// 응답 예시: { content: ApiPost[], totalElements, totalPages, ... }
export function fetchPosts({ authorUserId, userId, page = 0, size = 10, type, tag, keyword } = {}) {
  const targetUserId = userId ?? authorUserId;
  const trimmedKeyword = typeof keyword === 'string' ? keyword.trim() : '';
  return apiClient.get('/posts', {
    params: {
      page,
      size,
      ...(targetUserId && { userId: targetUserId }),
      ...(type && { type }),
      ...(tag && { tag }),
      ...(trimmedKeyword && { keyword: trimmedKeyword }),
    },
  });
}

// GET /posts?userId={userId}&categoryId={categoryId}&tag={tag}&page={page}&size={size} — 특정 유저 게시글 목록 조회.
// Authorization 헤더는 필요 시 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
// payload: { userId?, categoryId?, type?, tag?, page?, size? }
// tag 는 단일 태그 이름이며, 전체 태그 조회는 값을 넘기지 않는다.
export function fetchUserBlogPosts({ userId, categoryId, type, tag, page = 0, size = 10 } = {}) {
  return apiClient.get('/posts', {
    params: {
      page,
      size,
      ...(userId && { userId }),
      ...(categoryId !== undefined && { categoryId }),
      ...(type && { type }),
      ...(tag !== undefined && { tag }),
    },
  });
}

// GET /posts/{postId} — 게시글 단건 조회. 없으면 envelope code 가 POST_NOT_FOUND 인 에러로 throw.
export function fetchPostById(postId) {
  return apiClient.get(`/posts/${postId}`);
}

// POST /posts — 게시글 작성.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
// payload: { categoryId?, title, description?, content, tags?, isPublic? }
export function createPost({ categoryId, title, description, content, thumbnailUrl, tags, isPublic } = {}) {
  return apiClient.post('/posts', {
    ...(categoryId != null && { categoryId }),
    title,
    description,
    content,
    ...(thumbnailUrl !== undefined && { thumbnailUrl }),
    ...(tags !== undefined && { tags }),
    ...(isPublic !== undefined && { isPublic }),
  });
}

// PATCH /posts/{postId} — 게시글 수정.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
// payload: { categoryId?, title?, description?, content?, thumbnailUrl?, tags?, isPublic? }
// categoryId: undefined 면 기존 카테고리 유지, null 이면 카테고리 해제.
export function updatePost(postId, { categoryId, title, description, content, thumbnailUrl, tags, isPublic } = {}) {
  return apiClient.patch(`/posts/${postId}`, {
    ...(categoryId !== undefined && { categoryId }),
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(content !== undefined && { content }),
    ...(thumbnailUrl !== undefined && { thumbnailUrl }),
    ...(tags !== undefined && { tags }),
    ...(isPublic !== undefined && { isPublic }),
  });
}

// GET /posts/favorites — 로그인한 사용자의 즐겨찾기 목록 조회.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
export function fetchFavoritePosts({ page = 0, size = 10 } = {}) {
  return apiClient.get('/posts/favorites', {
    params: {
      page,
      size,
    },
  });
}

// POST /posts/{postId}/favorites — 게시글 즐겨찾기 등록.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
export function addPostFavorite(postId) {
  return apiClient.post(`/posts/${postId}/favorites`);
}

// DELETE /posts/{postId}/favorites — 게시글 즐겨찾기 해제.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
export function removePostFavorite(postId) {
  return apiClient.delete(`/posts/${postId}/favorites`);
}

// POST /posts/{postId}/likes — 게시글 좋아요 등록.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
export function addPostLike(postId) {
  return apiClient.post(`/posts/${postId}/likes`);
}

// DELETE /posts/{postId}/likes — 게시글 좋아요 해제.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
export function removePostLike(postId) {
  return apiClient.delete(`/posts/${postId}/likes`);
}

// DELETE /posts/{postId} — 게시글 삭제.
// Authorization 헤더는 client.js 의 request interceptor 가 store 에서 토큰을 읽어 자동 첨부한다.
export function deletePost(postId) {
  return apiClient.delete(`/posts/${postId}`);
}

// GET /posts/{postId}/export/markdown — 게시글 YAML Frontmatter 포함 마크다운 데이터 조회
export function fetchPostMarkdown(postId) {
  return apiClient.get(`/posts/${postId}/export/markdown`);
}

// GET /posts/me/stats — 로그인 사용자의 블로그 통계 대시보드 지표 조회.
export function fetchMyBlogStats() {
  return apiClient.get('/posts/me/stats');
}

// 브라우저에서 게시글을 .md 파일로 즉시 다운로드 실행
export async function downloadPostMarkdown(postId, fallbackFilename = 'post.md') {
  const data = await fetchPostMarkdown(postId);
  if (typeof window === 'undefined') return data;
  const blob = new Blob([data.content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = data.filename || fallbackFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return data;
}
