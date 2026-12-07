import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

/** Owner + Employee: müşteri detayı — randevu geçmişi + notlar (müşteri takibi). */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("OWNER", "EMPLOYEE");
    const { id } = await params;

    const noteSchema = z.object({ note: z.string().min(2, "Not en az 2 karakter olmalı") });
    const data = noteSchema.parse(await req.json());

    const customer = await prisma.user.findFirst({
      where: { id, role: "CUSTOMER" },
    });
    if (!customer) {
      return NextResponse.json({ error: "Müşteri bulunamadı." }, { status: 404 });
    }

    const note = await prisma.customerNote.create({
      data: {
        customerId: id,
        authorId: user.id,
        note: data.note.trim(),
      },
      include: { author: { select: { name: true } } },
    });
    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("OWNER", "EMPLOYEE");
    const { id } = await params;

    const customer = await prisma.user.findFirst({
      where: { id, role: "CUSTOMER" },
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
    if (!customer) {
      return NextResponse.json({ error: "Müşteri bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        createdAt: customer.createdAt,
        appointments: customer.appointments,
        notes: customer.notesAbout,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
