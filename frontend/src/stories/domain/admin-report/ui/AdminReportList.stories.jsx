import { AdminReportList } from '@/components/domain/admin-report/ui/AdminReportList';

const sampleReports = [
  {
    id: 1,
    targetType: 'POST',
    targetId: 42,
    reason: 'SPAM',
    status: 'PENDING',
    reporterName: '홍길동',
    reporterUserId: 'hong',
    createdAt: '2026-09-20T10:30:00',
  },
  {
    id: 2,
    targetType: 'COMMENT',
    targetId: 17,
    reason: 'ABUSE',
    status: 'RESOLVED',
    reporterName: '김철수',
    reporterUserId: 'kim',
    createdAt: '2026-09-21T14:15:00',
  },
];

export default {
  title: 'Domain/AdminReport/AdminReportList',
  component: AdminReportList,
};

export const Default = {
  args: {
    reports: sampleReports,
    selectedReportId: 1,
    onSelect: () => {},
    page: 0,
    totalPages: 2,
    onPageChange: () => {},
  },
};

export const Empty = {
  args: {
    reports: [],
    selectedReportId: null,
    onSelect: () => {},
    page: 0,
    totalPages: 0,
    onPageChange: () => {},
  },
};
