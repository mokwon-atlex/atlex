package com.example.atlex.domain.post;

import com.example.atlex.domain.post.dto.request.PostDraftSaveRequest;
import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.repository.UserRepository;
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

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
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
class PostDraftControllerTest {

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
            .userId("draftOwner")
            .email("draftOwner@test.com")
            .password("pw")
            .name("초안작성자")
            .active(true)
            .build());
        ownerToken = "Bearer " + jwtProvider.createAccessToken(owner.getId());

        User other = userRepository.save(User.builder()
            .userId("draftOther")
            .email("draftOther@test.com")
            .password("pw")
            .name("다른작성자")
            .active(true)
            .build());
        otherToken = "Bearer " + jwtProvider.createAccessToken(other.getId());
    }

    @Test
    @DisplayName("비로그인 사용자는 임시 저장 목록 조회 시 401")
    void 비로그인_조회_401() throws Exception {
        mockMvc.perform(get("/api/v1/post-drafts"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("임시 저장 생성·조회·수정·삭제 및 타인 접근 차단·XSS 정제")
    void 임시저장_CRUD_권한_및_정제() throws Exception {
        PostDraftSaveRequest createRequest = new PostDraftSaveRequest(
            null,
            "<b>초안 제목</b>",
            "초안 설명",
            "<p>안전한 본문</p><script>alert(1)</script>",
            List.of("Spring", "JPA"),
            true);

        String createResponse = mockMvc.perform(post("/api/v1/post-drafts")
            .header("Authorization", ownerToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(createRequest)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.title").value("초안 제목"))
            .andExpect(jsonPath("$.data.content", containsString("안전한 본문")))
            .andExpect(jsonPath("$.data.content", not(containsString("<script>"))))
            .andExpect(jsonPath("$.data.tags[0]").value("Spring"))
            .andReturn()
            .getResponse()
            .getContentAsString();

        Long draftId = objectMapper.readTree(createResponse).path("data").path("id").asLong();

        mockMvc.perform(get("/api/v1/post-drafts")
            .header("Authorization", ownerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].id").value(draftId))
            .andExpect(jsonPath("$.data[0].title").value("초안 제목"));

        PostDraftSaveRequest updateRequest = new PostDraftSaveRequest(
            3L,
            "수정된 초안 제목",
            "수정된 설명",
            "<p>" + "가나다라 ".repeat(2000) + "</p>",
            List.of("Next.js"),
            false);

        mockMvc.perform(put("/api/v1/post-drafts/" + draftId)
            .header("Authorization", otherToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(updateRequest)))
            .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/post-drafts/" + draftId)
            .header("Authorization", ownerToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(updateRequest)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.title").value("수정된 초안 제목"))
            .andExpect(jsonPath("$.data.categoryId").value(3))
            .andExpect(jsonPath("$.data.isPublic").value(false))
            .andExpect(jsonPath("$.data.tags[0]").value("Next.js"));

        mockMvc.perform(delete("/api/v1/post-drafts/" + draftId)
            .header("Authorization", otherToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/post-drafts/" + draftId)
            .header("Authorization", ownerToken))
            .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/v1/post-drafts/" + draftId)
            .header("Authorization", ownerToken))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.code").value("POST_DRAFT_NOT_FOUND"));
    }
}
