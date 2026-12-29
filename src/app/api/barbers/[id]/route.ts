import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { todayStr } from "@/lib/utils";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  title: z.string().min(2).optional(),
  bio: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  commissionPercent: z.number().int().min(0, "Prim oranı 0-100 arası olmalı").max(100, "Prim oranı 0-100 arası olmalı").optional(),
  isActive: z.boolean().optional(),
  serviceIds: z.array(z.string()).optional(),
  workingDays: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;
    const data = updateSchema.parse(await req.json());

    const barber = await prisma.barber.findUnique({ where: { id } });
    if (!barber) {
      return NextResponse.json({ error: "Çalışan bulunamadı." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      if (data.name || data.phone !== undefined) {
        await tx.user.update({
          where: { id: barber.userId },
          data: {
            ...(data.name ? { name: data.name.trim() } : {}),
            ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
          },
        });
      }
      await tx.barber.update({
        where: { id },
        data: {
          ...(data.title ? { title: data.title } : {}),
          ...(data.bio !== undefined ? { bio: data.bio || null } : {}),
          ...(data.photoUrl !== undefined ? { photoUrl: data.photoUrl || null } : {}),
          ...(data.commissionPercent !== undefined
            ? { commissionPercent: data.commissionPercent }
            : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });
      if (data.serviceIds) {
        await tx.barberService.deleteMany({ where: { barberId: id } });
        await tx.barberService.createMany({
          data: data.serviceIds.map((serviceId) => ({ barberId: id, serviceId })),
        });
      }
      if (data.workingDays) {
        await tx.workingDay.deleteMany({ where: { barberId: id } });
        await tx.workingDay.createMany({
          data: data.workingDays.map((wd) => ({ barberId: id, ...wd })),
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Çalışan silme: hesabı sistemde kalır (geçmiş randevular için), berber pasifleşir. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;

    const futureCount = await prisma.appointment.count({
      where: { barberId: id, date: { gte: todayStr() }, status: "CONFIRMED" },
    });
    if (futureCount > 0) {
      return NextResponse.json(
        { error: "Çalışanın gelecek randevuları var. Önce onları yönetin." },
        { status: 400 }
      );
    }

    await prisma.barber.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ ok: true, softDeleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
