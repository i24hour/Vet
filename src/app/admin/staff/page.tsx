import { ActionButton, ActionForm, Field, Hidden, Modal, Select } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { date, label } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function StaffPage() {
  const user = await requireStaff("staff");
  const rows = await db.query("select id, full_name, email, mobile, role, status, created_at from users where role <> 'student' order by role, full_name");

  return (
    <>
      <PageHeader
        title="Staff"
        description="Create administrator and faculty accounts. New staff receive a password reset email."
        actions={
          <Modal trigger="Add staff" title="Add staff account">
            <ActionForm action="admin.staff.create" submit="Create account" className="space-y-4">
              <Field label="Full name" name="full_name" required />
              <Field label="Email" name="email" type="email" required />
              <Field label="Mobile" name="mobile" />
              <Select label="Role" name="role" defaultValue="faculty" options={[{ value: "faculty", label: "Faculty" }, { value: "admin", label: "Admin" }, { value: "super_admin", label: "Super Admin" }]} />
            </ActionForm>
          </Modal>
        }
      />
      {rows.length === 0 ? <div className="card"><Empty title="No staff accounts">Create the first staff account.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium text-navy">{s.full_name}<p className="text-xs text-muted">{s.email}</p></td>
                  <td>{label(s.role)}</td>
                  <td><Status value={s.status} /></td>
                  <td>{date(s.created_at)}</td>
                  <td>
                    <div className="flex flex-wrap justify-end gap-2">
                      <ActionForm action="admin.staff.role" submit="Update role" submitClass="btn btn-quiet btn-sm" className="flex items-end gap-2">
                        <Hidden name="id" value={s.id} />
                        <Select label="Role" name="role" defaultValue={s.role} options={[{ value: "super_admin", label: "Super Admin" }, { value: "admin", label: "Admin" }, { value: "faculty", label: "Faculty" }, { value: "student", label: "Student" }]} wrap="w-40" />
                      </ActionForm>
                      {s.id !== user.id && (s.status === "active"
                        ? <ActionButton action="admin.staff.suspend" data={{ id: s.id }} className="btn btn-danger-quiet btn-sm" confirm="Suspend this staff account and sign them out?">Suspend</ActionButton>
                        : <ActionButton action="admin.staff.reactivate" data={{ id: s.id }} className="btn btn-quiet btn-sm">Reactivate</ActionButton>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </>
  );
}
