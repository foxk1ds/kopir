import { getDB } from "./schema";
import type { Sample, Session, ExportedSample } from "../types/gestures";

/** Создаёт сессию записи и возвращает её id. */
export async function createSession(
  gesture: string,
  label: number,
  targetRepeats: number,
): Promise<number> {
  const db = await getDB();
  const session: Session = {
    gesture,
    label,
    startedAt: Date.now(),
    completedRepeats: 0,
    targetRepeats,
  };
  return (await db.add("sessions", session)) as number;
}

/**
 * Возвращает id сессии для жеста, создавая её при первом обращении.
 * Авто-сбор пишет десятки сэмплов в одну сессию, а не создаёт новую на каждый.
 */
export async function ensureSession(
  gesture: string,
  label: number,
  targetRepeats: number,
): Promise<number> {
  const db = await getDB();
  const existing = await db.getFromIndex("sessions", "by-gesture", gesture);
  if (existing?.id !== undefined) {
    return existing.id;
  }
  return createSession(gesture, label, targetRepeats);
}

/** Добавляет запись (сэмпл) в хранилище. */
export async function addSample(sample: Sample): Promise<number> {
  const db = await getDB();
  return (await db.add("samples", sample)) as number;
}

/** Увеличивает счётчик завершённых повторов у сессии. */
export async function incrementSessionRepeats(sessionId: number): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("sessions", "readwrite");
  const session = await tx.store.get(sessionId);
  if (session) {
    session.completedRepeats += 1;
    await tx.store.put(session);
  }
  await tx.done;
}

/** Число записей для одного жеста (по казахскому названию). */
export async function countSamplesByGesture(gesture: string): Promise<number> {
  const db = await getDB();
  return db.countFromIndex("samples", "by-gesture", gesture);
}

/** Общее число записей. */
export async function countAllSamples(): Promise<number> {
  const db = await getDB();
  return db.count("samples");
}

/** Все записи (для экспорта). */
export async function getAllSamples(): Promise<Sample[]> {
  const db = await getDB();
  return db.getAll("samples");
}

/** Полная очистка датасета. */
export async function clearDataset(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(["samples", "sessions"], "readwrite");
  await tx.objectStore("samples").clear();
  await tx.objectStore("sessions").clear();
  await tx.done;
}

/** Преобразует сэмпл в формат экспорта (без служебных полей). */
export function toExportJson(sample: Sample): ExportedSample {
  return {
    gesture: sample.gesture,
    label: sample.label,
    frames: sample.frames,
    meta: sample.meta,
  };
}

/**
 * Экспорт датасета в JSON с прогрессом.
 * Формат: массив [{gesture, label, frames: [[63]×30], meta}, ...].
 * Стримим построение по частям, чтобы прогресс-бар отражал реальную работу.
 */
export async function exportDataset(
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const samples = (await getAllSamples()).filter((s) => s.valid);
  const total = samples.length;

  const parts: string[] = [];
  parts.push("[");
  for (let i = 0; i < total; i++) {
    if (i > 0) {
      parts.push(",");
    }
    parts.push(JSON.stringify(toExportJson(samples[i])));
    if (i % 10 === 0 || i === total - 1) {
      onProgress?.(i + 1, total);
    }
  }
  parts.push("]");

  return new Blob(parts, { type: "application/json" });
}
