# DeQR

A beautiful, mobile-first, zero-backend QR code generator built with Vite, React, and Vanilla CSS.
Features native download capability, deep custom color support, glassmorphism UI, and it runs 100% in the browser.

## Features

- **Frontend Only:** Fully local. No server calls when generating, copying, or downloading.
- **Dynamic Previews:** Generates instantly as you type with a proper QR quiet zone and UTF-8-aware error correction.
- **Flexible Export:** Save high-resolution PNG (512px) or crisp SVG, copy PNG directly to clipboard, or share via the native Web Share API.
- **Customizable:** Foreground and background color control with one-click reset and low-contrast/inverted color warnings.
- **Sleek & Accessible:** Dark-mode glass UI using system fonts (zero external font requests), keyboard focus outlines, and reduced-motion support.

## Security & Privacy Guarantees

- **No Exfiltration**: A strict Content Security Policy (CSP) without `'unsafe-inline'` scripts actively prevents unauthorized outbound network requests and script injection.
- **Supply Chain Security**: Automated `yarn npm audit` checks and immutable lockfile installs in CI/CD block deployments if any production dependency has a known CVE vulnerability.

## Local Development

```bash
# Install dependencies
yarn install

# Start the dev server
yarn dev

# Run Vitest test suite
yarn test
```

## Tech Stack

- Frontend: `React 19` + `Vite`
- Rendering: `qrcode.react`
- Testing: `Vitest` + `React Testing Library`
- Styling: Plain CSS
