import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, hashPassword } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

/** Public: aktif berberler + yetenekleri + çalışma günleri + puanları. */
export async function GET() {
  const barbers = await prisma.barber.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      user: { select: { id: true, name: true, phone: true } },
      services: { include: { service: true } },
      workingDays: true,
      reviews: { where: { isHidden: false }, select: { rating: true } },
    },
  });

  const ratingMap = new Map(
    barbers.map((b) => [
      b.id,
      b.reviews.length > 0
        ? b.reviews.reduce((s, r) => s + r.rating, 0) / b.reviews.length
        : 0,
    ])
  );

  return NextResponse.json({
    barbers: barbers.map((b) => ({
      id: b.id,
      name: b.user.name,
      phone: b.user.phone,
      title: b.title,
      bio: b.bio,
      photoUrl: b.photoUrl,
      workingDays: b.workingDays,
      services: b.services.map((s) => s.service),
      rating: ratingMap.get(b.id) ?? 0,
      reviewCount: b.reviews.length,
    })),
  });
}

/** Owner: yeni çalışan (kullanıcı hesabı + berber profili + program). */
const barberSchema = z.object({
  name: z.string().min(2, "İsim en az 2 karakter olmalı"),
  email: z.string().email("Geçerli e-posta girin"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalı"),
  phone: z.string().optional().nullable(),
  title: z.string().min(2).default("Berber"),
  bio: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  commissionPercent: z.number().int().min(0, "Prim oranı 0-100 arası olmalı").max(100, "Prim oranı 0-100 arası olmalı").default(0),
  serviceIds: z.array(z.string()).default([]),
  workingDays: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .default([]),
});

export async function POST(req: NextRequest) {
  try {
    await requireRole("OWNER");
    const data = barberSchema.parse(await req.json());
    const email = data.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Bu e-posta zaten kullanımda." }, { status: 409 });
    }

    const maxOrder = await prisma.barber.aggregate({ _max: { sortOrder: true } });

    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        passwordHash: await hashPassword(data.password),
        phone: data.phone?.trim() || null,
        role: "EMPLOYEE",
        barber: {
          create: {
            title: data.title,
            commissionPercent: data.commissionPercent,
            bio: data.bio?.trim() || null,
            photoUrl: data.photoUrl?.trim() || null,
            sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
            services: {
              create: data.serviceIds.map((serviceId) => ({ serviceId })),
            },
            workingDays: {
              create: data.workingDays.map((wd) => ({
                dayOfWeek: wd.dayOfWeek,
                startTime: wd.startTime,
                endTime: wd.endTime,
              })),
            },
          },
        },
      },
      include: { barber: true },
    });

    return NextResponse.json(
      { userId: user.id, barberId: user.barber?.id },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
