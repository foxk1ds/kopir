import { useState } from "react";
import { RecognitionView } from "./components/RecognitionView";
import { DatasetCollector } from "./components/DatasetCollector";
import { OfflineBanner } from "./components/OfflineBanner";

type Tab = "recognize" | "collect";

export default function App() {
  const [tab, setTab] = useState<Tab>("recognize");

  return (
    <div className="app">
      <OfflineBanner />
      <header className="app-header">
        <h1 className="app-title">QolBelgisi</h1>
        <span className="app-subtitle">сурдопереводчик КЖЯ</span>
        <nav className="tabs">
          <button
            className={tab === "recognize" ? "tab active" : "tab"}
            onClick={() => setTab("recognize")}
          >
            Распознавание
          </button>
          <button
            className={tab === "collect" ? "tab active" : "tab"}
            onClick={() => setTab("collect")}
          >
            Сбор датасета
          </button>
        </nav>
      </header>
      <main className="app-main">
        {tab === "recognize" ? <RecognitionView /> : <DatasetCollector />}
      </main>
    </div>
  );
}
