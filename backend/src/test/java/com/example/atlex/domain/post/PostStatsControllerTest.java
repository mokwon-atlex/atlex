package com.example.atlex.domain.post;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.atlex.domain.category.entity.Category;
import com.example.atlex.domain.category.repository.CategoryRepository;
import com.example.atlex.domain.comment.entity.Comment;
import com.example.atlex.domain.comment.repository.CommentRepository;
import com.example.atlex.domain.follow.entity.Follow;
import com.example.atlex.domain.follow.repository.FollowRepository;
import com.example.atlex.domain.post.entity.Post;
import com.example.atlex.domain.post.repository.PostRepository;
import com.example.atlex.domain.user.entity.User;
import com.example.atlex.domain.user.repository.UserRepository;
import com.example.atlex.global.security.jwt.JwtProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Transactional
class PostStatsControllerTest {

    @Autowired
    WebApplicationContext context;
    @Autowired
    JwtProvider jwtProvider;
    @Autowired
    UserRepository userRepository;
    @Autowired
    CategoryRepository categoryRepository;
    @Autowired
    PostRepository postRepository;
    @Autowired
    CommentRepository commentRepository;
    @Autowired
    FollowRepository followRepository;

    private MockMvc mockMvc;
    private User author;
    private User reader;
    private String authorToken;
    private String readerToken;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(SecurityMockMvcConfigurers.springSecurity())
            .build();

        author = userRepository.saveAndFlush(User.builder()
            .userId("stats_author")
            .email("stats_author@test.com")
            .password("pw")
            .name("통계작성자")
            .active(true)
            .build());
        reader = userRepository.saveAndFlush(User.builder()
            .userId("stats_reader")
            .email("stats_reader@test.com")
            .password("pw")
            .name("독자")
            .active(true)
            .build());

        authorToken = jwtProvider.createAccessToken(author.getId());
        readerToken = jwtProvider.createAccessToken(reader.getId());
    }

    @Test
    @DisplayName("비로그인 상태에서 블로그 통계 조회 시 401 반환")
    void getMyBlogStats_unauthenticated() throws Exception {
        mockMvc.perform(get("/api/v1/posts/me/stats"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("AUTHENTICATION_ERROR"));
    }

    @Test
    @DisplayName("게시글이 없는 사용자도 0 집계와 최근 6개월 슬롯을 정상 반환한다")
    void getMyBlogStats_empty() throws Exception {
        followRepository.saveAndFlush(Follow.builder().follower(author).following(reader).build());

        mockMvc.perform(get("/api/v1/posts/me/stats")
            .header("Authorization", "Bearer " + readerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.summary.totalPosts").value(0))
            .andExpect(jsonPath("$.data.summary.publicPosts").value(0))
            .andExpect(jsonPath("$.data.summary.privatePosts").value(0))
            .andExpect(jsonPath("$.data.summary.totalHits").value(0))
            .andExpect(jsonPath("$.data.summary.totalLikes").value(0))
            .andExpect(jsonPath("$.data.summary.totalComments").value(0))
            .andExpect(jsonPath("$.data.summary.followerCount").value(1))
            .andExpect(jsonPath("$.data.summary.followingCount").value(0))
            .andExpect(jsonPath("$.data.topPosts.length()").value(0))
            .andExpect(jsonPath("$.data.categoryStats.length()").value(0))
            .andExpect(jsonPath("$.data.monthlyPosts.length()").value(6));
    }

    @Test
    @DisplayName("공개·비공개·삭제 글, 활성·삭제 댓글, 카테고리 분포, 인기 글 TOP 5와 팔로우를 정확히 집계한다")
    void getMyBlogStats_aggregatesCorrectly() throws Exception {
        Category backend = categoryRepository.saveAndFlush(Category.builder()
            .user(author)
            .name("백엔드")
            .build());

        Post top1 = postRepository.saveAndFlush(Post.builder()
            .user(author)
            .category(backend)
            .title("인기 글 1위")
            .content("본문 1")
            .hits(120)
            .likes(15)
            .isPublic(true)
            .build());
        Post top2 = postRepository.saveAndFlush(Post.builder()
            .user(author)
            .category(backend)
            .title("인기 글 2위")
            .content("본문 2")
            .hits(80)
            .likes(10)
            .isPublic(true)
            .build());
        Post privatePost = postRepository.saveAndFlush(Post.builder()
            .user(author)
            .title("비공개 초안")
            .content("본문 3")
            .hits(20)
            .likes(1)
            .isPublic(false)
            .build());
        // 삭제된 게시글은 집계에서 제외되어야 한다.
        postRepository.saveAndFlush(Post.builder()
            .user(author)
            .category(backend)
            .title("삭제된 글")
            .content("삭제 본문")
            .hits(999)
            .likes(99)
            .isPublic(true)
            .isDeleted(true)
            .build());

        commentRepository.saveAndFlush(Comment.builder()
            .post(top1)
            .user(reader)
            .content("활성 댓글 1")
            .build());
        commentRepository.saveAndFlush(Comment.builder()
            .post(top1)
            .user(author)
            .content("활성 댓글 2")
            .build());
        // 삭제된 댓글은 집계에서 제외되어야 한다.
        commentRepository.saveAndFlush(Comment.builder()
            .post(top2)
            .user(reader)
            .content("삭제된 댓글")
            .isDeleted(true)
            .build());
        commentRepository.saveAndFlush(Comment.builder()
            .post(privatePost)
            .user(author)
            .content("비공개 글 메모 댓글")
            .build());

        followRepository.saveAndFlush(Follow.builder().follower(reader).following(author).build());

        mockMvc.perform(get("/api/v1/posts/me/stats")
            .header("Authorization", "Bearer " + authorToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.summary.totalPosts").value(3))
            .andExpect(jsonPath("$.data.summary.publicPosts").value(2))
            .andExpect(jsonPath("$.data.summary.privatePosts").value(1))
            .andExpect(jsonPath("$.data.summary.totalHits").value(220))
            .andExpect(jsonPath("$.data.summary.totalLikes").value(26))
            .andExpect(jsonPath("$.data.summary.totalComments").value(3))
            .andExpect(jsonPath("$.data.summary.followerCount").value(1))
            .andExpect(jsonPath("$.data.summary.followingCount").value(0))
            .andExpect(jsonPath("$.data.topPosts.length()").value(3))
            .andExpect(jsonPath("$.data.topPosts[0].id").value(top1.getId()))
            .andExpect(jsonPath("$.data.topPosts[0].commentCount").value(2))
            .andExpect(jsonPath("$.data.topPosts[0].isPublic").value(true))
            .andExpect(jsonPath("$.data.topPosts[1].id").value(top2.getId()))
            .andExpect(jsonPath("$.data.topPosts[2].id").value(privatePost.getId()))
            .andExpect(jsonPath("$.data.topPosts[2].isPublic").value(false))
            .andExpect(jsonPath("$.data.categoryStats.length()").value(2))
            .andExpect(jsonPath("$.data.categoryStats[0].categoryName").value("백엔드"))
            .andExpect(jsonPath("$.data.categoryStats[0].postCount").value(2))
            .andExpect(jsonPath("$.data.categoryStats[0].totalHits").value(200))
            .andExpect(jsonPath("$.data.categoryStats[1].categoryName").value("미분류"))
            .andExpect(jsonPath("$.data.categoryStats[1].postCount").value(1))
            .andExpect(jsonPath("$.data.monthlyPosts.length()").value(6))
            .andExpect(jsonPath("$.data.monthlyPosts[5].postCount").value(3))
            .andExpect(jsonPath("$.data.monthlyPosts[5].totalHits").value(220));
    }
}
