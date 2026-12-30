import { BlogManageSettings } from '@/components/domain/blog-option/feature/BlogManageSettings';
import BlogOptionGitHubSync from '@/components/domain/blog-option/feature/BlogOptionGitHubSync';
import { BlogStatsDashboard } from '@/components/domain/blog-option/feature/BlogStatsDashboard';
import { DeleteAccountForm } from '@/components/domain/option/feature/DeleteAccountForm';
import { NotificationSettingForm } from '@/components/domain/option/feature/NotificationSettingForm';
import { PasswordSettingForm } from '@/components/domain/option/feature/PasswordSettingForm';
import { PolicySettingForm } from '@/components/domain/option/feature/PolicySettingForm';
import { ProfileSettingForm } from '@/components/domain/option/feature/ProfileSettingForm';

function OptionContent({ activeMenu, hasPassword = true }) {
  return (
    <div className="h-fit">
      {activeMenu === 'profile' && <ProfileSettingForm />}
      {activeMenu === 'password' && <PasswordSettingForm hasPassword={hasPassword} />}
      {activeMenu === 'notification' && <NotificationSettingForm />}
      {activeMenu === 'blog' && <BlogManageSettings />}
      {activeMenu === 'stats' && <BlogStatsDashboard />}
      {activeMenu === 'github' && <BlogOptionGitHubSync />}
      {activeMenu === 'policy' && <PolicySettingForm />}
      {activeMenu === 'delete' && <DeleteAccountForm />}
    </div>
  );
}

export { OptionContent };
