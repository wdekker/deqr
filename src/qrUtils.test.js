import { describe, it, expect } from 'vitest';
import {
  getUtf8ByteLength,
  getQRLevel,
  getContrastRatio,
  getColorWarning,
} from './qrUtils';

describe('qrUtils', () => {
  describe('getUtf8ByteLength', () => {
    it('counts ASCII characters as 1 byte each', () => {
      expect(getUtf8ByteLength('hello')).toBe(5);
    });

    it('counts multi-byte UTF-8 characters accurately', () => {
      expect(getUtf8ByteLength('😀')).toBe(4);
      expect(getUtf8ByteLength('你好')).toBe(6);
      expect(getUtf8ByteLength('café')).toBe(5);
    });
  });

  describe('getQRLevel', () => {
    it('selects H, Q, M, and L based on UTF-8 byte length', () => {
      expect(getQRLevel('a'.repeat(500))).toBe('H');
      expect(getQRLevel('a'.repeat(501))).toBe('Q');
      expect(getQRLevel('a'.repeat(1000))).toBe('Q');
      expect(getQRLevel('a'.repeat(1001))).toBe('M');
      expect(getQRLevel('a'.repeat(1600))).toBe('M');
      expect(getQRLevel('a'.repeat(1601))).toBe('L');
    });

    it('uses UTF-8 bytes rather than UTF-16 code units for multi-byte input', () => {
      // 200 emojis = 400 UTF-16 code units (would have been H), but 800 UTF-8 bytes (Q)
      const emojis = '😀'.repeat(200);
      expect(emojis.length).toBe(400);
      expect(getUtf8ByteLength(emojis)).toBe(800);
      expect(getQRLevel(emojis)).toBe('Q');
    });
  });

  describe('getContrastRatio', () => {
    it('returns ~21 for black on white and 1 for identical colors', () => {
      expect(getContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
      expect(getContrastRatio('#123456', '#123456')).toBeCloseTo(1, 5);
    });
  });

  describe('getColorWarning', () => {
    it('returns null for high-contrast dark foreground on light background', () => {
      expect(getColorWarning('#000000', '#ffffff')).toBeNull();
      expect(getColorWarning('#1e293b', '#f8fafc')).toBeNull();
    });

    it('warns on low contrast colors', () => {
      expect(getColorWarning('#777777', '#888888')).toMatch(/low contrast/i);
    });

    it('warns on inverted light foreground on dark background', () => {
      expect(getColorWarning('#ffffff', '#000000')).toMatch(
        /light foreground/i
      );
    });
  });
});
