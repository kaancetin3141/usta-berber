import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().min(1, "Şifre gerekli"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = loginSchema.parse(body);

    if (!checkRateLimit(`login:${data.email.toLowerCase().trim()}`, 10, 10 * 60_000).allowed) {
      return NextResponse.json(
        { error: "Çok fazla deneme yapıldı. 10 dakika sonra tekrar deneyin." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });
    if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
      return NextResponse.json({ error: "E-posta veya şifre hatalı." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
