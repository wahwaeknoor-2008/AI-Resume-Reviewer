# Resumind frontend

The review studio uses React and Vite. Start the complete packaged app with the instructions in the root README. During development, run the API on port 8000 and start Vite from this folder.

```bash
npm ci
npm run dev
```

Run `npm test`, `npm run lint` and `npm run build` to check the frontend and generate the bundle served by FastAPI. Theme variables and shared controls are in src/styles/base.css. Input and report styles live in the adjacent CSS files. Both the operating system’s reduced-motion preference and the footer switch can disable transitions.

The bundled Newsreader Latin fonts are local instances of the Fontsource variable family with optical size 60 and weight 410. Instrument Sans comes from npm. License notices are in public/licenses. The pencil illustration is a WebP served locally.

The repository includes frontend/dist for the Python launcher. After building, include the new hashed files with `git add -f dist` from this folder.
