import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import App from './App';

describe('QR Code Generator App', () => {
  const originalToDataURL = Object.getOwnPropertyDescriptor(
    HTMLCanvasElement.prototype,
    'toDataURL'
  );
  const originalToBlob = Object.getOwnPropertyDescriptor(
    HTMLCanvasElement.prototype,
    'toBlob'
  );
  const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'createObjectURL'
  );
  const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'revokeObjectURL'
  );
  const originalCanShare = Object.getOwnPropertyDescriptor(
    navigator,
    'canShare'
  );
  const originalShare = Object.getOwnPropertyDescriptor(navigator, 'share');
  const originalClipboard = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard'
  );

  const restoreProp = (target, key, descriptor) => {
    if (descriptor) {
      Object.defineProperty(target, key, descriptor);
    } else {
      Reflect.deleteProperty(target, key);
    }
  };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    restoreProp(HTMLCanvasElement.prototype, 'toDataURL', originalToDataURL);
    restoreProp(HTMLCanvasElement.prototype, 'toBlob', originalToBlob);
    restoreProp(URL, 'createObjectURL', originalCreateObjectURL);
    restoreProp(URL, 'revokeObjectURL', originalRevokeObjectURL);
    restoreProp(navigator, 'canShare', originalCanShare);
    restoreProp(navigator, 'share', originalShare);
    restoreProp(navigator, 'clipboard', originalClipboard);
  });

  it('renders the header and initial empty state', () => {
    render(<App />);
    expect(screen.getByText('DeQR')).toBeInTheDocument();
    expect(
      screen.getByText('Free. Open-Source. Ad-Free. Privacy-First. No Signups.')
    ).toBeInTheDocument();
    expect(screen.getByText('Enter text to generate QR')).toBeInTheDocument();

    const downloadBtn = screen.getByRole('button', { name: /save qr code/i });
    expect(downloadBtn).toBeDisabled();
    expect(screen.getByRole('button', { name: /save svg/i })).toBeDisabled();
  });

  it('updates char counter and enables export when user types', () => {
    render(<App />);
    const input = screen.getByLabelText(/Data URL or Text/i);

    fireEvent.change(input, { target: { value: 'https://example.com' } });

    expect(screen.getByText('19/2000')).toBeInTheDocument();
    expect(document.querySelector('canvas')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /save qr code/i })
    ).not.toBeDisabled();
    expect(
      screen.getByRole('button', { name: /save svg/i })
    ).not.toBeDisabled();
  });

  it('enforces 2000-character limit and marks counter when reached', () => {
    render(<App />);
    const input = screen.getByLabelText(/Data URL or Text/i);

    fireEvent.change(input, { target: { value: 'a'.repeat(2100) } });

    expect(input.value).toHaveLength(2000);
    const counter = screen.getByText('2000/2000');
    expect(counter).toHaveClass('limit-reached');
  });

  it('shows advanced options with aria-expanded, warns on low contrast, and resets colors', () => {
    render(<App />);
    const toggle = screen.getByRole('button', { name: /advanced options/i });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Custom Colors')).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Custom Colors')).toBeInTheDocument();

    const fgInput = screen.getByLabelText(/foreground/i);
    const bgInput = screen.getByLabelText(/background/i);
    const resetBtn = screen.getByRole('button', { name: /reset colors/i });
    expect(resetBtn).toBeDisabled();

    fireEvent.change(fgInput, { target: { value: '#cccccc' } });
    fireEvent.change(bgInput, { target: { value: '#dddddd' } });

    expect(screen.getByText(/low contrast/i)).toBeInTheDocument();
    expect(resetBtn).not.toBeDisabled();

    fireEvent.click(resetBtn);
    expect(fgInput).toHaveValue('#000000');
    expect(bgInput).toHaveValue('#ffffff');
    expect(screen.queryByText(/low contrast/i)).not.toBeInTheDocument();
    expect(resetBtn).toBeDisabled();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Custom Colors')).not.toBeInTheDocument();
  });

  it('downloads PNG when Save QR Code is clicked', () => {
    const toDataURL = vi.fn(() => 'data:image/png;base64,fake');
    Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
      configurable: true,
      value: toDataURL,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<App />);
    fireEvent.change(screen.getByLabelText(/Data URL or Text/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save qr code/i }));

    expect(toDataURL).toHaveBeenCalledWith('image/png');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    const anchor = clickSpy.mock.instances[0];
    expect(anchor.getAttribute('href')).toBe('data:image/png;base64,fake');
    expect(anchor.getAttribute('download')).toMatch(/^qrcode-\d+\.png$/);
  });

  it('downloads SVG and revokes object URL when Save SVG is clicked', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-svg-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<App />);
    fireEvent.change(screen.getByLabelText(/Data URL or Text/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save svg/i }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(createObjectURL.mock.calls[0][0].type).toBe(
      'image/svg+xml;charset=utf-8'
    );
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy.mock.instances[0].getAttribute('download')).toMatch(
      /^qrcode-\d+\.svg$/
    );
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-svg-url');
  });

  it('does not fall back to download on Web Share AbortError', async () => {
    const abortError = new DOMException('Cancelled', 'AbortError');
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: vi.fn(() => true),
    });
    const shareSpy = vi.fn().mockRejectedValue(abortError);
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: shareSpy,
    });
    const toBlob = vi.fn((cb) => cb(new Blob(['png'], { type: 'image/png' })));
    const toDataURL = vi.fn(() => 'data:image/png;base64,fake');
    Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
      configurable: true,
      value: toBlob,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
      configurable: true,
      value: toDataURL,
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText(/Data URL or Text/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /share qr code/i }));

    await waitFor(() => expect(shareSpy).toHaveBeenCalledTimes(1));
    expect(toDataURL).not.toHaveBeenCalled();
  });

  it('falls back to PNG download on unexpected Web Share error', async () => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: vi.fn(() => true),
    });
    const shareSpy = vi.fn().mockRejectedValue(new Error('Share failed'));
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: shareSpy,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
      configurable: true,
      value: vi.fn((cb) => cb(new Blob(['png'], { type: 'image/png' }))),
    });
    const toDataURL = vi.fn(() => 'data:image/png;base64,fallback');
    Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
      configurable: true,
      value: toDataURL,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<App />);
    fireEvent.change(screen.getByLabelText(/Data URL or Text/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /share qr code/i }));

    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));
    expect(toDataURL).toHaveBeenCalledWith('image/png');
  });

  it('copies PNG to clipboard and shows confirmation feedback', async () => {
    const writeSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write: writeSpy },
    });
    class MockClipboardItem {
      constructor(items) {
        this.items = items;
      }
    }
    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
      configurable: true,
      value: vi.fn((cb) => cb(new Blob(['png'], { type: 'image/png' }))),
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText(/Data URL or Text/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /copy png/i }));

    await waitFor(() => expect(writeSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/copied!/i)).toBeInTheDocument();
  });

  it('catches QR capacity overflow in ErrorBoundary and recovers on valid input', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      render(<App />);
      const input = screen.getByLabelText(/Data URL or Text/i);

      // 1000 four-byte emojis = 2000 UTF-16 chars / 4000 UTF-8 bytes (> 2953 byte QR max)
      fireEvent.change(input, { target: { value: '😀'.repeat(1000) } });
      expect(
        screen.getByText(/data too large or complex for a qr code/i)
      ).toBeInTheDocument();

      fireEvent.change(input, { target: { value: 'https://example.com' } });
      expect(
        screen.queryByText(/data too large or complex for a qr code/i)
      ).not.toBeInTheDocument();
      expect(document.querySelector('canvas')).toBeInTheDocument();
    } finally {
      consoleSpy.mockRestore();
    }
  });
});
