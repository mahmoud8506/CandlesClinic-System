# Architecture

## The problem

Three artifacts must never drift: an Android APK, a Windows exe and a web app. Any change has to
land once. That rules out a Kotlin/Compose Android app next to a React web app, because the two
would each need their own copy of the slot engine, the pricing rules and the permission matrix.

## The shape

```
shared/rules.json ─┐
shared/seed.json ──┼─→ core/ (TypeScript) ─→ web-desktop-app/ (React 19 + Vite)
shared/schema.sql ─┘                              ├─→ web build  (static, GitHub Pages)
                                                  ├─→ Electron   (Windows exe)
                                                  └─→ Capacitor  (Android APK)
```

- `core/` is a plain TypeScript package with no UI imports. It owns the models, the seed loader,
  the slot engine, pricing, permissions, the role-scoped view mappers and the Turso client with its
  offline queue.
- `web-desktop-app/` is the only UI. The web build, the Electron window and the Android shell all
  load the same bundle; only the shell differs (browser, Chromium window, WebView).
- `android-app/` holds the Capacitor config and the generated Gradle project. No business logic.

## Why not Kotlin + Compose for Android

It cannot share code with React. Keeping it would mean two slot engines and two permission matrices
that must be kept in step by hand — exactly the failure the user called out. Capacitor costs a
larger APK and a few native-feel gaps; it buys a single codebase that genuinely produces all three
artifacts from one commit.

## Offline

`core/db.ts` wraps a libSQL HTTP client. Reads go to Turso when reachable and fall back to the local
cache; writes queue locally and flush on the next successful connection. The cache key is the query
name, so the UI never branches on connectivity.

## Testing

`core/test` runs with `node --test` and covers the slot engine, the permission matrix, the doctor
scoping, the "no money on doctor rows" rule, pricing from the seed and the brand strings.
`shared/conformance/slots.json` is a language-neutral fixture file: any future native module has to
pass the same cases.

## Data safety

`shared/seed.json` is fictional demo data. The web build ships only that seed. A real deployment
points the core at a Turso database through environment variables; no patient data is ever committed.
