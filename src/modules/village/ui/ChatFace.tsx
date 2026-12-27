"use client";

import { useState } from "react";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import type { ChatLine } from "../data/chat";

/** Who says it: their villager's head, else their photo, else their initial. Their name is written next to it. */
export function ChatFace({ line, className = "" }: { line: ChatLine; className?: string }) {
  const [lost, setLost] = useState(false);
  const box = `shrink-0 rounded-full ${className}`;
  if (line.face && !lost)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a tiny picture, already small
      <img src={line.face} alt="" onError={() => setLost(true)} className={`${box} bg-linear-to-b from-[#8fb4f5] to-[#ffd9c4] object-cover`} />
    );
  return (
    <span aria-hidden="true" className={`${box} grid place-items-center font-bold text-[#08080d]`} style={{ background: avatarColor(line.name) }}>
      {avatarInitial(line.name)}
    </span>
  );
}
