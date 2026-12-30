import { CAPUCHIN } from "../domain/look";
import { closeSitting, paint } from "./oil";

/** The capuchin chose his portrait among several painted beforehand: it is fetched, not painted here (public/village/portraits). */
export const isFinished = (look) => look?.es == CAPUCHIN;
const WIDE = 720,
  HIGH = 960;
/** A canvas, dark until the picture arrives; `wet`: what to do then, null once it is there. */
export function finished(look, j, shut) {
  const c = document.createElement("canvas");
  c.width = WIDE;
  c.height = HIGH;
  const g = c.getContext("2d"),
    img = new Image();
  g.fillStyle = "#24101c";
  g.fillRect(0, 0, WIDE, HIGH);
  c.wet = [];
  const hang = (from) => {
    g.drawImage(from, 0, 0, WIDE, HIGH);
    const then = c.wet;
    c.wet = null;
    for (const f of then) f();
  };
  img.onload = () => hang(img);
  // Not found: painted from his villager, like the others.
  img.onerror = () => {
    hang(paint(look, j));
    closeSitting();
  };
  img.src = `/village/portraits/capucin${shut ? "-yeux-clos" : ""}.webp`;
  return c;
}
