# BlockSave

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?logo=googlechrome&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

A minimalist Chrome extension (Manifest V3) for saving, organizing, and quickly accessing links and notes right from the browser **Side Panel** and **Omnibox**.

---

## Features

- **Side Panel Interface** — Built for Chrome's native `sidePanel` API so your saved links and notes stay accessible while you browse.
- **Omnibox Quick Search** — Type `bs` followed by a space in the address bar to search and jump to saved items instantly.
- **Folders & Color Coding** — Group links into color-coded folders (`CreateFolderModal`, `FolderCard`, `ColorPicker`).
- **Quick Notes** — Capture and edit standalone notes alongside your bookmarks (`NoteCard`, `NoteModal`).
- **Site Branding** — Displays website logos on saved link cards (`WebsiteLogo`, `LinkCard`).
- **Local Storage** — Lightweight browser-side persistence using `chrome.storage` (`services/storage.js`).

---

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Persist saved links, folders, and notes locally |
| `sidePanel` | Render the BlockSave interface in the browser side panel |
| `tabs` | Access the active tab to save links and open selected items |

---

## Project Structure

```text
BlockSave/
├── public/
│   ├── manifest.json           # Chrome Manifest V3 configuration (omnibox keyword: bs)
│   ├── background.js           # Service worker entry point
│   └── omnibox/
│       ├── commandParser.js    # Parses omnibox queries
│       ├── dataService.js      # Loads stored links/notes for omnibox
│       ├── omniboxController.js# Handles Chrome omnibox events
│       └── searchService.js    # Matches saved items
├── services/
│   └── storage.js              # Storage helper module
├── src/
│   ├── components/             # LinkCard, NoteCard, FolderCard, modals, ColorPicker, WebsiteLogo
│   ├── App.jsx                 # Main side panel app
│   └── main.jsx                # React entry point
├── vite.config.js
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- Chrome, Brave, or Edge

### Build the extension

```bash
git clone https://github.com/mickeyUI/BlockSave.git
cd BlockSave
npm install
npm run build
```

### Load in Chrome / Brave / Edge

1. Open `chrome://extensions/` in your browser.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the built `dist/` folder.
5. Click the **BlockSave** icon in the toolbar to open the side panel, or type `bs` in the address bar to search your saved links.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production extension bundle into `dist/` |
| `npm run lint` | Lint source files with `oxlint` |
| `npm run preview` | Preview the production build locally |

---

## License

License not yet specified.
