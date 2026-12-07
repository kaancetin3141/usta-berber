import type { Metadata } from "next";
import Link from "next/link";
import { Clock, MapPin, Phone, Navigation } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { DAY_NAMES_TR } from "@/lib/utils";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Konum ve İletişim",
  description: "Usta Berber adresi, çalışma saatleri, telefon ve yol tarifi. Kadıköy, İstanbul.",
};

export default async function LocationPage() {
  const settings = await prisma.shopSettings.findUnique({ where: { id: "main" } });
  const barbers = await prisma.barber.findMany({
    where: { isActive: true },
    include: { user: true, workingDays: true },
    orderBy: { sortOrder: "asc" },
  });

  const lat = settings?.lat ?? 40.9878;
  const lng = settings?.lng ?? 29.0269;
  const bbox = `${lng - 0.004}%2C${lat - 0.002}%2C${lng + 0.004}%2C${lat + 0.002}`;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
          Bize Ulaşın
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold uppercase tracking-wide">
          Konum & İletişim
        </h1>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {/* Sol: bilgi kartları */}
          <div className="space-y-5">
            <div className="rounded-lg border border-border/70 bg-card/60 p-6">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                    Adres
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {settings?.address}
                    <br />
                    {settings?.district} / {settings?.city}
                  </p>
                  <Button asChild size="sm" variant="outline" className="mt-4">
                    <a href={directionsUrl} target="_blank" rel="noreferrer">
                      <Navigation className="h-4 w-4" />
                      Yol Tarifi Al
                    </a>
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border/70 bg-card/60 p-6">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div className="w-full">
                  <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                    Çalışma Saatleri
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Salon genel: {settings?.openTime} – {settings?.closeTime}
                  </p>
                  <div className="mt-4 space-y-2">
                    {barbers.map((b) => (
                      <div
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-1 border-b border-border/50 pb-2 text-sm last:border-0"
                      >
                        <span className="font-medium">{b.user.name}</span>
                        <span className="text-muted-foreground">
                          {[...new Set(b.workingDays.map((d) => d.dayOfWeek))]
                            .sort()
                            .map((d) => DAY_NAMES_TR[d])
                            .join(" · ") || "Program yok"}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Berber bazlı programlar günceldir; randevu ekranında sadece
                    çalıştığı günler seçilebilir.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border/70 bg-card/60 p-6">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                    İletişim
                  </h2>
                  <ul className="mt-1.5 space-y-1.5 text-sm text-muted-foreground">
                    <li>
                      Telefon:{" "}
                      <a
                        className="text-foreground hover:text-primary"
                        href={`tel:${settings?.phone?.replace(/\s/g, "")}`}
                      >
                        {settings?.phone}
                      </a>
                    </li>
                    {settings?.email && <li>E-posta: {settings.email}</li>}
                    {settings?.instagram && (
                      <li>
                        <a
                          href={settings.instagram}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 hover:text-primary"
                        >
                          <InstagramIcon className="h-4 w-4" /> Instagram sayfamız
                        </a>
                      </li>
                    )}
                    {settings?.whatsapp && (
                      <li>
                        <a
                          href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 hover:text-primary"
                        >
                          <WhatsAppIcon className="h-4 w-4" /> WhatsApp
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-6 text-center">
              <p className="font-display text-lg font-semibold uppercase tracking-wide">
                Telefonla da randevu alabilirsiniz
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Button asChild>
                  <Link href="/randevu">Online Randevu</Link>
                </Button>
                <Button variant="outline" asChild>
                  <a href={`tel:${settings?.phone?.replace(/\s/g, "")}`}>
                    Ara: {settings?.phone}
                  </a>
                </Button>
              </div>
            </div>
          </div>

          {/* Sağ: harita */}
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-border/70">
              <iframe
                title="Usta Berber konum haritası"
                src={mapSrc}
                className="h-[420px] w-full lg:h-[560px]"
                loading="lazy"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Harita: OpenStreetMap katkıcıları. Yakın landmarks: Moda Sahili
              yürüyüş mesafesinde, Kadıköy-Moda tramvay hattı durağına 2 dk.
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
