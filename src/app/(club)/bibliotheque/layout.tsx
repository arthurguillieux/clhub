/**
 * The Bibliothèque's own page, with room for a fiche: opened from the shelves, a work comes up in a
 * sheet over them (@fiche intercepts /recos/[id]), the shelves still there, where one was, below.
 */
export default function ShelvesLayout({ children, fiche }: { children: React.ReactNode; fiche: React.ReactNode }) {
  return (
    <>
      {children}
      {fiche}
    </>
  );
}
