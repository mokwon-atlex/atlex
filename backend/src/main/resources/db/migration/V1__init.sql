CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) UNIQUE,
    email VARCHAR(255) UNIQUE,
    password VARCHAR(255),
    name VARCHAR(255),
    profile_image VARCHAR(255),
    info VARCHAR(255),
    active BOOLEAN DEFAULT TRUE,
    role VARCHAR(20) DEFAULT 'USER',
    membership_tier VARCHAR(20) DEFAULT 'FREE',
    blog_skin VARCHAR(20) DEFAULT 'DEFAULT',
    created_at DATETIME,
    updated_at DATETIME,
    fail_count INT DEFAULT 0,
    locked_until DATETIME,
    terms_agreed BOOLEAN,
    privacy_agreed BOOLEAN,
    marketing_agreed BOOLEAN DEFAULT FALSE,
    agreed_at DATETIME
);

CREATE TABLE social_accounts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    provider VARCHAR(20) NOT NULL,
    provider_id VARCHAR(120) NOT NULL,
    email VARCHAR(255),
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_social_accounts_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT uk_social_provider_id
        UNIQUE (provider, provider_id)
);

CREATE TABLE follows (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    follower_id BIGINT NOT NULL,
    following_id BIGINT NOT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_follows_follower
        FOREIGN KEY (follower_id) REFERENCES users(id),
    CONSTRAINT fk_follows_following
        FOREIGN KEY (following_id) REFERENCES users(id),
    CONSTRAINT uk_follows_pair
        UNIQUE (follower_id, following_id)
);

CREATE INDEX idx_follows_follower_id
    ON follows(follower_id);

CREATE INDEX idx_follows_following_id
    ON follows(following_id);

CREATE TABLE notification_settings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    comment_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    like_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    follow_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    notice_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at DATETIME,
    CONSTRAINT fk_notification_settings_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT uk_notification_settings_user
        UNIQUE (user_id)
);

CREATE TABLE refresh_token (
    id BIGINT PRIMARY KEY,
    token VARCHAR(255) NOT NULL,
    expired_date DATETIME NOT NULL
);

CREATE TABLE categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    CONSTRAINT fk_categories_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT uk_categories_user_name
        UNIQUE (user_id, name)
);

CREATE INDEX idx_categories_user_id_id
    ON categories(user_id, id);

CREATE TABLE posts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    category_id BIGINT,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(255),
    content TEXT NOT NULL,
    thumbnail_url VARCHAR(255),
    hits INT NOT NULL DEFAULT 0,
    likes INT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME,
    updated_at DATETIME,
    CONSTRAINT fk_posts_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_posts_category
        FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE INDEX idx_posts_user_id
    ON posts(user_id);

CREATE INDEX idx_posts_category_id
    ON posts(category_id);

CREATE TABLE post_drafts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    category_id BIGINT,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(300),
    content MEDIUMTEXT NOT NULL,
    tags_json TEXT NOT NULL,
    is_public BOOLEAN NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_post_drafts_user
        FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE tags (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE post_tags (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    post_id BIGINT NOT NULL,
    tag_id BIGINT NOT NULL,
    CONSTRAINT fk_post_tags_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_post_tags_post
        FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_post_tags_tag
        FOREIGN KEY (tag_id) REFERENCES tags(id)
);

CREATE INDEX idx_post_tags_user_id_tag_id
    ON post_tags(user_id, tag_id);

CREATE INDEX idx_post_tags_post_id
    ON post_tags(post_id);

CREATE TABLE keywords (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    document_frequency INT NOT NULL DEFAULT 0
);

CREATE TABLE post_keywords (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    keyword_id BIGINT NOT NULL,
    title_count INT NOT NULL,
    content_count INT NOT NULL,
    tag_count INT NOT NULL,
    weight DOUBLE NOT NULL,
    CONSTRAINT fk_post_keywords_post
        FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_post_keywords_keyword
        FOREIGN KEY (keyword_id) REFERENCES keywords(id),
    CONSTRAINT uk_post_keywords_post_keyword
        UNIQUE (post_id, keyword_id)
);

CREATE INDEX idx_post_keywords_post_weight
    ON post_keywords(post_id, weight);

CREATE INDEX idx_post_keywords_keyword_weight
    ON post_keywords(keyword_id, weight);

CREATE TABLE comments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    parent_id BIGINT,
    content VARCHAR(1000) NOT NULL,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME,
    updated_at DATETIME,
    CONSTRAINT fk_comments_post
        FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_comments_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_comments_parent
        FOREIGN KEY (parent_id) REFERENCES comments(id)
);

CREATE INDEX idx_comments_post_id
    ON comments(post_id);

CREATE INDEX idx_comments_post_deleted_created_id
    ON comments(post_id, is_deleted, created_at, id);

CREATE TABLE post_relations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_post_id BIGINT NOT NULL,
    target_post_id BIGINT NOT NULL,
    score DOUBLE NOT NULL,
    shared_keywords VARCHAR(1000) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    CONSTRAINT fk_post_relations_source_post
        FOREIGN KEY (source_post_id) REFERENCES posts(id),
    CONSTRAINT fk_post_relations_target_post
        FOREIGN KEY (target_post_id) REFERENCES posts(id),
    CONSTRAINT uk_post_relations_source_target
        UNIQUE (source_post_id, target_post_id)
);

CREATE INDEX idx_post_relations_source_score
    ON post_relations(source_post_id, score);

CREATE INDEX idx_post_relations_target
    ON post_relations(target_post_id);

CREATE TABLE post_likes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    created_at DATETIME,
    CONSTRAINT fk_post_likes_post
        FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_post_likes_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT uk_post_likes_user_post
        UNIQUE (user_id, post_id)
);

CREATE INDEX idx_post_likes_post_id
    ON post_likes(post_id);

CREATE TABLE post_favorites (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    created_at DATETIME,
    CONSTRAINT fk_post_favorites_post
        FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_post_favorites_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT uk_post_favorites_user_post
        UNIQUE (user_id, post_id)
);

CREATE INDEX idx_post_favorites_user_created
    ON post_favorites(user_id, created_at, id);

CREATE TABLE reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reporter_id BIGINT NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id BIGINT NOT NULL,
    reason VARCHAR(20) NOT NULL,
    description VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    processed_by BIGINT,
    result_memo VARCHAR(500),
    processed_at DATETIME,
    created_at DATETIME,
    CONSTRAINT fk_reports_reporter
        FOREIGN KEY (reporter_id) REFERENCES users(id),
    CONSTRAINT fk_reports_processed_by
        FOREIGN KEY (processed_by) REFERENCES users(id),
    CONSTRAINT uk_reports_reporter_target
        UNIQUE (reporter_id, target_type, target_id)
);

CREATE INDEX idx_reports_status_created
    ON reports(status, created_at);

CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT NOT NULL,
    actor_id BIGINT NOT NULL,
    type VARCHAR(30) NOT NULL,
    post_id BIGINT,
    comment_id BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME,
    CONSTRAINT fk_notifications_recipient
        FOREIGN KEY (recipient_id) REFERENCES users(id),
    CONSTRAINT fk_notifications_actor
        FOREIGN KEY (actor_id) REFERENCES users(id),
    CONSTRAINT fk_notifications_post
        FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_notifications_comment
        FOREIGN KEY (comment_id) REFERENCES comments(id),
    CONSTRAINT uk_notifications_recipient_type_comment
        UNIQUE (recipient_id, type, comment_id)
);

CREATE INDEX idx_notifications_recipient_created
    ON notifications(recipient_id, created_at);

CREATE TABLE whiteboards (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(120) NOT NULL,
    nodes_json TEXT NOT NULL,
    edges_json TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_whiteboards_user
        FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE github_sync_configs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    encrypted_access_token VARCHAR(1000) NOT NULL,
    github_username VARCHAR(100),
    github_email VARCHAR(200),
    github_avatar_url VARCHAR(500),
    repository_name VARCHAR(200),
    branch_name VARCHAR(100) NOT NULL DEFAULT 'main',
    directory_path VARCHAR(255) NOT NULL DEFAULT 'posts/',
    delete_option VARCHAR(30) NOT NULL DEFAULT 'DELETE_FILE',
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    sync_status VARCHAR(30) NOT NULL DEFAULT 'IDLE',
    last_sync_at DATETIME,
    last_error_message VARCHAR(1000),
    created_at DATETIME,
    updated_at DATETIME,
    CONSTRAINT fk_github_sync_configs_user
        FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE github_sync_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    post_id BIGINT,
    post_title VARCHAR(255),
    sync_type VARCHAR(30) NOT NULL,
    target_path VARCHAR(500),
    status VARCHAR(30) NOT NULL,
    retry_count INT NOT NULL DEFAULT 0,
    error_message VARCHAR(1000),
    commit_sha VARCHAR(100),
    created_at DATETIME
);

CREATE INDEX idx_github_sync_logs_user_created
    ON github_sync_logs(user_id, created_at DESC);
