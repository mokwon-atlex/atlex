package com.example.atlex.domain.whiteboard.controller;

import com.example.atlex.domain.whiteboard.dto.request.WhiteboardSaveRequest;
import com.example.atlex.domain.whiteboard.dto.response.WhiteboardDetailResponse;
import com.example.atlex.domain.whiteboard.dto.response.WhiteboardSummaryResponse;
import com.example.atlex.domain.whiteboard.service.WhiteboardService;
import com.example.atlex.global.exception.AuthenticationRequiredException;
import com.example.atlex.global.response.ApiResponse;
import com.example.atlex.global.security.principal.PrincipalDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 마인드맵·브레인스토밍 화이트보드 API 컨트롤러입니다.
 */
@RestController
@RequestMapping("/api/v1/whiteboards")
@RequiredArgsConstructor
public class WhiteboardController implements WhiteboardControllerDocs {

    private final WhiteboardService whiteboardService;

    @Override
    @GetMapping
    public ResponseEntity<ApiResponse<List<WhiteboardSummaryResponse>>> getMyWhiteboards(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails) {
        List<WhiteboardSummaryResponse> response = whiteboardService.getMyWhiteboards(requireUserId(principalDetails));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @Override
    @PostMapping
    public ResponseEntity<ApiResponse<WhiteboardDetailResponse>> createWhiteboard(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @Valid @RequestBody
        WhiteboardSaveRequest request) {
        WhiteboardDetailResponse response = whiteboardService.createWhiteboard(
            requireUserId(principalDetails),
            request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(response));
    }

    @Override
    @GetMapping("/{whiteboardId}")
    public ResponseEntity<ApiResponse<WhiteboardDetailResponse>> getWhiteboard(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @PathVariable
        Long whiteboardId) {
        WhiteboardDetailResponse response = whiteboardService.getWhiteboard(
            whiteboardId,
            requireUserId(principalDetails));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @Override
    @PutMapping("/{whiteboardId}")
    public ResponseEntity<ApiResponse<WhiteboardDetailResponse>> updateWhiteboard(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @PathVariable
        Long whiteboardId,
        @Valid @RequestBody
        WhiteboardSaveRequest request) {
        WhiteboardDetailResponse response = whiteboardService.updateWhiteboard(
            whiteboardId,
            requireUserId(principalDetails),
            request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @Override
    @DeleteMapping("/{whiteboardId}")
    public ResponseEntity<Void> deleteWhiteboard(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @PathVariable
        Long whiteboardId) {
        whiteboardService.deleteWhiteboard(whiteboardId, requireUserId(principalDetails));
        return ResponseEntity.noContent().build();
    }

    private Long requireUserId(PrincipalDetails principalDetails) {
        if (principalDetails == null || principalDetails.user() == null || principalDetails.user().getId() == null) {
            throw new AuthenticationRequiredException();
        }
        return principalDetails.user().getId();
    }
}
