import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

/** Public: portföy öğeleri. */
export async function GET() {
  const items = await prisma.portfolioItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { barber: { include: { user: { select: { name: true } } } } },
  });
  return NextResponse.json({ items });
}

const portfolioSchema = z.object({
  title: z.string().min(2, "Başlık en az 2 karakter olmalı"),
  description: z.string().optional().nullable(),
  imageUrl: z.string().min(3, "Görsel adresi gerekli"),
  barberId: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const data = portfolioSchema.parse(await req.json());
    const maxOrder = await prisma.portfolioItem.aggregate({ _max: { sortOrder: true } });

    const item = await prisma.portfolioItem.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim() || null,
        imageUrl: data.imageUrl.trim(),
        barberId: data.barberId || null,
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
