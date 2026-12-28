import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { todayStr, timeToMinutes, timesOverlap } from "@/lib/utils";

const createSchema = z
  .object({
    barberId: z.string().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-MM-DD formatında olmalı"),
    fullDay: z.boolean().default(true),
    startTime: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
    endTime: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
    reason: z.string().max(200).optional().nullable(),
  })
  .refine((d) => d.fullDay || (d.startTime && d.endTime), {
    message: "Kısmi izin için başlangıç ve bitiş saati zorunludur.",
    path: ["startTime"],
  })
  .refine((d) => d.fullDay || !d.startTime || !d.endTime || timeToMinutes(d.startTime) < timeToMinutes(d.endTime), {
    message: "Başlangıç saati bitiş saatinden önce olmalı.",
    path: ["endTime"],
  });

/** OWNER: berberin izin günleri (?barberId= zorunlu, gelecek + geçmiş hepsi). */
export async function GET(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const { searchParams } = new URL(req.url);
    const barberId = searchParams.get("barberId");
    if (!barberId) {
      return NextResponse.json({ error: "barberId zorunludur." }, { status: 400 });
    }
    const timeOffs = await prisma.timeOff.findMany({
      where: { barberId },
      orderBy: { date: "asc" },
    });
    return NextResponse.json({ timeOffs });
  } catch (err) {
    return handleApiError(err);
  }
}

/** OWNER: izin günü ekle. Aynı güne ikinci kayıt varsa üzerine yazar (upsert). */
export async function POST(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const data = createSchema.parse(await req.json());

    const barber = await prisma.barber.findUnique({ where: { id: data.barberId } });
    if (!barber) {
      return NextResponse.json({ error: "Berber bulunamadı." }, { status: 404 });
    }
    if (data.date < todayStr()) {
      return NextResponse.json(
        { error: "Geçmiş tarihe izin eklenemez." },
        { status: 400 }
      );
    }

    const timeOff = await prisma.timeOff.upsert({
      where: { barberId_date: { barberId: data.barberId, date: data.date } },
      create: {
        barberId: data.barberId,
        date: data.date,
        startTime: data.fullDay ? null : data.startTime!,
        endTime: data.fullDay ? null : data.endTime!,
        reason: data.reason?.trim() || null,
      },
      update: {
        startTime: data.fullDay ? null : data.startTime!,
        endTime: data.fullDay ? null : data.endTime!,
        reason: data.reason?.trim() || null,
      },
    });
    // İzin randevuları iptal etmez; sahibin müşterilere haber vermesi için sayısı döner
    const booked = await prisma.appointment.findMany({
      where: { barberId: data.barberId, date: data.date, status: "CONFIRMED" },
      select: { startTime: true, endTime: true },
    });
    const { startTime, endTime } = timeOff;
    const conflicts =
      startTime && endTime
        ? booked.filter((a) => timesOverlap(a, { startTime, endTime })).length
        : booked.length;
    return NextResponse.json({ timeOff, conflicts }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
