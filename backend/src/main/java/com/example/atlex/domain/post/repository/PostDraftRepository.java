package com.example.atlex.domain.post.repository;

import com.example.atlex.domain.post.entity.PostDraft;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 게시글 임시 저장(초안) 리포지토리입니다.
 */
public interface PostDraftRepository extends JpaRepository<PostDraft, Long> {

    List<PostDraft> findAllByUser_IdOrderByUpdatedAtDesc(Long userId);

    void deleteByUser_IdAndUpdatedAtBefore(Long userId, LocalDateTime cutoff);

    void deleteAllByUser_Id(Long userId);
}
