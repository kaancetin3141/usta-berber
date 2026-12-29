import Image from "next/image";
import { cn } from "@/lib/utils";

export type Art3DName =
  | "makine" | "ustura" | "firca" | "kuafor" | "berber" | "spa" | "takvim" | "kalpler" | "cuzdan";

/** Kendi 3B görsellerimiz (public/3b). Süs amaçlıdır, anlamı yanındaki yazı taşır. */
export function Art3D({ name, className }: { name: Art3DName; className?: string }) {
  return (
    <Image
      src={`/3b/${name}.webp`}
      alt=""
      width={320}
      height={320}
      unoptimized
      className={cn("h-28 w-28 object-contain", className)}
    />
  );
}

/** Hizmet adından uygun görseli seçer; eşleşme yoksa berber direği. */
export function artForService(name: string): Art3DName {
  const n = name.toLocaleLowerCase("tr");
  if (/fade|makine|sıfır/.test(n)) return "makine";
  if (/yıkama|fön|boya|röfle|perma/.test(n)) return "kuafor";
  if (/cilt|maske|bakım|masaj/.test(n)) return "spa";
  if (/kombin|\+/.test(n)) return "firca";
  if (/sakal|tıraş|ustura/.test(n)) return "ustura";
  if (/saç|kesim/.test(n)) return "kuafor";
  return "berber";
}
