import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WhiteboardPage } from '@/components/domain/whiteboard/feature/WhiteboardPage';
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
  },
};

export const Default = {};
