import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth";

/** Tüm API rotaları için ortak hata yakalayıcı. */
export function handleApiError(err: unknown): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return NextResponse.json(
      { error: first ? `${first.path.join(".")}: ${first.message}` : "Geçersiz veri" },
      { status: 400 }
    );
  }
  if (err instanceof Error) {
    // Prisma unique ihlali gibi bilinen durumlar
    if (err.message.includes("Unique constraint")) {
      return NextResponse.json({ error: "Bu kayıt zaten mevcut." }, { status: 409 });
    }
    console.error("API hatası:", err.message);
    return NextResponse.json({ error: "Sunucu hatası oluştu." }, { status: 500 });
  }
  return NextResponse.json({ error: "Bilinmeyen hata" }, { status: 500 });
}
