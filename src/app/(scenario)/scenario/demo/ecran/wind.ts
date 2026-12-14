import { audio } from "../../projection/[token]/sfx";

/** The wind outside, synthesised (no file to fetch): a slow gust over filtered noise, louder in the blizzard. */
export function startWind(): ((strength: number) => void) | null {
  const a = audio();
  if (!a) return null;
  const buffer = a.createBuffer(1, a.sampleRate * 8, a.sampleRate);
  const data = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < data.length; i++) {
    brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = brown * 3.5;
  }
  // The end melts into the beginning, so the loop can't be heard.
  const melt = a.sampleRate;
  for (let i = 0; i < melt; i++) data[data.length - melt + i] = data[data.length - melt + i]! * (1 - i / melt) + data[i]! * (i / melt);
  const source = a.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = 1;
  const body = a.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.value = 420;
  const whistle = a.createBiquadFilter();
  whistle.type = "bandpass";
  whistle.frequency.value = 620;
  whistle.Q.value = 9;
  const whistleGain = a.createGain();
  whistleGain.gain.value = 0.9;
  const out = a.createGain();
  out.gain.value = 0;
  for (const [speed, depth, param] of [
    [0.11, 150, body.frequency],
    [0.07, 230, whistle.frequency],
    [0.17, 0.5, whistleGain.gain],
  ] as const) {
    const gust = a.createOscillator();
    const amount = a.createGain();
    gust.frequency.value = speed;
    amount.gain.value = depth;
    gust.connect(amount).connect(param);
    gust.start();
  }
  source.connect(body).connect(out);
  source.connect(whistle).connect(whistleGain).connect(out);
  out.connect(a.destination);
  source.start(0, 1);
  return (strength) => out.gain.setTargetAtTime(strength, a.currentTime, 0.9);
}
