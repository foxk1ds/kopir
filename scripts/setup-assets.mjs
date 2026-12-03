// Подготовка ассетов для офлайн-работы:
//   1) копирует WASM-файлы MediaPipe из node_modules в public/wasm,
//   2) скачивает hand_landmarker.task (модель детекции 21 точки),
//   3) генерирует PWA-иконки 192/512 (solid PNG, без внешних зависимостей).
// Запуск: npm run setup:assets

import { mkdir, cp, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const nodeWasm = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const publicWasm = path.join(root, "public", "wasm");
const publicModels = path.join(root, "public", "models");
const publicIcons = path.join(root, "public", "icons");

const HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

async function copyWasm() {
  if (!existsSync(nodeWasm)) {
    console.error(`[setup-assets] Не найден ${nodeWasm}. Сначала выполни npm install.`);
    process.exit(1);
  }
  await ensureDir(publicWasm);
  await cp(nodeWasm, publicWasm, { recursive: true });
  console.log(`[setup-assets] WASM скопированы в ${publicWasm}`);
}

async function downloadHandModel() {
  await ensureDir(publicWasm);
  const dest = path.join(publicWasm, "hand_landmarker.task");
  if (existsSync(dest)) {
    console.log("[setup-assets] hand_landmarker.task уже есть, пропускаю.");
    return;
  }
  console.log(`[setup-assets] Скачиваю hand_landmarker.task…`);
  const res = await fetch(HAND_MODEL_URL);
  if (!res.ok) {
    console.error(`[setup-assets] Ошибка загрузки модели: HTTP ${res.status}`);
    return;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(dest, buf);
  console.log(`[setup-assets] hand_landmarker.task скачан (${(buf.length / 1024 / 1024).toFixed(1)} MB)`);
}

// --- Минимальный PNG-энкодер (без внешних библиотек) ---

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

// Рисует teal-квадрат с белым кругом по центру (стилизованная "ладонь")
function makePng(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(size * stride);
  const cx = size / 2;
  const cy = size / 2;
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0; // filter type None
    for (let x = 0; x < size; x++) {
      const off = y * stride + 1 + x * 4;
      const dx = (x - cx) / size;
      const dy = (y - cy) / size;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.34) {
        raw[off] = 255;
        raw[off + 1] = 255;
        raw[off + 2] = 255;
        raw[off + 3] = 255;
      } else {
        raw[off] = 0x0f; // #0f766e
        raw[off + 1] = 0x76;
        raw[off + 2] = 0x6e;
        raw[off + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  const idat = zlib.deflateSync(raw);

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function generateIcons() {
  await ensureDir(publicIcons);
  for (const size of [192, 512]) {
    const dest = path.join(publicIcons, `icon-${size}.png`);
    if (existsSync(dest)) {
      console.log(`[setup-assets] ${path.basename(dest)} уже есть, пропускаю.`);
      continue;
    }
    await writeFile(dest, makePng(size));
    console.log(`[setup-assets] Сгенерирована ${path.basename(dest)}`);
  }
}

async function main() {
  await copyWasm();
  await downloadHandModel();
  await generateIcons();
  await ensureDir(publicModels);
  console.log("[setup-assets] Готово.");
  console.log("[setup-assets] TFJS-модель положи в public/models/best/ (model.json + *.bin) — см. colab/train.py.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
