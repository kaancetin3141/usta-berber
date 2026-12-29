import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { formatDateTr, hasStarted } from "@/lib/utils";
import { lockAndCheckConflict } from "@/lib/slots";
import { notifyWaitlist } from "@/lib/waitlist";
import { createNotifications, getStaffUserIds } from "@/lib/notifications";

const updateSchema = z.object({
  status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
  staffNote: z.string().max(500).optional().nullable(),
});

/**
 * Randevu güncelleme yetkileri:
 * - Müşteri: yalnızca kendi randevusunu iptal edebilir
 * - Berber: kendi randevusunun durumunu değiştirebilir + staffNote ekleyebilir
 * - Sahip: her randevuyu yönetebilir
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const data = updateSchema.parse(await req.json());

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        barber: {
          omit: { commissionPercent: false },
          include: { user: { select: { id: true, name: true } } },
        },
        service: { select: { name: true } },
      },
    });
    if (!appointment) {
      return NextResponse.json({ error: "Randevu bulunamadı." }, { status: 404 });
    }

    const isOwner = user.role === "OWNER";
    const isOwnBarber =
      user.role === "EMPLOYEE" && user.barberId === appointment.barberId;
    const isCustomerOwn = appointment.customerId === user.id;

    if (!isOwner && !isOwnBarber && !isCustomerOwn) {
      return NextResponse.json({ error: "Bu randevuyu düzenleme yetkiniz yok." }, { status: 403 });
    }
    // Müşteri sadece iptal edebilir, başka statü değiştiremez
    if (isCustomerOwn && !isOwner && !isOwnBarber) {
      if (data.status !== "CANCELLED" || data.staffNote !== undefined) {
        return NextResponse.json(
          { error: "Müşteri randevuyu yalnızca iptal edebilir." },
          { status: 403 }
        );
      }
      if (appointment.status !== "CONFIRMED") {
        return NextResponse.json(
          { error: "Sadece onaylanmış randevular iptal edilebilir." },
          { status: 400 }
        );
      }
      if (hasStarted(appointment.date, appointment.startTime)) {
        return NextResponse.json(
          { error: "Saati gelmiş randevu iptal edilemez. Lütfen işletmeyi arayın." },
          { status: 400 }
        );
      }
    }
    if (
      (data.status === "COMPLETED" || data.status === "NO_SHOW") &&
      !hasStarted(appointment.date, appointment.startTime)
    ) {
      return NextResponse.json(
        { error: "Saati gelmemiş randevu tamamlandı veya gelmedi olarak işaretlenemez." },
        { status: 400 }
      );
    }
    // Berber/sahip dışında staffNote yazılamaz
    if (data.staffNote !== undefined && !isOwner && !isOwnBarber) {
      return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 403 });
    }

    // İptal edilmiş randevu geri açılırken saat bu arada başkasına verilmiş olabilir
    const reopening =
      appointment.status === "CANCELLED" && !!data.status && data.status !== "CANCELLED";
    const updated = await prisma.$transaction(async (tx) => {
      if (reopening && (await lockAndCheckConflict(tx, appointment))) return null;
      return tx.appointment.update({
        where: { id },
        data: {
          ...(data.status ? { status: data.status } : {}),
          ...(data.status === "COMPLETED" && appointment.status !== "COMPLETED"
            ? { commissionPercent: appointment.barber.commissionPercent }
            : {}),
          ...(data.staffNote !== undefined ? { staffNote: data.staffNote || null } : {}),
        },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          barber: { include: { user: { select: { id: true, name: true } } } },
          service: { select: { name: true } },
        },
      });
    });
    if (!updated) {
      return NextResponse.json(
        { error: "Bu saat artık başka bir randevuya verilmiş." },
        { status: 409 }
      );
    }

    // ── Bildirimler ──
    const statusChanged =
      data.status !== undefined && data.status !== appointment.status;
    if (statusChanged) {
      const summary = `${updated.service.name} · ${formatDateTr(updated.date, false)} ${updated.startTime}`;
      const customerCancelled = isCustomerOwn && !isOwner && !isOwnBarber;

      if (customerCancelled) {
        // Müşteri iptal etti → berber + sahip bilgilendirilir
        const staffIds = await getStaffUserIds(updated.barber.user.id);
        await createNotifications(
          staffIds.map((userId) => ({
            userId,
            type: "BOOKING_CANCELLED" as const,
            title: "Randevu iptal edildi",
            body: `${updated.customer.name} randevusunu iptal etti · ${summary}`,
            link: "/panel/randevular",
          }))
        );
      } else {
        // Personel durumu değiştirdi → müşteri bilgilendirilir
        const titles: Record<string, string> = {
          COMPLETED: "Randevunuz tamamlandı",
          CANCELLED: "Randevunuz iptal edildi",
          NO_SHOW: "Randevunuz \"gelmedi\" olarak işaretlendi",
          CONFIRMED: "Randevunuz onaylandı",
        };
        await createNotifications([
          {
            userId: updated.customer.id,
            type: "STATUS_CHANGED",
            title: titles[updated.status] ?? "Randevu durumu güncellendi",
            body: `${updated.barber.user.name} · ${summary}`,
            link: "/hesabim",
          },
        ]);
      }
    }

    if (statusChanged && updated.status === "CANCELLED") {
      await notifyWaitlist(updated.barberId, updated.date);
    }

    return NextResponse.json({ appointment: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
