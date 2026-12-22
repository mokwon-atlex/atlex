package com.example.atlex.domain.post.controller;

import com.example.atlex.domain.post.dto.response.PostStatsResponse;
import com.example.atlex.domain.post.service.PostStatsService;
import com.example.atlex.global.response.ApiResponse;
import com.example.atlex.global.security.principal.PrincipalDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/posts")
@RequiredArgsConstructor
public class PostStatsController implements PostStatsControllerDocs {

    private final PostStatsService postStatsService;

    @GetMapping("/me/stats")
    public ResponseEntity<ApiResponse<PostStatsResponse>> getMyBlogStats(
        @AuthenticationPrincipal
        PrincipalDetails principalDetails) {
        PostStatsResponse response = postStatsService.getMyBlogStats(principalDetails.user().getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
