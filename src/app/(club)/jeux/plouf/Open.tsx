"use client";

import { useState, useTransition } from "react";
import { openAction } from "./actions";

export function Open() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <>
      <button type="button" className="plouf-go" disabled={pending} onClick={() => start(async () => setMessage((await openAction()).message))}>
        Ouvrir une partie
      </button>
      {message && <p role="alert">{message}</p>}
    </>
  );
}
