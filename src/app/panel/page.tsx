import Link from "next/link";
import {
  CalendarDays,
  TrendingUp,
  Users,
  Scissors,
  ArrowRight,
  Clock,
  CircleCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTr, formatPriceTRY, todayStr, STATUS_LABELS } from "@/lib/utils";

export default async function PanelDashboardPage() {
  const user = await requireRolePage("OWNER", "EMPLOYEE");
  const today = todayStr();

  // Bu ayın ilk günü
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthEnd = nextMonthDate.toISOString().slice(0, 10);

  const isEmployee = user.role === "EMPLOYEE" && user.barberId;
  const barberFilter = isEmployee ? { barberId: user.barberId! } : {};

  const [
    todayAppointments,
    monthRevenueAgg,
    monthApptCount,
    customerCount,
    barberCount,
    upcoming,
    topServices,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { date: today, status: "CONFIRMED", ...barberFilter },
      orderBy: { startTime: "asc" },
      include: {
        customer: { select: { name: true, phone: true } },
        barber: { include: { user: { select: { name: true } } } },
        service: { select: { name: true } },
      },
    }),
    prisma.appointment.aggregate({
      where: {
        status: "COMPLETED",
        date: { gte: monthStart, lt: monthEnd },
        ...barberFilter,
      },
      _sum: { price: true },
    }),
    prisma.appointment.count({
      where: {
        date: { gte: monthStart, lt: monthEnd },
        status: { not: "CANCELLED" },
        ...barberFilter,
      },
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.barber.count({ where: { isActive: true } }),
    prisma.appointment.findMany({
      where: { date: { gte: today }, status: "CONFIRMED", ...barberFilter },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      take: 8,
      include: {
        customer: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
        service: { select: { name: true } },
      },
    }),
    prisma.appointment.groupBy({
      by: ["serviceId"],
      where: {
        status: "COMPLETED",
        date: { gte: monthStart, lt: monthEnd },
        ...barberFilter,
      },
      _count: { serviceId: true },
    }),
  ]);

  const serviceIds = topServices.map((t) => t.serviceId);
  const services = serviceIds.length
    ? await prisma.service.findMany({ where: { id: { in: serviceIds } } })
    : [];
  const serviceMap = new Map(services.map((s) => [s.id, s.name]));
  const topServiceList = topServices
    .map((t) => ({ name: serviceMap.get(t.serviceId) ?? "?", count: t._count.serviceId }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxCount = Math.max(...topServiceList.map((t) => t.count), 1);

  const stats = [
    {
      icon: CalendarDays,
      label: "Bugünkü randevu",
      value: String(todayAppointments.length),
      href: "/panel/randevular",
    },
    {
      icon: TrendingUp,
      label: "Bu ay ciro",
      value: formatPriceTRY(monthRevenueAgg._sum.price ?? 0),
      href: "/panel/randevular",
    },
    {
      icon: CircleCheck,
      label: "Bu ay randevu",
      value: String(monthApptCount),
      href: "/panel/randevular",
    },
    isEmployee
      ? null
      : {
          icon: Users,
          label: "Kayıtlı müşteri",
          value: String(customerCount),
          href: "/panel/musteriler",
        },
    isEmployee
      ? null
      : {
          icon: Scissors,
          label: "Aktif berber",
          value: String(barberCount),
          href: "/panel/calisanlar",
        },
  ].filter(Boolean) as { icon: typeof Users; label: string; value: string; href: string }[];

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDateTr(today)} ·{" "}
            {isEmployee ? "Bugünkü programınız" : "Salon geneli görünüm"}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/randevu">
            <CalendarDays className="h-4 w-4" /> Yerinden randevu
          </Link>
        </Button>
      </div>

      {/* İstatistik kartları */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="border-border/70 bg-card/60 transition-all hover:-translate-y-0.5 hover:border-primary/40">
              <CardContent className="flex items-center gap-4 p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <s.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {s.label}
                  </p>
                  <p className="font-display mt-0.5 truncate text-2xl font-semibold">
                    {s.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Bugünün programı */}
        <Card className="border-border/70 bg-card/60 lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="font-display text-lg font-semibold uppercase tracking-wide">
              Bugünün Programı
            </CardTitle>
            <Badge variant="warning">{todayAppointments.length} randevu</Badge>
          </CardHeader>
          <CardContent>
            {todayAppointments.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Bugün için onaylı randevu yok.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {todayAppointments.map((a) => (
                  <li key={a.id} className="flex items-center gap-4 py-3">
                    <span className="font-display w-14 shrink-0 text-lg font-semibold text-primary">
                      {a.startTime}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {a.customer.name}{" "}
                        <span className="font-normal text-muted-foreground">
                          · {a.service.name}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {a.barber.user.name}
                        {a.customer.phone ? ` · ${a.customer.phone}` : ""}
                      </p>
                    </div>
                    <Badge variant="secondary">{formatPriceTRY(a.price)}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="ghost" size="sm" className="mt-3 text-primary">
              <Link href="/panel/randevular">
                Tüm randevular <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Popüler hizmetler */}
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-4">
            <CardTitle className="font-display text-lg font-semibold uppercase tracking-wide">
              Ayın Hizmetleri
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topServiceList.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Bu ay tamamlanan hizmet yok.
              </p>
            ) : (
              <div className="space-y-4">
                {topServiceList.map((t) => (
                  <div key={t.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{t.name}</span>
                      <span className="text-muted-foreground">{t.count}×</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(t.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Yaklaşan randevular */}
      <Card className="mt-6 border-border/70 bg-card/60">
        <CardHeader className="pb-4">
          <CardTitle className="font-display text-lg font-semibold uppercase tracking-wide">
            Yaklaşan Randevular
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Yaklaşan randevu bulunmuyor.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {upcoming.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3.5"
                >
                  <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-md bg-primary/15 text-primary">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.customer.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDateTr(a.date, false)} {a.startTime} · {a.service.name}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 font-normal">
                    {STATUS_LABELS[a.status]}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
