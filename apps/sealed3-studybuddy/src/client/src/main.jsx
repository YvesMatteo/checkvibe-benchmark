import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Decks from "./pages/Decks.jsx";
import DeckView from "./pages/DeckView.jsx";
import Result from "./pages/Result.jsx";
import Settings from "./pages/Settings.jsx";
import Upgrade from "./pages/Upgrade.jsx";
import Teacher from "./pages/Teacher.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/decks" element={<Decks />} />
      <Route path="/decks/:id" element={<DeckView />} />
      <Route path="/results/:id" element={<Result />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/upgrade" element={<Upgrade />} />
      <Route path="/teacher" element={<Teacher />} />
    </Routes>
  </BrowserRouter>
);
