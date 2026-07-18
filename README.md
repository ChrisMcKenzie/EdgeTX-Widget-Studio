# EdgeTX Widget Studio

Design **EdgeTX 2.10+** color-screen widgets in the browser with drag-and-drop modules, simulated telemetry (including common **ELRS** link sensors), and one-click export to an SD-card ZIP.

Hosted as a static site — ideal for **GitHub Pages**.

## Features

- Visual editor: palette, scaled radio canvas, property inspector
- Modules: text, rectangle, line, image placeholder, telemetry value, H/V bars, gauge, timer, ELRS link stats, **Custom Lua**
- Telemetry presets: `1RSS`, `2RSS`, `RQly`, `RSNR`, `RFMD`, `TPWR`, `RSSI`, `RxBt`, `VFAS`, `Curr`, `Alt`, GPS, timers, plus custom sensor names
- Custom Lua prompt: inject create/refresh snippets for special data or features (escape hatch)
- Undo/redo, local draft persistence, JSON import/export
- Generates EdgeTX Lua (`create` / `update` / `refresh`) with `getFieldInfo` + `getValue`
- ZIP download: `WIDGETS/<Folder>/main.lua`, install notes, and project JSON

## Requirements

- Node.js 20+ (22 recommended)
- EdgeTX color LCD radio (2.10+) to run exported widgets

## Develop locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173/EdgeTX-Widget-Studio/`).

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Preview production build |
| `npm test` | Unit + component tests |
| `npm run lint` | Typecheck only |

## GitHub Pages

1. Push this repo to GitHub (suggested name: `EdgeTX-Widget-Studio`).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow manually).

The workflow sets `VITE_BASE_PATH` to `/<repository-name>/` so assets resolve under the project site URL.

For a custom repo name or user/org site root:

```bash
VITE_BASE_PATH=/your-repo/ npm run build
# or root site:
VITE_BASE_PATH=/ npm run build
```

## Install a widget on the radio

1. In the app: **Download ZIP**.
2. Extract and copy `WIDGETS/<Folder>/` to the **root** of the SD card (beside `SCRIPTS`, not inside it).
3. On the radio: Screen Settings → add widget → select the display name.
4. Model → Telemetry → **Discover sensors** so sources match (ELRS names can vary by version).

## Important limitations

- The browser preview is a **simulation**. It does not talk to ELRS or the radio.
- Advanced CRSF parameter protocols (e.g. VTX Admin via `crossfireTelemetryPop`) are not built as visual modules; use a **Custom Lua** module to inject that logic yourself.
- Custom Lua preview is a placeholder only — run exported code on the radio to verify behavior.
- Widget folder ≤ 8 characters; display name ≤ 10 characters (EdgeTX rules).

## Project layout

```
src/
  components/          Header, help & Lua modals
  features/editor/     Canvas, inspector, reducer, persistence, profiles
  features/export/     Lua generator, validation, ZIP export
  modules/             Module registry + telemetry presets
  samples/             Starter projects
```

## License

MIT
