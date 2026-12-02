package com.example.atlex.domain.whiteboard.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 화이트보드 생성·저장 요청 DTO입니다.
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class WhiteboardSaveRequest {

    @NotBlank(message = "화이트보드 제목을 입력해주세요.")
    @Size(max = 120, message = "화이트보드 제목은 120자 이하여야 합니다.")
    private String title;

    private String nodesJson;

    private String edgesJson;
}
