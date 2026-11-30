package com.example.atlex.domain.user.service;

import com.example.atlex.domain.user.dto.request.SignupRequest;
import com.example.atlex.domain.user.dto.request.UpdateRequest;
import com.example.atlex.domain.user.dto.request.ChangePasswordRequest;
import com.example.atlex.domain.user.dto.response.UserResponse;
import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.repository.UserRepository;
import com.example.atlex.domain.user.exception.DuplicateEmailException;
import com.example.atlex.domain.user.exception.DuplicateNameException;
import com.example.atlex.domain.user.exception.DuplicateUserIdException;
import com.example.atlex.domain.user.exception.InvalidCurrentPasswordException;
import com.example.atlex.domain.user.exception.PrivacyNotAgreedException;
import com.example.atlex.domain.user.exception.SameAsCurrentPasswordException;
import com.example.atlex.domain.user.exception.TermsNotAgreedException;
import com.example.atlex.domain.user.exception.UserNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public UserResponse signUp(SignupRequest request) {
        String cleanUserId = request.getUserId().trim();
        String cleanEmail = request.getEmail().trim();
        String cleanName = request.getName().trim();
        String cleanPassword = request.getPassword().trim();

        if (!Boolean.TRUE.equals(request.getTermsAgreed())) {
            throw new TermsNotAgreedException();
        }
        if (!Boolean.TRUE.equals(request.getPrivacyAgreed())) {
            throw new PrivacyNotAgreedException();
        }

        if (userRepository.existsByUserId(cleanUserId)) {
            throw new DuplicateUserIdException();
        }

        if (userRepository.existsByName(cleanName)) {
            throw new DuplicateNameException();
        }

        if (userRepository.existsByEmail(cleanEmail)) {
            throw new DuplicateEmailException();
        }

        User user = User.builder()
            .userId(cleanUserId)
            .email(cleanEmail)
            .password(passwordEncoder.encode(cleanPassword))
            .name(cleanName)
            .termsAgreed(request.getTermsAgreed())
            .privacyAgreed(request.getPrivacyAgreed())
            .marketingAgreed(Boolean.TRUE.equals(request.getMarketingAgreed()))
            .agreedAt(LocalDateTime.now())
            .build();

        return UserResponse.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public UserResponse findByUserId(String userId) {
        User user = userRepository.findByUserId(userId)
            .orElseThrow(UserNotFoundException::new);
        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public void checkEmailDuplicate(String email) {
        String cleanEmail = email.trim();
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new DuplicateEmailException();
        }
    }

    @Transactional(readOnly = true)
    public List<UserResponse> findAll() {
        return userRepository.findAll().stream()
            .map(UserResponse::from)
            .collect(Collectors.toList());
    }

    @Transactional
    public UserResponse update(String userId, UpdateRequest request) {
        User user = findActiveUser(userId);

        String nextUserId = null;
        if (request.getUserId() != null) {
            nextUserId = request.getUserId().trim();
            if (!nextUserId.equals(user.getUserId()) && userRepository.existsByUserId(nextUserId)) {
                throw new DuplicateUserIdException();
            }
        }

        String nextEmail = null;
        if (request.getEmail() != null) {
            nextEmail = request.getEmail().trim();
            if (!nextEmail.equals(user.getEmail()) && userRepository.existsByEmail(nextEmail)) {
                throw new DuplicateEmailException();
            }
        }

        if (request.getName() != null) {
            String cleanName = request.getName().trim();
            if (!cleanName.equals(user.getName()) && userRepository.existsByName(cleanName)) {
                throw new DuplicateNameException();
            }
        }

        if (request.getName() != null) {
            String cleanName = request.getName().trim();
            if (!cleanName.equals(user.getName()) && userRepository.existsByName(cleanName)) {
                throw new DuplicateNameException();
            }
        }

        user.update(
            nextUserId,
            nextEmail,
            request.getName() != null ? request.getName().trim() : null);

        return UserResponse.from(user);
    }

    @Transactional
    public void changePassword(String userId, ChangePasswordRequest request) {
        User user = findActiveUser(userId);

        if (user.getPassword() == null || !passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new InvalidCurrentPasswordException();
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new SameAsCurrentPasswordException();
        }

        user.changePassword(passwordEncoder.encode(request.getNewPassword()));
    }

    @Transactional
    public UserResponse upgradeMembership(String userId) {
        User user = findActiveUser(userId);

        user.upgradeMembership();
        return UserResponse.from(user);
    }

    private User findActiveUser(String userId) {
        return userRepository.findByUserIdAndActiveTrue(userId)
            .orElseThrow(UserNotFoundException::new);
    }
}
