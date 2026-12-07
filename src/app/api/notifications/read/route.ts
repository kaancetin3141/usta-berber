import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

const schema = z.object({
  id: z.string().optional(),
  all: z.boolean().optional(),
});

/** Bildirimi(oku) okundu işaretle: { id } tekil, { all: true } tamamı. */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = schema.parse(await req.json());

    if (data.all) {
      await prisma.notification.updateMany({
        where: { userId: user.id, readAt: null },
        data: { readAt: new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    if (!data.id) {
      return NextResponse.json({ error: "id veya all zorunludur." }, { status: 400 });
    }

    const existing = await prisma.notification.findUnique({ where: { id: data.id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Bildirim bulunamadı." }, { status: 404 });
    }

    await prisma.notification.update({
      where: { id: data.id },
      data: { readAt: existing.readAt ?? new Date() },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
