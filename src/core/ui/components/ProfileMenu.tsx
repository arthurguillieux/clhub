"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";

interface HeaderUser {
  name: string;
  image?: string | null;
}

export function ProfileMenu({ user }: { user: HeaderUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative flex items-center gap-2 rounded-full border border-line-soft py-1 pr-3 pl-1 text-sm text-ink transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] hover:border-primary/50 hover:bg-surface-raised"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- small avatar thumbnail
          <img src={user.image} alt="" className="h-6 w-6 rounded-full object-cover" />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-[#08080d]" style={{ background: avatarColor(user.name) }}>
            {avatarInitial(user.name)}
          </span>
        )}
        <span className="hidden max-w-[130px] truncate sm:inline">{user.name}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-48 rounded-md border border-line bg-surface-raised p-1.5 shadow-lg">
          <Link href="/membres/moi" onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 text-sm text-ink hover:bg-surface">
            Mon profil
          </Link>
          <Link href="/membres" onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 text-sm text-ink hover:bg-surface">
            Les membres
          </Link>
          {/* The page one comes from rides along, so « Signaler un bug » in Paramètres still knows it. */}
          <Link
            href={pathname.startsWith("/settings") ? "/settings" : `/settings?depuis=${encodeURIComponent(pathname)}`}
            onClick={() => setOpen(false)}
            className="block rounded-md px-3 py-2.5 text-sm text-ink hover:bg-surface"
          >
            Paramètres
          </Link>
        </div>
      )}
    </div>
  );
}
