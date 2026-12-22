package com.example.atlex.domain.post.repository.projection;

import java.time.LocalDateTime;

/**
 * 작성자 블로그 통계 집계에 필요한 경량 게시글 컬럼만 조회하는 프로젝션.
 * MEDIUMTEXT 본문(content)을 로드하지 않도록 분리한다.
 */
public interface PostStatsRowProjection {

    Long getId();

    String getTitle();

    String getAuthorUserId();

    Long getCategoryId();

    String getCategoryName();

    Integer getHits();

    Integer getLikes();

    Boolean getIsPublic();

    LocalDateTime getCreatedAt();
}
