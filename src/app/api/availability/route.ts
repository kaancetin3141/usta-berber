import { NextRequest, NextResponse } from "next/server";
import { getAvailableSlots } from "@/lib/slots";

/**
 * Public: ?barberId=...&serviceId=...&date=YYYY-MM-DD
 * Verilen berberin o günkü müsait saatlerini döndürür.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const barberId = searchParams.get("barberId");
  const serviceId = searchParams.get("serviceId");
  const date = searchParams.get("date");

  if (!barberId || !serviceId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "barberId, serviceId ve date (YYYY-MM-DD) parametreleri gerekli." },
      { status: 400 }
    );
  }

  const slots = await getAvailableSlots(barberId, serviceId, date);
  return NextResponse.json({ date, slots });
}
