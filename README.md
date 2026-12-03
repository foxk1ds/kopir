# QolBelgisi — сурдопереводчик казахского жестового языка (КЖЯ)

PWA, который переводит жест с камеры телефона в слово на казахском и русском.
Работает **офлайн, on-device** (MediaPipe Hands + TensorFlow.js).

## Гипотеза

Классификатор на нормализованных 21 keypoint MediaPipe Hands (10 жестов × 40 повторов)
достигает accuracy ≥ 90% и macro-F1 ≥ 0.85 на отложенной выборке (20%), при FPS ≥ 15
на среднем Android-телефоне (4 GB RAM).

## Конвейер

```
Камера → MediaPipe Hands (21 точка) → нормализация → буфер 30 кадров
      → TFJS-модель → сглаживание (окно 5 + порог 0.7) → UI
```

## Структура

- `src/` — фронтенд (React + TypeScript + Vite)
  - `lib/` — чистые функции (нормализация, сглаживание, метрики)
  - `ml/` — MediaPipe-обёртка, TFJS-классификатор, буфер
  - `db/` — IndexedDB (датасет)
  - `hooks/`, `components/` — React-хуки и компоненты
- `colab/train.py` — обучение 3 архитектур + конвертация в TFJS
- `tests/` — юнит-тесты (нормализация, сглаживание)
- `scripts/setup-assets.mjs` — подготовка WASM/модели/иконок

## Запуск

```bash
npm install          # зависимости
npm run setup:assets # скопировать WASM MediaPipe + скачать hand_landmarker.task + иконки
npm run dev          # dev-сервер
npm run test         # юнит-тесты
npm run build        # продакшн-сборка (PWA)
```

Модель классификатора (после обучения в Colab) положи в
`public/models/best/` (`model.json` + `*.bin`).

## Научная часть

Baseline для сравнения (жюри спросит):
1. **Сырые координаты без нормализации** — показываем, что нормализация даёт +X% accuracy.
2. **MobileNet на RGB-кадрах** — показываем, что keypoints дешевле и достаточно точны.

Метрики: accuracy, macro-F1, confusion matrix, latency (p50/p95), размер модели, FPS.
Подробнее — `report/RESULTS_TEMPLATE.md`.
