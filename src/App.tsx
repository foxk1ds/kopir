import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { LandingPage } from "./pages/LandingPage";
import { AppPage } from "./pages/AppPage";

/**
 * HashRouter, а не BrowserRouter: приложение живёт на любом поддомене
 * (vite base: "./") и обязано работать офлайн/file:// без серверного fallback.
 */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<AppPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}