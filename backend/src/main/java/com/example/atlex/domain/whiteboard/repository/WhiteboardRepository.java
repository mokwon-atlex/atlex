package com.example.atlex.domain.whiteboard.repository;

import com.example.atlex.domain.whiteboard.entity.Whiteboard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * 화이트보드 엔티티 영속화 리포지토리입니다.
 */
public interface WhiteboardRepository extends JpaRepository<Whiteboard, Long> {

    /**
     * 특정 사용자의 화이트보드 목록을 최근 수정순으로 조회합니다.
     */
    List<Whiteboard> findAllByUser_IdOrderByUpdatedAtDesc(Long userId);
}
