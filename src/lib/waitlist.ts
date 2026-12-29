import { prisma } from "@/lib/prisma";
import { createNotifications } from "@/lib/notifications";
import { getAvailableSlots } from "@/lib/slots";
import { formatDateTr, todayStr } from "@/lib/utils";

/**
 * Berberin o gününde yer açıldıysa bekleyenlere uygulama içi bildirim bırakır.
 * Yer kimseye ayrılmaz; ilk alan kazanır. Hata ana işlemi bozmaz.
 */
export async function notifyWaitlist(barberId: string, date: string): Promise<void> {
  if (date < todayStr()) return;
  try {
    const entries = await prisma.waitlistEntry.findMany({
      where: { barberId, date, barber: { isActive: true }, service: { isActive: true } },
      include: {
        service: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
      },
    });
    const free = new Map<string, boolean>();
    for (const { serviceId } of entries) {
      if (!free.has(serviceId)) {
        free.set(serviceId, (await getAvailableSlots(barberId, serviceId, date)).length > 0);
      }
    }
    await createNotifications(
      entries
        .filter((e) => free.get(e.serviceId))
        .map((e) => ({
          userId: e.customerId,
          type: "WAITLIST_OPEN" as const,
          title: "Beklediğiniz günde yer açıldı",
          body: `${e.barber.user.name} · ${e.service.name} · ${formatDateTr(date, false)}`,
          link: `/randevu?service=${e.serviceId}&berber=${barberId}&tarih=${date}`,
        }))
    );
  } catch (err) {
    console.error("Bekleme listesi bildirimi gönderilemedi:", err);
  }
}
