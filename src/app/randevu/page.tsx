import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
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
  if (!user) {
    redirect("/giris?next=/randevu");
  }

  const { service: preselectedServiceId } = await searchParams;

  const [services, barbers] = await Promise.all([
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
  ]);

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
          preselectedServiceId={typeof preselectedServiceId === "string" ? preselectedServiceId : null}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
