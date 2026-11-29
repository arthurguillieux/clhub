/**
 * The Loups-garous' game screens (the meneur's phone, the players' phones, the room's screen) stay
 * dark whatever the display setting, like the Buzzer's: see `[data-own-theme]` and `.loups` in
 * globals.css. They are drawn in the club's own colours and type.
 */
export default function LoupsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-own-theme="" className="contents">
      {children}
    </div>
  );
}
