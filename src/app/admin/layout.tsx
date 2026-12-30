import { AdminShell } from "@/components/admin/shell";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const enquiryCount = can(user.role, "enquiries")
    ? (await db.one<{ n: number }>("select count(*)::int as n from enquiries where status = 'new'"))?.n ?? 0
    : 0;
  return (
    <AdminShell role={user.role} name={user.full_name} enquiryCount={enquiryCount}>
      {children}
    </AdminShell>
  );
}
