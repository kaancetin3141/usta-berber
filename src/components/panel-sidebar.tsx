"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Scissors,
  Users,
  User,
  Images,
  Star,
  Settings,
  LogOut,
  Globe,
  Wallet,
  Menu,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

const NAV = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard, roles: ["OWNER", "EMPLOYEE"] },
  { href: "/panel/randevular", label: "Randevular", icon: CalendarDays, roles: ["OWNER", "EMPLOYEE"] },
  { href: "/panel/musteriler", label: "Müşteriler", icon: Users, roles: ["OWNER", "EMPLOYEE"] },
  { href: "/panel/kazanc", label: "Kazanç ve Prim", icon: Wallet, roles: ["OWNER", "EMPLOYEE"] },
  { href: "/panel/yorumlar", label: "Yorumlar", icon: Star, roles: ["OWNER"] },
  { href: "/panel/hizmetler", label: "Hizmetler", icon: Scissors, roles: ["OWNER"] },
  { href: "/panel/calisanlar", label: "Çalışanlar", icon: User, roles: ["OWNER"] },
  { href: "/panel/portfolyo", label: "Portföy", icon: Images, roles: ["OWNER"] },
  { href: "/panel/ayarlar", label: "Mağaza Ayarları", icon: Settings, roles: ["OWNER"] },
];

export function PanelSidebar({
  user,
  shopName,
}: {
  user: SessionUser;
  shopName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const items = NAV.filter((n) => n.roles.includes(user.role));

  const navContent = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {items.map((item) => {
        const active =
          item.href === "/panel" ? pathname === "/panel" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <item.icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const header = (
    <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary font-display text-sm font-bold text-primary-foreground">
        {shopName.slice(0, 2).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display truncate text-sm font-semibold uppercase tracking-wider">
          {shopName}
        </p>
        <p className="text-[11px] text-muted-foreground">Yönetim Paneli</p>
      </div>
      <NotificationBell />
    </div>
  );

  const footer = (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-3 rounded-md px-2 py-2">
        <Avatar name={user.name} className="h-9 w-9 text-xs" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {user.role === "OWNER" ? "İşletme Sahibi" : "Berber"}
          </p>
        </div>
      </div>
      <div className="mt-1 flex gap-1">
        <Button variant="ghost" size="sm" asChild className="flex-1 text-xs">
          <Link href="/">
            <Globe className="h-3.5 w-3.5" /> Site
          </Link>
        </Button>
        <ThemeToggle className="h-8 w-9 rounded-md" />
        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
          className="flex-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-3.5 w-3.5" /> Çıkış
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobil üst bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden print:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded bg-primary font-display text-xs font-bold text-primary-foreground">
            {shopName.slice(0, 2).toUpperCase()}
          </span>
          <span className="font-display text-sm font-semibold uppercase tracking-wider">
            Yönetim
          </span>
        </div>
        <div className="flex items-center gap-1">
          <NotificationBell />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-md p-2 hover:bg-accent"
            aria-label="Menü"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <div className="h-14 lg:hidden print:hidden" />

      {/* Mobil çekmece */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-14 z-40 border-b border-border bg-card lg:hidden print:hidden">
          {navContent}
          {footer}
        </div>
      )}

      {/* Masaüstü sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card/50 lg:flex print:hidden">
        {header}
        {navContent}
        {footer}
      </aside>
    </>
  );
}
