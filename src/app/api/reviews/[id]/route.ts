import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

const patchSchema = z.object({
  isHidden: z.boolean(),
});

/** OWNER: yorumu gizle / göster (moderasyon). */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;
    const data = patchSchema.parse(await req.json());

    const existing = await prisma.review.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    const review = await prisma.review.update({
      where: { id },
      data: { isHidden: data.isHidden },
      include: {
        customer: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
      },
    });
    return NextResponse.json({ review });
  } catch (err) {
    return handleApiError(err);
  }
}

/** OWNER: yorumu kalıcı sil. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;

    const existing = await prisma.review.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    await prisma.review.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
