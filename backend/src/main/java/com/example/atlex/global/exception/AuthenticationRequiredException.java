package com.example.atlex.global.exception;

import com.example.atlex.global.exception.common.CustomException;
import com.example.atlex.global.exception.error.ErrorCode;

/**
 * 인증 주체가 누락되었거나 유효하지 않을 때 401 응답을 반환하기 위한 예외입니다.
 */
public class AuthenticationRequiredException extends CustomException {

    public AuthenticationRequiredException() {
        super(ErrorCode.AUTHENTICATION_ERROR);
    }
}
