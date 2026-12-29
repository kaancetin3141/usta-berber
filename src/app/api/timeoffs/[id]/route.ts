import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { notifyWaitlist } from "@/lib/waitlist";

/** OWNER: izin kaydını sil. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER");
    const { id } = await params;

    const existing = await prisma.timeOff.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "İzin kaydı bulunamadı." }, { status: 404 });
    }

    await prisma.timeOff.delete({ where: { id } });
    await notifyWaitlist(existing.barberId, existing.date);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
