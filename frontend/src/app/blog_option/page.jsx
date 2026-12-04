import { redirect } from 'next/navigation';

/**
 * 구 블로그 옵션(`/blog_option`) 진입 경로.
 * 통합 설정(`/option`)으로 이동시키며 GitHub OAuth 콜백 쿼리(`code`, `state`)를 그대로 보존한다.
 */
export default async function BlogOptionRedirectPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const nextParams = new URLSearchParams();

  for (const [key, value] of Object.entries(resolvedSearchParams ?? {})) {
    if (Array.isArray(value)) {
      value.forEach((entry) => nextParams.append(key, entry));
    } else if (value !== undefined) {
      nextParams.set(key, value);
    }
  }

  const isOAuthCallback = nextParams.has('code') || nextParams.has('state');
  if (!nextParams.has('tab')) {
    nextParams.set('tab', isOAuthCallback ? 'github' : 'blog');
  }

  redirect(`/option?${nextParams.toString()}`);
}
