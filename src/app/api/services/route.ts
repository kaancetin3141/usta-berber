import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

/** Public: aktif hizmetler; Owner: tüm hizmetler. */
export async function GET() {
  try {
    await requireRole("OWNER");
    const services = await prisma.service.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ services });
  } catch {
    // Giriş yapılmamışsa sadece aktif hizmetler
    const services = await prisma.service.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ services });
  }
}

const serviceSchema = z.object({
  name: z.string().min(2, "Hizmet adı en az 2 karakter olmalı"),
  description: z.string().optional().nullable(),
  durationMin: z.coerce.number().int().min(5).max(480),
  price: z.coerce.number().min(0),
});

export async function POST(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const data = serviceSchema.parse(await req.json());
    const maxOrder = await prisma.service.aggregate({ _max: { sortOrder: true } });
    const service = await prisma.service.create({
      data: {
        ...data,
        description: data.description?.trim() || null,
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });
    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
