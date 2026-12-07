"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  Loader2,
  Plus,
  CalendarDays,
  TrendingUp,
  Mail,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatDateTr,
  formatPriceTRY,
  STATUS_LABELS,
  todayStr,
} from "@/lib/utils";

type ApptDTO = {
  id: string;
  date: string;
  startTime: string;
  status: string;
  price: number;
  serviceName: string;
  barberName: string;
};
type NoteDTO = {
  id: string;
  note: string;
  author: string;
  createdAt: string;
};
type CustomerDTO = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  appointments: ApptDTO[];
  notes: NoteDTO[];
};

export function CustomersManager({
  customers,
  currentUserName,
}: {
  customers: CustomerDTO[];
  currentUserName: string;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<CustomerDTO | null>(null);
  const [newNote, setNewNote] = React.useState("");
  const [addingNote, setAddingNote] = React.useState(false);

  const filtered = customers.filter((c) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone ?? "").includes(q)
    );
  });

  const addNote = async () => {
    if (!selected || newNote.trim().length < 2) {
      toast.error("Not en az 2 karakter olmalı.");
      return;
    }
    setAddingNote(true);
    try {
      const res = await fetch(`/api/customers/${selected.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: newNote.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Not eklenemedi.");
        return;
      }
      toast.success("Müşteri notu eklendi.");
      setNewNote("");
      router.refresh();
      // Dialog içeriğini de güncelle
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              notes: [
                {
                  id: data.note.id,
                  note: data.note.note,
                  author: data.note.author.name,
                  createdAt: data.note.createdAt,
                },
                ...prev.notes,
              ],
            }
          : null
      );
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setAddingNote(false);
    }
  };

  const statsOf = (c: CustomerDTO) => {
    const completed = c.appointments.filter((a) => a.status === "COMPLETED");
    const upcoming = c.appointments.filter(
      (a) => a.status === "CONFIRMED" && a.date >= todayStr()
    );
    return {
      totalVisits: completed.length,
      upcoming: upcoming.length,
      totalSpent: completed.reduce((s, a) => s + a.price, 0),
    };
  };

  return (
    <div className="animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
            Müşteriler
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {customers.length} kayıtlı müşteri · ziyaret geçmişi ve takip notları
          </p>
        </div>
      </div>

      <div className="relative mt-5 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="İsim, e-posta veya telefon ara…"
          className="pl-9"
        />
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-border/70">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Müşteri</TableHead>
              <TableHead className="hidden md:table-cell">İletişim</TableHead>
              <TableHead>Ziyaret</TableHead>
              <TableHead className="hidden sm:table-cell">Harcama</TableHead>
              <TableHead className="hidden sm:table-cell">Son not</TableHead>
              <TableHead className="text-right">İşlem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((c) => {
              const s = statsOf(c);
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} className="h-9 w-9 text-xs" />
                      <div>
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Üyelik: {formatDateTr(c.createdAt.slice(0, 10), false)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Mail className="h-3 w-3" /> {c.email}
                    </p>
                    {c.phone && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" /> {c.phone}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm">
                      <span className="font-semibold">{s.totalVisits}</span>
                      <span className="text-xs text-muted-foreground">ziyaret</span>
                      {s.upcoming > 0 && (
                        <Badge variant="warning" className="ml-1 text-[10px]">
                          {s.upcoming} yaklaşan
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell font-medium">
                    {formatPriceTRY(s.totalSpent)}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell max-w-[220px]">
                    <p className="truncate text-xs text-muted-foreground">
                      {c.notes[0]?.note ?? "—"}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setSelected(c)}>
                      Detay
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  Müşteri bulunamadı.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Müşteri detay dialogu */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3.5">
                  <Avatar name={selected.name} className="h-12 w-12" />
                  <div>
                    <DialogTitle className="font-display text-xl uppercase tracking-wide">
                      {selected.name}
                    </DialogTitle>
                    <DialogDescription>
                      {selected.email}
                      {selected.phone ? ` · ${selected.phone}` : ""}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid grid-cols-3 gap-3">
                <StatBox
                  icon={<CalendarDays className="h-4 w-4" />}
                  label="Ziyaret"
                  value={String(statsOf(selected).totalVisits)}
                />
                <StatBox
                  icon={<TrendingUp className="h-4 w-4" />}
                  label="Harcama"
                  value={formatPriceTRY(statsOf(selected).totalSpent)}
                />
                <StatBox
                  icon={<CalendarDays className="h-4 w-4" />}
                  label="Yaklaşan"
                  value={String(statsOf(selected).upcoming)}
                />
              </div>

              <Tabs defaultValue="history">
                <TabsList className="w-full">
                  <TabsTrigger value="history" className="flex-1">
                    Randevu Geçmişi ({selected.appointments.length})
                  </TabsTrigger>
                  <TabsTrigger value="notes" className="flex-1">
                    Takip Notları ({selected.notes.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="history">
                  <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                    {selected.appointments.length === 0 && (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Randevu geçmişi yok.
                      </p>
                    )}
                    {selected.appointments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-background/40 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{a.serviceName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTr(a.date, false)} {a.startTime} · {a.barberName}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-medium">{formatPriceTRY(a.price)}</span>
                          <Badge
                            variant={
                              a.status === "COMPLETED"
                                ? "success"
                                : a.status === "CONFIRMED"
                                  ? "warning"
                                  : a.status === "CANCELLED"
                                    ? "destructive"
                                    : "muted"
                            }
                          >
                            {STATUS_LABELS[a.status]}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="notes">
                  <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                    {selected.notes.length === 0 && (
                      <p className="py-4 text-center text-sm text-muted-foreground">
                        Henüz not yok. İlk notu aşağıdan ekleyin.
                      </p>
                    )}
                    {selected.notes.map((n) => (
                      <div key={n.id} className="rounded-md border border-border/60 bg-background/40 px-3.5 py-2.5">
                        <p className="text-sm">{n.note}</p>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {n.author} · {formatDateTr(n.createdAt.slice(0, 10), false)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 space-y-2">
                    <Textarea
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Yeni takip notu — Örn: 'Saçlı derisi hassas, nazik şampuan kullanılsın.'"
                      maxLength={500}
                    />
                    <Button onClick={addNote} disabled={addingNote} size="sm" className="w-full">
                      {addingNote ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Plus className="h-4 w-4" /> Not Ekle ({currentUserName} olarak)
                        </>
                      )}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-center">
      <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-md bg-primary/15 text-primary">
        {icon}
      </span>
      <p className="font-display mt-1.5 text-lg font-semibold">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}
