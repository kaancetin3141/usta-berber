"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Scissors,
  CalendarDays,
  StickyNote,
  Hourglass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatDateTr, formatPriceTRY, todayStr, addDaysStr, DAY_NAMES_TR } from "@/lib/utils";
import { discountedPrice, type LoyaltyCard } from "@/lib/loyalty";

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMin: number;
  price: number;
};
type Barber = {
  id: string;
  name: string;
  title: string;
  photoUrl: string | null;
  serviceIds: string[];
  workingDays: number[];
};

const STEPS = ["Hizmet", "Berber", "Tarih & Saat", "Onay"];

export function BookingWizard({
  services,
  barbers,
  preselectedServiceId,
  preselectedBarberId,
  preselectedDate,
  loyalty,
  initialWaiting,
}: {
  services: Service[];
  barbers: Barber[];
  preselectedServiceId: string | null;
  preselectedBarberId: string | null;
  preselectedDate: string | null;
  loyalty: LoyaltyCard | null;
  initialWaiting: string[]; // "berber|hizmet|tarih"
}) {
  const router = useRouter();
  const [step, setStep] = React.useState(preselectedBarberId ? 2 : preselectedServiceId ? 1 : 0);
  const [serviceId, setServiceId] = React.useState<string | null>(preselectedServiceId);
  const [barberId, setBarberId] = React.useState<string | null>(preselectedBarberId);
  const [date, setDate] = React.useState<string>(preselectedDate ?? todayStr());
  const [time, setTime] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState("");
  // Slot verisi: anahtar (berber|hizmet|tarih) ile birlikte saklanır;
  // loading durumu bu anahtar karşılaştırmasından türetilir (effect içi setState gerekmez).
  const [slotData, setSlotData] = React.useState<{ key: string; slots: string[] } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [wantsReward, setWantsReward] = React.useState((loyalty?.rewards ?? 0) > 0);
  const [waiting, setWaiting] = React.useState(() => new Set(initialWaiting));
  const [joining, setJoining] = React.useState(false);
  const [reload, setReload] = React.useState(0);
  // Randevu alınınca router.refresh() yeni ödül sayısını getirir; ödül bittiyse seçim düşer.
  const useReward = wantsReward && (loyalty?.rewards ?? 0) > 0;

  const service = services.find((s) => s.id === serviceId) ?? null;
  const availableBarbers = barbers.filter((b) => service && b.serviceIds.includes(service.id));
  const barber = availableBarbers.find((b) => b.id === barberId) ?? null;

  const slotKey = barberId && serviceId ? `${barberId}|${serviceId}|${date}` : null;
  const slots = slotKey && slotData?.key === slotKey ? slotData.slots : [];
  const slotsLoading = step === 2 && slotKey !== null && slotData?.key !== slotKey;

  // 14 günlük tarih listesi (berberin çalışma günlerine göre işaretli)
  const dates = React.useMemo(() => {
    const list: { value: string; weekday: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const d = addDaysStr(todayStr(), i);
      const [y, m, dd] = d.split("-").map(Number);
      list.push({ value: d, weekday: new Date(Date.UTC(y, m - 1, dd)).getUTCDay() });
    }
    return list;
  }, []);

  const worksOnDate = !!barber?.workingDays.includes(
    dates.find((d) => d.value === date)?.weekday ?? -1
  );

  // Berber veya tarih değişince slotları çek
  React.useEffect(() => {
    if (step !== 2 || !barberId || !serviceId || !slotKey) return;
    let cancelled = false;
    fetch(`/api/availability?barberId=${barberId}&serviceId=${serviceId}&date=${date}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setSlotData({ key: slotKey, slots: data.slots ?? [] });
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Saatler yüklenemedi.");
          setSlotData({ key: slotKey, slots: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [step, barberId, serviceId, date, slotKey, reload]);

  const joinWaitlist = async () => {
    if (!slotKey) return;
    setJoining(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barberId, serviceId, date }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Sıraya girilemedi.");
        if (res.status === 409) {
          setSlotData(null);
          setReload((n) => n + 1);
        } // bu arada yer açılmış: saatler yenilenir
        return;
      }
      setWaiting((prev) => new Set(prev).add(slotKey));
      toast.success("Bekleme listesindesiniz.");
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setJoining(false);
    }
  };

  const submit = async () => {
    if (!serviceId || !barberId || !time) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          barberId,
          date,
          startTime: time,
          notes: notes.trim() || null,
          useReward,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Randevu oluşturulamadı.");
        if (res.status === 409) {
          // slot doldu: saat adımına dön
          setStep(2);
          setTime(null);
        }
        return;
      }
      setDone(true);
      toast.success("Randevunuz oluşturuldu!");
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası. Tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Başarı ekranı ────────────────────────────────────────────
  if (done) {
    return (
      <div className="mt-10 rounded-xl border border-success/40 bg-success/10 p-8 text-center animate-in">
        <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
        <h2 className="font-display mt-4 text-2xl font-bold uppercase tracking-wide">
          Randevunuz Onaylandı!
        </h2>
        <p className="mt-3 text-muted-foreground">
          {formatDateTr(date)} · <strong className="text-foreground">{time}</strong> ·{" "}
          {barber?.name} · {service?.name}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Randevularım sayfasından takip edebilir veya iptal edebilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <a href="/hesabim">Randevularıma Git</a>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setDone(false);
              setStep(0);
              setServiceId(null);
              setBarberId(null);
              setTime(null);
              setNotes("");
            }}
          >
            Yeni Randevu Al
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* Adım göstergesi */}
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors",
                i < step && "border-success bg-success/15 text-success",
                i === step && "border-primary bg-primary text-primary-foreground",
                i > step && "border-border text-muted-foreground"
              )}
            >
              {i < step ? <CheckCircle2 className="h-5 w-5" /> : i + 1}
            </span>
            <span
              className={cn(
                "hidden text-sm font-medium sm:block",
                i === step ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      <div className="mt-8 rounded-xl border border-border/70 bg-card/50 p-5 sm:p-7">
        {/* 1. ADIM: Hizmet */}
        {step === 0 && (
          <div className="animate-in">
            <h2 className="font-display text-xl font-semibold uppercase tracking-wide">
              Hangi hizmeti istersiniz?
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {services.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setServiceId(s.id);
                    setBarberId(null);
                    setStep(1);
                  }}
                  className={cn(
                    "rounded-lg border p-4 text-left transition-all hover:border-primary/60 hover:bg-primary/5",
                    serviceId === s.id && "border-primary bg-primary/10"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-base font-semibold uppercase tracking-wide">
                      {s.name}
                    </span>
                    <span className="font-display text-base font-semibold text-primary">
                      {formatPriceTRY(s.price)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                    {s.description}
                  </p>
                  <Badge variant="secondary" className="mt-3 gap-1">
                    <Clock className="h-3 w-3" /> {s.durationMin} dk
                  </Badge>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 2. ADIM: Berber */}
        {step === 1 && (
          <div className="animate-in">
            <h2 className="font-display text-xl font-semibold uppercase tracking-wide">
              {service?.name} için kimi tercih edersiniz?
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {availableBarbers.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    setBarberId(b.id);
                    setStep(2);
                  }}
                  className={cn(
                    "group rounded-lg border p-4 text-center transition-all hover:border-primary/60 hover:bg-primary/5",
                    barberId === b.id && "border-primary bg-primary/10"
                  )}
                >
                  <div className="mx-auto h-20 w-20 overflow-hidden rounded-full ring-2 ring-border group-hover:ring-primary/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.photoUrl ?? "/img/barber-1.jpg"}
                      alt={b.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-3 font-display text-base font-semibold uppercase tracking-wide">
                    {b.name}
                  </p>
                  <p className="text-xs text-primary">{b.title}</p>
                </button>
              ))}
              <button
                onClick={() => {
                  setBarberId(null);
                  setStep(3); // "Fark etmez" -> tarih seçimini atla? Hayır: tüm berberler
                }}
                className="hidden"
                aria-hidden
              />
            </div>
            <BackButton onClick={() => setStep(0)} />
          </div>
        )}

        {/* 3. ADIM: Tarih & Saat */}
        {step === 2 && (
          <div className="animate-in">
            <h2 className="font-display text-xl font-semibold uppercase tracking-wide">
              Tarih ve saat seçin
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {barber?.name}, {DAY_NAMES_TR[dates.find((d) => d.value === date)?.weekday ?? 0]} günleri çalışır.
            </p>

            {/* Tarih şeridi */}
            <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
              {dates.map((d, i) => {
                const works = barber?.workingDays.includes(d.weekday);
                const isSelected = d.value === date;
                return (
                  <button
                    key={d.value}
                    disabled={!works}
                    onClick={() => {
                      setDate(d.value);
                      setTime(null); // tarih değişince seçili saati sıfırla
                    }}
                    className={cn(
                      "flex w-[68px] shrink-0 flex-col items-center rounded-lg border py-2.5 transition-colors",
                      isSelected && "border-primary bg-primary text-primary-foreground",
                      !isSelected && works && "hover:border-primary/50 hover:bg-primary/5",
                      !works && "cursor-not-allowed opacity-30"
                    )}
                  >
                    <span className="text-[11px] font-medium uppercase">
                      {i === 0 ? "Bugün" : i === 1 ? "Yarın" : DAY_NAMES_TR[d.weekday].slice(0, 3)}
                    </span>
                    <span className="font-display text-xl font-semibold">
                      {Number(d.value.split("-")[2])}
                    </span>
                    <span className="text-[10px] uppercase">
                      {["Oca","Şub","Mar","Nis","May","Haz","Tem","Ağu","Eyl","Eki","Kas","Ara"][Number(d.value.split("-")[1]) - 1]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Saat slotları */}
            <div className="mt-6">
              {slotsLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" /> Müsait saatler yükleniyor…
                </div>
              ) : slots.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  {worksOnDate
                    ? "Bu gün için müsait saat kalmadı."
                    : "Berber bu gün çalışmıyor. Başka bir gün seçin."}
                  {worksOnDate &&
                    (slotKey && waiting.has(slotKey) ? (
                      <p className="mt-3 px-4 font-medium text-foreground">
                        Bekleme listesindesiniz. Yer açılınca hesabınıza bildirim düşer.
                      </p>
                    ) : (
                      <div className="mt-4 px-4">
                        <Button variant="outline" onClick={joinWaitlist} disabled={joining}>
                          {joining ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Hourglass className="h-4 w-4" />
                          )}
                          Yer Açılınca Haber Ver
                        </Button>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {slots.map((s) => (
                    <button
                      key={s}
                      onClick={() => setTime(s)}
                      className={cn(
                        "rounded-md border py-2.5 font-display text-sm font-semibold tracking-wide transition-colors",
                        time === s
                          ? "border-primary bg-primary text-primary-foreground"
                          : "hover:border-primary/50 hover:bg-primary/5"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <BackButton onClick={() => setStep(1)} />
              <Button disabled={!time} onClick={() => setStep(3)}>
                Devam <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* 4. ADIM: Onay */}
        {step === 3 && (
          <div className="animate-in">
            <h2 className="font-display text-xl font-semibold uppercase tracking-wide">
              Randevunuzu onaylayın
            </h2>

            <div className="mt-5 space-y-3 rounded-lg border border-border/70 bg-background/40 p-4 text-sm">
              <SummaryRow icon={<Scissors className="h-4 w-4" />} label="Hizmet" value={service?.name ?? ""} />
              <SummaryRow icon={<CalendarDays className="h-4 w-4" />} label="Tarih" value={formatDateTr(date)} />
              <SummaryRow icon={<Clock className="h-4 w-4" />} label="Saat" value={`${time} (${service?.durationMin} dk)`} />
              <SummaryRow icon={<Scissors className="h-4 w-4" />} label="Berber" value={barber?.name ?? ""} />
              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <span className="text-muted-foreground">Ücret</span>
                <span className="font-display text-lg font-semibold text-primary">
                  {service && useReward && loyalty && (
                    <span className="mr-2 text-sm font-normal text-muted-foreground line-through">
                      {formatPriceTRY(service.price)}
                    </span>
                  )}
                  {service
                    ? formatPriceTRY(
                        useReward && loyalty
                          ? discountedPrice(service.price, loyalty.percent)
                          : service.price
                      )
                    : ""}
                </span>
              </div>
            </div>

            {loyalty && loyalty.rewards > 0 && (
              <label className="mt-4 flex items-center gap-2.5 rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={wantsReward}
                  onChange={(e) => setWantsReward(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Sadakat ödülümü kullan (
                {loyalty.percent === 100 ? "ücretsiz" : `%${loyalty.percent} indirim`})
              </label>
            )}

            <div className="mt-5">
              <label className="flex items-center gap-1.5 text-sm font-medium" htmlFor="notes">
                <StickyNote className="h-4 w-4 text-primary" /> Notunuz (isteğe bağlı)
              </label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Örn: Yanlar 2 numara, üst makasla kısa olsun."
                className="mt-2"
                maxLength={500}
              />
            </div>

            <div className="mt-6 flex items-center justify-between">
              <BackButton onClick={() => setStep(2)} />
              <Button onClick={submit} disabled={submitting} className="font-display uppercase tracking-wider">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Oluşturuluyor…
                  </>
                ) : (
                  "Randevuyu Oluştur"
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" onClick={onClick}>
      <ChevronLeft className="h-4 w-4" /> Geri
    </Button>
  );
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-muted-foreground">
        {icon} {label}
      </span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
