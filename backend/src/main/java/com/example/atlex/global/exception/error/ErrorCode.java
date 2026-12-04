package com.example.atlex.global.exception.error;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // 400 Bad Request - 입력값 검증 실패
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "입력값이 올바르지 않습니다."),
    TERMS_NOT_AGREED(HttpStatus.BAD_REQUEST, "이용약관에 동의해주세요."),
    PRIVACY_NOT_AGREED(HttpStatus.BAD_REQUEST, "개인정보처리방침에 동의해주세요."),
    SAME_AS_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "새 비밀번호가 현재 비밀번호와 동일합니다."),

    // 401 Unauthorized
    AUTHENTICATION_ERROR(HttpStatus.UNAUTHORIZED, "인증에 실패했습니다."),
    INVALID_CURRENT_PASSWORD(HttpStatus.UNAUTHORIZED, "현재 비밀번호가 일치하지 않습니다."),

    // 403 Forbidden - 접근 권한 없음
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "접근 권한이 없습니다."),
    ACCOUNT_DISABLED(HttpStatus.FORBIDDEN, "비활성화된 계정입니다."),
    ACCOUNT_LOCKED(HttpStatus.FORBIDDEN, "계정이 일시적으로 잠겨있습니다. 잠시 후 다시 시도해주세요."),
    TERMS_ACCESS_DENIED(HttpStatus.FORBIDDEN, "약관에 동의해야 접근할 수 있습니다."),
    RESOURCE_DELETED(HttpStatus.NOT_FOUND, "삭제된 리소스입니다."),

    // 404 Not Found - 리소스 없음
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 사용자를 찾을 수 없습니다."),
    USER_PROFILE_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 유저 프로필을 찾을 수 없습니다."),

    // 409 Conflict - 중복 충돌
    DUPLICATE_USER_ID(HttpStatus.CONFLICT, "이미 사용 중인 아이디입니다."),
    DUPLICATE_EMAIL(HttpStatus.CONFLICT, "이미 가입된 이메일입니다."),
    DUPLICATE_NAME(HttpStatus.CONFLICT, "이미 사용 중인 이름입니다."),
    DUPLICATE_CATEGORY_NAME(HttpStatus.CONFLICT, "이미 사용 중인 카테고리 이름입니다."),

    // 429 Too Many Requests
    TOO_MANY_LOGIN_ATTEMPTS(HttpStatus.TOO_MANY_REQUESTS, "로그인 시도가 너무 많습니다. 30분 후 다시 시도해주세요."),
    TOO_MANY_AI_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "사용 가능한 AI 토큰이 모두 소진되었습니다. 잠시 후 다시 시도해주세요."),

    // JWT 토큰
    INVALID_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않거나 만료된 토큰입니다."),
    REFRESH_TOKEN_NOT_FOUND(HttpStatus.UNAUTHORIZED, "리프레시 토큰이 존재하지 않습니다. 다시 로그인하세요."),

    // 404 Not Found - 게시글
    POST_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 게시글을 찾을 수 없습니다."),
    POST_DRAFT_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 임시 저장 글을 찾을 수 없습니다."),

    // 409 Conflict - 임시 저장 동시 편집 충돌
    POST_DRAFT_CONFLICT(HttpStatus.CONFLICT, "다른 탭이나 기기에서 임시 저장 글이 수정되었습니다."),

    // 403 Forbidden - 게시글
    POST_DELETE_FORBIDDEN(HttpStatus.FORBIDDEN, "본인이 작성한 게시글만 삭제할 수 있습니다."),
    POST_UPDATE_FORBIDDEN(HttpStatus.FORBIDDEN, "본인이 작성한 게시글만 수정할 수 있습니다."),
    // 현재 서비스에서 미사용. 조회 시 비공개 글 존재 여부를 숨기기 위해 POST_NOT_FOUND를 사용한다.
    POST_PRIVATE(HttpStatus.FORBIDDEN, "비공개 게시글입니다."),

    // 404 Not Found - 카테고리
    CATEGORY_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 카테고리를 찾을 수 없습니다."),

    // 404 Not Found - 댓글
    COMMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 댓글을 찾을 수 없습니다."),

    // 400 Bad Request - 댓글
    COMMENT_REPLY_DEPTH_EXCEEDED(HttpStatus.BAD_REQUEST, "답글에는 답글을 작성할 수 없습니다."),

    // 403 Forbidden - 댓글
    COMMENT_UPDATE_FORBIDDEN(HttpStatus.FORBIDDEN, "본인이 작성한 댓글만 수정할 수 있습니다."),
    COMMENT_DELETE_FORBIDDEN(HttpStatus.FORBIDDEN, "댓글을 삭제할 권한이 없습니다."),

    // GitHub 연동
    GITHUB_OAUTH_FAILED(HttpStatus.BAD_GATEWAY, "GitHub 인증에 실패했습니다."),
    GITHUB_SYNC_NOT_CONFIGURED(HttpStatus.NOT_FOUND, "GitHub 연동 설정이 되어있지 않습니다."),
    GITHUB_API_ERROR(HttpStatus.BAD_GATEWAY, "GitHub API 호출 중 오류가 발생했습니다."),

    // 신고
    REPORT_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 신고를 찾을 수 없습니다."),
    DUPLICATE_REPORT(HttpStatus.CONFLICT, "이미 신고한 대상입니다."),
    SELF_REPORT_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "본인이 작성한 콘텐츠는 신고할 수 없습니다."),
    REPORT_DESCRIPTION_REQUIRED(HttpStatus.BAD_REQUEST, "기타 사유를 선택한 경우 추가 설명을 입력해주세요."),
    INVALID_REPORT_STATUS(HttpStatus.BAD_REQUEST, "처리 결과는 조치 완료 또는 기각만 선택할 수 있습니다."),
    REPORT_ALREADY_PROCESSED(HttpStatus.CONFLICT, "이미 처리된 신고입니다."),

    // 알림
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 알림을 찾을 수 없습니다."),
    NOTIFICATION_ACCESS_DENIED(HttpStatus.FORBIDDEN, "본인의 알림만 처리할 수 있습니다."),
    // 파일 업로드
    FILE_EMPTY(HttpStatus.BAD_REQUEST, "업로드할 파일이 비어있습니다."),
    INVALID_FILE_TYPE(HttpStatus.BAD_REQUEST, "지원하지 않는 파일 형식입니다."),
    FILE_SIZE_EXCEEDED(HttpStatus.CONTENT_TOO_LARGE, "업로드 가능한 최대 파일 크기를 초과했습니다."),
    FILE_NOT_FOUND(HttpStatus.NOT_FOUND, "요청한 파일을 찾을 수 없습니다."),

    // 팔로우
    SELF_FOLLOW_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "본인은 팔로우할 수 없습니다."),

    // 화이트보드
    WHITEBOARD_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 화이트보드를 찾을 수 없습니다."),

    // 공통 404 / 405
    RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND, "요청한 리소스를 찾을 수 없습니다."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "지원하지 않는 HTTP 메서드입니다."),

    // 500
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "서버 내부 오류가 발생하였습니다.");

    private final HttpStatus status;
    private final String message;
}
