import { isStaff as staff, type Role } from "@/lib/rbac";
import { label } from "@/lib/format";

export const isStaff = staff;
export const labelRole = (role: Role) => (role === "student" ? "Student" : label(role));
