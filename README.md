# NapChart

A visual 24-hour sleep and nap planner with an interactive circular clock interface.

## Features

- **Interactive Clock Interface** — Drag to move, resize from edges, click to select
- **Color-coded Sections** — Organize sleep sessions by category (core sleep, naps, etc.)
- **Overlap Detection** — Warns when sessions conflict
- **Resizable Sidebar** — Adjust the panel width to your preference
- **Quick Actions** — Click on the clock ring to add new sessions, delete with Del key or button

## Getting Started

```bash
npm install
npm run dev
```

## Controls

| Action | Method |
|--------|--------|
| Add session | Click on the clock ring |
| Move session | Drag the session block |
| Resize session | Drag the start/end handle |
| Select session | Click on it |
| Delete session | Press `Del` or click the ✕ button |

## Screenshots

![NapChart Screenshot](screenshots/ss1.png)

- React + TypeScript
- Vite
- Tailwind CSS
- Custom canvas-based clock rendering
