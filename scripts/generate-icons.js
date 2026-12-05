const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function blendPixel(buf, idx, r, g, b, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  if (a <= 0) return;
  const inv = 1 - a;
  const existingA = buf[idx + 3] / 255;
  const outA = a + existingA * inv;
  if (outA <= 0) return;
  buf[idx] = Math.round((r * a + buf[idx] * existingA * inv) / outA);
  buf[idx + 1] = Math.round((g * a + buf[idx + 1] * existingA * inv) / outA);
  buf[idx + 2] = Math.round((b * a + buf[idx + 2] * existingA * inv) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

// Signed distance to rounded rectangle centered at (0,0) with half-size (bx, by) and radius r
function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

// Implicit heart curve: (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0 (with y pointing up)
function isInsideHeart(nx, ny) {
  const x = nx;
  const y = ny;
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

function drawIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const radius = size * 0.22;
  const boxHalf = size * 0.46;
  const samples = 4; // 4x4 supersampling for crisp edges

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bgCov = 0;
      let borderCov = 0;
      let heartCov = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples - half;
          const py = y + (sy + 0.5) / samples - half;

          const d = sdRoundedBox(px, py, boxHalf, boxHalf, radius);
          if (d <= 0) {
            bgCov += 1;
            if (d >= -Math.max(1, size * 0.045)) {
              borderCov += 1;
            }
          }

          // Map pixel to heart coordinates (centered slightly lower for optical balance)
          const hx = px / (size * 0.26);
          const hy = -(py - size * 0.03) / (size * 0.25);
          if (isInsideHeart(hx, hy)) {
            heartCov += 1;
          }
        }
      }

      const total = samples * samples;
      bgCov /= total;
      borderCov /= total;
      heartCov /= total;

      const idx = (y * size + x) * 4;
      // Dark CHZZK background #141517
      blendPixel(rgba, idx, 20, 21, 23, bgCov);
      // Subtle neon border #00FFA3 at low opacity
      blendPixel(rgba, idx, 0, 255, 163, borderCov * 0.35);
      // Bright CHZZK neon green heart #00FFA3
      blendPixel(rgba, idx, 0, 255, 163, heartCov);
    }
  }

  return encodePng(size, size, rgba);
}

function main() {
  const iconsDir = path.join(__dirname, '..', 'icons');
  fs.mkdirSync(iconsDir, { recursive: true });
  for (const size of [16, 48, 128]) {
    const outPath = path.join(iconsDir, `icon${size}.png`);
    const png = drawIcon(size);
    fs.writeFileSync(outPath, png);
    console.log(`Generated ${outPath} (${png.length} bytes)`);
  }
}

main();
