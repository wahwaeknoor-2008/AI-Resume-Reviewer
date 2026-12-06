# Resumind frontend

The review studio uses React and Vite. Start the complete packaged app with the instructions in the root README. During development, run the API on port 8000 and start Vite from this folder.

```bash
npm ci
npm run dev
```

Run `npm run lint` and `npm run build` to check the frontend and generate the bundle served by FastAPI. Theme variables and shared controls are in src/styles/base.css. The document illustration and report interactions use CSS transforms and respect reduced-motion preferences.
