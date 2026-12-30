"use client";

import {
  LayoutDashboard, BookOpen, Users, MessageSquare, CreditCard, ClipboardList, Video, Megaphone,
  HelpCircle, Image, Ticket, Quote, Newspaper, BarChart3, Settings, Shield, ScrollText, UserRound,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/shell";
import { Logo } from "@/components/ui";
import { can, type Permission, type Role } from "@/lib/rbac";

const ITEMS: { href: string; label: string; icon: typeof LayoutDashboard; permission?: Permission; group?: string; countKey?: "enquiries" }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/courses", label: "Courses", icon: BookOpen, permission: "content", group: "Learning" },
  { href: "/admin/tests", label: "Tests", icon: ClipboardList, permission: "content", group: "Learning" },
  { href: "/admin/live", label: "Live classes", icon: Video, permission: "content", group: "Learning" },
  { href: "/admin/students", label: "Students", icon: Users, permission: "students", group: "People" },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare, permission: "enquiries", group: "People", countKey: "enquiries" },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, permission: "payments", group: "People" },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, permission: "marketing", group: "Marketing" },
  { href: "/admin/faqs", label: "FAQs", icon: HelpCircle, permission: "marketing", group: "Marketing" },
  { href: "/admin/banners", label: "Banners", icon: Image, permission: "marketing", group: "Marketing" },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket, permission: "marketing", group: "Marketing" },
  { href: "/admin/testimonials", label: "Testimonials", icon: Quote, permission: "marketing", group: "Marketing" },
  { href: "/admin/articles", label: "Articles", icon: Newspaper, permission: "marketing", group: "Marketing" },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, permission: "reports", group: "Academy" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings", group: "Academy" },
  { href: "/admin/staff", label: "Staff", icon: Shield, permission: "staff", group: "Academy" },
  { href: "/admin/logs", label: "Logs", icon: ScrollText, permission: "audit", group: "Academy" },
  { href: "/admin/account", label: "Account", icon: UserRound, group: "Academy" },
];

export function AdminShell({
  role, name, enquiryCount, children,
}: { role: Role; name: string; enquiryCount: number; children: React.ReactNode }) {
  const nav: NavItem[] = ITEMS.filter((i) => !i.permission || can(role, i.permission)).map((i) => ({
    href: i.href,
    label: i.label,
    group: i.group,
    icon: <i.icon />,
    count: i.countKey === "enquiries" ? enquiryCount : undefined,
  }));
  return (
    <AppShell logo={<Logo compact />} nav={nav} root="/admin" user={{ name, sub: role.replace("_", " ") }} area="Administration">
      {children}
    </AppShell>
  );
}
