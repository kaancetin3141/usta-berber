/**
 * Usta Berber — Demo verisi
 * Çalıştırma: npx tsx prisma/seed.ts
 *
 * Demo hesaplar (şifreler: 123456):
 *   İşletme sahibi : sahip@ustaberber.com
 *   Berberler      : mehmet@ustaberber.com, emre@ustaberber.com, serkan@ustaberber.com
 *   Müşteriler     : ayse@mail.com, burak@mail.com, can@mail.com, deniz@mail.com, elif@mail.com
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function dateStr(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function addMin(time: string, mins: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

async function main() {
  console.log("Eski veriler temizleniyor...");
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.timeOff.deleteMany(),
    prisma.customerNote.deleteMany(),
    prisma.review.deleteMany(),
    prisma.appointment.deleteMany(),
    prisma.portfolioItem.deleteMany(),
    prisma.workingDay.deleteMany(),
    prisma.barberService.deleteMany(),
    prisma.barber.deleteMany(),
    prisma.user.deleteMany(),
    prisma.service.deleteMany(),
    prisma.shopSettings.deleteMany(),
  ]);

  const pass = await bcrypt.hash("123456", 10);

  // ── Mağaza ayarları ────────────────────────────────────────────────
  await prisma.shopSettings.create({
    data: {
      id: "main",
      name: "Usta Berber",
      slogan: "Ustanın elinden, ustalık işi",
      address: "Caferağa Mah. Moda Cad. No:42/A",
      district: "Kadıköy",
      city: "İstanbul",
      phone: "+90 216 555 42 42",
      email: "info@ustaberber.com",
      about:
        "1998'den beri Kadıköy'de hizmet veriyoruz. Klasik kesimden modern fade'lere, düz tıraştan cilt bakımına kadar her detayı özenle yapıyoruz. Randevunuzu online alın, sıra beklemeyin.",
      lat: 40.9878,
      lng: 29.0269,
      openTime: "09:00",
      closeTime: "20:00",
      instagram: "https://instagram.com/ustaberber",
      whatsapp: "+905055554242",
    },
  });

  // ── Hizmetler ──────────────────────────────────────────────────────
  const serviceDefs = [
    { name: "Saç Kesimi", description: "Yüz şeklinize uygun klasik saç kesimi, yıkama dahil", durationMin: 30, price: 250, sortOrder: 1 },
    { name: "Sakal Tıraşı", description: "Ustura ile hatlar dahil sakal şekillendirme", durationMin: 20, price: 120, sortOrder: 2 },
    { name: "Saç + Sakal Kombin", description: "Saç kesimi ve sakal tıraşı birlikte", durationMin: 45, price: 320, sortOrder: 3 },
    { name: "Fade / Skin Fade", description: "Makas ve makine ile kusursuz geçişli modern kesim", durationMin: 45, price: 350, sortOrder: 4 },
    { name: "Saç Yıkama & Fön", description: "Profesyonel ürünlerle yıkama ve şekillendirme", durationMin: 20, price: 80, sortOrder: 5 },
    { name: "Saç Boyama", description: "Amonyaksız boya ile renklendirme", durationMin: 90, price: 600, sortOrder: 6 },
    { name: "Cilt Bakımı & Maske", description: "Cilt tipine özel temizlik ve nemlendirme", durationMin: 30, price: 200, sortOrder: 7 },
  ];
  const services: Record<string, { id: string }> = {};
  for (const s of serviceDefs) {
    const created = await prisma.service.create({ data: s });
    services[s.name] = created;
  }

  // ── Kullanıcılar ───────────────────────────────────────────────────
  const owner = await prisma.user.create({
    data: { name: "Hüseyin Şahin", email: "sahip@ustaberber.com", passwordHash: pass, phone: "+90 532 111 22 33", role: "OWNER" },
  });

  const barberDefs = [
    {
      user: { name: "Mehmet Usta", email: "mehmet@ustaberber.com", phone: "+90 533 222 33 44" },
      barber: {
        title: "Kurucu Usta · Fade Uzmanı",
        bio: "25 yıllık tecrübe. Skin fade ve klasik kesimde Kadıköy'ün en iddialı eli.",
        photoUrl: "/img/barber-3.jpg",
        sortOrder: 1,
      },
      serviceIds: ["Saç Kesimi", "Sakal Tıraşı", "Saç + Sakal Kombin", "Fade / Skin Fade", "Saç Yıkama & Fön"],
      workingDays: [1, 2, 3, 4, 5, 6], // Pzt-Cmt
      hours: { startTime: "09:00", endTime: "18:00" },
    },
    {
      user: { name: "Emre Yılmaz", email: "emre@ustaberber.com", phone: "+90 534 333 44 55" },
      barber: {
        title: "Kıdemli Berber · Klasik Kesim",
        bio: "Ustura tıraşında 15 yıl. Klasik beyefendi kesimlerinin adresi.",
        photoUrl: "/img/barber-2.jpg",
        sortOrder: 2,
      },
      serviceIds: ["Saç Kesimi", "Sakal Tıraşı", "Saç + Sakal Kombin", "Saç Yıkama & Fön", "Cilt Bakımı & Maske"],
      workingDays: [1, 2, 3, 4, 5],
      hours: { startTime: "10:00", endTime: "19:00" },
    },
    {
      user: { name: "Serkan Kaya", email: "serkan@ustaberber.com", phone: "+90 535 444 55 66" },
      barber: {
        title: "Stilist · Renk & Bakım",
        bio: "Modern trendleri yakından takip eder. Boyama ve bakım işlemlerinde uzman.",
        photoUrl: "/img/barber-4.jpg",
        sortOrder: 3,
      },
      serviceIds: ["Saç Kesimi", "Fade / Skin Fade", "Saç Boyama", "Saç Yıkama & Fön", "Cilt Bakımı & Maske"],
      workingDays: [2, 3, 4, 5, 6], // Salı-Cmt
      hours: { startTime: "11:00", endTime: "20:00" },
    },
  ];

  const barbers: Record<string, { id: string; userId: string; workingDays: number[] }> = {};
  for (const def of barberDefs) {
    const u = await prisma.user.create({
      data: {
        ...def.user,
        passwordHash: pass,
        role: "EMPLOYEE",
        barber: {
          create: {
            ...def.barber,
            services: { create: def.serviceIds.map((n) => ({ serviceId: services[n].id })) },
            workingDays: {
              create: def.workingDays.map((day) => ({ dayOfWeek: day, ...def.hours })),
            },
          },
        },
      },
      include: { barber: true },
    });
    barbers[def.user.name] = { id: u.barber!.id, userId: u.id, workingDays: def.workingDays };
  }

  // ── Müşteriler ─────────────────────────────────────────────────────
  const customerDefs = [
    { name: "Ayşe Demir", email: "ayse@mail.com", phone: "+90 505 666 77 88" },
    { name: "Burak Çelik", email: "burak@mail.com", phone: "+90 506 777 88 99" },
    { name: "Can Öztürk", email: "can@mail.com", phone: "+90 507 888 99 00" },
    { name: "Deniz Arslan", email: "deniz@mail.com", phone: "+90 508 999 00 11" },
    { name: "Elif Kaya", email: "elif@mail.com", phone: "+90 509 000 11 22" },
  ];
  const customers: Record<string, string> = {};
  for (const c of customerDefs) {
    const u = await prisma.user.create({ data: { ...c, passwordHash: pass, role: "CUSTOMER" } });
    customers[c.name] = u.id;
  }

  // ── Portföy ────────────────────────────────────────────────────────
  const portfolioDefs = [
    { title: "Keskin Skin Fade", description: "Mehmet Usta imzalı sıfır geçişli skin fade", imageUrl: "/img/cut-1.jpg", barber: "Mehmet Usta" },
    { title: "Klasik Ustura Tıraşı", description: "Sıcak havlu ile geleneksel ustura tıraşı", imageUrl: "/img/beard-1.jpg", barber: "Emre Yılmaz" },
    { title: "Modern Textured Crop", description: "Doğal dokuyla modern crop kesim", imageUrl: "/img/cut-2.jpg", barber: "Serkan Kaya" },
    { title: "Sakal Şekillendirme", description: "Yüz hatlarına uygun sakal tasarımı", imageUrl: "/img/beard-3.jpg", barber: "Emre Yılmaz" },
    { title: "Mid Fade + Saç Tasarımı", description: "Ofis dostu mid fade kesim", imageUrl: "/img/cut-4.jpg", barber: "Mehmet Usta" },
    { title: "Rengarenk Boyama", description: "Amonyaksız boya ile platin tonlama", imageUrl: "/img/cut-6.jpg", barber: "Serkan Kaya" },
    { title: "Sıfır Numara Fade", description: "Temiz hatlı buzz cut fade", imageUrl: "/img/cut-5.jpg", barber: "Mehmet Usta" },
    { title: "Bakım & Cilt Maskesi", description: "Cilt bakımı sonrası taze görünüm", imageUrl: "/img/beard-2.jpg", barber: "Serkan Kaya" },
  ];
  let order = 1;
  for (const { barber, ...p } of portfolioDefs) {
    await prisma.portfolioItem.create({
      data: { ...p, barberId: barbers[barber].id, sortOrder: order++ },
    });
  }

  // ── Randevular (geçmiş + gelecek) ─────────────────────────────────
  const apptDefs: {
    customer: string; barber: string; service: string; dayOffset: number;
    time: string; status: string; notes?: string;
  }[] = [
    // Geçmiş — tamamlananlar ( müşteri takibi ve ciro istatistiği için )
    { customer: "Burak Çelik", barber: "Mehmet Usta", service: "Saç + Sakal Kombin", dayOffset: -21, time: "10:00", status: "COMPLETED" },
    { customer: "Can Öztürk", barber: "Emre Yılmaz", service: "Saç Kesimi", dayOffset: -18, time: "11:00", status: "COMPLETED" },
    { customer: "Ayşe Demir", barber: "Serkan Kaya", service: "Saç Boyama", dayOffset: -14, time: "13:00", status: "COMPLETED" },
    { customer: "Burak Çelik", barber: "Mehmet Usta", service: "Fade / Skin Fade", dayOffset: -12, time: "14:30", status: "COMPLETED" },
    { customer: "Deniz Arslan", barber: "Emre Yılmaz", service: "Sakal Tıraşı", dayOffset: -10, time: "16:00", status: "COMPLETED" },
    { customer: "Elif Kaya", barber: "Serkan Kaya", service: "Saç Yıkama & Fön", dayOffset: -8, time: "15:00", status: "COMPLETED" },
    { customer: "Can Öztürk", barber: "Mehmet Usta", service: "Saç Kesimi", dayOffset: -7, time: "09:30", status: "COMPLETED" },
    { customer: "Ayşe Demir", barber: "Emre Yılmaz", service: "Cilt Bakımı & Maske", dayOffset: -5, time: "17:00", status: "COMPLETED" },
    { customer: "Deniz Arslan", barber: "Serkan Kaya", service: "Fade / Skin Fade", dayOffset: -4, time: "12:00", status: "COMPLETED" },
    { customer: "Burak Çelik", barber: "Emre Yılmaz", service: "Saç Kesimi", dayOffset: -3, time: "10:30", status: "COMPLETED" },
    // Geçmiş — iptal / gelmedi örnekleri
    { customer: "Elif Kaya", barber: "Mehmet Usta", service: "Saç Kesimi", dayOffset: -6, time: "16:30", status: "CANCELLED" },
    { customer: "Can Öztürk", barber: "Serkan Kaya", service: "Saç Boyama", dayOffset: -2, time: "14:00", status: "NO_SHOW" },
    // Bugün
    { customer: "Burak Çelik", barber: "Mehmet Usta", service: "Fade / Skin Fade", dayOffset: 0, time: "14:00", status: "CONFIRMED" },
    { customer: "Ayşe Demir", barber: "Emre Yılmaz", service: "Saç Kesimi", dayOffset: 0, time: "11:30", status: "CONFIRMED" },
    // Gelecek
    { customer: "Deniz Arslan", barber: "Mehmet Usta", service: "Saç + Sakal Kombin", dayOffset: 1, time: "10:00", status: "CONFIRMED" },
    { customer: "Elif Kaya", barber: "Serkan Kaya", service: "Cilt Bakımı & Maske", dayOffset: 2, time: "13:30", status: "CONFIRMED" },
    { customer: "Can Öztürk", barber: "Emre Yılmaz", service: "Sakal Tıraşı", dayOffset: 2, time: "15:00", status: "CONFIRMED", notes: "Hassas cilt, sakin ürün kullanın lütfen." },
    { customer: "Ayşe Demir", barber: "Serkan Kaya", service: "Saç Boyama", dayOffset: 3, time: "11:00", status: "CONFIRMED" },
    { customer: "Burak Çelik", barber: "Mehmet Usta", service: "Saç Kesimi", dayOffset: 4, time: "17:00", status: "CONFIRMED" },
  ];

  /** Berber o gün çalışmıyorsa, çalıştığı ilk sonraki güne kaydır. */
  const shiftToWorkingDay = (date: string, workingDays: number[]): string => {
    const d = new Date(date + "T12:00:00Z");
    let guard = 0;
    while (!workingDays.includes(d.getUTCDay()) && guard < 7) {
      d.setUTCDate(d.getUTCDate() + 1);
      guard++;
    }
    return d.toISOString().slice(0, 10);
  };

  for (const a of apptDefs) {
    const date = dateStr(a.dayOffset);
    const barberInfo = barbers[a.barber];
    const finalDate = shiftToWorkingDay(date, barberInfo.workingDays);
    const svc = serviceDefs.find((s) => s.name === a.service)!;
    await prisma.appointment.create({
      data: {
        customerId: customers[a.customer],
        barberId: barberInfo.id,
        serviceId: services[a.service].id,
        date: finalDate,
        startTime: a.time,
        endTime: addMin(a.time, svc.durationMin),
        status: a.status,
        price: svc.price,
        notes: a.notes ?? null,
      },
    });
  }

  // Randevuları (müşteri+berber+gün kaydırmasıyla) bulabilmek için yeniden çek
  const allAppointments = await prisma.appointment.findMany({
    where: { status: "COMPLETED" },
    select: {
      id: true,
      customerId: true,
      barberId: true,
      date: true,
      startTime: true,
    },
  });
  /** (müşteri, berber, orijinal günOfseti tarihine en yakın) eşleşmesini bul. */
  const findCompletedAppt = (customer: string, barber: string, dayOffset: number) => {
    const target = dateStr(dayOffset);
    const cId = customers[customer];
    const bId = barbers[barber].id;
    return allAppointments.find(
      (a) => a.customerId === cId && a.barberId === bId && a.date >= target
    );
  };

  // ── Yorumlar (tamamlanan randevulara bağlı) ────────────────
  const reviewDefs = [
    { customer: "Burak Çelik", barber: "Mehmet Usta", dayOffset: -21, rating: 5, comment: "Mehmet Usta'nın ellerine sağlık, fade kesimi mükemmel oldu." },
    { customer: "Can Öztürk", barber: "Mehmet Usta", dayOffset: -7, rating: 5, comment: "Randevu saatinde başladı, sıra beklemek yok. Harika!" },
    { customer: "Ayşe Demir", barber: "Serkan Kaya", dayOffset: -14, rating: 5, comment: "Boya rengi tam istediğim gibi çıktı, teşekkürler Serkan." },
    { customer: "Deniz Arslan", barber: "Emre Yılmaz", dayOffset: -10, rating: 4, comment: "Ustura tıraşı çok kaliteli, ortam sıcak." },
    { customer: "Elif Kaya", barber: "Serkan Kaya", dayOffset: -8, rating: 5, comment: "Cilt bakımı sonrası cildim çok iyi hissetti kendini." },
    { customer: "Can Öztürk", barber: "Emre Yılmaz", dayOffset: -18, rating: 4, comment: "Klasik kesim için ideal adres." },
  ];
  for (const r of reviewDefs) {
    const appt = findCompletedAppt(r.customer, r.barber, r.dayOffset);
    await prisma.review.create({
      data: {
        customerId: customers[r.customer],
        barberId: barbers[r.barber].id,
        appointmentId: appt?.id ?? null,
        rating: r.rating,
        comment: r.comment,
      },
    });
  }

  // ── İzin günleri ───────────────────────────────────────
  await prisma.timeOff.create({
    data: {
      barberId: barbers["Mehmet Usta"].id,
      date: dateStr(2),
      startTime: null,
      endTime: null,
      reason: "Yıllık izin",
    },
  });
  await prisma.timeOff.create({
    data: {
      barberId: barbers["Emre Yılmaz"].id,
      date: dateStr(4),
      startTime: "14:00",
      endTime: "19:00",
      reason: "Kişisel işleri",
    },
  });

  // ── Örnek bildirimler ──────────────────────────────────
  await prisma.notification.createMany({
    data: [
      {
        userId: owner.id,
        type: "NEW_BOOKING",
        title: "Yeni randevu alındı",
        body: "Deniz Arslan · Saç + Sakal Kombin · " + dateStr(1),
        link: "/panel/randevular",
      },
      {
        userId: owner.id,
        type: "NEW_REVIEW",
        title: "Yeni müşteri değerlendirmesi",
        body: "Burak Çelik, Mehmet Usta için 5 yıldız verdi",
        link: "/panel/yorumlar",
      },
      {
        userId: barbers["Mehmet Usta"].userId,
        type: "NEW_BOOKING",
        title: "Yeni randevu alındı",
        body: "Deniz Arslan · Saç + Sakal Kombin · " + dateStr(1),
        link: "/panel/randevular",
      },
      {
        userId: barbers["Mehmet Usta"].userId,
        type: "NEW_REVIEW",
        title: "Yeni müşteri değerlendirmesi",
        body: "Burak Çelik, Mehmet Usta için 5 yıldız verdi",
        link: "/panel/yorumlar",
      },
      {
        userId: customers["Burak Çelik"],
        type: "STATUS_CHANGED",
        title: "Randevunuz tamamlandı",
        body: "Mehmet Usta · Fade / Skin Fade",
        link: "/hesabim",
      },
    ],
  });

  // ── Müşteri takip notları ──────────────────────────────────────────
  const noteDefs = [
    { customer: "Burak Çelik", author: owner.id, note: "Sadık müşteri. Her 3 haftada bir fade kestiriyor. Saç derisi hassas, yıkamada serin su tercih ediyor." },
    { customer: "Burak Çelik", author: barbers["Mehmet Usta"].userId, note: "Bugün 1 numara üst fade + sakal inceltme yaptım. Yanak kısmı kısa bırakıldı." },
    { customer: "Ayşe Demir", author: barbers["Serkan Kaya"].userId, note: "Platin sarıya geçiş yapıldı, 6 haftada bir tazeleme önerildi." },
    { customer: "Can Öztürk", author: barbers["Emre Yılmaz"].userId, note: "Hassas cilt — tıraş öncesi mutlaka sıcak havlu + nazik köpük." },
  ];
  for (const n of noteDefs) {
    await prisma.customerNote.create({
      data: { customerId: customers[n.customer], authorId: n.author, note: n.note },
    });
  }

  const counts = {
    kullanıcılar: await prisma.user.count(),
    hizmetler: await prisma.service.count(),
    randevular: await prisma.appointment.count(),
    portfolyo: await prisma.portfolioItem.count(),
    yorumlar: await prisma.review.count(),
    izinler: await prisma.timeOff.count(),
    bildirimler: await prisma.notification.count(),
    notlar: await prisma.customerNote.count(),
  };
  console.log("Seed tamamlandı:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
