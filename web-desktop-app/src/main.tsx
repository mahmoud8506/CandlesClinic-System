import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { App } from "./App";
import { isNativeShell } from "./components/Icon";
import { StoreProvider } from "./store";
import "./styles.css";

/* The phone app marks itself so the polish layer reaches the APK only; the web and the exe keep their look. */
if (isNativeShell()) document.documentElement.classList.add("native");

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StoreProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </StoreProvider>
  </React.StrictMode>,
);
