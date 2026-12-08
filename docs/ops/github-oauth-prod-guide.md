# GitHub OAuth2 및 블로그 백업 운영 설정 가이드

실서비스 운영 시 GitHub 로그인과 `.md` 블로그 백업 연동을 안전하게 구성하기 위한 기준 문서입니다.

## 1. GitHub OAuth App 분리 원칙

GitHub OAuth App은 1개당 `Authorization callback URL`을 1개만 등록할 수 있으며, 로그인과 `.md` 백업은 요청하는 권한(scope)이 다릅니다. 따라서 **용도·환경별로 OAuth App을 분리해 발급**하는 것을 권장합니다.

| 용도 | 환경변수 접두사 | 요청 Scope | Callback URL |
| --- | --- | --- | --- |
| **회원 로그인** (운영) | `OAUTH2_GITHUB_*` | `read:user`, `user:email` | `https://<운영-도메인>/login/oauth2/code/github` |
| **블로그 `.md` 백업** (운영) | `GITHUB_*` | `repo`, `user:email` | `https://<운영-도메인>/blog_option` |

* 로컬 개발용(`http://localhost:3000`)과 실서비스 운영용 OAuth App을 분리하면 배포·개발 중 콜백 충돌을 방지할 수 있습니다.
* Google / Kakao 로그인을 아직 사용하지 않을 때는 `OAUTH2_GOOGLE_CLIENT_ID=unconfigured`, `OAUTH2_KAKAO_CLIENT_ID=unconfigured` 상태를 유지합니다.

## 2. 운영 서버 보안 체크리스트

1. **필수 비밀키 난수 설정** (`backend/.env`, 절대 Git 커밋 금지)
   * `JWT_SECRET`: `openssl rand -base64 48` 이상 권장 (`application.yaml` 기본값 사용 금지)
   * `GITHUB_TOKEN_ENCRYPTION_KEY`: `openssl rand -base64 32` 이상 권장 (사용자 GitHub Access Token AES 암호화 키)
   * `ADMIN_PASSWORD`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`
2. **Client Secret 접근 제한**
   * 조직(`mokwon-atlex`) 내 운영용 OAuth App의 `Client Secret` 열람·재발급 권한은 운영 담당자 최소 인원으로만 제한합니다.
   * `Client ID`는 인가 URL에 포함되는 공개값이지만, `Client Secret`과 `GITHUB_TOKEN_ENCRYPTION_KEY`는 서버 환경변수로만 관리합니다.
3. **OAuth 동의 화면 브랜딩**
   * GitHub OAuth App 설정에서 서비스명, 로고, 홈페이지 URL(`https://<운영-도메인>`)을 실제 서비스 정보로 기입합니다.

## 3. 향후 보안 고도화 참고

* 현재 `.md` 백업 연동은 OAuth App의 `repo` 스코프를 사용하므로 연동 시 사용자의 전체 저장소 접근 권한을 요청합니다.
* 추후 사용자가 지정한 **특정 저장소에만** 최소 권한을 부여하려면 OAuth App 대신 **GitHub App** 방식으로 전환하는 것을 권장합니다.
