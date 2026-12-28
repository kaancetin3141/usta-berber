import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MyAccountClient } from "@/components/my-account-client";
import { NotificationBell } from "@/components/notification-bell";
import { todayStr } from "@/lib/utils";
import { loyaltyCard } from "@/lib/loyalty";

export const metadata: Metadata = {
  title: "Hesabım",
  description: "Randevularınızı görüntüleyin ve yönetin.",
};

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/giris?next=/hesabim");

  const today = todayStr();
  const [appointments, myReviews, waitlist, settings] = await Promise.all([
    prisma.appointment.findMany({
      where: { customerId: user.id },
      orderBy: [{ date: "desc" }, { startTime: "desc" }],
      include: {
        service: { select: { name: true, isActive: true } },
        barber: {
          include: { user: { select: { name: true } }, services: { select: { serviceId: true } } },
        },
      },
    }),
    prisma.review.findMany({
      where: { customerId: user.id },
      select: { appointmentId: true, rating: true, comment: true },
    }),
    prisma.waitlistEntry.findMany({
      where: { customerId: user.id, date: { gte: today } },
      orderBy: { date: "asc" },
      include: {
        service: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
      },
    }),
    prisma.shopSettings.findUnique({ where: { id: "main" } }),
  ]);

  // Randevu bazlı değerlendirme haritası (appointmentId -> review)
  const reviewByAppointment: Record<string, { rating: number; comment: string | null }> =
    {};
  for (const r of myReviews) {
    if (r.appointmentId) {
      reviewByAppointment[r.appointmentId] = { rating: r.rating, comment: r.comment };
    }
  }

  const upcoming = appointments
    .filter((a) => a.status === "CONFIRMED" && a.date >= today)
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  const past = appointments.filter((a) => !upcoming.includes(a));

  const completedCount = appointments.filter((a) => a.status === "COMPLETED").length;
  const totalSpent = appointments
    .filter((a) => a.status === "COMPLETED")
    .reduce((s, a) => s + a.price, 0);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-primary">
              Hesabım
            </p>
            <h1 className="font-display mt-2 text-4xl font-bold uppercase tracking-wide">
              Merhaba, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {user.email}
              {user.phone ? ` · ${user.phone}` : ""}
            </p>
          </div>
          <NotificationBell className="mt-1 border border-border" />
        </div>

        <MyAccountClient
          upcoming={upcoming.map(serialize)}
          past={past.map(serialize)}
          stats={{
            completedCount,
            totalSpent,
            upcomingCount: upcoming.length,
          }}
          reviewByAppointment={reviewByAppointment}
          loyalty={loyaltyCard(settings, appointments)}
          waitlist={waitlist.map((w) => ({
            id: w.id,
            date: w.date,
            serviceName: w.service.name,
            barberName: w.barber.user.name,
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}

type ApptDTO = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  price: number;
  notes: string | null;
  serviceName: string;
  barberName: string;
  rebookHref: string | null;
};

function serialize(a: {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  price: number;
  notes: string | null;
  serviceId: string;
  barberId: string;
  service: { name: string; isActive: boolean };
  barber: { isActive: boolean; user: { name: string }; services: { serviceId: string }[] };
}): ApptDTO {
  // Berber ayrıldıysa veya hizmeti bıraktıysa yalnızca hizmet seçili gelir.
  const barberFits =
    a.barber.isActive && a.barber.services.some((s) => s.serviceId === a.serviceId);
  const rebookHref = a.service.isActive
    ? `/randevu?service=${a.serviceId}${barberFits ? `&berber=${a.barberId}` : ""}`
    : null;
  return {
    id: a.id,
    date: a.date,
    startTime: a.startTime,
    endTime: a.endTime,
    status: a.status,
    price: a.price,
    notes: a.notes,
    serviceName: a.service.name,
    barberName: a.barber.user.name,
    rebookHref,
  };
}
