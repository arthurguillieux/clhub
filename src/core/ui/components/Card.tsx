export function Card({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`rounded-card border border-line bg-surface ${className}`} style={style}>
      {children}
    </div>
  );
}
