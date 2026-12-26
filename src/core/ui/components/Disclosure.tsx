/** What can wait: a line that says what's behind it, opened on demand. */
export function Disclosure({
  label,
  children,
  open,
  className = "",
  summaryClassName = "min-h-12 justify-between text-sm font-semibold text-ink",
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  open?: boolean;
  className?: string;
  summaryClassName?: string;
}) {
  return (
    <details className={`group/fold ${className}`} open={open}>
      <summary className={`flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden ${summaryClassName}`}>
        {label}
        <span aria-hidden="true" className="text-muted transition-transform group-open/fold:rotate-180">
          ▾
        </span>
      </summary>
      {children}
    </details>
  );
}
