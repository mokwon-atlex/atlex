/**
 * SEO 메타데이터(`metadataBase`, `robots.txt`, `sitemap.xml`, RSS)에서 공통으로 사용하는 서비스 기준 URL을 반환한다.
 *
 * 우선순위:
 * 1. `NEXT_PUBLIC_SITE_URL` (커스텀 도메인 명시 시)
 * 2. `VERCEL_PROJECT_PRODUCTION_URL` (Vercel 프로덕션 도메인)
 * 3. `VERCEL_URL` (Vercel 프리뷰 도메인)
 * 4. `http://localhost:3000` (로컬 기본값)
 */
export function getSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, '');
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    return `https://${vercelPreview.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }

  return 'http://localhost:3000';
}

export function getMetadataBase() {
  try {
    return new URL(getSiteUrl());
  } catch {
    return new URL('http://localhost:3000');
  }
}
