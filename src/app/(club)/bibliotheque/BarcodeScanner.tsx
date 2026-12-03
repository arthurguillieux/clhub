"use client";

import { useEffect, useRef, useState } from "react";

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;

/**
 * The phone's camera, reading the barcode on the back of a book, a BD, a DVD. Chrome and Android
 * read it themselves (BarcodeDetector); Safari gets ZXing, loaded only then. Nothing is recorded:
 * the picture stays on the phone, only the number read goes on.
 */
export function BarcodeScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopZxing: (() => void) | null = null;
    let timer: number | null = null;
    let live = true;

    const found = (code: string) => {
      if (done.current) return;
      done.current = true;
      navigator.vibrate?.(60);
      onCode(code);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setProblem("Ce navigateur ne donne pas accès à l'appareil photo. Tape le titre à la place.");
        return;
      }
      const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      try {
        if (Native) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
          if (!live || !video.current) return;
          video.current.srcObject = stream;
          await video.current.play();
          const detector = new Native({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
          const tick = async () => {
            if (!live || !video.current) return;
            const codes = await detector.detect(video.current).catch(() => []);
            if (codes[0]?.rawValue) found(codes[0].rawValue);
            else timer = window.setTimeout(tick, 250);
          };
          void tick();
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          if (!live || !video.current) return;
          const reader = new BrowserMultiFormatReader();
          const controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } }, audio: false }, video.current, (result) => {
            if (result) found(result.getText());
          });
          stopZxing = () => controls.stop();
          if (!live) stopZxing();
        }
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
        setProblem(denied ? "L'appareil photo est refusé : autorise-le dans les réglages du navigateur, ou tape le titre." : "L'appareil photo ne s'ouvre pas. Tape le titre à la place.");
      }
    })();

    return () => {
      live = false;
      if (timer) window.clearTimeout(timer);
      stopZxing?.();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onCode]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Scanner un code-barres" className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4">
        <p className="text-center text-sm font-semibold text-white">Vise le code-barres au dos, bien à plat.</p>
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover" />
          {/* The band to put the code in. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-cat-bricolage shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
        </div>
        {problem && (
          <p role="alert" className="rounded-lg bg-white/10 p-3 text-center text-sm text-white">
            {problem}
          </p>
        )}
        <button type="button" onClick={onClose} className="mx-auto min-h-11 rounded-md bg-white px-5 text-sm font-semibold text-black">
          Fermer l’appareil photo
        </button>
      </div>
    </div>
  );
}
