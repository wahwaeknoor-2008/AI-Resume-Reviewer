# Resumind frontend

React 19 + Vite. No UI or chart libraries: charts are plain SVG and animation is CSS.

```bash
npm install
npm run dev      # proxies /api to http://127.0.0.1:8000
npm run build
```

Colours live in `src/styles/tokens.css` as light and dark variable sets. Change the brand colour by
editing `--accent` in both themes.
