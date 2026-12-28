import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { addDaysStr, minutesToTime, timesOverlap, timeToMinutes } from "@/lib/utils";

/**
 * Belirli bir berberin, verilen tarihteki müsait saat slotlarını hesaplar.
 * Mantık:
 *  1) Berberin o günkü çalışma programı alınır (yoksa gün kapalı)
 *  2) O güne ait izin kaydı varsa: tam gün izin → gün kapalı;
 *     saat aralıklı izin → o aralık meşgul sayılır
 *  3) Çalışma aralığı, hizmet süresine göre 30 dk'lık gridde slotlara bölünür
 *  4) Aktif randevular ve izin aralıklarıyla çakışan slotlar elenir
 *  5) Geçmiş saatler (bugün için) elenir
 */
export async function getAvailableSlots(
  barberId: string,
  serviceId: string,
  date: string
): Promise<string[]> {
  if (addDaysStr(date, 0) !== date) return []; // 2026-02-31 gibi olmayan günler

  const [service, workingDay, appointments, timeOffs] = await Promise.all([
    prisma.service.findUnique({ where: { id: serviceId } }),
    prisma.workingDay.findUnique({
      where: { barberId_dayOfWeek: { barberId, dayOfWeek: weekdayOf(date) } },
    }),
    prisma.appointment.findMany({
      where: { barberId, date, status: { not: "CANCELLED" } },
      select: { startTime: true, endTime: true },
    }),
    prisma.timeOff.findMany({ where: { barberId, date } }),
  ]);

  if (!service || !workingDay) return [];
  // Tam gün izin → gün kapalı
  if (timeOffs.some((t) => t.startTime === null)) return [];

  const duration = service.durationMin;
  const workStart = timeToMinutes(workingDay.startTime);
  const workEnd = timeToMinutes(workingDay.endTime);
  const nowMin = nowMinutesIstanbul();
  const isToday = date === todayIstanbul();

  const busy = [
    ...appointments.map((a) => ({
      start: timeToMinutes(a.startTime),
      end: timeToMinutes(a.endTime),
    })),
    ...timeOffs
      .filter((t) => t.startTime !== null && t.endTime !== null)
      .map((t) => ({
        start: timeToMinutes(t.startTime!),
        end: timeToMinutes(t.endTime!),
      })),
  ];

  const slots: string[] = [];
  for (let t = workStart; t + duration <= workEnd; t += 30) {
    if (isToday && t <= nowMin) continue; // bugünün geçmiş saatleri
    const overlaps = busy.some((b) => t < b.end && t + duration > b.start);
    if (!overlaps) slots.push(minutesToTime(t));
  }
  return slots;
}

/**
 * Transaction içinde: aralık başka bir aktif randevuyla çakışıyorsa true döner.
 * Önce berber satırına yazılır; böylece aynı berbere eşzamanlı işlemler sıraya girer.
 */
export async function lockAndCheckConflict(
  tx: Prisma.TransactionClient,
  slot: { barberId: string; date: string; startTime: string; endTime: string }
): Promise<boolean> {
  await tx.barber.update({ where: { id: slot.barberId }, data: { id: slot.barberId } });
  const active = await tx.appointment.findMany({
    where: { barberId: slot.barberId, date: slot.date, status: { not: "CANCELLED" } },
    select: { startTime: true, endTime: true },
  });
  return active.some((a) => timesOverlap(a, slot));
}

export function weekdayOf(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function todayIstanbul(): string {
  const now = new Date();
  return new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function nowMinutesIstanbul(): number {
  const now = new Date();
  const ist = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}
