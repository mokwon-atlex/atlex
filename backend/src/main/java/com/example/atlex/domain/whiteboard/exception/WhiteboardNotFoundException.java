package com.example.atlex.domain.whiteboard.exception;

import com.example.atlex.global.exception.common.CustomException;
import com.example.atlex.global.exception.error.ErrorCode;

/**
 * 요청한 화이트보드를 찾을 수 없을 때 발생하는 예외입니다.
 */
public class WhiteboardNotFoundException extends CustomException {

    public WhiteboardNotFoundException() {
        super(ErrorCode.WHITEBOARD_NOT_FOUND);
    }
}
