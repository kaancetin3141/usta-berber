"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Art3D } from "@/components/art-3d";
import {
  CalendarDays,
  Check,
  CircleX,
  UserX,
  Loader2,
  StickyNote,
  Search,
  Hourglass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, formatDateTr, formatPriceTRY, hasStarted, STATUS_LABELS } from "@/lib/utils";

type Appt = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  price: number;
  notes: string | null;
  staffNote: string | null;
  loyaltyUsed: boolean;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  barberId: string;
  barberName: string;
  serviceName: string;
};

type Waiting = {
  id: string;
  date: string;
  customerName: string;
  customerPhone: string | null;
  barberName: string;
  serviceName: string;
};

const STATUS_BADGE: Record<string, string> = {
  CONFIRMED: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  COMPLETED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  CANCELLED: "bg-red-500/15 text-red-400 border-red-500/30",
  NO_SHOW: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

export function AppointmentsManager({
  initialAppointments,
  barbers,
  waitlist,
  canSeeAllBarbers,
}: {
  initialAppointments: Appt[];
  barbers: { id: string; name: string }[];
  waitlist: Waiting[];
  canSeeAllBarbers: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [barberFilter, setBarberFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [noteAppt, setNoteAppt] = React.useState<Appt | null>(null);
  const [noteText, setNoteText] = React.useState("");
  const [savingNote, setSavingNote] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = initialAppointments.filter((a) => {
    if (barberFilter !== "all" && a.barberId !== barberFilter) return false;
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        a.customerName.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q) ||
        (a.customerPhone ?? "").includes(q)
      );
    }
    return true;
  });

  const setStatus = async (appt: Appt, status: string) => {
    setBusyId(appt.id);
    try {
      const res = await fetch(`/api/appointments/${appt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Güncellenemedi.");
        return;
      }
      toast.success(
        `${appt.customerName} randevusu: ${STATUS_LABELS[status]}`
      );
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBusyId(null);
    }
  };

  const saveNote = async () => {
    if (!noteAppt) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/appointments/${noteAppt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffNote: noteText }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Not kaydedilemedi.");
        return;
      }
      toast.success("Not kaydedildi.");
      setNoteAppt(null);
      router.refresh();
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSavingNote(false);
    }
  };

  // Tarihe göre grupla
  const grouped = filtered.reduce<Record<string, Appt[]>>((acc, a) => {
    (acc[a.date] ??= []).push(a);
    return acc;
  }, {});

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Randevular
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Bugün ve sonrası {canSeeAllBarbers ? "tüm" : "kendi"} randevular ·{" "}
            {filtered.length} kayıt
          </p>
        </div>
      </div>

      {waitlist.length > 0 && (
        <details className="mt-5 rounded-lg border border-border/70 bg-card/60 px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium">
            <Hourglass className="mr-2 inline h-4 w-4 text-primary" />
            Bekleme listesi ({waitlist.length})
          </summary>
          <ul className="mt-3 divide-y divide-border/70 text-sm">
            {waitlist.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                <span>
                  <span className="font-medium">{w.customerName}</span>{" "}
                  <span className="text-muted-foreground">
                    {w.serviceName} · {w.barberName} · {formatDateTr(w.date)}
                  </span>
                </span>
                {w.customerPhone && (
                  <a
                    href={`tel:${w.customerPhone.replace(/\s/g, "")}`}
                    className="text-xs text-muted-foreground hover:text-primary"
                  >
                    {w.customerPhone}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            O günde yer açılınca bekleyenler uygulama içinde bildirim alır.
          </p>
        </details>
      )}

      {/* Filtreler */}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Müşteri, hizmet veya telefon ara…"
            className="pl-9"
          />
        </div>
        {canSeeAllBarbers && (
          <Select
            value={barberFilter}
            onChange={(e) => setBarberFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">Tüm berberler</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        )}
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-40"
        >
          <option value="all">Tüm durumlar</option>
          <option value="CONFIRMED">Onaylandı</option>
          <option value="COMPLETED">Tamamlandı</option>
          <option value="CANCELLED">İptal</option>
          <option value="NO_SHOW">Gelmedi</option>
        </Select>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          <Art3D name="takvim" />
          Filtrelere uyan randevu bulunamadı.
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {Object.entries(grouped).map(([date, appts]) => (
            <section key={date}>
              <h2 className="font-display flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                <CalendarDays className="h-4 w-4 text-primary" />
                {formatDateTr(date)}
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                  {appts.length}
                </span>
              </h2>
              <div className="mt-3 overflow-hidden rounded-lg border border-border/70">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Saat</TableHead>
                      <TableHead>Müşteri</TableHead>
                      <TableHead className="hidden md:table-cell">Hizmet</TableHead>
                      {canSeeAllBarbers && (
                        <TableHead className="hidden md:table-cell">Berber</TableHead>
                      )}
                      <TableHead className="hidden sm:table-cell">Ücret</TableHead>
                      <TableHead>Durum</TableHead>
                      <TableHead className="text-right">İşlem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appts.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-display font-semibold text-primary">
                          {a.startTime}
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            –{a.endTime}
                          </span>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{a.customerName}</p>
                          {a.customerPhone && (
                            <a
                              href={`tel:${a.customerPhone.replace(/\s/g, "")}`}
                              className="text-xs text-muted-foreground hover:text-primary"
                            >
                              {a.customerPhone}
                            </a>
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <p>{a.serviceName}</p>
                          {a.notes && (
                            <p className="flex max-w-[200px] items-center gap-1 text-xs text-muted-foreground">
                              <StickyNote className="h-3 w-3 shrink-0" aria-hidden />
                              <span className="truncate">{a.notes}</span>
                            </p>
                          )}
                        </TableCell>
                        {canSeeAllBarbers && (
                          <TableCell className="hidden md:table-cell text-muted-foreground">
                            {a.barberName}
                          </TableCell>
                        )}
                        <TableCell className="hidden sm:table-cell">
                          {formatPriceTRY(a.price)}
                          {a.loyaltyUsed && (
                            <p className="text-xs text-primary">Sadakat ödülü</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                              STATUS_BADGE[a.status]
                            )}
                          >
                            {STATUS_LABELS[a.status]}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {a.status === "CONFIRMED" ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-emerald-600/40 text-emerald-400 hover:bg-emerald-600/10"
                                  disabled={busyId === a.id || !hasStarted(a.date, a.startTime)}
                                  onClick={() => setStatus(a, "COMPLETED")}
                                >
                                  {busyId === a.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Check className="h-3.5 w-3.5" />
                                  )}
                                  <span className="hidden sm:inline">Tamamla</span>
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button size="sm" variant="outline">
                                      ⋯
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Durum</DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => setStatus(a, "CANCELLED")}>
                                      <CircleX /> İptal et
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      disabled={!hasStarted(a.date, a.startTime)}
                                      onClick={() => setStatus(a, "NO_SHOW")}
                                    >
                                      <UserX /> Gelmedi işaretle
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setNoteAppt(a);
                                        setNoteText(a.staffNote ?? "");
                                      }}
                                    >
                                      <StickyNote /> {a.staffNote ? "Notu düzenle" : "Not ekle"}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setNoteAppt(a);
                                  setNoteText(a.staffNote ?? "");
                                }}
                              >
                                <StickyNote className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">
                                  {a.staffNote ? "Not" : "Not ekle"}
                                </span>
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Not dialog */}
      <Dialog open={!!noteAppt} onOpenChange={(o) => !o && setNoteAppt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Randevu notu</DialogTitle>
            <DialogDescription>
              {noteAppt &&
                `${noteAppt.customerName} · ${noteAppt.serviceName} · ${formatDateTr(noteAppt.date)} ${noteAppt.startTime}`}
              . Bu not yalnızca çalışanlar tarafından görülür.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="staffNote">Çalışan notu</Label>
            <Textarea
              id="staffNote"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Örn: Saç dökülmesi var, uygun şampuan önerildi."
              maxLength={500}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteAppt(null)} disabled={savingNote}>
              Vazgeç
            </Button>
            <Button onClick={saveNote} disabled={savingNote}>
              {savingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
