import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Sample, Session } from "../types/gestures";

// Схема IndexedDB. Два хранилища:
//  - sessions: сессия записи (один жест, несколько повторов)
//  - samples:  отдельные записи (30 кадров × 63 числа)
export interface QolDB extends DBSchema {
  sessions: {
    key: number;
    value: Session;
    indexes: { "by-gesture": string };
  };
  samples: {
    key: number;
    value: Sample;
    indexes: { "by-session": number; "by-gesture": string };
  };
}

const DB_NAME = "qolbelgisi";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<QolDB>> | null = null;

/** Ленивое открытие БД (синглтон). */
export function getDB(): Promise<IDBPDatabase<QolDB>> {
  if (!dbPromise) {
    dbPromise = openDB<QolDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const sessions = db.createObjectStore("sessions", {
          keyPath: "id",
          autoIncrement: true,
        });
        sessions.createIndex("by-gesture", "gesture");

        const samples = db.createObjectStore("samples", {
          keyPath: "id",
          autoIncrement: true,
        });
        samples.createIndex("by-session", "sessionId");
        samples.createIndex("by-gesture", "gesture");
      },
    });
  }
  return dbPromise;
}
