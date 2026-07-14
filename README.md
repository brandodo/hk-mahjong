# HK Mahjong 🀄

A Hong Kong–style Mahjong game for mobile and web, built with React Native (Expo) and TypeScript — playable solo against AI or online with friends in real time.

## Why I built this

Recently started playing mahjong and I wanted to get better at it. So I combined my software development skills with my enjoyment of the game!

## Features

- **Full HK rules engine** — complete rounds with dealing, wall management, win detection, faan scoring, and payment settlement (including edge cases like robbing the kong)
- **Three AI difficulty levels** — from beginner-friendly to a hard AI driven by shanten (tiles-from-winning) calculation
- **Online multiplayer** — room-based games over WebSockets, with server-authoritative state and per-player filtering so clients only ever see what they're allowed to
- **Interactive tutorial, results, and settings screens**
- **Tested** — Jest suites cover the engine, AI, server, and state store

## Tech stack

| Layer | Tech |
|---|---|
| App | Expo (React Native + web), expo-router, TypeScript |
| State | Zustand |
| Animation | react-native-reanimated |
| Multiplayer server | Node.js, `ws`, Firebase Admin (auth), deployed on Fly.io |
| Testing | Jest + ts-jest |

## Setup

Requires Node.js 20+.

### Run the app

```bash
npm install
npm start          # Expo dev server — press w for web, a for Android, i for iOS
```

### Run the multiplayer server (optional — only needed for online play)

```bash
cd server
npm install
npm run dev        # tsx watch mode on src/index.ts
```

The server can be deployed with the included `Dockerfile` / `fly.toml`.

### Run tests

```bash
npx jest           # app: engine, AI, and store suites
cd server && npm test
```

## Project structure

```
app/            Screens (expo-router): game, multiplayer, tutorial, settings, results
src/engine/     Rules engine: tiles, wall, dealing, win detection, scoring, payments
src/ai/         Easy/medium/hard AI + shanten calculator
src/store/      Zustand game state
src/protocol.ts Shared client↔server message types
server/src/     WebSocket server: rooms, auth, message handling, state filtering
__tests__/      Jest suites (engine, ai, server, store)
```
