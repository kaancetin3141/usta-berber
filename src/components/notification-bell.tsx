"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CalendarPlus,
  CalendarX2,
  Star,
  RefreshCcw,
  CheckCheck,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NotificationDTO = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  createdAt: string;
  readAt: string | null;
};

const TYPE_ICON: Record<string, React.ReactNode> = {
  NEW_BOOKING: <CalendarPlus className="h-4 w-4 text-primary" />,
  BOOKING_CANCELLED: <CalendarX2 className="h-4 w-4 text-destructive" />,
  STATUS_CHANGED: <RefreshCcw className="h-4 w-4 text-success" />,
  WAITLIST_OPEN: <CalendarPlus className="h-4 w-4 text-success" />,
  NEW_REVIEW: <Star className="h-4 w-4 text-primary" />,
};

/** Uygulama içi bildirim merkezi: zil + açılır liste. */
export function NotificationBell({ className }: { className?: string }) {
  const [items, setItems] = React.useState<NotificationDTO[]>([]);
  const [unread, setUnread] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const load = () => {
      fetch("/api/notifications")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data) return;
          setItems(data.notifications ?? []);
          setUnread(data.unreadCount ?? 0);
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const t = setInterval(load, 60_000); // 60 sn'de bir tazele
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  // Açılırken bildirimleri tazele
  React.useEffect(() => {
    if (!open) return;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setItems(data.notifications ?? []);
        setUnread(data.unreadCount ?? 0);
      })
      .catch(() => {});
  }, [open]);

  const markAllRead = async () => {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    setItems((prev) => prev.map((x) => ({ ...x, readAt: x.readAt ?? new Date().toISOString() })));
    setUnread(0);
  };

  const markRead = async (n: NotificationDTO) => {
    if (n.readAt) return;
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: n.id }),
    });
    setItems((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x))
    );
    setUnread((u) => Math.max(0, u - 1));
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            className
          )}
          aria-label="Bildirimler"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
          <DropdownMenuLabel className="p-0 font-display text-sm font-semibold uppercase tracking-wide">
            Bildirimler
            {unread > 0 && (
              <span className="ml-1.5 text-[11px] font-normal normal-case text-muted-foreground">
                ({unread} yeni)
              </span>
            )}
          </DropdownMenuLabel>
          {unread > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={markAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" /> Tümünü okundu say
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Yükleniyor...
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Henüz bildiriminiz yok.
            </p>
          ) : (
            items.map((n) => {
              const content = (
                <div
                  className={cn(
                    "flex gap-2.5 border-b border-border/60 px-3 py-2.5 last:border-0",
                    !n.readAt && "bg-primary/5"
                  )}
                >
                  <span className="mt-0.5 shrink-0">
                    {TYPE_ICON[n.type] ?? <Bell className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-medium leading-snug">
                      {n.title}
                      {!n.readAt && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      )}
                    </p>
                    {n.body && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {n.body}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {timeAgoTr(n.createdAt)}
                    </p>
                  </div>
                </div>
              );
              return n.link ? (
                <Link
                  key={n.id}
                  href={n.link}
                  onClick={() => {
                    markRead(n);
                    setOpen(false);
                  }}
                  className="block"
                >
                  {content}
                </Link>
              ) : (
                <div key={n.id} onClick={() => markRead(n)} className="cursor-pointer">
                  {content}
                </div>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "3 dk önce", "2 saat önce", "5 gün önce"... */
function timeAgoTr(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "şimdi";
  if (mins < 60) return `${mins} dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} saat önce`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} gün önce`;
  return new Date(iso).toLocaleDateString("tr-TR");
}
