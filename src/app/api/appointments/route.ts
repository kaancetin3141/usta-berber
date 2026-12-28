import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { timeToMinutes, minutesToTime, todayStr, formatDateTr } from "@/lib/utils";
import { getAvailableSlots, lockAndCheckConflict } from "@/lib/slots";
import { createNotifications, getStaffUserIds } from "@/lib/notifications";

const createSchema = z.object({
  barberId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-MM-DD formatında olmalı"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(500).optional().nullable(),
});

/** Rol bazlı randevu listesi. */
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    const where =
      user.role === "CUSTOMER"
        ? { customerId: user.id, ...(date ? { date } : {}) }
        : user.role === "EMPLOYEE" && user.barberId
          ? { barberId: user.barberId, ...(date ? { date } : {}) }
          : date
            ? { date }
            : {};

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        barber: { include: { user: { select: { name: true } } } },
        service: { select: { id: true, name: true, durationMin: true } },
      },
    });
    return NextResponse.json({ appointments });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Müşteri randevu oluşturur. Slot geçerliliği yeniden doğrulanır. */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = createSchema.parse(await req.json());

    // Hizmet ve berber aktif mi, berber bu hizmeti yapıyor mu?
    const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
    if (!service || !service.isActive) {
      return NextResponse.json({ error: "Hizmet bulunamadı veya pasif." }, { status: 404 });
    }
    const barber = await prisma.barber.findUnique({
      where: { id: data.barberId },
      include: { services: true, user: { select: { id: true, name: true } } },
    });
    if (!barber || !barber.isActive) {
      return NextResponse.json({ error: "Berber bulunamadı veya pasif." }, { status: 404 });
    }
    if (!barber.services.some((s) => s.serviceId === service.id)) {
      return NextResponse.json(
        { error: "Seçilen berber bu hizmeti vermiyor." },
        { status: 400 }
      );
    }

    // Geçmiş tarihe randevu engeli
    if (data.date < todayStr()) {
      return NextResponse.json(
        { error: "Geçmiş bir tarihe randevu alınamaz." },
        { status: 400 }
      );
    }

    // Slot hala müsait mi? (yarış koşuluna karşı tekrar kontrol)
    const slots = await getAvailableSlots(barber.id, service.id, data.date);
    if (!slots.includes(data.startTime)) {
      return NextResponse.json(
        { error: "Seçtiğiniz saat az önce doldu. Lütfen başka bir saat seçin." },
        { status: 409 }
      );
    }

    const endTime = minutesToTime(timeToMinutes(data.startTime) + service.durationMin);

    // Aynı anda gelen iki istek çakışan saatleri alamasın diye kilit altında yeniden bakılır.
    const appointment = await prisma.$transaction(async (tx) => {
      const slot = { barberId: barber.id, date: data.date, startTime: data.startTime, endTime };
      if (await lockAndCheckConflict(tx, slot)) return null;
      return tx.appointment.create({
        data: {
          customerId: user.id,
          barberId: barber.id,
          serviceId: service.id,
          date: data.date,
          startTime: data.startTime,
          endTime,
          price: service.price,
          notes: data.notes?.trim() || null,
          status: "CONFIRMED",
        },
        include: {
          barber: { include: { user: { select: { name: true } } } },
          service: { select: { name: true } },
        },
      });
    });

    if (!appointment) {
      return NextResponse.json(
        { error: "Seçtiğiniz saat az önce doldu. Lütfen başka bir saat seçin." },
        { status: 409 }
      );
    }

    // Berber ve işletme sahibini yeni randevudan haberdar et
    const staffIds = await getStaffUserIds(barber.user.id);
    await createNotifications(
      staffIds.map((userId) => ({
        userId,
        type: "NEW_BOOKING" as const,
        title: "Yeni randevu alındı",
        body: `${user.name} · ${service.name} · ${formatDateTr(data.date, false)} ${data.startTime}`,
        link: "/panel/randevular",
      }))
    );

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
