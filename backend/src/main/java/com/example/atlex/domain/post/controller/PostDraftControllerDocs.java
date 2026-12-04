package com.example.atlex.domain.post.controller;

import com.example.atlex.domain.post.dto.request.PostDraftSaveRequest;
import com.example.atlex.domain.post.dto.response.PostDraftResponse;
import com.example.atlex.global.response.ApiResponse;
import com.example.atlex.global.security.principal.PrincipalDetails;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;

import java.util.List;

@Tag(name = "PostDraft", description = "게시글 서버 임시 저장 API")
public interface PostDraftControllerDocs {

    @Operation(summary = "내 임시 저장 목록 조회", description = "로그인한 사용자의 임시 저장 목록을 최근 수정순으로 조회합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "조회 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "인증 필요")
    })
    ResponseEntity<ApiResponse<List<PostDraftResponse>>> getMyDrafts(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails);

    @Operation(summary = "임시 저장 생성", description = "작성 중인 게시글 초안을 서버 DB에 저장합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "생성 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "요청 값 오류"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "인증 필요")
    })
    ResponseEntity<ApiResponse<PostDraftResponse>> createDraft(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        PostDraftSaveRequest request);

    @Operation(summary = "임시 저장 수정", description = "기존 임시 저장 초안을 최신 작성 내용으로 갱신합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "수정 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "요청 값 오류"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "접근 권한 없음"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "임시 저장 글 없음")
    })
    ResponseEntity<ApiResponse<PostDraftResponse>> updateDraft(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        Long draftId,
        PostDraftSaveRequest request);

    @Operation(summary = "임시 저장 삭제", description = "본인이 소유한 임시 저장 글을 삭제합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "204", description = "삭제 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "접근 권한 없음"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "임시 저장 글 없음")
    })
    ResponseEntity<Void> deleteDraft(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        Long draftId);
}
