"use client";

/** Ratings are kept out of 10; one tap gives whole stars, Babelio's halves show as they are. */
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
  const id = `half-${size}`;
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

/** Five stars to tap; the same star again takes the rating back. */
export function StarsInput({ value, onChange, label = "Ta note" }: { value: number | null; onChange: (v: number | null) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => {
        const on = (value ?? 0) >= i * 2 - 1;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i * 2}
            aria-label={`${i} étoile${i > 1 ? "s" : ""}`}
            onClick={() => onChange(value === i * 2 ? null : i * 2)}
            className={`flex h-10 w-10 items-center justify-center rounded-md hover:bg-surface ${on ? "text-cat-bricolage" : "text-muted"}`}
          >
            <Star fill={(value ?? 0) >= i * 2 ? 1 : value === i * 2 - 1 ? 0.5 : 0} size={24} />
          </button>
        );
      })}
    </div>
  );
}
