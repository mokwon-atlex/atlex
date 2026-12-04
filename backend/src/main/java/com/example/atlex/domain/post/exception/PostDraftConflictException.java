package com.example.atlex.domain.post.exception;

import com.example.atlex.global.exception.common.CustomException;
import com.example.atlex.global.exception.error.ErrorCode;

/**
 * 다른 탭이나 기기에서 먼저 수정된 임시 저장 글을 덮어쓰려 할 때 발생하는 예외입니다.
 */
public class PostDraftConflictException extends CustomException {

    public PostDraftConflictException() {
        super(ErrorCode.POST_DRAFT_CONFLICT);
    }
}
