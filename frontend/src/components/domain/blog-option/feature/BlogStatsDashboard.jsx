'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Eye,
  FileText,
  FolderOpen,
  Heart,
  Lock,
  MessageSquare,
  PenLine,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/common/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/ui/card';
import { fetchMyBlogStats } from '@/lib/api/posts';
import { postDetailHref } from '@/lib/url/handle';
import { cn } from '@/lib/utils';

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString('ko-KR');
}

function formatShortMonth(yearMonth) {
  if (typeof yearMonth !== 'string') {
    return '';
  }
  const parts = yearMonth.split('-');
  if (parts.length !== 2) {
    return yearMonth;
  }
  const monthNumber = Number(parts[1]);
  return Number.isNaN(monthNumber) ? yearMonth : `${monthNumber}월`;
}

function formatDate(isoDate) {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function StatsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-lg border border-border/80 bg-muted/40" />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-lg border border-border/80 bg-muted/40" />
      <div className="h-64 animate-pulse rounded-lg border border-border/80 bg-muted/40" />
    </div>
  );
}

/**
 * 통합 설정(`/option?tab=stats`)에서 작성자 본인의 블로그 통계를 시각화하는 대시보드.
 */
export function BlogStatsDashboard() {
  const [chartMetric, setChartMetric] = useState('posts');

  const statsQuery = useQuery({
    queryKey: ['my-blog-stats'],
    queryFn: fetchMyBlogStats,
    staleTime: 60 * 1000,
  });

  if (statsQuery.isLoading) {
    return <StatsSkeleton />;
  }

  if (statsQuery.isError) {
    const errorMessage = statsQuery.error?.message || '블로그 통계를 불러오지 못했습니다.';
    return (
      <Card className="rounded-lg border-border/80">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-sm font-medium text-destructive">{errorMessage}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => statsQuery.refetch()}>
            통계 다시 불러오기
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = statsQuery.data ?? {};
  const summary = data.summary ?? {};
  const topPosts = Array.isArray(data.topPosts) ? data.topPosts : [];
  const categoryStats = Array.isArray(data.categoryStats) ? data.categoryStats : [];
  const monthlyPosts = Array.isArray(data.monthlyPosts) ? data.monthlyPosts : [];

  const totalPosts = Number(summary.totalPosts ?? 0);
  const publicPosts = Number(summary.publicPosts ?? 0);
  const privatePosts = Number(summary.privatePosts ?? 0);
  const totalHits = Number(summary.totalHits ?? 0);
  const totalLikes = Number(summary.totalLikes ?? 0);
  const totalComments = Number(summary.totalComments ?? 0);
  const followerCount = Number(summary.followerCount ?? 0);
  const followingCount = Number(summary.followingCount ?? 0);
  const avgHits = totalPosts > 0 ? Math.round(totalHits / totalPosts) : 0;

  const kpiCards = [
    {
      id: 'hits',
      label: '누적 조회수',
      value: formatNumber(totalHits),
      subtext: totalPosts > 0 ? `글당 평균 ${formatNumber(avgHits)}` : '조회 기록 없음',
      icon: Eye,
    },
    {
      id: 'posts',
      label: '작성 게시글',
      value: formatNumber(totalPosts),
      subtext: `공개 ${formatNumber(publicPosts)} · 비공개 ${formatNumber(privatePosts)}`,
      icon: FileText,
    },
    {
      id: 'engagement',
      label: '반응 (좋아요·댓글)',
      value: formatNumber(totalLikes + totalComments),
      subtext: `좋아요 ${formatNumber(totalLikes)} · 댓글 ${formatNumber(totalComments)}`,
      icon: Heart,
    },
    {
      id: 'followers',
      label: '팔로워',
      value: formatNumber(followerCount),
      subtext: `팔로잉 ${formatNumber(followingCount)}`,
      icon: Users,
    },
  ];

  const chartValues = monthlyPosts.map((item) =>
    chartMetric === 'posts' ? Number(item.postCount ?? 0) : Number(item.totalHits ?? 0),
  );
  const maxChartValue = Math.max(...chartValues, 1);
  const refreshIconClass = statsQuery.isFetching ? 'size-3.5 animate-spin' : 'size-3.5';
  const postsTabClass =
    chartMetric === 'posts'
      ? 'bg-background text-foreground shadow-2xs'
      : 'text-muted-foreground hover:text-foreground';
  const hitsTabClass =
    chartMetric === 'hits'
      ? 'bg-background text-foreground shadow-2xs'
      : 'text-muted-foreground hover:text-foreground';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">블로그 통계</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            조회수, 인기 게시글, 카테고리 분포와 최근 6개월 발행 추이를 확인합니다.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => statsQuery.refetch()}
            disabled={statsQuery.isFetching}
          >
            <RefreshCw className={refreshIconClass} />
            <span>새로고침</span>
          </Button>
          <Link href="/write" className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5')}>
            <PenLine className="size-3.5" />
            <span>새 글 쓰기</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.id} size="sm" className="rounded-lg border-border/80">
              <CardContent className="space-y-2 py-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium">{card.label}</span>
                  <Icon className="size-4 text-primary/80" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-foreground">{card.value}</p>
                <p className="truncate text-[11px] text-muted-foreground">{card.subtext}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="rounded-lg border-border/80">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="size-4 text-primary" />
              <span>최근 6개월 추이</span>
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              월별 발행한 게시글 수와 해당 월 글의 누적 조회수를 비교합니다.
            </CardDescription>
          </div>
          <div className="inline-flex rounded-md border border-border bg-muted/50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartMetric('posts')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${postsTabClass}`}
            >
              게시글 수
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('hits')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${hitsTabClass}`}
            >
              조회수
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid h-44 grid-cols-6 items-end gap-3 pt-4">
            {monthlyPosts.map((item) => {
              const value = chartMetric === 'posts' ? Number(item.postCount ?? 0) : Number(item.totalHits ?? 0);
              const heightPercent = value > 0 ? Math.max(Math.round((value / maxChartValue) * 100), 10) : 4;
              const barColorClass = value > 0 ? 'bg-primary/85 hover:bg-primary' : 'bg-muted';

              return (
                <div key={item.yearMonth} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] font-semibold text-foreground">{formatNumber(value)}</span>
                  <div className="flex h-28 w-full max-w-[44px] items-end rounded-md bg-muted/40 p-1">
                    <div
                      className={`w-full rounded-sm transition-all duration-300 ${barColorClass}`}
                      style={{ height: `${heightPercent}%` }}
                      title={`${item.yearMonth}: ${formatNumber(value)}`}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">{formatShortMonth(item.yearMonth)}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-lg border-border/80">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="size-4 text-primary" />
              <span>인기 게시글 TOP 5</span>
            </CardTitle>
            <CardDescription className="text-xs">조회수 기준으로 가장 많이 읽힌 글입니다.</CardDescription>
          </CardHeader>
          <CardContent>
            {topPosts.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-xs text-muted-foreground">아직 작성된 게시글이 없습니다.</p>
                <Link href="/write" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                  첫 게시글 작성하기
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {topPosts.map((post, index) => {
                  const href = post.authorUserId ? postDetailHref(post.authorUserId, post.id) : '#';
                  const rankClass =
                    index === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground';

                  return (
                    <Link
                      key={post.id}
                      href={href}
                      className="flex items-start gap-3 py-3 transition-colors first:pt-1 last:pb-1 hover:text-primary"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                          rankClass,
                        )}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-foreground">{post.title}</p>
                          {post.isPublic === false ? (
                            <Lock className="size-3 shrink-0 text-muted-foreground" aria-label="비공개" />
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          {post.categoryName ? (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                              {post.categoryName}
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <Eye className="size-3" />
                            {formatNumber(post.hits)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="size-3" />
                            {formatNumber(post.likes)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="size-3" />
                            {formatNumber(post.commentCount)}
                          </span>
                          {post.createdAt ? <span>{formatDate(post.createdAt)}</span> : null}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-lg border-border/80">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FolderOpen className="size-4 text-primary" />
              <span>카테고리별 분포</span>
            </CardTitle>
            <CardDescription className="text-xs">카테고리별 게시글 수와 누적 조회수 비중입니다.</CardDescription>
          </CardHeader>
          <CardContent>
            {categoryStats.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">집계할 카테고리 데이터가 없습니다.</div>
            ) : (
              <div className="space-y-3.5 pt-1">
                {categoryStats.map((category) => {
                  const postCount = Number(category.postCount ?? 0);
                  const ratio = totalPosts > 0 ? Math.round((postCount / totalPosts) * 100) : 0;
                  const barWidth = Math.max(ratio, 4);

                  return (
                    <div key={category.categoryId ?? 'uncategorized'} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-foreground">{category.categoryName}</span>
                        <span className="shrink-0 text-muted-foreground">
                          {formatNumber(postCount)}편 ({ratio}%) · 조회 {formatNumber(category.totalHits)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary/80" style={{ width: `${barWidth}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
