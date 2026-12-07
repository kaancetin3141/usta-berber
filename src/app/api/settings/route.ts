import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

/** Public: mağaza bilgileri. */
export async function GET() {
  let settings = await prisma.shopSettings.findUnique({ where: { id: "main" } });
  if (!settings) {
    settings = await prisma.shopSettings.create({ data: {} as never });
  }
  return NextResponse.json({ settings });
}

const settingsSchema = z.object({
  name: z.string().min(2).optional(),
  slogan: z.string().optional(),
  address: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional().nullable(),
  about: z.string().optional(),
  lat: z.coerce.number().optional().nullable(),
  lng: z.coerce.number().optional().nullable(),
  openTime: z.string().optional(),
  closeTime: z.string().optional(),
  instagram: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
});

/** Owner: mağaza ayarlarını güncelle. */
export async function PATCH(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const data = settingsSchema.parse(await req.json());

    const settings = await prisma.shopSettings.upsert({
      where: { id: "main" },
      update: data,
      create: { id: "main", ...data } as never,
    });
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
