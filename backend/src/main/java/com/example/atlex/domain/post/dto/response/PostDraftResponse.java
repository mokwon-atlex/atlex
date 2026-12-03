package com.example.atlex.domain.post.dto.response;

import com.example.atlex.domain.post.entity.PostDraft;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 게시글 임시 저장 응답 DTO입니다.
 */
@Schema(description = "게시글 임시 저장 응답")
@Getter
@Builder
public class PostDraftResponse {

    @Schema(description = "임시 저장 ID", example = "1")
    private Long id;

    @Schema(description = "카테고리 ID", example = "2")
    private Long categoryId;

    @Schema(description = "초안 제목", example = "Spring Boot 정리 초안")
    private String title;

    @Schema(description = "초안 요약 설명", example = "핵심 정리 중")
    private String description;

    @Schema(description = "초안 본문 HTML", example = "<p>작성 중인 본문</p>")
    private String content;

    @Schema(description = "초안 태그 목록")
    private List<String> tags;

    @Schema(description = "발행 예정 공개 여부", example = "true")
    private Boolean isPublic;

    @Schema(description = "생성 시각")
    private LocalDateTime createdAt;

    @Schema(description = "마지막 수정 시각")
    private LocalDateTime updatedAt;

    public static PostDraftResponse from(PostDraft draft, List<String> tags) {
        return PostDraftResponse.builder()
            .id(draft.getId())
            .categoryId(draft.getCategoryId())
            .title(draft.getTitle())
            .description(draft.getDescription())
            .content(draft.getContent())
            .tags(tags)
            .isPublic(draft.getIsPublic())
            .createdAt(draft.getCreatedAt())
            .updatedAt(draft.getUpdatedAt())
            .build();
    }
}
