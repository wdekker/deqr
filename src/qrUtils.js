export const MAX_CHARS = 2000;
export const DEFAULT_FG_COLOR = '#000000';
export const DEFAULT_BG_COLOR = '#ffffff';

const HEX_COLOR_RE = /^#([0-9a-f]{6})$/i;
const textEncoder = new TextEncoder();

export function getUtf8ByteLength(str) {
  return textEncoder.encode(str).length;
}

export function getQRLevel(value) {
  const bytes = getUtf8ByteLength(value);
  if (bytes > 1600) return 'L';
  if (bytes > 1000) return 'M';
  if (bytes > 500) return 'Q';
  return 'H';
}

function linearizeChannel(channel) {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function hexToRelativeLuminance(hex) {
  const match = HEX_COLOR_RE.exec(hex);
  if (!match) return 0;

  const digits = match[1];
  const r = parseInt(digits.slice(0, 2), 16);
  const g = parseInt(digits.slice(2, 4), 16);
  const b = parseInt(digits.slice(4, 6), 16);

  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function getContrastRatio(hex1, hex2) {
  const l1 = hexToRelativeLuminance(hex1);
  const l2 = hexToRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getColorWarning(fgColor, bgColor) {
  if (getContrastRatio(fgColor, bgColor) < 4.5) {
    return 'Low contrast between foreground and background may make this QR code hard to scan.';
  }
  if (hexToRelativeLuminance(fgColor) > hexToRelativeLuminance(bgColor)) {
    return 'Light foreground on a dark background may fail on some QR scanners.';
  }
  return null;
}
