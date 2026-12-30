package com.example.atlex.domain.post.service;

import com.example.atlex.domain.comment.repository.CommentRepository;
import com.example.atlex.domain.follow.repository.FollowRepository;
import com.example.atlex.domain.post.dto.response.PostStatsResponse;
import com.example.atlex.domain.post.repository.PostRepository;
import com.example.atlex.domain.post.repository.projection.PostStatsRowProjection;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 작성자 본인의 블로그 통계 대시보드 지표를 집계하는 서비스.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostStatsService {

    private static final int TOP_POSTS_LIMIT = 5;
    private static final int MONTHLY_WINDOW = 6;
    private static final String UNCATEGORIZED_LABEL = "미분류";
    private static final DateTimeFormatter YEAR_MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final FollowRepository followRepository;

    /**
     * 로그인 사용자의 블로그 요약 통계, 인기 게시글 TOP 5, 카테고리별 분포, 최근 6개월 월별 추이를 집계한다.
     *
     * @param userId 로그인 사용자 DB ID
     * @return 블로그 통계 대시보드 응답
     */
    public PostStatsResponse getMyBlogStats(Long userId) {
        List<PostStatsRowProjection> rows = postRepository.findStatsRowsByUserId(userId);
        long followerCount = followRepository.countByFollowingId(userId);
        long followingCount = followRepository.countByFollowerId(userId);

        Map<Long, Long> commentCountByPostId = loadCommentCounts(rows);

        long totalPosts = rows.size();
        long publicPosts = 0L;
        long privatePosts = 0L;
        long totalHits = 0L;
        long totalLikes = 0L;
        long totalComments = 0L;

        Map<String, CategoryAccumulator> categoryMap = new LinkedHashMap<>();
        Map<YearMonth, MonthlyAccumulator> monthlyMap = initMonthlyWindow();

        for (PostStatsRowProjection row : rows) {
            boolean isPublic = Boolean.TRUE.equals(row.getIsPublic());
            int hits = row.getHits() != null ? row.getHits() : 0;
            int likes = row.getLikes() != null ? row.getLikes() : 0;
            long commentCount = commentCountByPostId.getOrDefault(row.getId(), 0L);

            if (isPublic) {
                publicPosts++;
            } else {
                privatePosts++;
            }
            totalHits += hits;
            totalLikes += likes;
            totalComments += commentCount;

            String categoryKey = row.getCategoryId() != null ? "cat-" + row.getCategoryId() : "uncategorized";
            String categoryName = (row.getCategoryName() != null && !row.getCategoryName().isBlank())
                ? row.getCategoryName()
                : UNCATEGORIZED_LABEL;
            CategoryAccumulator categoryAcc = categoryMap.computeIfAbsent(
                categoryKey,
                key -> new CategoryAccumulator(row.getCategoryId(), categoryName));
            categoryAcc.add(hits, likes);

            if (row.getCreatedAt() != null) {
                YearMonth ym = YearMonth.from(row.getCreatedAt());
                MonthlyAccumulator monthlyAcc = monthlyMap.get(ym);
                if (monthlyAcc != null) {
                    monthlyAcc.add(hits);
                }
            }
        }

        List<PostStatsResponse.TopPostItem> topPosts = rows.stream()
            .sorted(Comparator
                .comparingInt((PostStatsRowProjection row) -> row.getHits() != null ? row.getHits() : 0)
                .reversed()
                .thenComparing(
                    Comparator.comparingInt((PostStatsRowProjection row) -> row.getLikes() != null ? row.getLikes() : 0)
                        .reversed())
                .thenComparing(Comparator.comparing(PostStatsRowProjection::getId).reversed()))
            .limit(TOP_POSTS_LIMIT)
            .map(row -> PostStatsResponse.TopPostItem.builder()
                .id(row.getId())
                .title(row.getTitle())
                .authorUserId(row.getAuthorUserId())
                .categoryName(row.getCategoryName())
                .hits(row.getHits() != null ? row.getHits() : 0)
                .likes(row.getLikes() != null ? row.getLikes() : 0)
                .commentCount(commentCountByPostId.getOrDefault(row.getId(), 0L))
                .isPublic(Boolean.TRUE.equals(row.getIsPublic()))
                .createdAt(row.getCreatedAt())
                .build())
            .toList();

        List<PostStatsResponse.CategoryStatItem> categoryStats = categoryMap.values().stream()
            .sorted(Comparator
                .comparingLong((CategoryAccumulator acc) -> acc.postCount)
                .reversed()
                .thenComparing(Comparator.comparingLong((CategoryAccumulator acc) -> acc.totalHits).reversed()))
            .map(acc -> PostStatsResponse.CategoryStatItem.builder()
                .categoryId(acc.categoryId)
                .categoryName(acc.categoryName)
                .postCount(acc.postCount)
                .totalHits(acc.totalHits)
                .totalLikes(acc.totalLikes)
                .build())
            .toList();

        List<PostStatsResponse.MonthlyStatItem> monthlyPosts = new ArrayList<>(MONTHLY_WINDOW);
        for (Map.Entry<YearMonth, MonthlyAccumulator> entry : monthlyMap.entrySet()) {
            monthlyPosts.add(PostStatsResponse.MonthlyStatItem.builder()
                .yearMonth(entry.getKey().format(YEAR_MONTH_FORMATTER))
                .postCount(entry.getValue().postCount)
                .totalHits(entry.getValue().totalHits)
                .build());
        }

        PostStatsResponse.Summary summary = PostStatsResponse.Summary.builder()
            .totalPosts(totalPosts)
            .publicPosts(publicPosts)
            .privatePosts(privatePosts)
            .totalHits(totalHits)
            .totalLikes(totalLikes)
            .totalComments(totalComments)
            .followerCount(followerCount)
            .followingCount(followingCount)
            .build();

        return PostStatsResponse.builder()
            .summary(summary)
            .topPosts(topPosts)
            .categoryStats(categoryStats)
            .monthlyPosts(monthlyPosts)
            .build();
    }

    private Map<Long, Long> loadCommentCounts(List<PostStatsRowProjection> rows) {
        if (rows.isEmpty()) {
            return Map.of();
        }
        List<Long> postIds = rows.stream().map(PostStatsRowProjection::getId).toList();
        Map<Long, Long> countMap = new HashMap<>();
        for (Object[] result : commentRepository.countActiveByPostIds(postIds)) {
            Long postId = (Long)result[0];
            Long count = (Long)result[1];
            countMap.put(postId, count != null ? count : 0L);
        }
        return countMap;
    }

    private Map<YearMonth, MonthlyAccumulator> initMonthlyWindow() {
        YearMonth currentMonth = YearMonth.now();
        Map<YearMonth, MonthlyAccumulator> map = new LinkedHashMap<>();
        for (int i = MONTHLY_WINDOW - 1; i >= 0; i--) {
            map.put(currentMonth.minusMonths(i), new MonthlyAccumulator());
        }
        return map;
    }

    private static final class CategoryAccumulator {
        private final Long categoryId;
        private final String categoryName;
        private long postCount;
        private long totalHits;
        private long totalLikes;

        private CategoryAccumulator(Long categoryId, String categoryName) {
            this.categoryId = categoryId;
            this.categoryName = categoryName;
        }

        private void add(int hits, int likes) {
            this.postCount++;
            this.totalHits += hits;
            this.totalLikes += likes;
        }
    }

    private static final class MonthlyAccumulator {
        private long postCount;
        private long totalHits;

        private void add(int hits) {
            this.postCount++;
            this.totalHits += hits;
        }
    }
}
