import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayStr } from "@/lib/utils";
import { AppointmentsManager } from "@/components/appointments-manager";

export default async function PanelAppointmentsPage() {
  const user = await requireRolePage("OWNER", "EMPLOYEE");
  const today = todayStr();

  const [appointments, barbers, waitlist] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        date: { gte: today },
        ...(user.role === "EMPLOYEE" && user.barberId
          ? { barberId: user.barberId }
          : {}),
      },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        barber: { include: { user: { select: { name: true } } } },
        service: { select: { id: true, name: true } },
      },
    }),
    prisma.barber.findMany({
      where: { isActive: true },
      include: { user: { select: { name: true } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.waitlistEntry.findMany({
      where: {
        date: { gte: today },
        ...(user.role === "EMPLOYEE" && user.barberId ? { barberId: user.barberId } : {}),
      },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      include: {
        customer: { select: { name: true, phone: true } },
        barber: { include: { user: { select: { name: true } } } },
        service: { select: { name: true } },
      },
    }),
  ]);

  return (
    <AppointmentsManager
      initialAppointments={appointments.map((a) => ({
        id: a.id,
        date: a.date,
        startTime: a.startTime,
        endTime: a.endTime,
        status: a.status,
        price: a.price,
        notes: a.notes,
        staffNote: a.staffNote,
        loyaltyUsed: a.loyaltyUsed,
        customerId: a.customer.id,
        customerName: a.customer.name,
        customerPhone: a.customer.phone,
        barberId: a.barber.id,
        barberName: a.barber.user.name,
        serviceName: a.service.name,
      }))}
      barbers={barbers.map((b) => ({ id: b.id, name: b.user.name }))}
      waitlist={waitlist.map((w) => ({
        id: w.id,
        date: w.date,
        customerName: w.customer.name,
        customerPhone: w.customer.phone,
        barberName: w.barber.user.name,
        serviceName: w.service.name,
      }))}
      canSeeAllBarbers={user.role === "OWNER"}
    />
  );
}
