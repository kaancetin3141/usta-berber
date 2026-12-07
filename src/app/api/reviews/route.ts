import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { createNotifications, getStaffUserIds } from "@/lib/notifications";

const createSchema = z.object({
  appointmentId: z.string().min(1),
  rating: z.number().int().min(1, "Puan 1-5 arasında olmalı").max(5),
  comment: z.string().max(500, "Yorum en fazla 500 karakter olabilir").optional().nullable(),
});

/**
 * Public: görünür yorumlar (isteğe bağlı ?barberId= filtresi).
 * ?mine=1 → oturum açmış kullanıcının kendi yorumları (gizli olanlar dahil).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const barberId = searchParams.get("barberId");
    const mine = searchParams.get("mine") === "1";

    if (mine) {
      const user = await requireUser();
      const reviews = await prisma.review.findMany({
        where: { customerId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          barber: { include: { user: { select: { name: true } } } },
          appointment: { select: { id: true, service: { select: { name: true } } } },
        },
      });
      return NextResponse.json({ reviews });
    }

    const reviews = await prisma.review.findMany({
      where: { isHidden: false, ...(barberId ? { barberId } : {}) },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        customer: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
        appointment: { select: { id: true, service: { select: { name: true } } } },
      },
    });
    return NextResponse.json({ reviews });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Müşteri, TAMAMLANMIŞ randevusunu değerlendirir (randevu başına bir kez). */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = createSchema.parse(await req.json());

    const appointment = await prisma.appointment.findUnique({
      where: { id: data.appointmentId },
      include: {
        barber: { include: { user: { select: { id: true, name: true } } } },
        service: { select: { name: true } },
        review: { select: { id: true } },
      },
    });

    if (!appointment) {
      return NextResponse.json({ error: "Randevu bulunamadı." }, { status: 404 });
    }
    if (appointment.customerId !== user.id) {
      return NextResponse.json(
        { error: "Sadece kendi randevunuzu değerlendirebilirsiniz." },
        { status: 403 }
      );
    }
    if (appointment.status !== "COMPLETED") {
      return NextResponse.json(
        { error: "Yalnızca tamamlanan randevular değerlendirilebilir." },
        { status: 400 }
      );
    }
    if (appointment.review) {
      return NextResponse.json(
        { error: "Bu randevuyu zaten değerlendirdiniz." },
        { status: 409 }
      );
    }

    const review = await prisma.review.create({
      data: {
        customerId: user.id,
        barberId: appointment.barberId,
        appointmentId: appointment.id,
        rating: data.rating,
        comment: data.comment?.trim() || null,
      },
      include: {
        customer: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
      },
    });

    // Berberi ve işletme sahibini bilgilendir
    const staffIds = await getStaffUserIds(appointment.barber.user.id);
    await createNotifications(
      staffIds.map((userId) => ({
        userId,
        type: "NEW_REVIEW" as const,
        title: "Yeni müşteri değerlendirmesi",
        body: `${review.customer.name}, ${review.barber.user.name} için ${data.rating} yıldız verdi${
          review.comment ? `: "${review.comment.slice(0, 80)}"` : ""
        }`,
        link: "/panel/yorumlar",
      }))
    );

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
