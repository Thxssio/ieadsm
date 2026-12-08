import {
  ATMOSPHERE_FRAGMENT,
  BLUR_FRAGMENT,
  COMPOSITE_FRAGMENT,
  PARTICLE_FRAGMENT,
  PARTICLE_VERTEX,
  SCREEN_VERTEX,
} from "./shaders";
import { isWaitingEntrance } from "./entrance";
import { buildShape, SANTA_MARIA_LON, type ShapeName } from "./shapes";

type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];

type Scene = {
  shape: ShapeName;
  /** Posição como fração da meia tela (x, y), profundidade e escala. */
  wide: Vec4;
  tall: Vec4;
  /** Rotação x e y; `back` esconde o lado de trás (globo). */
  turn: (time: number, hold: number) => [number, number];
  back?: number;
  /** Brilho, fração de brasas e tamanho das partículas. */
  look: Vec3;
  fire: number;
  rays: number;
  light: [number, number];
  /** Escurece o fundo atrás de conteúdo para leitura. */
  dim: number;
};

const still = (time: number): [number, number] => [
  0,
  Math.sin(time * 0.1) * 0.1,
];
const FIELD: Omit<Scene, "fire" | "light" | "rays"> = {
  shape: "field",
  wide: [0, 0, 0, 1],
  tall: [0, 0, 0, 1],
  turn: still,
  look: [0.5, 0.1, 1],
  dim: 0.62,
};

/** Cenas usadas em `data-scene` nas seções da home. */
export const SCENES = {
  intro: {
    shape: "symbol",
    wide: [0.02, 0.3, 0, 0.98],
    tall: [0, 0.32, 0, 0.74],
    turn: (time, hold) => [
      Math.sin(time * 0.35) * 0.07,
      Math.sin(time * 0.28) * 0.32 + hold * 0.5,
    ],
    look: [1.05, 0.07, 1],
    fire: 0,
    rays: 1.25,
    light: [0, 0.62],
    dim: 1,
  },
  book: {
    shape: "book",
    wide: [0.4, -0.2, 0, 1.12],
    tall: [0, 0.18, 0, 0.66],
    turn: (time, hold) => [
      0.62,
      -0.5 + hold * 0.8 + Math.sin(time * 0.3) * 0.1,
    ],
    look: [0.9, 0.1, 1],
    fire: 0.04,
    rays: 1.1,
    light: [0.35, 0.66],
    dim: 1,
  },
  globe: {
    shape: "globe",
    wide: [-0.4, -0.06, 0, 1.36],
    tall: [0, 0.24, 0, 0.84],
    turn: (time, hold) => [
      -0.25,
      -SANTA_MARIA_LON + 0.35 - hold * 0.8 + Math.sin(time * 0.2) * 0.12,
    ],
    back: 1,
    look: [0.95, 0.02, 1],
    fire: 0,
    rays: 0.5,
    light: [-0.7, 0.5],
    dim: 1,
  },
  dove: {
    shape: "dove",
    wide: [0.46, 0.0, 0, 1.3],
    tall: [0, 0.28, 0, 0.82],
    turn: (time, hold) => [
      Math.sin(time * 0.5) * 0.1,
      -0.45 + hold * 0.8 + Math.sin(time * 0.4) * 0.14,
    ],
    look: [0.95, 0.3, 1.15],
    fire: 1,
    rays: 0.8,
    light: [0.3, 0.6],
    dim: 1,
  },
  city: {
    shape: "city",
    wide: [-0.46, 0.16, 0, 1.15],
    tall: [0, 0.36, 0, 0.8],
    turn: (time, hold) => [
      -0.95 + hold * 0.4,
      0.25 - hold * 0.35 + Math.sin(time * 0.2) * 0.1,
    ],
    look: [0.85, 0.08, 1],
    fire: 0,
    rays: 0.9,
    light: [-0.3, 0.7],
    dim: 1,
  },
  temple: {
    shape: "temple",
    wide: [-0.46, 0.18, 0, 0.88],
    tall: [0, 0.36, 0, 0.5],
    turn: (time) => [
      Math.sin(time * 0.3) * 0.04,
      Math.sin(time * 0.25) * 0.2 - 0.06,
    ],
    look: [1.2, 0.05, 0.95],
    fire: 0.03,
    rays: 1,
    light: [-0.3, 0.7],
    dim: 1,
  },
  closing: {
    shape: "symbol",
    wide: [0.5, 0.04, 0, 1.15],
    tall: [0, 0.46, 0, 0.66],
    turn: (time) => [
      Math.sin(time * 0.35) * 0.06,
      Math.sin(time * 0.28) * 0.35,
    ],
    look: [1, 0.12, 1],
    fire: 0.04,
    rays: 1,
    light: [0.45, 0.68],
    dim: 1,
  },
  verse: { ...FIELD, fire: 0, rays: 1, light: [-0.4, 0.7], dim: 0.85 },
  calm: { ...FIELD, fire: 0, rays: 0.35, light: [0.8, 0.7] },
  ember: {
    ...FIELD,
    look: [0.55, 0.4, 1],
    fire: 0.1,
    rays: 0.3,
    light: [0, 0.8],
  },
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;

/** Centenário: na capa, o "100" se reveza com o símbolo da igreja. */
const HUNDRED: Scene = {
  ...SCENES.intro,
  shape: "hundred",
  wide: [0, 0.46, 0, 1.08],
  tall: [0, 0.34, 0, 0.95],
  turn: (time) => [Math.sin(time * 0.35) * 0.07, Math.sin(time * 0.28) * 0.22],
};
// Cada um fica 6 s, contando a troca.
const TURN_SECONDS = 6;
const SWAP_SECONDS = 2;
// Em telas mais baixas (celular deitado), o "100" se misturaria ao título.
const HUNDRED_MIN_HEIGHT = 500;

const CAMERA = 5;
const FOCAL = 2.747;
const INTRO_SECONDS = 2.8;

type Stop = { name: SceneName; scene: Scene; start: number; end: number };

type Options = {
  /** Movimento reduzido: só redesenha quando a página rola. */
  still: boolean;
  onReady: () => void;
  /** Uma cena começou a se formar. */
  onScene: (name: SceneName) => void;
  onShock: () => void;
};
type Target = {
  texture: WebGLTexture;
  buffer: WebGLFramebuffer;
  width: number;
  height: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Liga o campo de luz ao canvas. Devolve os controles, ou null se o
 * aparelho não tiver WebGL.
 */
export function startLightField(
  canvas: HTMLCanvasElement,
  { still: isStill, onReady, onScene, onShock }: Options
): { stop: () => void; replay: () => void } | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  const program = (vertex: string, fragment: string) => {
    const handle = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      const logs = gl
        .getAttachedShaders(handle)
        ?.map((shader) => gl.getShaderInfoLog(shader));
      console.error("LightField:", gl.getProgramInfoLog(handle), logs);
      return null;
    }
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const total = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < total; i++) {
      const { name } = gl.getActiveUniform(handle, i)!;
      uniforms[name] = gl.getUniformLocation(handle, name);
    }
    return { handle, uniforms };
  };

  const particles = program(PARTICLE_VERTEX, PARTICLE_FRAGMENT);
  const atmosphere = program(SCREEN_VERTEX, ATMOSPHERE_FRAGMENT);
  const blur = program(SCREEN_VERTEX, BLUR_FRAGMENT);
  const composite = program(SCREEN_VERTEX, COMPOSITE_FRAGMENT);
  if (!particles || !atmosphere || !blur || !composite) return null;

  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
  const count = isSmall ? 16000 : 42000;

  const upload = (data: Float32Array) => {
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const shapes = new Map<ShapeName, WebGLBuffer>();
  const prepare = async (name: ShapeName) => {
    const data = await buildShape(name, count);
    if (!stopped) shapes.set(name, upload(data));
  };
  let stopped = false;
  const randoms = upload(
    Float32Array.from({ length: count * 4 }, () => Math.random())
  );
  const quad = upload(new Float32Array([-1, -1, 3, -1, -1, 3]));

  const attribute = (
    handle: WebGLProgram,
    name: string,
    buffer: WebGLBuffer,
    size: number
  ) => {
    const location = gl.getAttribLocation(handle, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  };

  const makeTarget = (): Target => {
    const texture = gl.createTexture()!;
    const buffer = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    );
    return { texture, buffer, width: 0, height: 0 };
  };
  const sizeTarget = (target: Target, scale: number) => {
    target.width = Math.max(2, Math.round(canvas.width * scale));
    target.height = Math.max(2, Math.round(canvas.height * scale));
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      target.width,
      target.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    );
  };
  const air = makeTarget();
  const scene = makeTarget();
  const glow = [makeTarget(), makeTarget()];
  const halo = [makeTarget(), makeTarget()];

  let stops: Stop[] = [];
  let quality = 1;
  let viewHeight = window.innerHeight;

  const measure = () => {
    viewHeight = window.innerHeight;
    stops = [...document.querySelectorAll<HTMLElement>("[data-scene]")].map(
      (el) => {
        const rect = el.getBoundingClientRect();
        const start = rect.top + window.scrollY;
        return {
          name: el.dataset.scene as SceneName,
          scene: SCENES[el.dataset.scene as SceneName],
          start,
          end: Math.max(start, start + rect.height - viewHeight),
        };
      }
    );
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75) * quality;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
      sizeTarget(air, 0.2 / ratio);
      sizeTarget(scene, 1);
      glow.forEach((target) => sizeTarget(target, 0.25));
      halo.forEach((target) => sizeTarget(target, 0.0625));
    }
    measure();
  };

  const mouse = { x: 0, y: 0, toX: 0, toY: 0, force: 0, toForce: 0 };
  const shock = { x: 0, y: 0, at: -10 };
  const toScreen = (event: PointerEvent): [number, number] => [
    (event.clientX / window.innerWidth) * 2 - 1,
    1 - (event.clientY / window.innerHeight) * 2,
  ];
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    [mouse.toX, mouse.toY] = toScreen(event);
    mouse.toForce = 1;
  };
  const onLeave = () => {
    mouse.toForce = 0;
  };
  let clock = 0;
  let introStart = 0;
  const onClick = (event: MouseEvent) => {
    // Cliques por teclado não têm posição.
    if (!event.detail) return;
    [shock.x, shock.y] = toScreen(event as PointerEvent);
    shock.at = clock;
    onShock();
  };

  const bindTexture = (
    unit: number,
    target: Target,
    location: WebGLUniformLocation | null
  ) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.uniform1i(location, unit);
  };
  const drawTo = (target: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
    gl.viewport(
      0,
      0,
      target?.width ?? canvas.width,
      target?.height ?? canvas.height
    );
  };
  const blurInto = (source: Target, [first, second]: Target[]) => {
    gl.useProgram(blur.handle);
    attribute(blur.handle, "aPosition", quad, 2);
    const pass = (from: Target, to: Target, x: number, y: number) => {
      drawTo(to);
      bindTexture(0, from, blur.uniforms.uImage);
      gl.uniform2f(blur.uniforms.uStep, x / to.width, y / to.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    pass(source, first, 1, 0);
    pass(first, second, 0, 1);
    pass(second, first, 2, 0);
    pass(first, second, 0, 2);
  };

  /** Cena atual, próxima cena e quanto falta entre elas. */
  const locate = (scroll: number) => {
    let index = 0;
    while (index < stops.length - 1 && stops[index + 1].start <= scroll)
      index++;
    const from = stops[index];
    const to = stops[index + 1] ?? from;
    const hold = (stop: Stop) =>
      stop.end > stop.start
        ? clamp01((scroll - stop.start) / (stop.end - stop.start))
        : 0;
    const gap = to.start - from.end;
    const mix = gap > 0 && to !== from ? clamp01((scroll - from.end) / gap) : 0;
    return { from, to, mix, holdFrom: hold(from), holdTo: hold(to) };
  };

  // Enquanto uma forma não fica pronta, a luz segue espalhada.
  const ready = (name: ShapeName) => shapes.get(name) ?? shapes.get("field")!;

  let scrollNow = window.scrollY;
  let velocity = 0;
  let current: SceneName | null = null;
  // 1 = "100" na capa; 0 = símbolo.
  let hundred = isStill ? 0 : 1;

  const render = (time: number, delta: number, intro: number) => {
    const ease = 1 - Math.exp(-delta * 9);
    const before = scrollNow;
    scrollNow = lerp(scrollNow, window.scrollY, isStill ? 1 : ease);
    const speed = delta > 0 ? (scrollNow - before) / viewHeight / delta : 0;
    velocity = lerp(velocity, Math.max(-1, Math.min(1, speed * 0.35)), ease);
    mouse.x = lerp(mouse.x, mouse.toX, ease);
    mouse.y = lerp(mouse.y, mouse.toY, ease);
    mouse.force = lerp(mouse.force, mouse.toForce, ease * 0.5);

    if (!stops.length || !shapes.has("field")) return;
    const now = locate(scrollNow);
    let { mix } = now;
    const forming = (mix > 0.3 ? now.to : now.from).name;
    if (forming !== current) {
      current = forming;
      onScene(forming);
    }
    let a: Scene = now.from.scene;
    const b: Scene = now.to.scene;
    let after = b;
    const hasHundred = viewHeight >= HUNDRED_MIN_HEIGHT;
    if (intro < 1 && mix === 0) {
      // Abertura: a luz espalhada se junta na primeira forma.
      const isHundred = now.from.name === "intro" && hasHundred;
      hundred = isHundred ? 1 : 0;
      after = isHundred ? HUNDRED : a;
      a = { ...SCENES.calm, look: [0.9, 0, 1], dim: 1 };
      mix = intro;
    } else if (now.from.name === "intro" && mix === 0 && !isStill) {
      const phase = (clock - introStart - INTRO_SECONDS) % (TURN_SECONDS * 2);
      // Ao rolar, volta ao símbolo antes de seguir para a próxima cena.
      const leaving = now.holdFrom > 0.04 || !hasHundred;
      const step = delta / (leaving ? 0.6 : SWAP_SECONDS);
      hundred = clamp01(
        hundred + (!leaving && phase < TURN_SECONDS ? step : -step)
      );
      if (hundred > 0) {
        after = HUNDRED;
        mix = hundred;
      }
    } else {
      hundred = 0;
    }
    const blend = smooth(mix);
    const aspect = canvas.width / canvas.height;
    const halfHeight = CAMERA / FOCAL;
    const place = (item: Scene): Vec4 => {
      const [x, y, z, scale] = aspect > 1 ? item.wide : item.tall;
      // Em telas estreitas a forma nunca passa das bordas.
      const fit =
        item.shape === "field"
          ? 1
          : Math.min(
              1,
              (aspect * halfHeight) / 1.25 / scale + (aspect > 1 ? 1 : 0)
            );
      return [x * halfHeight * aspect, y * halfHeight, z, scale * fit];
    };
    const shockAge = clamp01((clock - shock.at) / 1.3);

    gl.disable(gl.BLEND);
    drawTo(air);
    gl.useProgram(atmosphere.handle);
    attribute(atmosphere.handle, "aPosition", quad, 2);
    const sky = atmosphere.uniforms;
    gl.uniform1f(sky.uTime, time);
    gl.uniform1f(sky.uAspect, aspect);
    gl.uniform1f(sky.uFire, lerp(a.fire, after.fire, blend));
    gl.uniform1f(sky.uRays, lerp(a.rays, after.rays, blend));
    gl.uniform1f(sky.uScroll, scrollNow / viewHeight);
    gl.uniform2f(
      sky.uLight,
      lerp(a.light[0], after.light[0], blend) * Math.min(1, aspect) +
        mouse.x * 0.05,
      lerp(a.light[1], after.light[1], blend)
    );
    gl.uniform2f(sky.uPointer, mouse.x, mouse.y);
    gl.uniform1f(sky.uPointerForce, mouse.force);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    drawTo(scene);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(particles.handle);
    attribute(particles.handle, "aFrom", ready(a.shape), 4);
    attribute(particles.handle, "aTo", ready(after.shape), 4);
    attribute(particles.handle, "aRandom", randoms, 4);
    const u = particles.uniforms;
    const turnOf = (item: Scene, hold: number): Vec3 => {
      const [x, y] = item.turn(time, hold);
      return [x - mouse.y * 0.08, y + mouse.x * 0.14, item.back ?? 0];
    };
    gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uAspect, aspect);
    gl.uniform1f(u.uPixel, (canvas.height / 900) * (isSmall ? 2.5 : 2.3));
    gl.uniform1f(u.uVelocity, velocity);
    gl.uniform1f(u.uShock, shockAge);
    gl.uniform2f(u.uShockAt, shock.x, shock.y);
    gl.uniform4fv(u.uPlaceFrom, place(a));
    gl.uniform4fv(u.uPlaceTo, place(after));
    gl.uniform3fv(u.uTurnFrom, turnOf(a, now.holdFrom));
    gl.uniform3fv(u.uTurnTo, turnOf(after, now.holdTo));
    gl.uniform3fv(u.uLookFrom, a.look);
    gl.uniform3fv(u.uLookTo, after.look);
    gl.uniform2f(u.uMouse, mouse.x, mouse.y);
    gl.uniform1f(u.uMouseForce, mouse.force);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);

    blurInto(scene, glow);
    blurInto(glow[1], halo);

    drawTo(null);
    gl.useProgram(composite.handle);
    attribute(composite.handle, "aPosition", quad, 2);
    const c = composite.uniforms;
    bindTexture(0, air, c.uAtmosphere);
    bindTexture(1, scene, c.uScene);
    bindTexture(2, glow[1], c.uGlow);
    bindTexture(3, halo[1], c.uHalo);
    gl.uniform1f(c.uVelocity, velocity);
    gl.uniform1f(c.uTime, time % 10);
    gl.uniform1f(c.uAspect, aspect);
    gl.uniform1f(c.uShock, shockAge);
    gl.uniform2f(c.uShockAt, shock.x, shock.y);
    gl.uniform1f(c.uDim, lerp(a.dim, after.dim, blend));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let frame = 0;
  let last = 0;
  let slowFrames = 0;
  let needsResize = false;
  let measured = 0;

  const loop = (stamp: number) => {
    frame = requestAnimationFrame(loop);
    const elapsed = last ? (stamp - last) / 1000 : 0;
    last = stamp;
    const delta = Math.min(elapsed, 0.05);
    // Mudar o tamanho apaga o canvas: só logo antes de desenhar.
    if (needsResize) {
      needsResize = false;
      resize();
    }
    clock += delta;
    // Na tela de entrada, a luz espera espalhada.
    if (isWaitingEntrance()) introStart = clock;
    render(clock, delta, clamp01((clock - introStart) / INTRO_SECONDS));

    // Aparelhos lentos: reduz a resolução até a animação ficar fluida.
    if (clock > 1 && elapsed < 0.5) {
      measured++;
      if (elapsed > 0.024) slowFrames++;
      if (measured >= 60) {
        if (slowFrames > 30 && quality > 0.45) {
          quality *= 0.8;
          needsResize = true;
        }
        measured = 0;
        slowFrames = 0;
      }
    }
  };
  const drawStill = () => render(0, 0, 1);

  const onVisibility = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (!document.hidden && shapes.has("symbol"))
      frame = requestAnimationFrame(loop);
  };
  const onResize = () => {
    if (!isStill) {
      needsResize = true;
      return;
    }
    resize();
    drawStill();
  };
  // As seções mudam de altura quando o conteúdo do painel chega.
  const layout = new ResizeObserver(onResize);

  /** Refaz a abertura, se a pessoa ainda estiver na capa. */
  const replay = () => {
    if (!isStill && current === stops[0]?.name) introStart = clock;
  };

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    layout.disconnect();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", drawStill);
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("click", onClick);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", stop);
  };

  resize();
  layout.observe(document.body);
  window.addEventListener("resize", onResize);
  canvas.addEventListener("webglcontextlost", stop);
  if (isStill) {
    window.addEventListener("scroll", drawStill, { passive: true });
  } else {
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onVisibility);
  }

  const pause = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  const prepareAll = async () => {
    await prepare("field");
    await prepare("symbol");
    await prepare("hundred");
    if (stopped) return;
    onReady();
    if (isStill) drawStill();
    else frame = requestAnimationFrame(loop);
    // As outras formas ficam prontas aos poucos, para não travar a rolagem.
    for (const name of ["book", "globe", "dove", "city", "temple"] as const) {
      await pause(120);
      if (stopped) return;
      await prepare(name).catch(() => undefined);
      if (isStill) drawStill();
    }
  };
  void prepareAll();

  return { stop, replay };
}
