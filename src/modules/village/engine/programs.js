import * as T from "three";
import { lens, space } from "./space";

/**
 * What draws each stuff is a small program the graphics card must prepare. Asked one after the other, each is waited for;
 * asked all at once, they are prepared side by side, while the page stays alive.
 */
const ACTIVE_UNIFORMS = 0x8b86;
/** Whatever the card says, it isn't waited for longer than that. */
const MOST_MS = 6000;

let asked = null;

/** `compile` asks for programs, and here none of them is waited for. `more`: whatever, out of the space, wears those stuffs. */
function ask(renderer, compile, more = []) {
  const gl = renderer.getContext(),
    beside = renderer.extensions.get("KHR_parallel_shader_compile");
  if (!beside) return;
  const known = new Set(renderer.info.programs),
    { checkShaderErrors } = renderer.debug,
    tell = gl.getProgramParameter;
  // Asking a program what it holds is what makes one wait for it: that comes afterwards.
  renderer.debug.checkShaderErrors = false;
  gl.getProgramParameter = (p, what) => (what == ACTIVE_UNIFORMS ? 0 : tell.call(gl, p, what));
  try {
    compile();
  } finally {
    delete gl.getProgramParameter;
    renderer.debug.checkShaderErrors = checkShaderErrors;
  }
  const programs = renderer.info.programs.filter((p) => !known.has(p));
  if (!programs.length) return;
  asked ??= { renderer, programs: [], more: [], done: beside.COMPLETION_STATUS_KHR };
  asked.programs.push(...programs);
  asked.more.push(...more);
  asked.since = performance.now();
  // Sent at once: the card is at it while the page builds.
  gl.flush();
}
/** Asks for all that the space as it stands will need. Nothing must be drawn before `programsReady`. */
export const askPrograms = (renderer) => ask(renderer, () => renderer.compile(space, lens));

/** Shadows are drawn from the sun, into a picture of their own, with a program of their own. */
const cast = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
/**
 * Before anything is built: asks for what the village is always made of, for the card to prepare it meanwhile. `samples`: a
 * thing of each stuff; what is missing there is only asked for later, by `askPrograms`. `lights`: those of the space.
 */
export function askAhead(renderer, lights, samples) {
  // Borrowed: lights and samples stay where they are.
  const scene = new T.Scene();
  scene.children = [...lights, ...samples];
  scene.fog = new T.Fog("#ffffff");
  ask(renderer, () => renderer.compile(scene, lens), samples);
  const shade = new T.Scene(),
    onto = new T.WebGLRenderTarget(1, 1),
    { getRenderTarget } = renderer;
  shade.children = [...lights, new T.Mesh(samples[0].geometry, cast)];
  // Said, not done: really turning to another picture would make one wait for the card.
  renderer.getRenderTarget = () => onto;
  try {
    ask(renderer, () => renderer.compile(shade, lens));
  } finally {
    renderer.getRenderTarget = getRenderTarget;
  }
}
/** False as long as the card is at it. */
export function programsReady() {
  if (!asked) return true;
  const { renderer, programs, more, done, since } = asked,
    gl = renderer.getContext();
  if (performance.now() - since < MOST_MS && !programs.every((p) => gl.getProgramParameter(p.program, done))) return false;
  asked = null;
  const fresh = new Set(programs);
  for (const p of programs) {
    const u = p.getUniforms();
    Object.assign(u, new u.constructor(gl, p.program));
  }
  // The stuffs that were given one of them take note of what it holds.
  const note = (o) => {
    for (const m of [o.material].flat()) {
      const its = m && renderer.properties.get(m);
      if (its && fresh.has(its.currentProgram)) its.currentProgram = its.uniformsList = undefined;
    }
  };
  space.traverse(note);
  more.forEach(note);
  return true;
}
/** The place is left before they came: they are finished with all the same. */
export const forgetPrograms = () => {
  if (asked) asked.since = -1e9;
  programsReady();
};
