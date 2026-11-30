package com.example.atlex.domain.whiteboard.entity;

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
 * 사용자의 마인드맵·브레인스토밍 화이트보드 상태를 저장하는 엔티티입니다.
 */
@Entity
@Table(name = "whiteboards")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Whiteboard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String nodesJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String edgesJson;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Builder
    public Whiteboard(User user, String title, String nodesJson, String edgesJson) {
        this.user = user;
        this.title = title;
        this.nodesJson = nodesJson != null ? nodesJson : "[]";
        this.edgesJson = edgesJson != null ? edgesJson : "[]";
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
     * 화이트보드 제목과 캔버스 노드·엣지 JSON을 갱신합니다.
     */
    public void update(String title, String nodesJson, String edgesJson) {
        this.title = title;
        this.nodesJson = nodesJson != null ? nodesJson : "[]";
        this.edgesJson = edgesJson != null ? edgesJson : "[]";
    }
}
