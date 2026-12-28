import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { getAvailableSlots, weekdayOf } from "@/lib/slots";
import { addDaysStr, todayStr } from "@/lib/utils";

const MAX_ACTIVE = 10;

const createSchema = z.object({
  barberId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-MM-DD formatında olmalı"),
});

/** Müşteri, dolu bir gün için bekleme listesine girer. */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const { barberId, serviceId, date } = createSchema.parse(await req.json());
    const today = todayStr();

    if (addDaysStr(date, 0) !== date || date < today || date > addDaysStr(today, 13)) {
      return NextResponse.json({ error: "Bu tarih için sıraya girilemez." }, { status: 400 });
    }
    const barber = await prisma.barber.findFirst({
      where: {
        id: barberId,
        isActive: true,
        services: { some: { serviceId, service: { isActive: true } } },
        workingDays: { some: { dayOfWeek: weekdayOf(date) } },
      },
      select: { id: true },
    });
    if (!barber) {
      return NextResponse.json(
        { error: "Berber bu gün çalışmıyor veya bu hizmeti vermiyor." },
        { status: 400 }
      );
    }
    if ((await getAvailableSlots(barberId, serviceId, date)).length > 0) {
      return NextResponse.json(
        { error: "Bu günde boş saat var, doğrudan randevu alabilirsiniz." },
        { status: 409 }
      );
    }
    const active = await prisma.waitlistEntry.count({
      where: { customerId: user.id, date: { gte: today } },
    });
    if (active >= MAX_ACTIVE) {
      return NextResponse.json(
        { error: `En fazla ${MAX_ACTIVE} gün için sıraya girebilirsiniz.` },
        { status: 400 }
      );
    }

    const key = { customerId: user.id, barberId, serviceId, date };
    const entry = await prisma.waitlistEntry.upsert({
      where: { customerId_barberId_serviceId_date: key },
      create: key,
      update: {},
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
