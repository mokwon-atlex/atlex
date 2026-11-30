package com.example.atlex.domain.whiteboard.dto.response;

import com.example.atlex.domain.whiteboard.entity.Whiteboard;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * 화이트보드 상세 응답 DTO입니다.
 */
@Getter
@Builder
public class WhiteboardDetailResponse {

    private Long id;
    private String title;
    private String nodesJson;
    private String edgesJson;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static WhiteboardDetailResponse from(Whiteboard whiteboard) {
        return WhiteboardDetailResponse.builder()
            .id(whiteboard.getId())
            .title(whiteboard.getTitle())
            .nodesJson(whiteboard.getNodesJson())
            .edgesJson(whiteboard.getEdgesJson())
            .createdAt(whiteboard.getCreatedAt())
            .updatedAt(whiteboard.getUpdatedAt())
            .build();
    }
}
