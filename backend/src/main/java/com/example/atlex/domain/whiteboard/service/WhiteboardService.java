package com.example.atlex.domain.whiteboard.service;

import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.service.UserReader;
import com.example.atlex.domain.whiteboard.dto.request.WhiteboardSaveRequest;
import com.example.atlex.domain.whiteboard.dto.response.WhiteboardDetailResponse;
import com.example.atlex.domain.whiteboard.dto.response.WhiteboardSummaryResponse;
import com.example.atlex.domain.whiteboard.entity.Whiteboard;
import com.example.atlex.domain.whiteboard.exception.WhiteboardNotFoundException;
import com.example.atlex.domain.whiteboard.repository.WhiteboardRepository;
import com.example.atlex.global.exception.AccessDeniedException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

/**
 * 사용자별 마인드맵·브레인스토밍 화이트보드 CRUD를 담당합니다.
 */
@Service
@RequiredArgsConstructor
public class WhiteboardService {

    private final WhiteboardRepository whiteboardRepository;
    private final UserReader userReader;

    /**
     * 로그인 사용자의 화이트보드 목록을 최근 수정순으로 조회합니다.
     */
    @Transactional(readOnly = true)
    public List<WhiteboardSummaryResponse> getMyWhiteboards(Long userId) {
        return whiteboardRepository.findAllByUser_IdOrderByUpdatedAtDesc(userId).stream()
            .map(WhiteboardSummaryResponse::from)
            .toList();
    }

    /**
     * 새 화이트보드를 생성합니다.
     */
    @Transactional
    public WhiteboardDetailResponse createWhiteboard(Long userId, WhiteboardSaveRequest request) {
        User owner = userReader.getActiveUser(userId);
        Whiteboard saved = whiteboardRepository.save(Whiteboard.builder()
            .user(owner)
            .title(request.getTitle().trim())
            .nodesJson(request.getNodesJson())
            .edgesJson(request.getEdgesJson())
            .build());
        return WhiteboardDetailResponse.from(saved);
    }

    /**
     * 화이트보드 상세를 조회합니다. 소유자만 조회할 수 있습니다.
     */
    @Transactional(readOnly = true)
    public WhiteboardDetailResponse getWhiteboard(Long whiteboardId, Long userId) {
        return WhiteboardDetailResponse.from(findOwnedWhiteboard(whiteboardId, userId));
    }

    /**
     * 화이트보드 제목과 캔버스 상태를 저장합니다.
     */
    @Transactional
    public WhiteboardDetailResponse updateWhiteboard(
        Long whiteboardId,
        Long userId,
        WhiteboardSaveRequest request) {
        Whiteboard whiteboard = findOwnedWhiteboard(whiteboardId, userId);
        whiteboard.update(request.getTitle().trim(), request.getNodesJson(), request.getEdgesJson());
        return WhiteboardDetailResponse.from(whiteboard);
    }

    /**
     * 화이트보드를 삭제합니다.
     */
    @Transactional
    public void deleteWhiteboard(Long whiteboardId, Long userId) {
        whiteboardRepository.delete(findOwnedWhiteboard(whiteboardId, userId));
    }

    private Whiteboard findOwnedWhiteboard(Long whiteboardId, Long userId) {
        Whiteboard whiteboard = whiteboardRepository.findById(whiteboardId)
            .orElseThrow(WhiteboardNotFoundException::new);
        if (!Objects.equals(whiteboard.getUser().getId(), userId)) {
            throw new AccessDeniedException();
        }
        return whiteboard;
    }
}
