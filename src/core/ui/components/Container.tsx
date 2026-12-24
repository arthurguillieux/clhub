const WIDTHS = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", table: "max-w-md lg:max-w-[max(28rem,min(76rem,calc((100dvh_-_18rem)_*_1.4)))]" } as const;

export function Container({
  children,
  size = "md",
}: {
  children: React.ReactNode;
  size?: keyof typeof WIDTHS;
}) {
  return <main className={`${WIDTHS[size]} mx-auto w-full px-4 py-10 sm:px-6`}>{children}</main>;
}
