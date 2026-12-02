package com.example.atlex.domain.whiteboard.controller;

import com.example.atlex.domain.whiteboard.dto.request.WhiteboardSaveRequest;
import com.example.atlex.domain.whiteboard.dto.response.WhiteboardDetailResponse;
import com.example.atlex.domain.whiteboard.dto.response.WhiteboardSummaryResponse;
import com.example.atlex.global.response.ApiResponse;
import com.example.atlex.global.security.principal.PrincipalDetails;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;

import java.util.List;

@Tag(name = "Whiteboard", description = "마인드맵·브레인스토밍 화이트보드 API")
public interface WhiteboardControllerDocs {

    @Operation(summary = "내 화이트보드 목록 조회", description = "로그인한 사용자의 화이트보드 목록을 최근 수정순으로 조회합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "조회 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "인증 필요")
    })
    ResponseEntity<ApiResponse<List<WhiteboardSummaryResponse>>> getMyWhiteboards(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails);

    @Operation(summary = "화이트보드 생성", description = "새 마인드맵·브레인스토밍 화이트보드를 생성합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "생성 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "요청 값 오류"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "인증 필요")
    })
    ResponseEntity<ApiResponse<WhiteboardDetailResponse>> createWhiteboard(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        WhiteboardSaveRequest request);

    @Operation(summary = "화이트보드 상세 조회", description = "본인이 소유한 화이트보드 상세 데이터를 조회합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "조회 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "접근 권한 없음"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "화이트보드 없음")
    })
    ResponseEntity<ApiResponse<WhiteboardDetailResponse>> getWhiteboard(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        Long whiteboardId);

    @Operation(summary = "화이트보드 저장", description = "화이트보드 제목과 노드·연결선 JSON을 저장합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "저장 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "요청 값 오류"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "접근 권한 없음"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "화이트보드 없음")
    })
    ResponseEntity<ApiResponse<WhiteboardDetailResponse>> updateWhiteboard(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        Long whiteboardId,
        WhiteboardSaveRequest request);

    @Operation(summary = "화이트보드 삭제", description = "본인이 소유한 화이트보드를 삭제합니다.")
    @ApiResponses({
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "204", description = "삭제 성공"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "접근 권한 없음"),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "화이트보드 없음")
    })
    ResponseEntity<Void> deleteWhiteboard(
        @Parameter(hidden = true)
        PrincipalDetails principalDetails,
        Long whiteboardId);
}
