import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReportButton } from '@/components/domain/report/ui/ReportButton';
import { useAuthStore } from '@/store/authStore';

export default {
  title: 'Domain/Report/ReportButton',
  component: ReportButton,
  decorators: [
    (Story) => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      return createElement(QueryClientProvider, { client }, createElement(Story));
    },
  ],
  beforeEach: () => {
    useAuthStore.setState({
      isLoggedIn: true,
      user: { userId: 'viewer1', role: 'USER' },
      accessToken: 'token',
      refreshToken: 'refresh',
    });
  },
};

export const PostReport = {
  args: {
    targetType: 'POST',
    targetId: 101,
    authorUserId: 'author1',
  },
};

export const CommentReport = {
  args: {
    targetType: 'COMMENT',
    targetId: 202,
    authorUserId: 'author1',
    size: 'xs',
  },
};
