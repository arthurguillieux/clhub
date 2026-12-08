"use client";

import { useState } from "react";
import { FormField, Input } from "@/core/ui/components/Field";

/** From when to when, both optional. An end asks for its start before anything is sent: the form keeps what was typed. */
export function EventHours({ start = null, end = null }: { start?: string | null; end?: string | null }) {
  const [hasEnd, setHasEnd] = useState(!!end);
  return (
    <div className="flex gap-4">
      <FormField label="De (optionnel)" htmlFor="startTime">
        <Input id="startTime" name="startTime" type="time" defaultValue={start ?? ""} required={hasEnd} />
      </FormField>
      <FormField label="À (optionnel)" htmlFor="endTime">
        <Input id="endTime" name="endTime" type="time" defaultValue={end ?? ""} onChange={(e) => setHasEnd(!!e.target.value)} />
      </FormField>
    </div>
  );
}
