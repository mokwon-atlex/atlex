package com.example.atlex.domain.whiteboard.dto.response;

import com.example.atlex.domain.whiteboard.entity.Whiteboard;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * 화이트보드 목록 항목 응답 DTO입니다.
 */
@Getter
@Builder
public class WhiteboardSummaryResponse {

    private Long id;
    private String title;
    private String nodesJson;
    private String edgesJson;
    private LocalDateTime updatedAt;

    public static WhiteboardSummaryResponse from(Whiteboard whiteboard) {
        return WhiteboardSummaryResponse.builder()
            .id(whiteboard.getId())
            .title(whiteboard.getTitle())
            .nodesJson(whiteboard.getNodesJson())
            .edgesJson(whiteboard.getEdgesJson())
            .updatedAt(whiteboard.getUpdatedAt())
            .build();
    }
}
