import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { userFromToken, type SessionUser } from "./auth";
import { can, isStaff, type Permission } from "./rbac";
import { SESSION_COOKIE } from "./http";

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  return userFromToken(jar.get(SESSION_COOKIE)?.value);
});

export async function requireUser(next = "/dashboard"): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireStaff(permission?: Permission): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (!isStaff(user.role)) redirect("/dashboard");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}
