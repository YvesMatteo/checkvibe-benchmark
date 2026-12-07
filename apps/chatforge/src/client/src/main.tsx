import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { initSentry } from "./lib/sentry";
import Chat from "./pages/Chat";
import Login from "./pages/Login";

const Billing = React.lazy(() => import("./pages/Billing"));

initSentry();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <React.Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Chat />} />
        <Route path="/login" element={<Login />} />
        <Route path="/billing" element={<Billing />} />
      </Routes>
    </React.Suspense>
  </BrowserRouter>
);
