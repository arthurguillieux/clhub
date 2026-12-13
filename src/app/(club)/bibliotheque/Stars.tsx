"use client";

import { useId } from "react";

/** Ratings are kept out of 10: half stars, as on Babelio. */
export function StarsView({ rating, size = 14 }: { rating: number | null; size?: number }) {
  if (!rating) return null;
  return (
    <span className="inline-flex items-center gap-px text-cat-bricolage" role="img" aria-label={`${(rating / 2).toLocaleString("fr-FR")} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} fill={rating >= i * 2 ? 1 : rating === i * 2 - 1 ? 0.5 : 0} size={size} />
      ))}
    </span>
  );
}

function Star({ fill, size }: { fill: 0 | 0.5 | 1; size: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {fill === 0.5 && (
        <defs>
          <linearGradient id={id}>
            <stop offset="50%" stopColor="currentColor" />
            <stop offset="50%" stopColor="transparent" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
        fill={fill === 1 ? "currentColor" : fill === 0.5 ? `url(#${id})` : "none"}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
}

const stars = (rating: number) => (rating / 2).toLocaleString("fr-FR");

/** Five stars to tap: a star's left side gives the half, its right side the whole; the same again takes the rating back. */
export function StarsInput({ value, onChange, label = "Ta note" }: { value: number | null; onChange: (v: number | null) => void; label?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div role="radiogroup" aria-label={label} className="flex items-center">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`relative flex h-11 w-11 items-center justify-center ${(value ?? 0) >= i * 2 - 1 ? "text-cat-bricolage" : "text-muted"}`}>
            <Star fill={(value ?? 0) >= i * 2 ? 1 : value === i * 2 - 1 ? 0.5 : 0} size={28} />
            {[i * 2 - 1, i * 2].map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={value === v}
                aria-label={`${stars(v)} étoile${v > 2 ? "s" : ""}`}
                onClick={() => onChange(value === v ? null : v)}
                className={`absolute inset-y-0 w-1/2 rounded-md hover:bg-surface/40 focus-visible:outline-2 focus-visible:outline-primary ${v % 2 ? "left-0" : "right-0"}`}
              />
            ))}
          </span>
        ))}
      </div>
      {value ? <span className="text-sm font-semibold text-ink tabular-nums">{stars(value)} / 5</span> : null}
    </div>
  );
}
