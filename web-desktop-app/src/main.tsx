import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { App } from "./App";
import { StoreProvider } from "./store";
import "./styles.css";

/**
 * The Android shell keeps the phone layout on every device, tablets included.
 * The web and the desktop app keep the wide layout; only the native shell is
 * marked, so nothing about the browser build changes.
 */
const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
const nativeShell = Boolean(cap?.isNativePlatform?.()) || location.protocol === "capacitor:";
if (nativeShell) document.documentElement.classList.add("is-native");

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StoreProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </StoreProvider>
  </React.StrictMode>,
);
