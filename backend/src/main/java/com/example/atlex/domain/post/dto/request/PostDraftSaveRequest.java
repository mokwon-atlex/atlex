package com.example.atlex.domain.post.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 게시글 임시 저장(생성·수정 공용) 요청 DTO입니다.
 */
@Schema(description = "게시글 임시 저장 요청")
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class PostDraftSaveRequest {

    @Schema(description = "카테고리 ID (미선택 시 null)", example = "1")
    private Long categoryId;

    @Schema(description = "초안 제목 (비어 있을 수 있음)", example = "Spring Boot 정리 초안", maxLength = 200)
    @Size(max = 200, message = "제목은 200자 이하로 입력해주세요.")
    private String title;

    @Schema(description = "초안 요약 설명", example = "핵심 정리 중", maxLength = 300)
    @Size(max = 300, message = "설명은 300자 이하로 입력해주세요.")
    private String description;

    @Schema(description = "초안 본문 HTML", example = "<p>작성 중인 본문</p>", maxLength = 100000)
    @Size(max = 100000, message = "본문은 100000자 이하로 입력해주세요.")
    private String content;

    @Schema(description = "초안 태그 목록", example = "[\"Spring\", \"JPA\"]")
    private List<@Size(max = 50, message = "태그는 50자 이하로 입력해주세요.") String> tags;

    @Schema(description = "발행 예정 공개 여부", example = "true")
    private Boolean isPublic;

    @Schema(description = "낙관적 락 비교용 마지막 확인 수정 시각")
    private LocalDateTime expectedUpdatedAt;

    @Schema(description = "동시 편집 충돌 시 강제 덮어쓰기 여부", example = "false")
    private Boolean forceOverwrite;

    public PostDraftSaveRequest(
        Long categoryId,
        String title,
        String description,
        String content,
        List<String> tags,
        Boolean isPublic) {
        this(categoryId, title, description, content, tags, isPublic, null, null);
    }
}
