"use client";

import { useRef } from "react";
import "./[id]/plouf.css";

export function Rules({ className }: { className: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>
        Lire les règles
      </button>
      <dialog ref={dialog} className="plouf-dialog" aria-label="Les règles">
        <h2>Les règles</h2>
        <ul>
          <li>Tu poses jusqu’à trois ballons à la fois. Chacun éclate au bout de deux secondes et arrose en croix. Il fait éclater ceux qu’il touche.</li>
          <li>L’eau ouvre les caisses. Dessous, il y a parfois un ballon de plus, un jet plus long, des bottes pour courir, ou une bouée qui protège une fois.</li>
          <li>Quand l’eau te touche, tu passes sur le bord avec ta serviette, et tu lances encore un ballon de temps en temps.</li>
          <li>Au bout d’une minute, la fontaine déborde : l’eau monte du bord vers le milieu.</li>
          <li>Au clavier : les flèches (ou ZQSD) pour courir, la barre d’espace pour poser.</li>
        </ul>
        <button type="button" className="plouf-go" onClick={() => dialog.current?.close()}>
          Fermer les règles
        </button>
      </dialog>
    </>
  );
}
