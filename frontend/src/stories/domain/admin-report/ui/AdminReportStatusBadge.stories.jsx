import { AdminReportStatusBadge } from '@/components/domain/admin-report/ui/AdminReportStatusBadge';

export default {
  title: 'Domain/AdminReport/AdminReportStatusBadge',
  component: AdminReportStatusBadge,
};

export const Pending = {
  args: { status: 'PENDING' },
};

export const Resolved = {
  args: { status: 'RESOLVED' },
};

export const Rejected = {
  args: { status: 'REJECTED' },
};
