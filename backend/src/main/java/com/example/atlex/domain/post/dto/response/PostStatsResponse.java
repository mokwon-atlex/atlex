package com.example.atlex.domain.post.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Schema(description = "작성자 블로그 통계 대시보드 응답")
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PostStatsResponse {

    @Schema(description = "블로그 핵심 요약 지표")
    private Summary summary;

    @Schema(description = "조회수 상위 인기 게시글 TOP 5")
    private List<TopPostItem> topPosts;

    @Schema(description = "카테고리별 게시글 및 조회수 분포")
    private List<CategoryStatItem> categoryStats;

    @Schema(description = "최근 6개월 월별 게시글 발행 및 조회수 추이")
    private List<MonthlyStatItem> monthlyPosts;

    @Schema(description = "블로그 요약 통계")
    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Summary {

        @Schema(description = "전체 게시글 수 (삭제 제외)", example = "24")
        private long totalPosts;

        @Schema(description = "공개 게시글 수", example = "21")
        private long publicPosts;

        @Schema(description = "비공개 게시글 수", example = "3")
        private long privatePosts;

        @Schema(description = "누적 조회수 합계", example = "1840")
        private long totalHits;

        @Schema(description = "누적 좋아요 합계", example = "142")
        private long totalLikes;

        @Schema(description = "누적 활성 댓글 수 합계", example = "58")
        private long totalComments;

        @Schema(description = "팔로워 수", example = "32")
        private long followerCount;

        @Schema(description = "팔로잉 수", example = "15")
        private long followingCount;
    }

    @Schema(description = "인기 게시글 항목")
    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TopPostItem {

        @Schema(description = "게시글 ID", example = "42")
        private Long id;

        @Schema(description = "게시글 제목", example = "Spring Boot 성능 튜닝 정리")
        private String title;

        @Schema(description = "작성자 아이디", example = "devuser")
        private String authorUserId;

        @Schema(description = "카테고리명 (미분류 시 null)", example = "백엔드")
        private String categoryName;

        @Schema(description = "조회수", example = "310")
        private int hits;

        @Schema(description = "좋아요 수", example = "24")
        private int likes;

        @Schema(description = "활성 댓글 수", example = "9")
        private long commentCount;

        @Schema(description = "공개 여부", example = "true")
        private Boolean isPublic;

        @Schema(description = "작성일시", example = "2026-11-12T09:30:00")
        private LocalDateTime createdAt;
    }

    @Schema(description = "카테고리별 분포 항목")
    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryStatItem {

        @Schema(description = "카테고리 ID (미분류 시 null)", example = "3")
        private Long categoryId;

        @Schema(description = "카테고리명", example = "백엔드")
        private String categoryName;

        @Schema(description = "게시글 수", example = "8")
        private long postCount;

        @Schema(description = "누적 조회수", example = "740")
        private long totalHits;

        @Schema(description = "누적 좋아요 수", example = "62")
        private long totalLikes;
    }

    @Schema(description = "월별 발행 추이 항목")
    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyStatItem {

        @Schema(description = "연월 (YYYY-MM)", example = "2026-12")
        private String yearMonth;

        @Schema(description = "해당 월 발행 게시글 수", example = "5")
        private long postCount;

        @Schema(description = "해당 월 발행 게시글의 누적 조회수", example = "420")
        private long totalHits;
    }
}
