import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ReviewsManager } from "@/components/reviews-manager";

export const metadata = { title: "Yorumlar" };

export default async function PanelReviewsPage() {
  await requireRolePage("OWNER");

  const [reviews, barbers] = await Promise.all([
    prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        barber: { include: { user: { select: { name: true } } } },
        appointment: { select: { service: { select: { name: true } } } },
      },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        user: { select: { name: true } },
        reviews: { where: { isHidden: false }, select: { rating: true } },
      },
    }),
  ]);

  const barberStats = barbers.map((b) => ({
    id: b.id,
    name: b.user.name,
    avg:
      b.reviews.length > 0
        ? b.reviews.reduce((s, r) => s + r.rating, 0) / b.reviews.length
        : 0,
    count: b.reviews.length,
  }));

  return (
    <ReviewsManager
      reviews={reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        isHidden: r.isHidden,
        createdAt: r.createdAt.toISOString(),
        customerName: r.customer.name,
        barberName: r.barber.user.name,
        serviceName: r.appointment?.service?.name ?? null,
      }))}
      barberStats={barberStats}
    />
  );
}
