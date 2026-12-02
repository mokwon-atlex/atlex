# 화이트보드 (마인드맵 · 브레인스토밍) 기획 및 설계

## 1. 배경 및 위치
- **진입 경로**: 프로필 메뉴(`ProfileMenu`)의 `그래프 뷰` → `태그 목록` 아래에 **`화이트보드`(`/whiteboard`)** 메뉴를 배치하고, 그래프 뷰 상단 툴바에서도 바로 이동할 수 있도록 연결합니다.
- **목적**: 게시글 지식 그래프 탐색 흐름에 이어서, 사용자가 아이디어를 시각화하고 마인드맵·브레인스토밍·간단한 다이어그램(Draw.io 스타일)을 그릴 수 있는 작업 공간을 제공합니다.
- **제약 준수**: 추가 외부 npm 패키지 없이 기존 스택(React, Tailwind CSS, Lucide Icons, SVG/Pointer Events, TanStack Query)만으로 구현합니다.

## 2. 핵심 기능 기획
1. **도구 및 도형 (Draw.io 스타일)**:
   - 선택/이동(`select`), 캔버스 이동(`pan`), 노드 간 연결(`connect`)
   - 도형 5종: 마인드맵 노드(`mind`), 스티커 메모(`note`), 사각형(`rect`), 분기 마름모(`diamond`), 원형(`circle`)
2. **노드·연결선 편집**:
   - 노드 드래그 이동, 더블클릭 인라인 텍스트 편집, 색상 팔레트(6종) 변경, 삭제(`Delete`/`Backspace`)
   - 연결선(곡선 베지어 + 화살표 마커) 생성, 연결선 클릭 선택 후 라벨 편집 및 삭제
3. **캔버스 제어 및 편의 기능**:
   - 확대/축소(휠/버튼), 화면 맞춤, 실행 취소/다시 실행(`Undo`/`Redo`)
   - 빠른 시작 템플릿 3종(빈 보드, 마인드맵, 브레인스토밍)
   - SVG 파일 내보내기 및 JSON 내보내기
4. **저장 정책**:
   - **로그인 사용자**: 백엔드 `/api/v1/whiteboards` API를 통해 다중 보드 생성·조회·수정·삭제 지원
   - **비로그인 사용자**: `localStorage` 자동 저장으로 별도 가입 없이 즉시 체험 가능

## 3. 시스템 설계

### 3.1 백엔드 (`com.example.atlex.domain.whiteboard`)
- **엔티티 `Whiteboard`**: `id`, `user(ManyToOne)`, `title`, `nodesJson(TEXT)`, `edgesJson(TEXT)`, `createdAt`, `updatedAt`
- **API 엔드포인트 (`/api/v1/whiteboards`)** — `WhiteboardControllerDocs`에 Swagger 명세 정의:
  - `GET /api/v1/whiteboards` : 내 화이트보드 목록 조회 (최신 수정순)
  - `POST /api/v1/whiteboards` : 화이트보드 생성
  - `GET /api/v1/whiteboards/{whiteboardId}` : 화이트보드 상세 조회 (소유자 검증)
  - `PUT /api/v1/whiteboards/{whiteboardId}` : 화이트보드 제목·노드·엣지 저장 (소유자 검증)
  - `DELETE /api/v1/whiteboards/{whiteboardId}` : 화이트보드 삭제 (소유자 검증)

### 3.2 프론트엔드
- **API**: `frontend/src/lib/api/whiteboards.js`
- **Hooks**: `frontend/src/hooks/queries/whiteboards/useWhiteboards.js`
- **컴포넌트 (`frontend/src/components/domain/whiteboard/`)**:
  - `feature/WhiteboardPage.jsx` : 보드 전환, 서버/로컬 저장, Undo/Redo, 템플릿/내보내기 상태 관리
  - `feature/WhiteboardCanvas.jsx` : SVG 연결선·화살표 + 인터랙티브 노드 캔버스
  - `layout/WhiteboardToolbar.jsx` : 보드 선택, 제목, 저장, Undo/Redo, 줌, 내보내기 툴바
  - `layout/WhiteboardToolPalette.jsx` : 도구·도형 팔레트 및 선택 요소 속성 패널
- **Storybook**: `frontend/src/stories/domain/whiteboard/`에 주요 UI/Feature 스토리 등록
