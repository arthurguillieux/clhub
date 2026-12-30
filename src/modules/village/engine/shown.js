/** My last gesture with what I hold or wear, for the others to see it on their own page (engine/live.js): numbered, since one may do the same twice. */
let last = null,
  n = Math.floor(Math.random() * 1e6);
export const show = (k) => (last = { k, n: ++n });
export const shown = () => last;
