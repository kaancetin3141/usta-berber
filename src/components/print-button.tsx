"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button className="h-11" onClick={() => window.print()}>
      <Printer /> PDF al veya yazdır
    </Button>
  );
}
