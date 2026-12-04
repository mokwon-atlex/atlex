package com.example.atlex.domain.post.entity;

import com.example.atlex.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 사용자의 게시글 임시 저장(초안) 상태를 서버 DB에 보관하는 엔티티입니다.
 * 공개 게시글(`posts`)과 분리해 미발행 초안이 목록·검색·지식 그래프에 노출되지 않도록 합니다.
 */
@Entity
@Table(name = "post_drafts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PostDraft {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "category_id")
    private Long categoryId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 300)
    private String description;

    @Column(nullable = false, columnDefinition = "MEDIUMTEXT")
    private String content;

    @Column(name = "tags_json", nullable = false, columnDefinition = "TEXT")
    private String tagsJson;

    @Column(name = "is_public", nullable = false)
    private Boolean isPublic;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Builder
    public PostDraft(
        User user,
        Long categoryId,
        String title,
        String description,
        String content,
        String tagsJson,
        Boolean isPublic) {
        this.user = user;
        this.categoryId = categoryId;
        this.title = title != null ? title : "";
        this.description = description;
        this.content = content != null ? content : "";
        this.tagsJson = tagsJson != null ? tagsJson : "[]";
        this.isPublic = isPublic != null ? isPublic : true;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * 임시 저장 글의 제목, 설명, 본문, 카테고리, 태그, 공개 여부를 갱신합니다.
     */
    public void update(
        Long categoryId,
        String title,
        String description,
        String content,
        String tagsJson,
        Boolean isPublic) {
        this.categoryId = categoryId;
        this.title = title != null ? title : "";
        this.description = description;
        this.content = content != null ? content : "";
        this.tagsJson = tagsJson != null ? tagsJson : "[]";
        this.isPublic = isPublic != null ? isPublic : true;
    }
}
