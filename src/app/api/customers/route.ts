import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { todayStr } from "@/lib/utils";

/** Owner + Employee: müşteri listesi ziyaret/çiro istatistikleriyle. */
export async function GET() {
  try {
    await requireRole("OWNER", "EMPLOYEE");

    const customers = await prisma.user.findMany({
      where: { role: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        appointments: {
          select: { status: true, price: true, date: true },
        },
        notesAbout: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const today = todayStr();
    const result = customers.map((c) => {
      const completed = c.appointments.filter((a) => a.status === "COMPLETED");
      const upcoming = c.appointments.filter(
        (a) => a.status === "CONFIRMED" && a.date >= today
      );
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        createdAt: c.createdAt,
        totalVisits: completed.length,
        upcomingCount: upcoming.length,
        totalSpent: completed.reduce((sum, a) => sum + a.price, 0),
        lastNote: c.notesAbout[0]?.note ?? null,
      };
    });

    return NextResponse.json({ customers: result });
  } catch (err) {
    return handleApiError(err);
  }
}
