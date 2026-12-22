'use client';

import { useQuery } from '@tanstack/react-query';
import { FileText, Hash, Home, Loader2, Network, PenLine, Search, Settings, Sparkles, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Capsule } from '@/components/common/ui/capsule';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/common/ui/dialog';
import { fetchPosts } from '@/lib/api/posts';
import { fetchAllTags } from '@/lib/api/tags';
import { detectApplePlatform } from '@/lib/post-editor/rich-text-slash-commands';
import { postDetailHref } from '@/lib/url/handle';
import { useAuthStore } from '@/store/authStore';

function HighlightText({ text, query }) {
  const source = String(text ?? '');
  const trimmed = String(query ?? '').trim();
  if (!trimmed) return source;

  const lowerSource = source.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const matchIndex = lowerSource.indexOf(lowerQuery);
  if (matchIndex === -1) return source;

  return (
    <>
      {source.slice(0, matchIndex)}
      <mark className="rounded-xs bg-primary/20 px-0.5 text-foreground">
        {source.slice(matchIndex, matchIndex + trimmed.length)}
      </mark>
      {source.slice(matchIndex + trimmed.length)}
    </>
  );
}

export default function SearchDialog({ onSearch }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const userId = useAuthStore((s) => s.user?.userId);

  const [open, setOpen] = useState(false);
  const [rawQuery, setRawQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isApple, setIsApple] = useState(false);

  useEffect(() => {
    setIsApple(detectApplePlatform());
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(rawQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [rawQuery]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const searchQuery = useQuery({
    queryKey: ['post-search', debouncedQuery],
    queryFn: () => fetchPosts({ keyword: debouncedQuery, page: 0, size: 10 }),
    enabled: open && debouncedQuery.length > 0,
  });

  const tagsQuery = useQuery({
    queryKey: ['quick-search-tags'],
    queryFn: () => fetchAllTags({ sort: 'popular', page: 0, size: 40 }),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  const quickNavItems = useMemo(() => {
    const items = [
      {
        id: 'nav-home',
        label: '홈',
        description: '최신·트렌딩 게시글 탐색',
        href: '/',
        icon: Home,
        keywords: 'home 메인',
      },
      {
        id: 'nav-graph',
        label: '지식 그래프',
        description: '게시글 연결 관계 그래프 탐색',
        href: '/graph',
        icon: Network,
        keywords: 'graph 지식그래프',
      },
      {
        id: 'nav-whiteboard',
        label: '화이트보드',
        description: '마인드맵·브레인스토밍 캔버스',
        href: '/whiteboard',
        icon: Sparkles,
        keywords: 'whiteboard 다이어그램 마인드맵',
      },
      {
        id: 'nav-tags',
        label: '태그 목록',
        description: '인기·트렌딩 태그별 글 보기',
        href: '/tag_list',
        icon: Hash,
        keywords: 'tag 태그',
      },
    ];

    if (isLoggedIn) {
      items.push({
        id: 'nav-write',
        label: '새 글 쓰기',
        description: '에디터에서 새 게시글 작성',
        href: '/write',
        icon: PenLine,
        keywords: 'write 글쓰기 에디터',
      });
      if (userId) {
        items.push({
          id: 'nav-my-blog',
          label: '내 블로그',
          description: `@${userId} 블로그 홈으로 이동`,
          href: `/@${encodeURIComponent(userId)}`,
          icon: FileText,
          keywords: `blog 내블로그 ${userId}`,
        });
      }
      items.push({
        id: 'nav-option',
        label: '설정',
        description: '계정·블로그·GitHub 백업 설정',
        href: '/option',
        icon: Settings,
        keywords: 'option settings 설정 옵션',
      });
    }

    return items;
  }, [isLoggedIn, userId]);

  const trimmedInput = rawQuery.trim().toLowerCase();
  const results = useMemo(
    () => (Array.isArray(searchQuery.data?.content) ? searchQuery.data.content : []),
    [searchQuery.data],
  );

  const matchingTags = useMemo(() => {
    const allTags = Array.isArray(tagsQuery.data?.content) ? tagsQuery.data.content : [];
    if (!trimmedInput) {
      return allTags.slice(0, 6);
    }
    const normalized = trimmedInput.replace(/^#/, '');
    const filtered = allTags.filter((tag) => {
      const name = String(tag?.name ?? '').toLowerCase();
      return name.includes(normalized);
    });
    return filtered.slice(0, 6);
  }, [tagsQuery.data, trimmedInput]);

  const matchingNavItems = useMemo(() => {
    if (!trimmedInput) {
      return quickNavItems;
    }
    return quickNavItems.filter((item) => {
      const target = `${item.label} ${item.description} ${item.keywords}`.toLowerCase();
      return target.includes(trimmedInput);
    });
  }, [quickNavItems, trimmedInput]);

  const selectableItems = useMemo(() => {
    const list = [];
    if (debouncedQuery) {
      results.forEach((post) => {
        if (post?.authorUserId && post?.id != null) {
          list.push({
            key: `post-${post.id}`,
            href: postDetailHref(post.authorUserId, post.id),
          });
        }
      });
    }
    matchingTags.forEach((tag) => {
      if (tag?.name) {
        list.push({
          key: `tag-${tag.name}`,
          href: `/tags/${encodeURIComponent(tag.name)}`,
        });
      }
    });
    matchingNavItems.forEach((item) => {
      list.push({
        key: item.id,
        href: item.href,
      });
    });
    return list;
  }, [debouncedQuery, results, matchingTags, matchingNavItems]);

  const indexByKey = useMemo(() => new Map(selectableItems.map((item, idx) => [item.key, idx])), [selectableItems]);

  const clampedActiveIndex = selectableItems.length > 0 ? Math.min(activeIndex, selectableItems.length - 1) : -1;

  const shortcutLabel = isApple ? '⌘K' : 'Ctrl K';

  const handleOpen = () => {
    setOpen(true);
    onSearch?.();
  };

  const handleNavigate = (href) => {
    if (!href) return;
    setOpen(false);
    router.push(href);
  };

  const handleInputKeyDown = (event) => {
    if (selectableItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % selectableItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + selectableItems.length) % selectableItems.length);
    } else if (event.key === 'Enter' && clampedActiveIndex >= 0) {
      event.preventDefault();
      handleNavigate(selectableItems[clampedActiveIndex]?.href);
    }
  };

  return (
    <>
      <Capsule
        variant="outline"
        size="lg"
        role="button"
        tabIndex={0}
        aria-label="검색"
        className="h-10 cursor-pointer gap-2 px-3 text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground sm:px-3.5"
        onClick={handleOpen}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleOpen();
          }
        }}
      >
        <Search className="size-4" strokeWidth={2.5} />
        <span className="hidden text-sm font-bold sm:inline">검색</span>
        <kbd className="hidden rounded border border-border/80 bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground md:inline">
          {shortcutLabel}
        </kbd>
      </Capsule>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg" className="gap-0 overflow-hidden p-0" showCloseButton={false}>
          <DialogHeader className="sr-only">
            <DialogTitle>게시글 및 메뉴 빠른 검색</DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={rawQuery}
              onChange={(event) => {
                setRawQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={`게시글, 태그, 메뉴 빠른 검색 (${shortcutLabel})`}
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {rawQuery ? (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => {
                  setRawQuery('');
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {debouncedQuery ? (
              <div className="border-b border-border/70">
                <p className="px-4 pt-3 pb-1.5 text-[11px] font-semibold text-muted-foreground">게시글</p>
                {searchQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8 text-muted-foreground">
                    <Loader2 className="size-5 animate-spin" />
                  </div>
                ) : searchQuery.isError ? (
                  <div className="px-4 py-6 text-center text-sm text-destructive">
                    검색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.
                  </div>
                ) : results.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                    &lsquo;{debouncedQuery}&rsquo;에 해당하는 게시글이 없습니다.
                  </div>
                ) : (
                  <div className="divide-y divide-border/60">
                    {results.map((post) => {
                      if (!post?.authorUserId || post?.id == null) return null;
                      const currentIndex = indexByKey.get(`post-${post.id}`) ?? -1;
                      const isSelected = currentIndex === clampedActiveIndex;
                      const href = postDetailHref(post.authorUserId, post.id);
                      const visibleTags = Array.isArray(post.tags) ? post.tags.slice(0, 3) : [];

                      return (
                        <button
                          key={post.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(currentIndex)}
                          onClick={() => handleNavigate(href)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                            isSelected ? 'bg-accent/80' : 'hover:bg-muted/50'
                          }`}
                        >
                          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-foreground">
                                <HighlightText text={post.title} query={debouncedQuery} />
                              </p>
                              {post.categoryName ? (
                                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                  {post.categoryName}
                                </span>
                              ) : null}
                            </div>
                            {post.description ? (
                              <p className="line-clamp-1 text-xs text-muted-foreground">{post.description}</p>
                            ) : null}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                              <span>{post.authorName || post.authorUserId}</span>
                              {visibleTags.length > 0 ? (
                                <span className="truncate text-primary/80">
                                  {visibleTags.map((tag) => `#${tag}`).join(' ')}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {matchingTags.length > 0 ? (
              <div className="border-b border-border/70 px-4 py-3">
                <p className="mb-2 text-[11px] font-semibold text-muted-foreground">
                  {debouncedQuery ? '일치하는 태그' : '인기 태그'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {matchingTags.map((tag) => {
                    if (!tag?.name) return null;
                    const currentIndex = indexByKey.get(`tag-${tag.name}`) ?? -1;
                    const isSelected = currentIndex === clampedActiveIndex;
                    const href = `/tags/${encodeURIComponent(tag.name)}`;

                    return (
                      <button
                        key={tag.name}
                        type="button"
                        onMouseEnter={() => setActiveIndex(currentIndex)}
                        onClick={() => handleNavigate(href)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          isSelected
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-muted/40 text-foreground hover:bg-accent'
                        }`}
                      >
                        <Hash className="size-3 text-muted-foreground" />
                        <span>{tag.name}</span>
                        {tag.postCount != null ? (
                          <span className="text-[10px] text-muted-foreground">{tag.postCount}</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {matchingNavItems.length > 0 ? (
              <div className="py-2">
                <p className="px-4 pt-1 pb-1.5 text-[11px] font-semibold text-muted-foreground">빠른 이동</p>
                {matchingNavItems.map((item) => {
                  const Icon = item.icon;
                  const currentIndex = indexByKey.get(item.id) ?? -1;
                  const isSelected = currentIndex === clampedActiveIndex;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(currentIndex)}
                      onClick={() => handleNavigate(item.href)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        isSelected ? 'bg-accent/80' : 'hover:bg-muted/50'
                      }`}
                    >
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <Icon className="size-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{item.label}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{item.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between border-t border-border/80 bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ 이동 · Enter 열기 · Esc 닫기</span>
            <span>{shortcutLabel}</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
