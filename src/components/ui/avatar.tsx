import * as React from "react";
import { cn } from "@/lib/utils";

/** Baş harflerden avatar üretir (fotoğraf yoksa). */
function Avatar({
  name,
  photoUrl,
  className,
}: {
  name: string;
  photoUrl?: string | null;
  className?: string;
}) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        className={cn("h-10 w-10 rounded-full object-cover ring-1 ring-border", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary ring-1 ring-primary/30",
        className
      )}
    >
      {initials}
    </div>
  );
}

export { Avatar };
