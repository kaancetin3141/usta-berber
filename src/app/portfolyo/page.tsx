import type { Metadata } from "next";
import { Scissors } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Portföy — Çalışmalarımız",
  description: "Usta Berber ekibinin saç kesimi, fade, sakal tıraşı ve boyama çalışmalarından örnekler.",
};

export default async function PortfolioPage() {
  const [items, barbers] = await Promise.all([
    prisma.portfolioItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: { barber: { include: { user: true } } },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { user: true, portfolioItems: true },
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
          Galerimiz
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold uppercase tracking-wide">
          Portföy
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Ustalarımızın elinden çıkan son çalışmalar. Siz de koltuğa oturun,
          bir sonraki çalışma sizinle olsun.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {barbers.map((b) => (
            <span
              key={b.id}
              className="rounded-full border border-border/70 bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground"
            >
              {b.user.name} · {b.portfolioItems.length} çalışma
            </span>
          ))}
        </div>

        <div className="mt-8 columns-2 gap-4 sm:columns-3 [&>*]:mb-4">
          {items.map((p) => (
            <figure
              key={p.id}
              className="group relative break-inside-avoid overflow-hidden rounded-lg border border-border/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.imageUrl}
                alt={p.title}
                className="w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/95 via-background/60 to-transparent p-4 pt-10">
                <p className="font-display text-base font-semibold uppercase tracking-wide">
                  {p.title}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{p.description}</p>
                {p.barber && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-primary">
                    <Scissors className="h-3 w-3" aria-hidden /> {p.barber.user.name}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>

        {items.length === 0 && (
          <p className="mt-12 text-center text-muted-foreground">
            Henüz portföy çalışması eklenmemiş.
          </p>
        )}

        <div className="mt-14 rounded-xl border border-primary/30 bg-primary/5 p-8 text-center">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
            Beğendiğiniz stili siz de deneyin
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Randevu notunuza referans çalışmanın adını yazın; ustanız hazırlansın.
          </p>
          <Button asChild className="font-display mt-6 uppercase tracking-wider">
            <Link href="/randevu">Randevu Al</Link>
          </Button>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
