import { prisma } from "@/lib/prisma";

export type NotificationType =
  | "NEW_BOOKING"
  | "BOOKING_CANCELLED"
  | "STATUS_CHANGED"
  | "NEW_REVIEW"
  | "WAITLIST_OPEN";

type NotificationEntry = {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
};

/** Birden çok kullanıcıya uygulama içi bildirim oluşturur (sessiz, hata yutmaz). */
export async function createNotifications(entries: NotificationEntry[]): Promise<void> {
  if (entries.length === 0) return;
  try {
    await prisma.notification.createMany({
      data: entries.map((e) => ({
        userId: e.userId,
        type: e.type,
        title: e.title,
        body: e.body ?? null,
        link: e.link ?? null,
      })),
    });
  } catch (err) {
    // Bildirim hatası ana akışı bozmamalı; log'lanıp geçilir.
    console.error("Bildirim oluşturulamadı:", err);
  }
}

/** İşletme sahibi + (varsa) ilgili berberin kullanıcı id'leri, tekrarsız. */
export async function getStaffUserIds(
  barberUserId?: string | null
): Promise<string[]> {
  const ids = new Set<string>();
  const owner = await prisma.user.findFirst({
    where: { role: "OWNER" },
    select: { id: true },
  });
  if (owner) ids.add(owner.id);
  if (barberUserId) ids.add(barberUserId);
  return [...ids];
}
