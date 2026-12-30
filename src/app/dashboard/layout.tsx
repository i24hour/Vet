import { AppShell } from "@/components/shell";
import { studentNav } from "@/components/student/nav";
import { unreadCount } from "@/components/student/data";
import { Logo } from "@/components/ui";
import { isStaff, labelRole } from "@/components/student/role";
import { runBackgroundJobs } from "@/lib/http";
import { requireUser } from "@/lib/session";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/dashboard");
  runBackgroundJobs();
  const unread = await unreadCount(user.id);
  return (
    <AppShell
      logo={<Logo compact />}
      nav={studentNav(isStaff(user.role), unread)}
      root="/dashboard"
      user={{ name: user.full_name, sub: labelRole(user.role) }}
      area="Student Portal"
      bell={{ href: "/dashboard/notifications", count: unread }}
    >
      {children}
    </AppShell>
  );
}
