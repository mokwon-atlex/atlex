package com.example.atlex.domain.post.service;

import com.example.atlex.domain.post.dto.request.PostDraftSaveRequest;
import com.example.atlex.domain.post.dto.response.PostDraftResponse;
import com.example.atlex.domain.post.entity.PostDraft;
import com.example.atlex.domain.post.exception.PostDraftConflictException;
import com.example.atlex.domain.post.exception.PostDraftNotFoundException;
import com.example.atlex.domain.post.repository.PostDraftRepository;
import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.service.UserReader;
import com.example.atlex.global.exception.AccessDeniedException;
import com.example.atlex.global.security.sanitizer.HtmlSanitizer;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;

/**
 * 사용자별 게시글 임시 저장(초안) CRUD를 담당합니다.
 */
@Service
@RequiredArgsConstructor
public class PostDraftService {

    private static final int MAX_DRAFTS_PER_USER = 30;
    private static final long DRAFT_RETENTION_DAYS = 30L;
    private static final TypeReference<List<String>> STRING_LIST_TYPE = new TypeReference<>() {};

    private final PostDraftRepository postDraftRepository;
    private final UserReader userReader;
    private final ObjectMapper objectMapper;

    /**
     * 만료된 임시 저장 글을 정리한 뒤 로그인 사용자의 임시 저장 목록을 최근 수정순으로 조회합니다.
     */
    @Transactional
    public List<PostDraftResponse> getMyDrafts(Long userId) {
        cleanupExpiredDrafts(userId);
        return postDraftRepository.findAllByUser_IdOrderByUpdatedAtDesc(userId).stream()
            .map(this::toResponse)
            .toList();
    }

    /**
     * 새 임시 저장 글을 생성합니다. 만료 초안을 정리하고 최대 보관 개수(30개)를 초과하면 가장 오래된 초안을 삭제합니다.
     */
    @Transactional
    public PostDraftResponse createDraft(Long userId, PostDraftSaveRequest request) {
        User owner = userReader.getActiveUser(userId);
        cleanupExpiredDrafts(userId);
        trimExcessDrafts(userId);
        List<String> sanitizedTags = sanitizeTags(request.getTags());
        PostDraft saved = postDraftRepository.save(PostDraft.builder()
            .user(owner)
            .categoryId(request.getCategoryId())
            .title(sanitizeTitle(request.getTitle()))
            .description(sanitizeDescription(request.getDescription()))
            .content(sanitizeContent(request.getContent()))
            .tagsJson(serializeTags(sanitizedTags))
            .isPublic(request.getIsPublic())
            .build());
        return PostDraftResponse.from(saved, sanitizedTags);
    }

    /**
     * 본인이 소유한 임시 저장 글을 갱신합니다. 낙관적 락 기준 시각이 다르면 409 충돌 예외를 발생시킵니다.
     */
    @Transactional
    public PostDraftResponse updateDraft(Long draftId, Long userId, PostDraftSaveRequest request) {
        PostDraft draft = findOwnedDraft(draftId, userId);
        if (hasOptimisticConflict(draft, request)) {
            throw new PostDraftConflictException();
        }
        List<String> sanitizedTags = sanitizeTags(request.getTags());
        draft.update(
            request.getCategoryId(),
            sanitizeTitle(request.getTitle()),
            sanitizeDescription(request.getDescription()),
            sanitizeContent(request.getContent()),
            serializeTags(sanitizedTags),
            request.getIsPublic());
        PostDraft saved = postDraftRepository.saveAndFlush(draft);
        return PostDraftResponse.from(saved, sanitizedTags);
    }

    /**
     * 본인이 소유한 임시 저장 글을 삭제합니다.
     */
    @Transactional
    public void deleteDraft(Long draftId, Long userId) {
        postDraftRepository.delete(findOwnedDraft(draftId, userId));
    }

    private void cleanupExpiredDrafts(Long userId) {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(DRAFT_RETENTION_DAYS);
        postDraftRepository.deleteByUser_IdAndUpdatedAtBefore(userId, cutoff);
    }

    private void trimExcessDrafts(Long userId) {
        List<PostDraft> existing = postDraftRepository.findAllByUser_IdOrderByUpdatedAtDesc(userId);
        if (existing.size() < MAX_DRAFTS_PER_USER) {
            return;
        }
        List<PostDraft> overflow = existing.subList(MAX_DRAFTS_PER_USER - 1, existing.size());
        postDraftRepository.deleteAllInBatch(overflow);
    }

    private boolean hasOptimisticConflict(PostDraft draft, PostDraftSaveRequest request) {
        if (request.getExpectedUpdatedAt() == null || Boolean.TRUE.equals(request.getForceOverwrite())) {
            return false;
        }
        if (draft.getUpdatedAt() == null) {
            return false;
        }
        LocalDateTime currentTruncated = draft.getUpdatedAt().truncatedTo(ChronoUnit.SECONDS);
        LocalDateTime expectedTruncated = request.getExpectedUpdatedAt().truncatedTo(ChronoUnit.SECONDS);
        return !Objects.equals(currentTruncated, expectedTruncated);
    }

    private PostDraft findOwnedDraft(Long draftId, Long userId) {
        PostDraft draft = postDraftRepository.findById(draftId)
            .orElseThrow(PostDraftNotFoundException::new);
        if (!Objects.equals(draft.getUser().getId(), userId)) {
            throw new AccessDeniedException();
        }
        return draft;
    }

    private PostDraftResponse toResponse(PostDraft draft) {
        return PostDraftResponse.from(draft, deserializeTags(draft.getTagsJson()));
    }

    private String sanitizeTitle(String title) {
        String sanitized = HtmlSanitizer.sanitizePlainText(title);
        return sanitized != null ? sanitized : "";
    }

    private String sanitizeDescription(String description) {
        String sanitized = HtmlSanitizer.sanitizePlainText(description);
        return sanitized != null && !sanitized.isBlank() ? sanitized : null;
    }

    private String sanitizeContent(String content) {
        String sanitized = HtmlSanitizer.sanitizeRichText(content);
        return sanitized != null ? sanitized : "";
    }

    private List<String> sanitizeTags(List<String> tags) {
        List<String> sanitized = HtmlSanitizer.sanitizeTags(tags);
        return sanitized != null ? sanitized : List.of();
    }

    private String serializeTags(List<String> tags) {
        try {
            return objectMapper.writeValueAsString(tags != null ? tags : List.of());
        } catch (JsonProcessingException ignored) {
            return "[]";
        }
    }

    private List<String> deserializeTags(String tagsJson) {
        if (tagsJson == null || tagsJson.isBlank()) {
            return List.of();
        }
        try {
            List<String> parsed = objectMapper.readValue(tagsJson, STRING_LIST_TYPE);
            return parsed != null ? parsed : List.of();
        } catch (JsonProcessingException ignored) {
            return List.of();
        }
    }
}
