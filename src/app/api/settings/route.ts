import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { todayStr } from "@/lib/utils";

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
  loyaltyEnabled: z.boolean().optional(),
  loyaltyTarget: z.number().int().min(2).max(50).optional(),
  loyaltyPercent: z.number().int().min(1).max(100).optional(),
});

/** Owner: mağaza ayarlarını güncelle. */
export async function PATCH(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const input = settingsSchema.parse(await req.json());
    const current = await prisma.shopSettings.findUnique({
      where: { id: "main" },
      select: { loyaltySince: true },
    });
    // İlk açılış tarihi bir kez yazılır; kapatıp açmak damgaları silmez.
    const data = {
      ...input,
      ...(input.loyaltyEnabled && !current?.loyaltySince ? { loyaltySince: todayStr() } : {}),
    };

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
