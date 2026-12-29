import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock, CalendarDays } from "lucide-react";
import { Art3D, artForService } from "@/components/art-3d";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { formatPriceTRY } from "@/lib/utils";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Hizmetler ve Fiyat Listesi",
  description: "Saç kesimi, fade, sakal tıraşı, boyama ve cilt bakımı hizmetlerimiz ve güncel fiyat listesi.",
};

export default async function ServicesPage() {
  const [services, barbers] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { barbers: { include: { barber: { include: { user: true } } } } },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      include: { user: true, services: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
          Fiyat Listesi
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold uppercase tracking-wide">
          Hizmetlerimiz
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Tüm hizmetlerde yıkama ve son kontrol dahildir. Fiyatlarımız günceldir;
          randevu sırasında seçtiğiniz hizmetin fiyatı sabitlenir.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <div
              key={s.id}
              className="flex flex-col rounded-lg border border-border/70 bg-card/60 p-5 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start gap-4">
                <Art3D name={artForService(s.name)} className="-my-1 h-20 w-20 shrink-0" />
                <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-1">
                <h2 className="font-display text-xl font-semibold uppercase tracking-wide">
                  {s.name}
                </h2>
                <span className="font-display shrink-0 text-xl font-semibold text-primary">
                  {formatPriceTRY(s.price)}
                </span>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {s.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="gap-1">
                  <Clock className="h-3 w-3" /> {s.durationMin} dk
                </Badge>
                {s.barbers.slice(0, 3).map((bs) => (
                  <Badge key={bs.barber.id} variant="outline" className="font-normal">
                    {bs.barber.user.name}
                  </Badge>
                ))}
              </div>
              <div className="mt-5 border-t border-border/60 pt-4">
                <Button asChild size="sm" className="w-full sm:w-auto">
                  <Link href={`/randevu?service=${s.id}`}>
                    <CalendarDays className="h-4 w-4" />
                    Bu hizmetten randevu al
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Hizmet x berber matrisi */}
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
            Hangi usta, hangi hizmeti yapıyor?
          </h2>
          <div className="mt-6 overflow-x-auto rounded-lg border border-border/70">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-card/60">
                  <th className="px-4 py-3 text-left font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Berber
                  </th>
                  {services.map((s) => (
                    <th
                      key={s.id}
                      className="px-4 py-3 text-center font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      {s.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {barbers.map((b) => (
                  <tr key={b.id} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-3 font-medium">{b.user.name}</td>
                    {services.map((s) => (
                      <td key={s.id} className="px-4 py-3 text-center">
                        {b.services.some((bs) => bs.serviceId === s.id) ? (
                          <Check className="mx-auto h-4 w-4 text-primary" aria-label="Yapıyor" />
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
