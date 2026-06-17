// Pure-Node PNG icon generator for ZayFlow PWA — no external dependencies.
// Draws a teal rounded-square app icon with a white "Z" mark and emits the
// PNG sizes referenced by the web manifest and index.html.
//
//   node scripts/gen-icons.mjs
//
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'public', 'icons')
mkdirSync(outDir, { recursive: true })

// ---- CRC32 (PNG chunk checksum) -------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  // raw scanlines, filter byte 0 per row
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride)
  }
  const idat = deflateSync(raw, { level: 9 })
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---- Drawing ---------------------------------------------------------------
function lerp(a, b, t) {
  return Math.round(a + (b - a) * t)
}

// Teal gradient (top -> bottom): #14b8a6 -> #0f766e
const TOP = [0x14, 0xb8, 0xa6]
const BOT = [0x0f, 0x76, 0x6e]

function drawIcon(size, { rounded }) {
  const buf = Buffer.alloc(size * size * 4)
  const radius = rounded ? size * 0.22 : 0

  const set = (x, y, r, g, b, a) => {
    const i = (y * size + x) * 4
    buf[i] = r
    buf[i + 1] = g
    buf[i + 2] = b
    buf[i + 3] = a
  }

  // Background with optional rounded-corner transparency.
  for (let y = 0; y < size; y++) {
    const t = y / (size - 1)
    const bg = [lerp(TOP[0], BOT[0], t), lerp(TOP[1], BOT[1], t), lerp(TOP[2], BOT[2], t)]
    for (let x = 0; x < size; x++) {
      let alpha = 255
      if (rounded) {
        const cx = x < radius ? radius : x > size - radius ? size - radius : x
        const cy = y < radius ? radius : y > size - radius ? size - radius : y
        const dist = Math.hypot(x - cx, y - cy)
        if (dist > radius) alpha = 0
        else if (dist > radius - 1.5) alpha = Math.round(255 * (radius - dist) / 1.5)
      }
      set(x, y, bg[0], bg[1], bg[2], alpha)
    }
  }

  // White "Z" — maskable icons keep extra padding inside the safe zone.
  const inset = rounded ? 0.3 : 0.34
  const left = size * inset
  const right = size * (1 - inset)
  const top = size * inset
  const bottom = size * (1 - inset)
  const bar = size * 0.085
  const diagH = size * 0.135

  const white = (x, y) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    set(Math.round(x), Math.round(y), 255, 255, 255, 255)
  }
  const fillRect = (x0, y0, x1, y1) => {
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
      for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) white(x, y)
  }

  // top + bottom bars
  fillRect(left, top, right, top + bar)
  fillRect(left, bottom - bar, right, bottom)
  // diagonal (top-right -> bottom-left)
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / (bottom - top)
    const cx = right - t * (right - left)
    fillRect(cx - diagH / 2, y, cx + diagH / 2, y)
  }

  return buf
}

function write(name, size, opts) {
  const png = encodePNG(size, size, drawIcon(size, opts))
  writeFileSync(join(outDir, name), png)
  console.log('  ✓', name, `(${size}x${size}, ${(png.length / 1024).toFixed(1)}kb)`)
}

console.log('Generating ZayFlow PWA icons →', outDir)
write('icon-192.png', 192, { rounded: true })
write('icon-512.png', 512, { rounded: true })
write('maskable-512.png', 512, { rounded: false })
write('apple-touch-icon.png', 180, { rounded: false })
console.log('Done.')
