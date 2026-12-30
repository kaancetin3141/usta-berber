import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { Button } from "@/components/ui/button";
import { requireRolePage } from "@/lib/auth";
import { barberEarnings, pickMonth, rowCommission } from "@/lib/earnings";
import { prisma } from "@/lib/prisma";
import { formatDateTr, formatMonthTr, formatPriceTRY, hasStarted, todayStr } from "@/lib/utils";

type Props = { searchParams: Promise<{ ay?: string | string[]; usta?: string | string[] }> };

/** Tarayıcı PDF'in dosya adını sayfa başlığından alır. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: `Prim dökümü ${pickMonth((await searchParams).ay, todayStr())}` };
}

export default async function CommissionStatementPage({ searchParams }: Props) {
  const user = await requireRolePage("OWNER", "EMPLOYEE");
  const { ay, usta } = await searchParams;
  const today = todayStr();
  const month = pickMonth(ay, today);
  const isOwner = user.role === "OWNER";
  // Berber yalnızca kendi dökümünü alır; adresteki usta seçimi onun için geçersizdir
  const barberId = isOwner ? (typeof usta === "string" ? usta : undefined) : (user.barberId ?? "yok");

  const [shop, barbers, open] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "main" }, select: { name: true, address: true, district: true, city: true } }),
    prisma.barber.findMany({
      where: { id: barberId, appointments: { some: { status: "COMPLETED", date: { startsWith: month } } } },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        commissionPercent: true,
        user: { select: { name: true } },
        appointments: {
          where: { status: "COMPLETED", date: { startsWith: month } },
          orderBy: [{ date: "asc" }, { startTime: "asc" }],
          select: {
            id: true, date: true, startTime: true, price: true, commissionPercent: true,
            service: { select: { name: true } },
          },
        },
      },
    }),
    prisma.appointment.findMany({
      where: { barberId, status: "CONFIRMED", date: { startsWith: month, lte: today } },
      select: { barberId: true, date: true, startTime: true },
    }),
  ]);

  const monthLabel = formatMonthTr(month);
  const unfinished = month === today.slice(0, 7);

  return (
    <div>
      <div className="mb-6 print:hidden">
        <Button asChild variant="ghost" className="-ml-3 h-11">
          <Link href={`/panel/kazanc?ay=${month}`}>
            <ChevronLeft /> Kazanç ve Prim
          </Link>
        </Button>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">Prim dökümü</h1>
          {barbers.length > 0 && <PrintButton />}
        </div>
        {barbers.length > 0 && (
          <p className="mt-1 text-sm text-muted-foreground">
            Açılan pencerede yazıcı yerine &quot;PDF olarak kaydet&quot; seçeneğini kullanın.
            {barbers.length > 1 && " Her usta ayrı sayfada başlar."}
          </p>
        )}
      </div>

      {barbers.length === 0 && (
        <p className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          {monthLabel} içinde dökümü alınacak tamamlanmış randevu yok.
        </p>
      )}

      {barbers.map((b) => {
        const total = barberEarnings(
          b.appointments.map((a) => ({ ...a, barberId: b.id, serviceName: a.service.name })),
          new Map([[b.id, b.commissionPercent]])
        ).get(b.id)!;
        const waiting = open.filter((a) => a.barberId === b.id && hasStarted(a.date, a.startTime)).length;
        return (
          <article
            key={b.id}
            className="mb-8 break-after-page rounded-lg bg-white p-5 text-stone-900 last:break-after-auto sm:p-8 print:mb-0 print:rounded-none print:p-0"
          >
            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-stone-900 pb-4">
              <div>
                <p className="font-display text-xl font-bold uppercase tracking-wide">{shop?.name ?? "Usta Berber"}</p>
                {shop && <p className="text-xs text-stone-600">{shop.address}, {shop.district}, {shop.city}</p>}
              </div>
              <div className="sm:text-right">
                <h2 className="font-display text-lg font-semibold">{b.user.name}</h2>
                <p className="text-sm">{monthLabel} prim dökümü</p>
                <p className="text-xs text-stone-600">Düzenleme: {formatDateTr(today, false)}</p>
              </div>
            </header>

            {(unfinished || waiting > 0) && (
              <p className="mt-4 rounded border border-stone-400 px-3 py-2 text-xs">
                {unfinished && "Ay henüz bitmedi, tutarlar değişebilir. "}
                {waiting > 0 && `Sonucu işaretlenmemiş ${waiting} randevu bu dökümde yok.`}
              </p>
            )}

            <table className="mt-4 w-full border-collapse text-sm tabular-nums">
              <thead>
                <tr className="border-b border-stone-400 text-left text-xs text-stone-600">
                  <th scope="col" className="py-2 pr-2 font-medium">Tarih</th>
                  <th scope="col" className="py-2 pr-2 font-medium">Hizmet</th>
                  <th scope="col" className="py-2 pr-2 text-right font-medium">Tutar</th>
                  <th scope="col" className="py-2 pr-2 text-right font-medium">Oran</th>
                  <th scope="col" className="py-2 text-right font-medium">Prim</th>
                </tr>
              </thead>
              <tbody>
                {b.appointments.map((a) => {
                  const c = rowCommission(a, b.commissionPercent);
                  return (
                    <tr key={a.id} className="break-inside-avoid border-b border-stone-200 align-top">
                      <td className="whitespace-nowrap py-1.5 pr-2">
                        {a.date.split("-").reverse().slice(0, 2).join(".")} {a.startTime}
                      </td>
                      <td className="py-1.5 pr-2">{a.service.name}</td>
                      <td className="whitespace-nowrap py-1.5 pr-2 text-right">{formatPriceTRY(a.price)}</td>
                      <td className="py-1.5 pr-2 text-right">%{c.percent}</td>
                      <td className="whitespace-nowrap py-1.5 text-right">{formatPriceTRY(c.amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="break-inside-avoid">
              <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between"><dt>Tamamlanan randevu</dt><dd>{total.count}</dd></div>
                <div className="flex justify-between"><dt>Ciro</dt><dd>{formatPriceTRY(total.revenue)}</dd></div>
                <div className="flex justify-between border-t-2 border-stone-900 pt-2 text-base font-bold">
                  <dt>Ödenecek prim</dt><dd>{formatPriceTRY(total.commission)}</dd>
                </div>
              </dl>
              <div className="mt-12 grid grid-cols-2 gap-10 text-xs text-stone-600">
                <p className="border-t border-stone-400 pt-2">Ödeyen: ad, tarih, imza</p>
                <p className="border-t border-stone-400 pt-2">Teslim alan: ad, tarih, imza</p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
