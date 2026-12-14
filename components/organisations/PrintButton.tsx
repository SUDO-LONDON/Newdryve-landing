"use client";

import { Pill } from "@/components/organisations/ui";

export default function PrintButton() {
  return (
    <Pill small onClick={() => window.print()}>
      Print or save as PDF
    </Pill>
  );
}
