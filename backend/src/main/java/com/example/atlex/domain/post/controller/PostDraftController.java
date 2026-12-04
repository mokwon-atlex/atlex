package com.example.atlex.domain.post.controller;

import com.example.atlex.domain.post.dto.request.PostDraftSaveRequest;
import com.example.atlex.domain.post.dto.response.PostDraftResponse;
import com.example.atlex.domain.post.service.PostDraftService;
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
 * 게시글 서버 임시 저장 API 컨트롤러입니다.
 */
@RestController
@RequestMapping("/api/v1/post-drafts")
@RequiredArgsConstructor
public class PostDraftController implements PostDraftControllerDocs {

    private final PostDraftService postDraftService;

    @Override
    @GetMapping
    public ResponseEntity<ApiResponse<List<PostDraftResponse>>> getMyDrafts(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails) {
        List<PostDraftResponse> response = postDraftService.getMyDrafts(requireUserId(principalDetails));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @Override
    @PostMapping
    public ResponseEntity<ApiResponse<PostDraftResponse>> createDraft(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @Valid @RequestBody
        PostDraftSaveRequest request) {
        PostDraftResponse response = postDraftService.createDraft(requireUserId(principalDetails), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(response));
    }

    @Override
    @PutMapping("/{draftId}")
    public ResponseEntity<ApiResponse<PostDraftResponse>> updateDraft(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @PathVariable
        Long draftId,
        @Valid @RequestBody
        PostDraftSaveRequest request) {
        PostDraftResponse response = postDraftService.updateDraft(draftId, requireUserId(principalDetails), request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @Override
    @DeleteMapping("/{draftId}")
    public ResponseEntity<Void> deleteDraft(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails,
        @PathVariable
        Long draftId) {
        postDraftService.deleteDraft(draftId, requireUserId(principalDetails));
        return ResponseEntity.noContent().build();
    }

    private Long requireUserId(PrincipalDetails principalDetails) {
        if (principalDetails == null || principalDetails.user() == null || principalDetails.user().getId() == null) {
            throw new AuthenticationRequiredException();
        }
        return principalDetails.user().getId();
    }
}
