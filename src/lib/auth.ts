import "server-only";
import { randomBytes } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "usta-session";
const SESSION_DAYS = 7;

// AUTH_SECRET yoksa süreç başına rastgele üretilir: depo herkese açık olduğu için sabit bir
// yedek, işletme sahibi oturumunun taklit edilmesine izin verirdi. globalThis, route
// paketleri arasında aynı değerin kullanılmasını sağlar.
const shared = globalThis as unknown as { ustaBerberSecret?: string };

function getSecret(): Uint8Array {
  let secret = process.env.AUTH_SECRET;
  // .env.example'daki örnek değer de herkese açık
  if (!secret || secret === "change-me-to-a-long-random-secret") {
    if (!shared.ustaBerberSecret) {
      console.warn("AUTH_SECRET tanımlı değil: yeniden başlatınca herkes çıkışa düşer.");
      shared.ustaBerberSecret = randomBytes(32).toString("hex");
    }
    secret = shared.ustaBerberSecret;
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<void> {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "OWNER" | "EMPLOYEE" | "CUSTOMER";
  barberId: string | null;
};

/** Oturum açmış kullanıcıyı döndürür (yoksa null). Server Component ve API route'larda kullanılır. */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret());
    const userId = payload.sub;
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { barber: { select: { id: true } } },
    });
    if (!user) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role as SessionUser["role"],
      barberId: user.barber?.id ?? null,
    };
  } catch {
    return null;
  }
}

/** API route'lar için rol koruması: yetkisizse null yerine hata fırlatır. */
export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("Oturum açmanız gerekiyor.", 401);
  return user;
}

export async function requireRole(...roles: SessionUser["role"][]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new AuthError("Bu işlem için yetkiniz yok.", 403);
  }
  return user;
}

export const ROLES = {
  OWNER: "OWNER",
  EMPLOYEE: "EMPLOYEE",
  CUSTOMER: "CUSTOMER",
} as const;

/**
 * Sayfa (Server Component) koruması: yetkisiz rolde redirect eder.
 * API'lerdeki requireRole'dan farkı: hata fırlatmak yerine yönlendirir.
 */
export async function requireRolePage(...roles: SessionUser["role"][]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/giris?next=/panel");
  if (!roles.includes(user.role)) redirect("/panel");
  return user;
}
