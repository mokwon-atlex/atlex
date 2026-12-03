import { expect, userEvent, within } from 'storybook/test';
import { WhiteboardGallery } from '@/components/domain/whiteboard/layout/WhiteboardGallery';
import { createTemplate } from '@/lib/whiteboard/whiteboard-utils';

const mindmapTpl = createTemplate('mindmap');
const brainstormTpl = createTemplate('brainstorm');

const sampleBoards = [
  {
    id: 1,
    title: '아키텍처 마인드맵',
    nodesJson: JSON.stringify(mindmapTpl.nodes),
    edgesJson: JSON.stringify(mindmapTpl.edges),
    updatedAt: '2026-12-02T10:00:00',
  },
  {
    id: 2,
    title: '스프린트 브레인스토밍',
    nodesJson: JSON.stringify(brainstormTpl.nodes),
    edgesJson: JSON.stringify(brainstormTpl.edges),
    updatedAt: '2026-12-01T15:30:00',
  },
  {
    id: 3,
    title: '빈 아이디어 노트',
    nodesJson: '[]',
    edgesJson: '[]',
    updatedAt: '2026-11-30T09:00:00',
  },
];

export default {
  title: 'Domain/Whiteboard/WhiteboardGallery',
  component: WhiteboardGallery,
};

export const WithBoards = {
  args: {
    boards: sampleBoards,
    isLoggedIn: true,
    onOpenBoard: () => {},
    onOpenCreateModal: () => {},
    onDeleteBoard: () => {},
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('button', { name: /새 보드/ })).toBeVisible();
    await expect(canvas.getByText('아키텍처 마인드맵')).toBeVisible();
    await expect(canvas.getByText('스프린트 브레인스토밍')).toBeVisible();

    await userEvent.type(canvas.getByLabelText('보드 검색'), '브레인');
    await expect(canvas.getByText('스프린트 브레인스토밍')).toBeVisible();
    await expect(canvas.queryByText('아키텍처 마인드맵')).toBeNull();
  },
};

export const Empty = {
  args: {
    boards: [],
    isLoggedIn: false,
    onOpenBoard: () => {},
    onOpenCreateModal: () => {},
    onDeleteBoard: () => {},
  },
};

export const WithError = {
  args: {
    boards: [],
    isLoggedIn: true,
    errorMessage: '서버 내부 오류가 발생하였습니다. (HTTP 500)',
    onRetry: () => {},
    onOpenBoard: () => {},
    onOpenCreateModal: () => {},
    onDeleteBoard: () => {},
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent('HTTP 500');
    await expect(canvas.getByRole('button', { name: '다시 시도' })).toBeVisible();
  },
};
