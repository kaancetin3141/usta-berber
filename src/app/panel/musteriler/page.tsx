import { requireRolePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CustomersManager } from "@/components/customers-manager";

export default async function PanelCustomersPage() {
  const user = await requireRolePage("OWNER", "EMPLOYEE");

  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    include: {
      appointments: {
        orderBy: [{ date: "desc" }, { startTime: "desc" }],
        include: {
          service: { select: { name: true } },
          barber: { include: { user: { select: { name: true } } } },
        },
      },
      notesAbout: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true } } },
      },
    },
  });

  return (
    <CustomersManager
      currentUserName={user.name}
      customers={customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        createdAt: c.createdAt.toISOString(),
        appointments: c.appointments.map((a) => ({
          id: a.id,
          date: a.date,
          startTime: a.startTime,
          status: a.status,
          price: a.price,
          serviceName: a.service.name,
          barberName: a.barber.user.name,
        })),
        notes: c.notesAbout.map((n) => ({
          id: n.id,
          note: n.note,
          author: n.author.name,
          createdAt: n.createdAt.toISOString(),
        })),
      }))}
    />
  );
}
