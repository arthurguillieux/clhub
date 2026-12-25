"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { decorById, DECOR_COOKIE, type DecorCard, type DecorId } from "./decors";

interface DecorState {
  /** What is worn on this device right now. */
  decor: DecorCard | null;
  /** What the club wears, even when this device took it off. */
  club: DecorCard | null;
  setOff: (off: boolean) => void;
}

const Ctx = createContext<DecorState>({ decor: null, club: null, setOff: () => {} });
export const useDecor = () => useContext(Ctx);

export function DecorProvider({ club, off: offAtFirst, children }: { club: DecorId | null; off: boolean; children: ReactNode }) {
  const [off, setOffState] = useState(offAtFirst);
  const worn = off ? null : club;
  // The colours hang on <html> (painted by the server); kept in step when the décor changes without a reload.
  useEffect(() => {
    if (worn) document.documentElement.dataset.decor = worn;
    else delete document.documentElement.dataset.decor;
  }, [worn]);
  const setOff = (v: boolean) => {
    document.cookie = `${DECOR_COOKIE}=${v ? "off" : "on"}; path=/; max-age=31536000; samesite=lax`;
    setOffState(v);
  };
  return <Ctx.Provider value={{ decor: decorById(worn), club: decorById(club), setOff }}>{children}</Ctx.Provider>;
}
