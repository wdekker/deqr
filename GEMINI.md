# DeQR Context

**DeQR** is a simple, no-nonsense, privacy-first, ad-free, open-source, and login-free web app for generating QR codes. It runs completely inside the browser using React and Vite.

## Architecture

- **Framework**: React 19, built with Vite 8.
- **Styling**: Vanilla CSS (`src/index.css`) emphasizing Glassmorphism and a dark mode aesthetic.
- **Core Library**: `qrcode.react` to generate HTML canvases and SVGs dynamically as the user types, with lightweight inline SVG icons (`src/Icons.jsx`).
- **Tooling**: Biome (`biome.json`) for linting and formatting via `yarn lint` and `yarn format`.
- **Testing**: `Vitest`, `@testing-library/react`, and `happy-dom`.
- **Analytics**: GoatCounter via `deqr.dekker.dev` initialized from `public/goatcounter-init.js` and `index.html`, with custom debounced events (`generate-qr`, `download-qr`, `download-svg`, `copy-qr`, `share-qr`) in `App.jsx`.

## Key Features

- Hard input limit of 2000 characters with UTF-8 byte-based QR error correction selection (`src/qrUtils.js`).
- High-resolution (512px) `.png` and `.svg` export with 4-module quiet zone (`marginSize={4}`), plus clipboard PNG copy and Web Share API with download fallback.
- Fully local execution with system font stack (no external font requests).
- Dynamic color styling (advanced options toggle) with reset button and low-contrast / inverted color warnings.

## Development Rules

- **Pre-commit Checks**: Always verify code changes locally by running `yarn lint` and `yarn test` before committing and pushing to the remote repository to ensure the CI/CD pipeline remains green.

## Security & Privacy

- **Content Security Policy (CSP)**: Strict `<meta>` CSP (no `'unsafe-inline'` in `script-src`, plus `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`) implemented to block unauthorized scripts and outgoing network requests.
- **CI Security Audits**: Pipeline runs `yarn install --immutable` and `yarn npm audit --environment production` to automatically block deployments if a CVE vulnerability is detected in dependencies.
