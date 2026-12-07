import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  durationMin: z.coerce.number().int().min(5).max(480).optional(),
  price: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;
    const data = updateSchema.parse(await req.json());

    const service = await prisma.service.update({
      where: { id },
      data: {
        ...data,
        description: data.description === undefined ? undefined : data.description || null,
      },
    });
    return NextResponse.json({ service });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;

    const used = await prisma.appointment.count({ where: { serviceId: id } });
    if (used > 0) {
      // Geçmiş randevular bozulmasın: hizmeti pasifleştir
      await prisma.service.update({ where: { id }, data: { isActive: false } });
      return NextResponse.json({
        ok: true,
        softDeleted: true,
        message: "Hizmetin geçmiş randevuları olduğu için pasifleştirildi.",
      });
    }
    await prisma.service.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
