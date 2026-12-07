import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Phone,
  Star,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { prisma } from "@/lib/prisma";
import { formatPriceTRY, DAY_NAMES_TR } from "@/lib/utils";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default async function HomePage() {
  const [settings, services, barbers, portfolio, reviews] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "main" } }),
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 4,
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { user: true, workingDays: true, reviews: { where: { isHidden: false } } },
    }),
    prisma.portfolioItem.findMany({
      orderBy: [{ sortOrder: "asc" }],
      take: 6,
      include: { barber: { include: { user: true } } },
    }),
    prisma.review.findMany({
      where: { isHidden: false },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { customer: true, barber: { include: { user: true } } },
    }),
  ]);

  const avgRating =
    reviews.length > 0
      ? (
          await prisma.review.aggregate({
            _avg: { rating: true },
            where: { isHidden: false },
          })
        )._avg.rating ?? 0
      : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/interior-2.jpg"
            alt="Usta Berber salon iç mekân"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40" />
        </div>

        <div className="relative mx-auto flex max-w-6xl flex-col justify-center px-4 py-24 sm:py-32">
          <Badge variant="warning" className="w-fit gap-1.5 px-3 py-1 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            {settings?.district} · {settings?.city}
          </Badge>
          <h1 className="font-display mt-5 max-w-2xl text-5xl font-bold uppercase leading-[1.05] tracking-wide sm:text-6xl">
            {settings?.name}
            <span className="block text-primary">{settings?.slogan}</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Klasik kesimden modern fade&apos;lere, ustura tıraşından cilt bakımına.
            Online randevunuzu alın, sıra beklemeyin.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild className="font-display uppercase tracking-wider">
              <Link href="/randevu">
                <CalendarDays className="h-5 w-5" />
                Online Randevu Al
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="border-primary/40 hover:border-primary"
            >
              <a href={`tel:${settings?.phone?.replace(/\s/g, "")}`}>
                <Phone className="h-5 w-5" />
                {settings?.phone}
              </a>
            </Button>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Pzt–Cmt {settings?.openTime}–{settings?.closeTime}
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              {settings?.address}, {settings?.district}
            </span>
            {avgRating > 0 && (
              <span className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-primary text-primary" />
                {avgRating.toFixed(1)} / 5 müşteri puanı
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ── NEDEN BİZ ────────────────────────────────────────── */}
      <section className="border-b border-border/60 bg-card/30">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:grid-cols-3">
          {[
            {
              title: "Usta Eller",
              desc: "Toplam 50 yılı aşkın deneyimli berber kadromuzla her kesimde hassasiyet.",
            },
            {
              title: "Randevu ile Sırasız",
              desc: "Online randevu sistemiyle beklemeden tam saatinde koltuğa oturun.",
            },
            {
              title: "Hijyen Standartları",
              desc: "Her müşteri için steril alet, tek kullanımlık havlu ve temiz ortam.",
            },
          ].map((f) => (
            <div key={f.title} className="flex gap-4">
              <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h3 className="font-display text-lg font-semibold uppercase tracking-wide">
                  {f.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── HİZMETLER ────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
              Hizmetlerimiz
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold uppercase tracking-wide sm:text-4xl">
              Ne Yapıyoruz?
            </h2>
          </div>
          <Link
            href="/hizmetler"
            className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:flex"
          >
            Tüm hizmetler <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <Card
              key={s.id}
              className="group border-border/70 bg-card/60 transition-all hover:-translate-y-1 hover:border-primary/40"
            >
              <CardContent className="p-5">
                <h3 className="font-display text-lg font-semibold uppercase tracking-wide">
                  {s.name}
                </h3>
                <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                  {s.description}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-display text-xl font-semibold text-primary">
                    {formatPriceTRY(s.price)}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {s.durationMin} dk
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Link
          href="/hizmetler"
          className="mt-6 flex items-center justify-center gap-1 text-sm font-medium text-primary hover:underline sm:hidden"
        >
          Tüm hizmetler <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* ── EKİP ─────────────────────────────────────────────── */}
      <section className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
            Ekibimiz
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Ustalarımız
          </h2>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {barbers.map((b) => {
              const rating =
                b.reviews.length > 0
                  ? b.reviews.reduce((s, r) => s + r.rating, 0) / b.reviews.length
                  : 0;
              const workDays = [...new Set(b.workingDays.map((d) => d.dayOfWeek))]
                .sort()
                .map((d) => DAY_NAMES_TR[d].slice(0, 3))
                .join(", ");
              return (
                <Card key={b.id} className="overflow-hidden border-border/70 bg-card/60">
                  <div className="relative aspect-[4/3]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.photoUrl ?? "/img/barber-1.jpg"}
                      alt={b.user.name}
                      className="h-full w-full object-cover"
                    />
                    {rating > 0 && (
                      <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-background/85 px-2.5 py-1 text-xs font-semibold">
                        <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                        {rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <CardContent className="p-5">
                    <h3 className="font-display text-lg font-semibold uppercase tracking-wide">
                      {b.user.name}
                    </h3>
                    <p className="text-sm font-medium text-primary">{b.title}</p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{b.bio}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" /> {workDays || "Program belirlenmedi"}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── PORTFÖY ÖNİZLEME ─────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
              Portföy
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold uppercase tracking-wide sm:text-4xl">
              Son Çalışmalarımız
            </h2>
          </div>
          <Link
            href="/portfolyo"
            className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:flex"
          >
            Tümünü gör <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {portfolio.map((p) => (
            <Link
              key={p.id}
              href="/portfolyo"
              className="group relative block aspect-square overflow-hidden rounded-lg border border-border/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.imageUrl}
                alt={p.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/95 to-transparent p-3 pt-8">
                <p className="font-display text-sm font-semibold uppercase tracking-wide">
                  {p.title}
                </p>
                {p.barber && (
                  <p className="text-xs text-muted-foreground">{p.barber.user.name}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── YORUMLAR ─────────────────────────────────────────── */}
      {reviews.length > 0 && (
        <section className="border-y border-border/60 bg-card/30">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
              Müşteri Yorumları
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold uppercase tracking-wide sm:text-4xl">
              Ustalarımız hakkında
            </h2>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.map((r) => (
                <Card key={r.id} className="border-border/70 bg-card/60">
                  <CardContent className="p-5">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < r.rating ? "fill-primary text-primary" : "text-muted"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                    <div className="mt-4 flex items-center gap-2.5">
                      <Avatar name={r.customer.name} className="h-8 w-8 text-[10px]" />
                      <div>
                        <p className="text-sm font-medium">{r.customer.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.barber.user.name} hizmeti
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/interior-4.jpg" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-background/85" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-20 text-center">
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Koltuğunuz hazır<span className="text-primary">.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            30 saniyede randevunuzu oluşturun. Berberinizi ve saatinizi siz seçin.
          </p>
          <Button size="lg" asChild className="font-display mt-8 uppercase tracking-wider">
            <Link href="/randevu">
              <CalendarDays className="h-5 w-5" />
              Hemen Randevu Al
            </Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
