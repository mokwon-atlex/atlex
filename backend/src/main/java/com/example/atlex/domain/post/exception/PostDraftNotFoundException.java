package com.example.atlex.domain.post.exception;

import com.example.atlex.global.exception.common.CustomException;
import com.example.atlex.global.exception.error.ErrorCode;

/**
 * 요청한 임시 저장 글을 찾을 수 없을 때 발생하는 예외입니다.
 */
public class PostDraftNotFoundException extends CustomException {

    public PostDraftNotFoundException() {
        super(ErrorCode.POST_DRAFT_NOT_FOUND);
    }
}
