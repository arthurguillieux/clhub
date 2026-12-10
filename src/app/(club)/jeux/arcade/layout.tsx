import localFont from "next/font/local";

// The cabinet's own type: VT323, already served with the scenarios.
const vt323 = localFont({ src: "../../../fonts/vt323-latin-400-normal.woff2", variable: "--arcade-font", display: "swap" });

// Shoot'Em Up !'s handwriting, fetched only when it is used.
const parisienne = localFont({ src: "../../../fonts/parisienne-latin-400-normal.woff2", variable: "--shoot-font", display: "swap", preload: false });

export default function ArcadeLayout({ children }: { children: React.ReactNode }) {
  // data-arcade-room: the whole arcade is a place of its own — the club's chrome steps aside (see globals.css).
  return (
    <div data-arcade-room="" className={`${vt323.variable} ${parisienne.variable} contents`}>
      {children}
    </div>
  );
}
