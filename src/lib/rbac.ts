export type Role = "super_admin" | "admin" | "faculty" | "student";

export type Permission =
  | "content" // course content, tests, live classes (faculty: assigned courses only)
  | "courses" // create, price, publish, archive courses
  | "students"
  | "enquiries"
  | "payments"
  | "refunds"
  | "marketing" // announcements, faqs, banners, coupons, articles, testimonials
  | "reports"
  | "settings"
  | "staff"
  | "audit";

const GRANTS: Record<Role, Permission[]> = {
  super_admin: ["content", "courses", "students", "enquiries", "payments", "refunds", "marketing", "reports", "settings", "staff", "audit"],
  admin: ["content", "courses", "students", "enquiries", "payments", "marketing", "reports"],
  faculty: ["content"],
  student: [],
};

export const can = (role: Role | undefined | null, p: Permission) => !!role && GRANTS[role].includes(p);
export const isStaff = (role: Role | undefined | null) => !!role && role !== "student";
export const ROLE_GRANTS = GRANTS;
