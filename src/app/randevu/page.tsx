import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { loyaltyCard } from "@/lib/loyalty";
import { addDaysStr, todayStr } from "@/lib/utils";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BookingWizard } from "@/components/booking-wizard";

export const metadata: Metadata = {
  title: "Online Randevu Al",
  description: "Hizmetinizi, berberinizi ve saatinizi seçin; 30 saniyede randevunuz hazır.",
};

export default async function BookingPage({
  searchParams,
}: PageProps<"/randevu">) {
  const user = await getSessionUser();
  const query = await searchParams;
  const param = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : null);
  if (!user) {
    // Seçimler girişten sonra korunur
    const kept = new URLSearchParams();
    for (const key of ["service", "berber", "tarih"]) {
      const value = param(key);
      if (value) kept.set(key, value);
    }
    const target = kept.size ? `/randevu?${kept}` : "/randevu";
    redirect(`/giris?next=${encodeURIComponent(target)}`);
  }

  const today = todayStr();
  const [services, barbers, settings, visits, waitlist] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        user: { select: { name: true } },
        services: { select: { serviceId: true } },
        workingDays: { select: { dayOfWeek: true } },
      },
    }),
    prisma.shopSettings.findUnique({ where: { id: "main" } }),
    prisma.appointment.findMany({
      where: { customerId: user.id },
      select: { date: true, status: true, loyaltyUsed: true },
    }),
    prisma.waitlistEntry.findMany({
      where: { customerId: user.id, date: { gte: today } },
      select: { barberId: true, serviceId: true, date: true },
    }),
  ]);

  const service = services.find((s) => s.id === param("service"));
  const barber = barbers.find(
    (b) => b.id === param("berber") && b.services.some((s) => s.serviceId === service?.id)
  );
  const wanted = param("tarih");
  const date = wanted && wanted >= today && wanted <= addDaysStr(today, 13) ? wanted : null;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
          Online Randevu
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold uppercase tracking-wide">
          Randevu Oluştur
        </h1>
        <p className="mt-3 text-muted-foreground">
          Merhaba {user.name.split(" ")[0]}! 4 kolay adımda randevunuzu tamamlayın.
        </p>

        <BookingWizard
          services={services.map((s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            durationMin: s.durationMin,
            price: s.price,
          }))}
          barbers={barbers.map((b) => ({
            id: b.id,
            name: b.user.name,
            title: b.title,
            photoUrl: b.photoUrl,
            serviceIds: b.services.map((s) => s.serviceId),
            workingDays: b.workingDays.map((d) => d.dayOfWeek),
          }))}
          preselectedServiceId={service?.id ?? null}
          preselectedBarberId={barber?.id ?? null}
          preselectedDate={date}
          loyalty={loyaltyCard(settings, visits)}
          initialWaiting={waitlist.map((w) => `${w.barberId}|${w.serviceId}|${w.date}`)}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
