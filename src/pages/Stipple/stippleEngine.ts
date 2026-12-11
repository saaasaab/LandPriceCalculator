export type StippleSettings = {
  density: number;
  size: number;
  contrast: number;
  ink: string;
  paper: string;
  invert: boolean;
};

export function hash01(x: number, y: number, salt: number) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1440671399);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
}

export function spacingFromDensity(value: number) {
  const t = Number(value) / 100;
  const sparse = 16;
  const dense = 2.8;
  return sparse * Math.pow(dense / sparse, t);
}

export function radiusFromSize(value: number) {
  const t = Number(value) / 100;
  return 0.4 + t * 7.6;
}

export function gammaFromContrast(value: number) {
  const t = Number(value) / 100;
  return 0.4 + t * 2;
}

export function rangeFill(value: number, min = 0, max = 100) {
  const span = max - min;
  const t = (value - min) / span;
  return `${(t * 100).toFixed(2)}%`;
}

function hexToRgb(hex: string) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  if (!Number.isFinite(n)) {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function channelLuma(rgb: { r: number; g: number; b: number }) {
  return (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
}

export function workingSize(width: number, height: number) {
  const longest = Math.max(width, height);
  if (longest < 1) {
    return { w: 1, h: 1 };
  }
  let scale = 1;
  if (longest > 1100) {
    scale = 1100 / longest;
  } else if (longest < 720) {
    scale = Math.min(2, 720 / longest);
  }
  return {
    w: Math.max(1, Math.round(width * scale)),
    h: Math.max(1, Math.round(height * scale)),
  };
}

export function buildSat(imageData: ImageData) {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;
  const stride = width + 1;
  const table = new Float64Array(stride * (height + 1));
  for (let y = 1; y <= height; y++) {
    let row = 0;
    const yIndex = (y - 1) * width;
    for (let x = 1; x <= width; x++) {
      const i = (yIndex + (x - 1)) * 4;
      const a = data[i + 3] / 255;
      const r = data[i] * a + 255 * (1 - a);
      const gch = data[i + 1] * a + 255 * (1 - a);
      const b = data[i + 2] * a + 255 * (1 - a);
      row += (0.2126 * r + 0.7152 * gch + 0.0722 * b) / 255;
      table[y * stride + x] = table[(y - 1) * stride + x] + row;
    }
  }
  return table;
}

function areaSum(sat: Float64Array, picW: number, x0: number, y0: number, x1: number, y1: number) {
  const stride = picW + 1;
  const topLeft = sat[y0 * stride + x0];
  const topRight = sat[y0 * stride + x1];
  const bottomLeft = sat[y1 * stride + x0];
  const bottomRight = sat[y1 * stride + x1];
  return bottomRight - topRight - bottomLeft + topLeft;
}

function meanLum(sat: Float64Array, picW: number, picH: number, cx: number, cy: number, half: number) {
  let x0 = Math.floor(cx - half);
  let y0 = Math.floor(cy - half);
  let x1 = Math.ceil(cx + half);
  let y1 = Math.ceil(cy + half);
  if (x0 < 0) x0 = 0;
  if (y0 < 0) y0 = 0;
  if (x1 > picW) x1 = picW;
  if (y1 > picH) y1 = picH;
  const area = (x1 - x0) * (y1 - y0);
  if (area <= 0) return 1;
  return areaSum(sat, picW, x0, y0, x1, y1) / area;
}

function toneWeight(lum: number, gamma: number, lighterInk: boolean, invert: boolean) {
  let weight = 1 - lum;
  if (lighterInk) weight = lum;
  if (invert) weight = 1 - weight;
  if (weight < 0) weight = 0;
  if (weight > 1) weight = 1;
  return Math.pow(weight, gamma);
}

export function renderStipple(
  output: HTMLCanvasElement,
  sat: Float64Array,
  picW: number,
  picH: number,
  settings: StippleSettings,
  pictureName: string,
) {
  const spacing = spacingFromDensity(settings.density);
  const radius = radiusFromSize(settings.size);
  const gamma = gammaFromContrast(settings.contrast);
  const lighterInk = channelLuma(hexToRgb(settings.ink)) > channelLuma(hexToRgb(settings.paper));
  const xStep = spacing;
  const yStep = spacing * 0.866025403784;
  const cols = Math.ceil(picW / xStep) + 2;
  const rows = Math.ceil(picH / yStep) + 2;
  const half = Math.max(0.75, spacing * 0.34);

  const ctx = output.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, picW, picH);
  ctx.fillStyle = settings.paper;
  ctx.fillRect(0, 0, picW, picH);
  ctx.fillStyle = settings.ink;
  ctx.beginPath();

  let count = 0;
  for (let iy = -1; iy < rows; iy++) {
    let rowShift = 0;
    if (iy & 1) rowShift = xStep * 0.5;
    for (let ix = -1; ix < cols; ix++) {
      const x = ix * xStep + rowShift + (hash01(ix, iy, 2) - 0.5) * xStep * 0.95;
      const y = iy * yStep + yStep * 0.5 + (hash01(ix, iy, 3) - 0.5) * yStep * 0.95;
      if (x < 0 || y < 0 || x >= picW || y >= picH) continue;
      const weight = toneWeight(meanLum(sat, picW, picH, x, y, half), gamma, lighterInk, settings.invert);
      if (weight < 0.025) continue;
      if (hash01(ix, iy, 1) > weight) continue;
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.closePath();
      count += 1;
    }
  }
  ctx.fill();

  const dots = count.toLocaleString('en-US');
  return `${pictureName} · ${dots} dots · ${spacing.toFixed(1)} px spacing · ${radius.toFixed(1)} px dots`;
}

function drawApple(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  const shade = ctx.createRadialGradient(
    x - radius * 0.38,
    y - radius * 0.42,
    radius * 0.04,
    x + radius * 0.05,
    y + radius * 0.08,
    radius * 1.15,
  );
  shade.addColorStop(0, '#f7f4ee');
  shade.addColorStop(0.18, '#d4cdc0');
  shade.addColorStop(0.42, '#8e887d');
  shade.addColorStop(0.7, '#3e3b36');
  shade.addColorStop(1, '#171614');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#241e18';
  ctx.lineWidth = Math.max(2, radius * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + radius * 0.02, y - radius * 0.92);
  ctx.quadraticCurveTo(x + radius * 0.22, y - radius * 1.12, x + radius * 0.34, y - radius * 1.28);
  ctx.stroke();
}

function drawFruit(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  const shade = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, 4, x, y, radius);
  shade.addColorStop(0, '#f3efe6');
  shade.addColorStop(0.55, '#b7b1a4');
  shade.addColorStop(1, '#5e5a53');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawBottle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, y + s * 0.55);
  ctx.lineTo(x - s * 0.22, y - s * 0.02);
  ctx.quadraticCurveTo(x - s * 0.22, y - s * 0.2, x - s * 0.08, y - s * 0.28);
  ctx.lineTo(x - s * 0.08, y - s * 0.5);
  ctx.lineTo(x + s * 0.08, y - s * 0.5);
  ctx.lineTo(x + s * 0.08, y - s * 0.28);
  ctx.quadraticCurveTo(x + s * 0.22, y - s * 0.2, x + s * 0.22, y - s * 0.02);
  ctx.lineTo(x + s * 0.22, y + s * 0.55);
  ctx.closePath();
  const glass = ctx.createLinearGradient(x - s * 0.28, y, x + s * 0.28, y);
  glass.addColorStop(0, '#141311');
  glass.addColorStop(0.28, '#3a3631');
  glass.addColorStop(0.48, '#8d877c');
  glass.addColorStop(0.62, '#2a2724');
  glass.addColorStop(1, '#0e0d0c');
  ctx.fillStyle = glass;
  ctx.fill();
}

export function drawSample(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const wall = ctx.createLinearGradient(0, 0, w * 0.8, h);
  wall.addColorStop(0, '#e8e2d6');
  wall.addColorStop(1, '#a39e93');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);

  const table = ctx.createLinearGradient(0, h * 0.66, 0, h);
  table.addColorStop(0, '#8a8478');
  table.addColorStop(1, '#5c574f');
  ctx.fillStyle = table;
  ctx.fillRect(0, h * 0.66, w, h * 0.34);

  ctx.save();
  ctx.fillStyle = 'rgba(22, 18, 14, 0.4)';
  ctx.filter = 'blur(10px)';
  ctx.beginPath();
  ctx.ellipse(w * 0.44, h * 0.7, w * 0.2, h * 0.028, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawBottle(ctx, w * 0.76, h * 0.5, h * 0.34);
  drawFruit(ctx, w * 0.2, h * 0.6, h * 0.075);
  drawApple(ctx, w * 0.44, h * 0.5, h * 0.23);
}

export function isImageFile(file: File) {
  if (file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(file.name || '');
}

export function cleanName(name: string) {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return name || 'Picture';
  return name.slice(0, dot);
}

export function stippleFilename(pictureName: string) {
  const slug = pictureName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'stipple'}-stipple.png`;
}

export function isFileDrag(event: DragEvent) {
  const types = event.dataTransfer?.types;
  if (!types) return false;
  return Array.from(types).includes('Files');
}

export async function decodeFile(file: File) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return createImageBitmap(file);
  }
}
