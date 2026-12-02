import { WhiteboardToolbar } from '@/components/domain/whiteboard/layout/WhiteboardToolbar';

export default {
  title: 'Domain/Whiteboard/WhiteboardToolbar',
  component: WhiteboardToolbar,
};

export const Guest = {
  args: {
    title: '마인드맵 보드',
    isLoggedIn: false,
    isDirty: true,
    canUndo: true,
    canRedo: false,
    zoom: 1,
  },
};

export const LoggedIn = {
  args: {
    boards: [
      { id: 1, title: '아키텍처 브레인스토밍' },
      { id: 2, title: '스프링 시큐리티 정리' },
    ],
    activeBoardId: 1,
    title: '아키텍처 브레인스토밍',
    isLoggedIn: true,
    isDirty: false,
    canUndo: true,
    canRedo: true,
    zoom: 1.15,
    onBackToGallery: () => {},
  },
};
