import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

const registerSchema = z.object({
  name: z.string().min(2, "Ad soyad en az 2 karakter olmalı"),
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalı"),
  phone: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);
    const email = data.email.toLowerCase().trim();

    if (!checkRateLimit(`register:${clientIp(req)}`, 10, 10 * 60_000).allowed) {
      return NextResponse.json(
        { error: "Çok fazla deneme yapıldı. 10 dakika sonra tekrar deneyin." },
        { status: 429 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Bu e-posta adresi ile bir hesap zaten var." },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        passwordHash: await hashPassword(data.password),
        phone: data.phone?.trim() || null,
        role: "CUSTOMER",
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await createSession(user.id);
    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
