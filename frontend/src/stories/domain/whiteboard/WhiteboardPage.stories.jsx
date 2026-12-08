import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { WhiteboardPage } from '@/components/domain/whiteboard/feature/WhiteboardPage';
import { WHITEBOARD_LOCAL_LIST_KEY, WHITEBOARD_STORAGE_KEY } from '@/lib/whiteboard/whiteboard-utils';
import { useAuthStore } from '@/store/authStore';

export default {
  title: 'Domain/Whiteboard/WhiteboardPage',
  component: WhiteboardPage,
  decorators: [
    (Story) => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      return createElement(QueryClientProvider, { client }, createElement(Story));
    },
  ],
  beforeEach: () => {
    useAuthStore.setState({ isLoggedIn: false, user: null, accessToken: null, refreshToken: null });
    window.localStorage.removeItem(WHITEBOARD_LOCAL_LIST_KEY);
    window.localStorage.removeItem(WHITEBOARD_STORAGE_KEY);
  },
};

export const Default = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // 1) 기본 진입 시 굿노트·태그 목록 스타일의 화이트보드 갤러리와 새 보드 카드가 보인다.
    await expect(canvas.getByRole('heading', { name: '화이트보드' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /새 보드/ }));

    // 2) 새 보드 모달에서 마인드맵 템플릿을 선택해 생성하면 캔버스 편집 화면으로 진입한다.
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /마인드맵/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: '만들기' }));

    await waitFor(() => expect(canvas.getByRole('button', { name: '보드 목록' })).toBeVisible());

    // 3) 보드 목록으로 돌아오면 방금 만든 보드가 카드 그리드에 노출된다.
    await userEvent.click(canvas.getByRole('button', { name: '보드 목록' }));
    await waitFor(() => expect(canvas.getByText('마인드맵 보드')).toBeVisible());
  },
};

export const NodeTextAndUndo = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: /새 보드/ }));
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: '만들기' }));

    await waitFor(() => expect(canvas.getByRole('button', { name: '사각형 추가' })).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: '사각형 추가' }));

    const nodeText = await canvas.findByText('노드');
    await userEvent.dblClick(nodeText);

    const textarea = await canvas.findByDisplayValue('노드');
    await userEvent.clear(textarea);
    await userEvent.type(textarea, '아주 긴 텍스트를 입력해도 노드를 벗어나지 않고 자동 줄바꿈됩니다{Enter}');

    await waitFor(() =>
      expect(canvas.getByText('아주 긴 텍스트를 입력해도 노드를 벗어나지 않고 자동 줄바꿈됩니다')).toBeVisible(),
    );

    // 실행 취소(Undo) 시 이전 텍스트("노드")로 복구되어야 한다.
    await userEvent.click(canvas.getByRole('button', { name: '실행 취소' }));
    await waitFor(() => expect(canvas.getByText('노드')).toBeVisible());

    // 다시 실행(Redo) 시 수정된 텍스트로 복구되어야 한다.
    await userEvent.click(canvas.getByRole('button', { name: '다시 실행' }));
    await waitFor(() =>
      expect(canvas.getByText('아주 긴 텍스트를 입력해도 노드를 벗어나지 않고 자동 줄바꿈됩니다')).toBeVisible(),
    );
  },
};
