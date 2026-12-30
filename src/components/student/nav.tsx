import {
  Award, Bell, BookOpen, CalendarDays, ClipboardList, CreditCard, FileText, LayoutDashboard,
  LifeBuoy, LineChart, Shield, UserRound,
} from "lucide-react";
import type { NavItem } from "@/components/shell";

export function studentNav(staff: boolean, unread: number): NavItem[] {
  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: <LayoutDashboard />, group: "Learning" },
    { href: "/dashboard/courses", label: "My courses", icon: <BookOpen />, group: "Learning" },
    { href: "/dashboard/materials", label: "Study material", icon: <FileText />, group: "Learning" },
    { href: "/dashboard/live", label: "Live classes", icon: <CalendarDays />, group: "Learning" },
    { href: "/dashboard/tests", label: "Tests", icon: <ClipboardList />, group: "Learning" },
    { href: "/dashboard/performance", label: "Performance", icon: <LineChart />, group: "Learning" },
    { href: "/dashboard/certificates", label: "Certificates", icon: <Award />, group: "Learning" },
    { href: "/dashboard/notifications", label: "Notifications", icon: <Bell />, count: unread || undefined, group: "Account" },
    { href: "/dashboard/payments", label: "Payments", icon: <CreditCard />, group: "Account" },
    { href: "/dashboard/support", label: "Support", icon: <LifeBuoy />, group: "Account" },
    { href: "/dashboard/profile", label: "Profile", icon: <UserRound />, group: "Account" },
  ];
  if (staff) items.push({ href: "/admin", label: "Admin panel", icon: <Shield />, group: "Staff" });
  return items;
}
