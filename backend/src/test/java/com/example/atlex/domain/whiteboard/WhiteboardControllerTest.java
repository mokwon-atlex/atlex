package com.example.atlex.domain.whiteboard;

import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.repository.UserRepository;
import com.example.atlex.domain.whiteboard.dto.request.WhiteboardSaveRequest;
import com.example.atlex.global.security.jwt.JwtProvider;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Transactional
class WhiteboardControllerTest {

    @Autowired
    WebApplicationContext context;
    @Autowired
    JwtProvider jwtProvider;
    @Autowired
    UserRepository userRepository;
    @Autowired
    ObjectMapper objectMapper;

    private MockMvc mockMvc;
    private String ownerToken;
    private String otherToken;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(SecurityMockMvcConfigurers.springSecurity())
            .build();

        User owner = userRepository.save(User.builder()
            .userId("wbOwner")
            .email("wbOwner@test.com")
            .password("pw")
            .name("화이트보드오너")
            .active(true)
            .build());
        ownerToken = "Bearer " + jwtProvider.createAccessToken(owner.getId());

        User other = userRepository.save(User.builder()
            .userId("wbOther")
            .email("wbOther@test.com")
            .password("pw")
            .name("다른유저")
            .active(true)
            .build());
        otherToken = "Bearer " + jwtProvider.createAccessToken(other.getId());
    }

    @Test
    @DisplayName("비로그인 사용자는 화이트보드 목록 조회 시 401")
    void 비로그인_401() throws Exception {
        mockMvc.perform(get("/api/v1/whiteboards"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("화이트보드 생성·조회·수정·삭제 및 타인 접근 차단")
    void 화이트보드_CRUD_및_권한() throws Exception {
        WhiteboardSaveRequest createRequest = new WhiteboardSaveRequest(
            "아키텍처 브레인스토밍",
            "[{\"id\":\"n1\",\"type\":\"mind\",\"text\":\"핵심 주제\"}]",
            "[]");

        String createResponse = mockMvc.perform(post("/api/v1/whiteboards")
            .header("Authorization", ownerToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(createRequest)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.title").value("아키텍처 브레인스토밍"))
            .andReturn()
            .getResponse()
            .getContentAsString();

        Long boardId = objectMapper.readTree(createResponse).path("data").path("id").asLong();

        mockMvc.perform(get("/api/v1/whiteboards")
            .header("Authorization", ownerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].id").value(boardId))
            .andExpect(jsonPath("$.data[0].nodesJson").value("[{\"id\":\"n1\",\"type\":\"mind\",\"text\":\"핵심 주제\"}]"))
            .andExpect(jsonPath("$.data[0].edgesJson").value("[]"));

        mockMvc.perform(get("/api/v1/whiteboards/" + boardId)
            .header("Authorization", otherToken))
            .andExpect(status().isForbidden());

        WhiteboardSaveRequest updateRequest = new WhiteboardSaveRequest(
            "수정된 마인드맵",
            "[{\"id\":\"n1\",\"type\":\"mind\",\"text\":\"변경됨\"}]",
            "[{\"id\":\"e1\",\"from\":\"n1\",\"to\":\"n2\"}]");

        mockMvc.perform(put("/api/v1/whiteboards/" + boardId)
            .header("Authorization", ownerToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(updateRequest)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.title").value("수정된 마인드맵"));

        mockMvc.perform(delete("/api/v1/whiteboards/" + boardId)
            .header("Authorization", ownerToken))
            .andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("잘못된 JSON 본문 요청은 500이 아닌 400 VALIDATION_ERROR를 반환한다")
    void 잘못된_JSON_요청_400() throws Exception {
        mockMvc.perform(post("/api/v1/whiteboards")
            .header("Authorization", ownerToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{invalid-json"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("존재하지 않는 API 경로 요청은 500이 아닌 404 RESOURCE_NOT_FOUND를 반환한다")
    void 존재하지_않는_경로_404() throws Exception {
        mockMvc.perform(get("/api/v1/whiteboards-not-found")
            .header("Authorization", ownerToken))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }
}
