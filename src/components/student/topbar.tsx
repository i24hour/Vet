import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import { isStaff } from "@/lib/rbac";
import { currentUser } from "@/lib/session";

export async function FocusShell({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <>
      <header className="on-dark bg-navy">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="TOPICALLY home"><Logo compact /></Link>
          <Link href={!user ? "/login" : isStaff(user.role) ? "/admin" : "/dashboard"} className="btn btn-ghost btn-sm">
            {user ? "Dashboard" : "Student Login"}
          </Link>
        </div>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
