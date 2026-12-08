import { SYMBOL_PARTS } from "@/components/motion/symbolPaths";
import { LAND_COLS, LAND_MASK, LAND_ROWS } from "./landMask";

/**
 * Formas que as partículas assumem. Cada partícula ocupa quatro números:
 * x, y, z e "calor" (0 = luz fria da marca, 1 = fogo).
 */
export type ShapeName =
  | "symbol"
  | "hundred"
  | "book"
  | "globe"
  | "dove"
  | "city"
  | "temple"
  | "field";

type Point = [x: number, y: number, z: number, heat: number];

const { PI, sin, cos, sqrt, floor, abs, random } = Math;
const between = (min: number, max: number) => min + random() * (max - min);
const pick = <T>(items: T[]) => items[floor(random() * items.length)];

// Área do símbolo no SVG original.
const ART_WIDTH = 1406;
const ART_HEIGHT = 1524;
const RASTER_WIDTH = 422;
const RASTER_HEIGHT = 457;

type Raster = { pixels: number[]; filled: Uint8Array };

function rasterize(paths: readonly string[]): Raster {
  const canvas = document.createElement("canvas");
  canvas.width = RASTER_WIDTH;
  canvas.height = RASTER_HEIGHT;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(RASTER_WIDTH / ART_WIDTH, RASTER_HEIGHT / ART_HEIGHT);
  for (const d of paths) ctx.fill(new Path2D(d), "evenodd");
  const { data } = ctx.getImageData(0, 0, RASTER_WIDTH, RASTER_HEIGHT);
  const filled = new Uint8Array(RASTER_WIDTH * RASTER_HEIGHT);
  const pixels: number[] = [];
  for (let i = 0; i < filled.length; i++) {
    if (data[i * 4 + 3] > 110) {
      filled[i] = 1;
      pixels.push(i);
    }
  }
  return { pixels, filled };
}

/** Pixels que têm contorno dos dois lados, na linha e na coluna. */
function interior({ pixels, filled }: Raster): number[] {
  const rows = new Map<number, [number, number]>();
  const cols = new Map<number, [number, number]>();
  const extend = (
    map: Map<number, [number, number]>,
    key: number,
    value: number
  ) => {
    const [min, max] = map.get(key) ?? [value, value];
    map.set(key, [Math.min(min, value), Math.max(max, value)]);
  };
  for (const i of pixels) {
    extend(rows, floor(i / RASTER_WIDTH), i % RASTER_WIDTH);
    extend(cols, i % RASTER_WIDTH, floor(i / RASTER_WIDTH));
  }
  const inside: number[] = [];
  for (const [y, [left, right]] of rows) {
    for (let x = left + 1; x < right; x++) {
      const [top, bottom] = cols.get(x) ?? [0, 0];
      const i = y * RASTER_WIDTH + x;
      if (y > top && y < bottom && !filled[i]) inside.push(i);
    }
  }
  return inside;
}

/** Converte um pixel em coordenadas com o símbolo ocupando de -1 a 1. */
function toArt(pixel: number): [number, number] {
  const x = ((pixel % RASTER_WIDTH) + random()) / RASTER_WIDTH;
  const y = (floor(pixel / RASTER_WIDTH) + random()) / RASTER_HEIGHT;
  return [(x - 0.5) * (ART_WIDTH / ART_HEIGHT) * 2, (0.5 - y) * 2];
}

function bounds(pixels: number[]) {
  const xs = pixels.map((i) => toArt(i)[0]);
  const ys = pixels.map((i) => toArt(i)[1]);
  const limit = (values: number[], fn: (a: number, b: number) => number) =>
    values.reduce((a, b) => fn(a, b));
  const left = limit(xs, Math.min);
  const right = limit(xs, Math.max);
  const bottom = limit(ys, Math.min);
  const top = limit(ys, Math.max);
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    scale: 2 / Math.max(right - left, top - bottom),
  };
}

function symbolShape(): () => Point {
  const cool = rasterize([
    ...SYMBOL_PARTS.bible,
    ...SYMBOL_PARTS.globe,
    ...SYMBOL_PARTS.map,
    ...SYMBOL_PARTS.letters,
  ]).pixels;
  const dove = rasterize(SYMBOL_PARTS.dove).pixels;
  const doveShare = dove.length / (dove.length + cool.length);
  return () => {
    const isDove = random() < doveShare;
    const [x, y] = toArt(pick(isDove ? dove : cool));
    const heat = isDove ? 0.35 + 0.65 * Math.max(0, (y + 0.5) / 1.5) : 0;
    return [x, y, between(-0.05, 0.05) + (isDove ? 0.12 : 0), heat];
  };
}

/** "100" em linhas de luz paralelas: uma fé, muitas gerações. */
function hundredShape(): () => Point {
  const LINES = 4;
  const GAP = 0.062;
  const jitter = () => between(-0.007, 0.007);

  const one = (inset: number): [number, number] => {
    const slope = 0.65;
    const left = -1.18;
    const x = -0.8 - inset;
    const top = 0.5 - inset * (slope + Math.hypot(1, slope));
    const stem = top + 0.5;
    const flag = (x - left) * Math.hypot(1, slope);
    const at = random() * (stem + flag);
    if (at < stem) return [x, -0.5 + at];
    const along = (at - stem) / Math.hypot(1, slope);
    return [x - along, top - along * slope];
  };
  // Retângulo de cantos redondos, percorrido por igual.
  const zero = (center: number, inset: number): [number, number] => {
    const radius = 0.4 - inset;
    const flatX = 0.05;
    const flatY = 0.1;
    const arc = (PI / 2) * radius;
    const at = random() * (flatX + flatY + arc);
    let x = flatX + radius;
    let y = at;
    if (at > flatY + arc) {
      x = at - flatY - arc;
      y = flatY + radius;
    } else if (at > flatY) {
      const angle = (at - flatY) / radius;
      x = flatX + radius * cos(angle);
      y = flatY + radius * sin(angle);
    }
    return [center + (random() < 0.5 ? -x : x), random() < 0.5 ? -y : y];
  };

  return () => {
    const line = floor(random() * LINES);
    const digit = random();
    const [x, y] =
      digit < 0.22
        ? one(line * GAP)
        : zero(digit < 0.61 ? -0.22 : 0.74, line * GAP);
    // A linha de dentro é a chama; as outras recuam em profundidade.
    const heat = line === LINES - 1 ? 0.75 + random() * 0.25 : 0;
    // Encolhe um pouco para sobrar margem na tela do celular.
    return [
      x * 0.9 + jitter(),
      y * 0.9 + jitter(),
      0.12 - line * 0.08 + jitter(),
      heat,
    ];
  };
}

function doveShape(): () => Point {
  const { pixels } = rasterize(SYMBOL_PARTS.dove);
  const box = bounds(pixels);
  return () => {
    const [artX, artY] = toArt(pick(pixels));
    const x = (artX - box.x) * box.scale;
    const y = (artY - box.y) * box.scale;
    // Asas curvadas para dar volume, com uma aura solta em volta.
    const aura = random() < 0.16 ? 0.13 : 0.012;
    return [
      x + between(-aura, aura),
      y + between(-aura, aura),
      0.35 * sin(x * 2.2) + between(-0.07, 0.07),
      0.55 + 0.45 * random(),
    ];
  };
}

function cityShape(): () => Point {
  const raster = rasterize(SYMBOL_PARTS.map);
  const inside = interior(raster);
  const box = bounds(raster.pixels);
  return () => {
    const onWall = random() < 0.6;
    const [artX, artY] = toArt(pick(onWall ? raster.pixels : inside));
    let x = (artX - box.x) * box.scale;
    let y = (artY - box.y) * box.scale;
    if (onWall) {
      // Muralha de luz: mais densa na base.
      const height = random() ** 2 * 0.2;
      return [x, y, height, height < 0.03 ? 0.15 : 0];
    }
    // Ruas: malha quadriculada com pontos acesos.
    const grid = 0.085;
    if (random() < 0.5) x = Math.round(x / grid) * grid;
    else y = Math.round(y / grid) * grid;
    return [x, y, 0, random() < 0.22 ? 1 : 0.05];
  };
}

function bookShape(): () => Point {
  const pageHeight = (x: number) =>
    0.3 * sin(PI * abs(x) ** 0.55) * (1 - 0.35 * abs(x)) - 0.05;
  return () => {
    const kind = random();
    const side = random() < 0.5 ? -1 : 1;
    if (kind < 0.2) {
      // Coluna de luz que sai do meio do livro.
      const t = random() ** 1.6;
      const spread = 0.03 + t * 0.4;
      return [
        between(-spread, spread) * sqrt(random()),
        t * 1.5,
        between(-0.55, 0.55) * (1 - t * 0.4),
        1 - t * 0.35,
      ];
    }
    if (kind < 0.74) {
      // Linhas de texto, com espaços entre as palavras.
      const row = floor(random() * 17);
      let x = between(0.1, 0.92);
      while (sin(x * 41 + row * 7.3) + sin(x * 23 + row * 3.1) > 1.05)
        x = between(0.1, 0.92);
      return [side * x * 1.25, pageHeight(x), -0.72 + row * 0.09, 0.08];
    }
    // Bordas e espessura das páginas.
    const layer = floor(random() * 6) * 0.022;
    if (random() < 0.6) {
      const x = random();
      const z = random() < 0.5 ? -0.84 : 0.84;
      return [side * x * 1.25, pageHeight(x) - layer, z, 0];
    }
    return [side * 1.25, pageHeight(1) - layer, between(-0.84, 0.84), 0];
  };
}

const onSphere = (lat: number, lon: number, radius = 1): Point => [
  radius * cos(lat) * sin(lon),
  radius * sin(lat),
  radius * cos(lat) * cos(lon),
  0,
];

const RAD = PI / 180;
export const SANTA_MARIA_LON = -53.8 * RAD;
const SANTA_MARIA_LAT = -29.7 * RAD;

function globeShape(): () => Point {
  const bytes = atob(LAND_MASK);
  const isLand = (lat: number, lon: number) => {
    const col = floor(((lon / RAD + 180) / 360) * LAND_COLS) % LAND_COLS;
    const row = Math.min(
      LAND_ROWS - 1,
      floor(((90 - lat / RAD) / 180) * LAND_ROWS)
    );
    const bit = row * LAND_COLS + col;
    return (bytes.charCodeAt(bit >> 3) >> (bit & 7)) & 1;
  };
  const home = onSphere(SANTA_MARIA_LAT, SANTA_MARIA_LON);
  // Arcos de luz que partem de Santa Maria para todos os continentes.
  const arcs = [
    [40, -74],
    [38, -9],
    [-26, 28],
    [59, 18],
    [9, 7],
    [19, -99],
    [28, 77],
    [-34, 151],
    [36, 138],
    [-3, -60],
    [50, 10],
    [-19, 35],
  ].map(([lat, lon]) => onSphere(lat * RAD, lon * RAD));

  return () => {
    const kind = random();
    if (kind < 0.16) {
      const end = pick(arcs);
      const t = random();
      const x = home[0] * (1 - t) + end[0] * t;
      const y = home[1] * (1 - t) + end[1] * t;
      const z = home[2] * (1 - t) + end[2] * t;
      const chord = Math.hypot(
        home[0] - end[0],
        home[1] - end[1],
        home[2] - end[2]
      );
      const radius = (1 + chord * 0.2 * sin(PI * t)) / Math.hypot(x, y, z);
      return [x * radius, y * radius, z * radius, 1];
    }
    if (kind < 0.19) {
      const point = onSphere(
        SANTA_MARIA_LAT + between(-0.03, 0.03),
        SANTA_MARIA_LON + between(-0.03, 0.03),
        1 + random() ** 2 * 0.3
      );
      point[3] = 1;
      return point;
    }
    if (kind < 0.27) {
      // Meridianos e paralelos.
      const step = PI / 12;
      return random() < 0.5
        ? onSphere(Math.round(between(-5, 5)) * step, between(-PI, PI))
        : onSphere(
            between(-PI / 2, PI / 2),
            Math.round(between(-12, 12)) * step
          );
    }
    let lat = 0;
    let lon = 0;
    do {
      lat = Math.asin(between(-1, 1));
      lon = between(-PI, PI - 1e-6);
    } while (!isLand(lat, lon));
    return onSphere(lat, lon, 1.005);
  };
}

const fieldShape = (): (() => Point) => () => [
  between(-4.6, 4.6),
  between(-2.6, 2.6),
  between(-4, 2.6),
  random() < 0.14 ? 0.9 : 0,
];

/**
 * Templo Matriz, a partir da foto da fachada. Em templo-linhas.png, vermelho
 * são os arcos e verde são os vitrais.
 */
async function templeShape(): Promise<() => Point> {
  const image = new Image();
  image.src = "/templo-linhas.png";
  await image.decode();
  const canvas = document.createElement("canvas");
  const { width, height } = image;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const ribs: number[] = [];
  const windows: number[] = [];
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 1] > 128) windows.push(i);
    else if (data[i * 4] > 128) ribs.push(i);
  }
  return () => {
    const isWindow = random() < 0.2;
    const i = pick(isWindow ? windows : ribs);
    const u = ((i % width) + random()) / width;
    const v = (floor(i / width) + random()) / height;
    return [
      (u - 0.5) * 2 * (width / height),
      (0.5 - v) * 2,
      // A esquina do prédio fica à frente; as laterais recuam.
      0.35 - abs(u - 0.6) * 1.1,
      isWindow ? 0.6 + random() * 0.4 : 0,
    ];
  };
}

const BUILDERS: Record<ShapeName, () => (() => Point) | Promise<() => Point>> =
  {
    symbol: symbolShape,
    hundred: hundredShape,
    book: bookShape,
    globe: globeShape,
    dove: doveShape,
    city: cityShape,
    temple: templeShape,
    field: fieldShape,
  };

export async function buildShape(
  name: ShapeName,
  count: number
): Promise<Float32Array> {
  const sample = await BUILDERS[name]();
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) out.set(sample(), i * 4);
  return out;
}
