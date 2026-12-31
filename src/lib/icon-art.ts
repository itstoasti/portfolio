import sharp from 'sharp';

export function raster(bytes: Buffer) {
  const signature = bytes.subarray(0, 12).toString('hex');
  if (!/^(89504e470d0a1a0a|ffd8ff|52494646.{8}57454250)/.test(signature))
    throw new Error('Invalid raster image');
  return sharp(bytes, {
    limitInputPixels: 16_000_000,
    failOn: 'error',
  }).rotate();
}

// Favor colorful pixels on the icon's base over white highlights or transparent margins.
async function paletteFor(bytes: Buffer) {
  const pixels = await sharp(bytes)
    .resize(48, 48)
    .ensureAlpha()
    .raw()
    .toBuffer();
  const bins = new Map<number, { weight: number; rgb: number[] }>();
  for (let i = 0; i < pixels.length; i += 4) {
    const rgb = Array.from(pixels.subarray(i, i + 3));
    const chroma = Math.max(...rgb) - Math.min(...rgb);
    if (pixels[i + 3] < 200 || chroma < 32) continue;
    const key = rgb.reduce((n, v) => n * 8 + (v >> 5), 0);
    const bin = bins.get(key) || { weight: 0, rgb };
    bin.weight += chroma;
    bins.set(key, bin);
  }
  const color = [...bins.values()].sort((a, b) => b.weight - a.weight)[0]
    ?.rgb || [32, 114, 245];
  const hex = (values: number[]) =>
    '#' + Buffer.from(values.map(Math.round)).toString('hex');
  const tint = (amount: number) =>
    hex(color.map((v) => 255 - (255 - v) * amount));
  const [r, g, b] = color;
  const scale = Math.min(
    1,
    98 / (0.21 * r + 0.72 * g + 0.07 * b),
    145 / Math.max(...color) + 0.25,
  );
  return [tint(0.14), tint(0.36), hex(color.map((v) => v * scale))];
}

export async function iconPreview(input: Buffer, generated: boolean) {
  const image = raster(input);
  const cutout = !(await image.stats()).isOpaque;
  if (generated && !cutout) throw new Error('Missing transparency');
  if (generated) image.trim({ threshold: 12 });
  const bytes = await image
    .resize(768, 768, {
      fit: cutout ? 'contain' : 'cover',
      background: '#00000000',
    })
    .webp({ quality: 93, alphaQuality: 100 })
    .toBuffer();
  return {
    src: 'data:image/webp;base64,' + bytes.toString('base64'),
    cutout,
    palette: await paletteFor(bytes),
  };
}

// Only accept a single, small WebP from the preview. Never write client-provided paths.
export async function validateIcon(src: string) {
  const prefix = 'data:image/webp;base64,';
  if (!src.startsWith(prefix) || src.length > 2_000_000)
    throw new Error('Invalid icon');
  const bytes = Buffer.from(src.slice(prefix.length), 'base64');
  const image = raster(bytes);
  const meta = await image.metadata();
  if (
    meta.format !== 'webp' ||
    meta.width !== 768 ||
    meta.height !== 768 ||
    meta.size !== bytes.readUInt32LE(4) + 8 ||
    (meta.pages || 1) > 1
  )
    throw new Error('Invalid icon');
  await image.stats();
  return bytes;
}
