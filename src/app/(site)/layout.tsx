import Link from "next/link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/parts";
import { Logo } from "@/components/ui";
import { db, isReadOnly } from "@/lib/db";
import { listCourses } from "@/lib/learning";
import { isStaff } from "@/lib/rbac";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [user, s, courses, banner, readOnly] = await Promise.all([
    currentUser(), getSettings(), listCourses(),
    db.one("select * from banners where active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()) order by created_at desc limit 1"),
    isReadOnly(),
  ]);
  const account = user ? (isStaff(user.role) ? { href: "/admin", label: "Admin Panel" } : { href: "/dashboard", label: "My Dashboard" }) : null;
  return (
    <>
      {readOnly && (
        <div role="status" className="bg-gold px-4 py-2.5 text-center text-sm font-medium text-navy">
          You can browse the site, but sign-in, registration and enquiries are temporarily unavailable.
        </div>
      )}
      {banner && (
        <div className="bg-gold px-4 py-2.5 text-center text-sm font-medium text-navy">
          {banner.message}{" "}
          {banner.link_url && <Link href={banner.link_url} className="ml-1 font-semibold underline underline-offset-2">{banner.link_label || "Learn more"}</Link>}
        </div>
      )}
      <Header logo={<Logo />} account={account} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer s={s} courses={courses} />
    </>
  );
}
