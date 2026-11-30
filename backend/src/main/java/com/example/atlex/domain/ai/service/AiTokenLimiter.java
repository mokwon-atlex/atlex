package com.example.atlex.domain.ai.service;

import com.example.atlex.domain.ai.dto.response.AiTokenResponse;
import com.example.atlex.domain.ai.exception.TooManyAiRequestsException;
import com.example.atlex.domain.user.entity.MembershipTier;
import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.service.UserReader;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Slf4j
@Component
@RequiredArgsConstructor
public class AiTokenLimiter {

    private final StringRedisTemplate redisTemplate;
    private final UserReader userReader;

    private static final int FREE_TIER_LIMIT = 2500;
    private static final int PREMIUM_TIER_LIMIT = 5000;
    private static final Duration FREE_TIER_TTL = Duration.ofHours(24);
    private static final Duration PREMIUM_TIER_TTL = Duration.ofHours(5);

    /**
     * AI 제안 요청 전에 최소 요구 토큰 보유 여부만 확인합니다(차감하지 않음).
     *
     * @param userIdStr 사용자 로그인 아이디
     * @param requiredTokens 기능별 필요 토큰 수
     */
    public void ensureTokensAvailable(String userIdStr, int requiredTokens) {
        if ("anonymous".equals(userIdStr)) {
            throw new TooManyAiRequestsException();
        }
        if (getTokenStatus(userIdStr).getRemainingTokens() < requiredTokens) {
            throw new TooManyAiRequestsException();
        }
    }

    public void checkAndConsumeToken(String userIdStr, int requiredTokens) {
        if ("anonymous".equals(userIdStr)) {
            throw new TooManyAiRequestsException();
        }
        User user = userReader.getActiveUserByUserId(userIdStr);
        int maxTokens = maxTokensFor(user.getMembershipTier());
        Duration ttl = (user.getMembershipTier() == MembershipTier.PREMIUM) ? PREMIUM_TIER_TTL : FREE_TIER_TTL;
        String redisKey = redisKeyFor(user);

        try {
            Long newUsage = redisTemplate.opsForValue().increment(redisKey, requiredTokens);

            if (newUsage != null && newUsage > maxTokens) {
                redisTemplate.opsForValue().decrement(redisKey, requiredTokens);
                throw new TooManyAiRequestsException();
            }

            if (newUsage != null && newUsage == requiredTokens) {
                redisTemplate.expire(redisKey, ttl);
            }
        } catch (RedisConnectionFailureException e) {
            log.error("Redis 서버 장애 발생! AI 토큰 체크를 우회합니다. 사용자 ID: {}", user.getId(), e);
            // Fail-open: 레디스 장애 시 AI 사용을 막지 않음
        } catch (TooManyAiRequestsException e) {
            throw e; // 토큰 초과 예외는 그대로 던짐
        } catch (Exception e) {
            log.error("Redis 토큰 처리 중 알 수 없는 오류 발생. 토큰 체크를 우회합니다.", e);
        }
    }

    /**
     * 사용자의 남은 AI 토큰과 최대 토큰을 한 번에 조회합니다.
     */
    public AiTokenResponse getTokenStatus(String userIdStr) {
        if ("anonymous".equals(userIdStr)) {
            return AiTokenResponse.builder().remainingTokens(0).maxTokens(0).build();
        }
        User user = userReader.getActiveUserByUserId(userIdStr);
        int maxTokens = maxTokensFor(user.getMembershipTier());
        int remainingTokens = maxTokens;

        try {
            String currentUsageStr = redisTemplate.opsForValue().get(redisKeyFor(user));
            int currentUsage = currentUsageStr != null ? Integer.parseInt(currentUsageStr) : 0;
            remainingTokens = Math.max(0, maxTokens - currentUsage);
        } catch (RedisConnectionFailureException e) {
            log.error("Redis 서버 장애 발생! 임시로 가득 찬 토큰을 반환합니다. 사용자 ID: {}", user.getId());
        } catch (Exception e) {
            log.error("Redis 조회 중 오류 발생", e);
        }

        return AiTokenResponse.builder()
            .remainingTokens(remainingTokens)
            .maxTokens(maxTokens)
            .build();
    }

    private int maxTokensFor(MembershipTier tier) {
        return (tier == MembershipTier.PREMIUM) ? PREMIUM_TIER_LIMIT : FREE_TIER_LIMIT;
    }

    private String redisKeyFor(User user) {
        return "ai_usage:" + user.getMembershipTier().name() + ":" + user.getId();
    }
}
