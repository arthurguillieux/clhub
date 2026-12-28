import { lens, space } from "./space";

/**
 * What draws each stuff is a small program the graphics card must prepare. Asked one after the other, each is waited for;
 * asked all at once, they are prepared side by side, while the page stays alive.
 */
const ACTIVE_UNIFORMS = 0x8b86;
/** Whatever the card says, it isn't waited for longer than that. */
const MOST_MS = 6000;

let asked = null;

/** Asks for all that the space as it stands will need. Nothing must be drawn before `programsReady`. */
export function askPrograms(renderer) {
  const gl = renderer.getContext(),
    beside = renderer.extensions.get("KHR_parallel_shader_compile");
  asked = null;
  if (!beside) return;
  const known = new Set(renderer.info.programs),
    { checkShaderErrors } = renderer.debug,
    tell = gl.getProgramParameter;
  // Asking a program what it holds is what makes one wait for it: that comes afterwards.
  renderer.debug.checkShaderErrors = false;
  gl.getProgramParameter = (p, what) => (what == ACTIVE_UNIFORMS ? 0 : tell.call(gl, p, what));
  try {
    renderer.compile(space, lens);
  } finally {
    delete gl.getProgramParameter;
    renderer.debug.checkShaderErrors = checkShaderErrors;
  }
  const programs = renderer.info.programs.filter((p) => !known.has(p));
  if (programs.length) asked = { renderer, programs, done: beside.COMPLETION_STATUS_KHR, since: performance.now() };
}
/** False as long as the card is at it. */
export function programsReady() {
  if (!asked) return true;
  const { renderer, programs, done, since } = asked,
    gl = renderer.getContext();
  if (performance.now() - since < MOST_MS && !programs.every((p) => gl.getProgramParameter(p.program, done))) return false;
  asked = null;
  const fresh = new Set(programs);
  for (const p of programs) {
    const u = p.getUniforms();
    Object.assign(u, new u.constructor(gl, p.program));
  }
  // The stuffs that were given one of them take note of what it holds.
  space.traverse((o) => {
    for (const m of [o.material].flat()) {
      const its = m && renderer.properties.get(m);
      if (its && fresh.has(its.currentProgram)) its.currentProgram = its.uniformsList = undefined;
    }
  });
  return true;
}
/** The place is left before they came: they are finished with all the same. */
export const forgetPrograms = () => {
  if (asked) asked.since = -1e9;
  programsReady();
};
