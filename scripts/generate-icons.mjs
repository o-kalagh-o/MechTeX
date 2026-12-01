import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ICONS_DIR = path.resolve(process.cwd(), 'src-tauri', 'icons');

/**
 * Computes standard IEEE 802.3 CRC-32 for PNG chunks.
 */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, rgbaPixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Prepend filter byte 0 (None) to each scanline
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgbaPixels.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Signed distance from point (px, py) to segment (ax, ay)-(bx, by).
 */
function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay || 1;
  const h = clamp((pax * bax + pay * bay) / denom, 0, 1);
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  return Math.hypot(dx, dy);
}

/**
 * Signed distance to rounded box centered at origin with half-extents (bx, by) and radius r.
 */
function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

/**
 * Renders the MechTeX Studio Material 3 Expressive icon (indigo squircle + white fx mark).
 */
function renderIconRgba(size) {
  const pixels = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const boxHalf = size * 0.44;
  const cornerRadius = size * 0.22;
  const aa = 1.0 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = x + 0.5 - half;
      const cy = y + 0.5 - half;

      const dBox = sdRoundedBox(cx, cy, boxHalf, boxHalf, cornerRadius);
      const outerAlpha = 1 - smoothstep(-0.75, 0.75, dBox);

      if (outerAlpha <= 0) {
        continue;
      }

      // Normalized coordinates in [-1, 1] inside the icon
      const nx = cx / boxHalf;
      const ny = cy / boxHalf;

      // Rich indigo tonal gradient (#6366f1 top-left -> #312e81 bottom-right)
      const gradT = clamp((nx + ny + 2) / 4, 0, 1);
      let r = 99 * (1 - gradT) + 49 * gradT;
      let g = 102 * (1 - gradT) + 46 * gradT;
      let b = 241 * (1 - gradT) + 129 * gradT;

      // Subtle inner highlight ring
      const innerRim = smoothstep(-2.4, -0.6, dBox) * (1 - smoothstep(-0.6, 0.2, dBox));
      r += innerRim * 35;
      g += innerRim * 38;
      b += innerRim * 14;

      // Stylized "f" integral stem + crossbar + "x" glyph in crisp white
      const stroke = 0.095;
      const dStem = Math.min(
        sdSegment(nx, ny, -0.44, 0.52, -0.14, -0.52),
        Math.min(
          sdSegment(nx, ny, -0.14, -0.52, 0.04, -0.58),
          sdSegment(nx, ny, -0.44, 0.52, -0.6, 0.56),
        ),
      );
      const dCross = sdSegment(nx, ny, -0.48, -0.02, -0.02, -0.02);
      const dX1 = sdSegment(nx, ny, 0.14, 0.08, 0.56, 0.52);
      const dX2 = sdSegment(nx, ny, 0.56, 0.08, 0.14, 0.52);

      const dGlyph = Math.min(dStem, dCross, dX1, dX2) - stroke;
      const glyphAlpha = 1 - smoothstep(-aa * 2.5, aa * 2.5, dGlyph);

      r = r * (1 - glyphAlpha) + 255 * glyphAlpha;
      g = g * (1 - glyphAlpha) + 255 * glyphAlpha;
      b = b * (1 - glyphAlpha) + 255 * glyphAlpha;

      const idx = (y * size + x) * 4;
      pixels[idx] = Math.round(clamp(r, 0, 255));
      pixels[idx + 1] = Math.round(clamp(g, 0, 255));
      pixels[idx + 2] = Math.round(clamp(b, 0, 255));
      pixels[idx + 3] = Math.round(clamp(outerAlpha * 255, 0, 255));
    }
  }

  return pixels;
}

/**
 * Wraps a PNG buffer inside a standard 22-byte Windows ICO header (ICONDIR + ICONDIRENTRY).
 */
function encodeSinglePngIco(pngBuffer, size) {
  const header = Buffer.alloc(22);
  // ICONDIR (6 bytes)
  header.writeUInt16LE(0, 0); // Reserved, must be 0
  header.writeUInt16LE(1, 2); // Image type: 1 = ICO
  header.writeUInt16LE(1, 4); // Image count: 1

  // ICONDIRENTRY (16 bytes)
  const dimByte = size >= 256 ? 0 : size;
  header[6] = dimByte; // Width (0 means 256)
  header[7] = dimByte; // Height (0 means 256)
  header[8] = 0; // Color palette count (0 for >=8bpp)
  header[9] = 0; // Reserved
  header.writeUInt16LE(1, 10); // Color planes
  header.writeUInt16LE(32, 12); // Bits per pixel
  header.writeUInt32LE(pngBuffer.length, 14); // Size of PNG image data
  header.writeUInt32LE(22, 18); // Offset of image data from beginning of file

  return Buffer.concat([header, pngBuffer]);
}

function main() {
  fs.mkdirSync(ICONS_DIR, { recursive: true });

  const targets = [
    { name: '32x32.png', size: 32 },
    { name: '128x128.png', size: 128 },
    { name: '128x128@2x.png', size: 256 },
  ];

  const pngBySize = new Map();

  for (const target of targets) {
    const rgba = renderIconRgba(target.size);
    const png = encodeRgbaPng(target.size, target.size, rgba);
    fs.writeFileSync(path.join(ICONS_DIR, target.name), png);
    pngBySize.set(target.size, png);
  }

  // Embed the 256x256 PNG inside a standard 22-byte ICO header for crisp Windows scaling
  const icoPng = pngBySize.get(256);
  const ico = encodeSinglePngIco(icoPng, 256);
  fs.writeFileSync(path.join(ICONS_DIR, 'icon.ico'), ico);

  console.log(`Generated MechTeX Studio icons in ${ICONS_DIR}`);
}

main();
