import Link from "next/link";
import { Scissors, MapPin, Phone, Clock } from "lucide-react";
import { InstagramIcon } from "@/components/icons";
import { prisma } from "@/lib/prisma";

export async function SiteFooter() {
  const settings = await prisma.shopSettings.findUnique({ where: { id: "main" } });
  const name = settings?.name ?? "Usta Berber";

  return (
    <footer className="border-t border-border/70 bg-card/40">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Scissors className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold uppercase tracking-wider">
              {name}
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {settings?.slogan ?? "Ustanın elinden, ustalık işi"}
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-foreground">
            Sayfalar
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li><Link className="hover:text-primary" href="/hizmetler">Hizmetler</Link></li>
            <li><Link className="hover:text-primary" href="/portfolyo">Portföy</Link></li>
            <li><Link className="hover:text-primary" href="/konum">Konum</Link></li>
            <li><Link className="hover:text-primary" href="/randevu">Online Randevu</Link></li>
            <li><Link className="hover:text-primary" href="/giris">Giriş / Kayıt</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest">
            İletişim
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                {settings?.address}
                <br />
                {settings?.district} / {settings?.city}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-primary" />
              <a href={`tel:${settings?.phone?.replace(/\s/g, "")}`} className="hover:text-primary">
                {settings?.phone}
              </a>
            </li>
            {settings?.instagram && (
              <li className="flex items-center gap-2">
                <InstagramIcon className="h-4 w-4 shrink-0 text-primary" />
                <a href={settings.instagram} target="_blank" rel="noreferrer" className="hover:text-primary">
                  Instagram
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest">
            Çalışma Saatleri
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-primary" />
              Pazartesi — Cumartesi
            </li>
            <li className="pl-6">
              {settings?.openTime} — {settings?.closeTime}
            </li>
            <li className="pl-6 text-destructive/80">Pazar kapalı</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/70 py-5">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {name} — Tüm hakları saklıdır.
        </p>
      </div>
    </footer>
  );
}
