package com.example.atlex.domain.post.controller;

import com.example.atlex.domain.post.dto.response.PostStatsResponse;
import com.example.atlex.global.response.ApiResponse;
import com.example.atlex.global.security.principal.PrincipalDetails;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

@Tag(name = "Post", description = "게시글 관련 API")
public interface PostStatsControllerDocs {

    @Operation(summary = "내 블로그 통계 대시보드 조회", description = "로그인한 작성자 본인의 게시글 요약 지표, 인기 글 TOP 5, 카테고리별 분포, 최근 6개월 월별 발행 추이를 조회합니다. Authorization 헤더 필수.")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "조회 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "인증 토큰 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
            {
              "code": "AUTHENTICATION_ERROR",
              "message": "인증에 실패했습니다.",
              "data": null,
              "errors": null
            }""")))
    })
    ResponseEntity<ApiResponse<PostStatsResponse>> getMyBlogStats(
        @Parameter(hidden = true) @AuthenticationPrincipal
        PrincipalDetails principalDetails);
}
