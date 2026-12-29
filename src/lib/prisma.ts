import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
    // Prim oranı yalnızca ustayı ve sahibi ilgilendirir: müşteriye giden yanıtlara
    // karışmasın diye varsayılan olarak okunmaz, gereken yerde açıkça istenir.
    omit: { barber: { commissionPercent: true }, appointment: { commissionPercent: true } },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
