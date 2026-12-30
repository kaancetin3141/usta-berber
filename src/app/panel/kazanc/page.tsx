import Link from "next/link";
import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { Art3D } from "@/components/art-3d";
import { PendingAppointments } from "@/components/pending-appointments";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRolePage } from "@/lib/auth";
import { barberEarnings, pickMonth, shiftMonth } from "@/lib/earnings";
import { prisma } from "@/lib/prisma";
import { formatDateTr, formatMonthTr, formatPriceTRY, hasStarted, todayStr } from "@/lib/utils";

export const metadata = { title: "Kazanç ve Prim" };

export default async function EarningsPage({
  searchParams,
}: {
  searchParams: Promise<{ ay?: string | string[] }>;
}) {
  const user = await requireRolePage("OWNER", "EMPLOYEE");
  const today = todayStr();
  const month = pickMonth((await searchParams).ay, today);
  const isOwner = user.role === "OWNER";
  // Berber yalnızca kendi kazancını görür
  const barberId = isOwner ? undefined : (user.barberId ?? "yok");

  const [barbers, completed, open] = await Promise.all([
    prisma.barber.findMany({
      where: { id: barberId },
      orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }],
      omit: { commissionPercent: false },
      include: { user: { select: { name: true } } },
    }),
    prisma.appointment.findMany({
      where: { barberId, status: "COMPLETED", date: { startsWith: month } },
      select: {
        barberId: true,
        price: true,
        commissionPercent: true,
        service: { select: { name: true } },
      },
    }),
    prisma.appointment.findMany({
      where: { barberId, status: "CONFIRMED", date: { startsWith: month, lte: today } },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      include: {
        customer: { select: { name: true } },
        service: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
      },
    }),
  ]);

  const earnings = barberEarnings(
    completed.map((a) => ({
      barberId: a.barberId,
      price: a.price,
      commissionPercent: a.commissionPercent,
      serviceName: a.service.name,
    })),
    new Map(barbers.map((b) => [b.id, b.commissionPercent]))
  );
  const rows = barbers
    .map((b) => ({ barber: b, earning: earnings.get(b.id) }))
    .filter((r) => r.earning || r.barber.isActive);
  const revenue = completed.reduce((s, a) => s + a.price, 0);
  const commission = [...earnings.values()].reduce((s, e) => s + e.commission, 0);
  const pending = open.filter((a) => hasStarted(a.date, a.startTime));

  const monthLabel = formatMonthTr(month);
  const next = shiftMonth(month, 1);
  const hasNext = next <= today.slice(0, 7);

  const totals = [
    { label: "Ciro", value: formatPriceTRY(revenue) },
    { label: isOwner ? "Ödenecek prim" : "Primim", value: formatPriceTRY(commission) },
    isOwner
      ? { label: "Primden sonra kalan", value: formatPriceTRY(revenue - commission) }
      : { label: "Tamamlanan randevu", value: String(completed.length) },
  ];

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">Kazanç ve Prim</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Yalnızca tamamlandı olarak işaretlenen randevular sayılır.
            {isOwner && " Prim oranını Çalışanlar sayfasından belirleyin."}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button asChild variant="outline" size="icon">
            <Link href={`/panel/kazanc?ay=${shiftMonth(month, -1)}`} aria-label="Önceki ay">
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </Button>
          <span className="font-display min-w-32 text-center text-lg font-semibold">{monthLabel}</span>
          {hasNext ? (
            <Button asChild variant="outline" size="icon">
              <Link href={`/panel/kazanc?ay=${next}`} aria-label="Sonraki ay">
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="icon" disabled aria-label="Sonraki ay">
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {completed.length > 0 && (
        <Button asChild className="mt-4 h-11">
          <Link href={`/panel/kazanc/dokum?ay=${month}`}>
            <FileText /> Prim dökümü (PDF)
          </Link>
        </Button>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {totals.map((t) => (
          <Card key={t.label} className="border-border/70 bg-card/60">
            <CardContent className="p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.label}</p>
              <p className="font-display mt-1 text-2xl font-semibold">{t.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {pending.length > 0 && (
        <Card className="mt-6 border-primary/40 bg-card/60">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg font-semibold uppercase tracking-wide">
              Sonucu işaretlenmemiş randevular ({pending.length})
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Bu randevuların saati geçti ama kazanca henüz eklenmedi.
            </p>
          </CardHeader>
          <CardContent>
            <PendingAppointments
              items={pending.map((a) => ({
                id: a.id,
                title: `${a.customer.name} · ${a.service.name}`,
                detail: `${formatDateTr(a.date, false)} ${a.startTime} · ${a.barber.user.name} · ${formatPriceTRY(a.price)}`,
              }))}
            />
          </CardContent>
        </Card>
      )}

      {completed.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          <Art3D name="cuzdan" />
          {monthLabel} içinde tamamlanan randevu yok.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {rows.map(({ barber: b, earning: e }) => (
            <Card key={b.id} className="border-border/70 bg-card/60">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={b.user.name} photoUrl={b.photoUrl} className="h-12 w-12" />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display truncate text-lg font-semibold uppercase tracking-wide">
                      {b.user.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {e?.count ?? 0} randevu · güncel prim oranı %{b.commissionPercent}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-xl font-semibold text-primary">
                      {formatPriceTRY(e?.commission ?? 0)}
                    </p>
                    <p className="text-xs text-muted-foreground">ciro {formatPriceTRY(e?.revenue ?? 0)}</p>
                  </div>
                </div>
                {e && (
                  <ul className="mt-4 space-y-3 border-t border-border/60 pt-4">
                    {e.services.map((s) => (
                      <li key={s.name}>
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="truncate">{s.name} ({s.count})</span>
                          <span className="shrink-0 text-muted-foreground">{formatPriceTRY(s.revenue)}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${e.revenue > 0 ? (s.revenue / e.revenue) * 100 : 0}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {e && isOwner && (
                  <Button asChild variant="outline" className="mt-4 h-11 w-full">
                    <Link href={`/panel/kazanc/dokum?ay=${month}&usta=${b.id}`} aria-label={`${b.user.name} için prim dökümü`}>
                      <FileText /> Bu ustanın dökümü
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
