import localFont from "next/font/local";

// The cabinet's own type: VT323, already served with the scenarios.
const vt323 = localFont({ src: "../../../fonts/vt323-latin-400-normal.woff2", variable: "--arcade-font", display: "swap" });

export default function ArcadeLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${vt323.variable} contents`}>{children}</div>;
}
