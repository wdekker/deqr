import { useState, useRef, useEffect, Component } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import {
  Download,
  Share2,
  QrCode,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import {
  MAX_CHARS,
  DEFAULT_FG_COLOR,
  DEFAULT_BG_COLOR,
  getQRLevel,
  getColorWarning,
} from './qrUtils';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.resetDependency !== this.props.resetDependency &&
      this.state.hasError
    ) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="empty-state">
          <p className="error-message">
            Data too large or complex for a QR code.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [inputValue, setInputValue] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [fgColor, setFgColor] = useState(DEFAULT_FG_COLOR);
  const [bgColor, setBgColor] = useState(DEFAULT_BG_COLOR);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [canShare] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.canShare) {
      try {
        const testFile = new File([''], 'test.png', { type: 'image/png' });
        return navigator.canShare({ files: [testFile] });
      } catch {
        return false;
      }
    }
    return false;
  });
  const [canCopy] = useState(
    () =>
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard !== 'undefined' &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
  );
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [isIosDevice] = useState(() => {
    if (typeof window === 'undefined' || !window.navigator) return false;
    const isIos = /iphone|ipad|ipod/.test(
      window.navigator.userAgent.toLowerCase()
    );
    const isStandalone =
      'standalone' in window.navigator && window.navigator.standalone;
    return isIos && !isStandalone;
  });

  const canvasRef = useRef(null);
  const svgRef = useRef(null);
  const copyTimerRef = useRef(null);

  const colorWarning = getColorWarning(fgColor, bgColor);
  const hasCustomColors =
    fgColor !== DEFAULT_FG_COLOR || bgColor !== DEFAULT_BG_COLOR;

  // Safely trigger GoatCounter custom events
  const trackEvent = (path, title) => {
    if (window.goatcounter && window.goatcounter.count) {
      window.goatcounter.count({
        path: `deqr.dekker.dev/${path}`,
        title: title,
        event: true,
      });
    }
  };

  // Analytics for generating QR code (debounced to avoid spamming on keystrokes)
  useEffect(() => {
    if (!inputValue) return;
    const timer = setTimeout(() => {
      trackEvent('generate-qr', 'Generated QR Code');
    }, 1500);
    return () => clearTimeout(timer);
  }, [inputValue]);

  // Capture PWA install prompt for Android/Desktop
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Clean up clipboard feedback timer on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else if (isIosDevice) {
      setShowIosPrompt(true);
    }
  };

  const triggerPngDownload = (canvas) => {
    trackEvent('download-qr', 'Downloaded QR Code');
    const link = document.createElement('a');
    link.download = `qrcode-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusMessage('QR code PNG downloaded.');
  };

  const handleDownloadOrShare = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (canShare) {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          triggerPngDownload(canvas);
          return;
        }
        const file = new File([blob], `qrcode-${Date.now()}.png`, {
          type: 'image/png',
        });
        try {
          await navigator.share({
            title: 'DeQR Code',
            files: [file],
          });
          trackEvent('share-qr', 'Shared QR Code');
          setStatusMessage('QR code shared.');
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          triggerPngDownload(canvas);
        }
      }, 'image/png');
    } else {
      triggerPngDownload(canvas);
    }
  };

  const handleCopyImage = () => {
    const canvas = canvasRef.current;
    if (!canvas || !canCopy) return;

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setStatusMessage('Could not copy QR code to clipboard.');
        return;
      }
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        trackEvent('copy-qr', 'Copied QR Code');
        setCopied(true);
        setStatusMessage('QR code copied to clipboard.');
        if (copyTimerRef.current) {
          clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = setTimeout(() => {
          setCopied(false);
        }, 2000);
      } catch {
        setStatusMessage('Could not copy QR code to clipboard.');
      }
    }, 'image/png');
  };

  const handleDownloadSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;

    const clone = svg.cloneNode(true);
    if (!clone.getAttribute('xmlns')) {
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    const svgMarkup = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgMarkup], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);

    trackEvent('download-svg', 'Downloaded QR Code SVG');
    const link = document.createElement('a');
    link.download = `qrcode-${Date.now()}.svg`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage('QR code SVG downloaded.');
  };

  const handleResetColors = () => {
    setFgColor(DEFAULT_FG_COLOR);
    setBgColor(DEFAULT_BG_COLOR);
    setStatusMessage('Colors reset to default.');
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>DeQR</h1>
        <p>Free. Open-Source. Ad-Free. Privacy-First. No Signups.</p>
      </header>

      <main className="glass-card">
        <div className="input-group">
          <label htmlFor="qr-input">Data URL or Text</label>
          <div className="input-with-counter">
            <textarea
              id="qr-input"
              aria-describedby="char-counter"
              value={inputValue}
              onChange={(e) =>
                setInputValue(e.target.value.trimStart().slice(0, MAX_CHARS))
              }
              placeholder="e.g. https://example.com"
              autoComplete="off"
              spellCheck="false"
              maxLength={MAX_CHARS}
              rows={4}
            />
            <div
              id="char-counter"
              className={`char-counter ${inputValue.length >= MAX_CHARS ? 'limit-reached' : ''}`}
            >
              {inputValue.length}/{MAX_CHARS}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="advanced-toggle"
          aria-expanded={showAdvanced}
          aria-controls="advanced-options"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
          Advanced Options
        </button>

        {showAdvanced && (
          <div id="advanced-options" className="advanced-content">
            <fieldset className="color-fieldset">
              <legend>Custom Colors</legend>
              <div className="color-pickers">
                <div className="color-picker">
                  <input
                    id="fg-color"
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                  />
                  <label htmlFor="fg-color">Foreground</label>
                </div>
                <div className="color-picker">
                  <input
                    id="bg-color"
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                  />
                  <label htmlFor="bg-color">Background</label>
                </div>
              </div>
              <button
                type="button"
                className="btn-reset"
                onClick={handleResetColors}
                disabled={!hasCustomColors}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Reset Colors
              </button>
            </fieldset>
          </div>
        )}

        <div className="qr-display-container">
          {inputValue ? (
            <div className="qr-code-wrapper">
              <ErrorBoundary resetDependency={inputValue}>
                <QRCodeCanvas
                  ref={canvasRef}
                  value={inputValue}
                  size={512}
                  fgColor={fgColor}
                  bgColor={bgColor}
                  level={getQRLevel(inputValue)}
                  marginSize={4}
                  role="img"
                  aria-label="Generated QR code"
                  title="Generated QR code"
                  style={{ width: '220px', height: '220px', display: 'block' }}
                />
                <div hidden>
                  <QRCodeSVG
                    ref={svgRef}
                    value={inputValue}
                    size={512}
                    fgColor={fgColor}
                    bgColor={bgColor}
                    level={getQRLevel(inputValue)}
                    marginSize={4}
                  />
                </div>
              </ErrorBoundary>
            </div>
          ) : (
            <div className="empty-state">
              <QrCode size={48} strokeWidth={1} aria-hidden="true" />
              <p>Enter text to generate QR</p>
            </div>
          )}
        </div>

        {colorWarning && (
          <p className="contrast-warning" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{colorWarning}</span>
          </p>
        )}

        <div className="actions-stack">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadOrShare}
            disabled={!inputValue}
          >
            {canShare ? (
              <>
                <Share2 size={20} aria-hidden="true" /> Share QR Code
              </>
            ) : (
              <>
                <Download size={20} aria-hidden="true" /> Save QR Code
              </>
            )}
          </button>

          <div className="secondary-actions">
            {canCopy && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopyImage}
                disabled={!inputValue}
              >
                {copied ? (
                  <>
                    <Check size={16} aria-hidden="true" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy size={16} aria-hidden="true" /> Copy PNG
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDownloadSvg}
              disabled={!inputValue}
            >
              <Download size={16} aria-hidden="true" /> Save SVG
            </button>
          </div>

          {(deferredPrompt || isIosDevice) && (
            <button
              type="button"
              className="btn btn-install"
              onClick={handleInstallClick}
            >
              Install App
            </button>
          )}

          {showIosPrompt && (
            <div className="ios-prompt">
              To install on iOS: Tap the <strong>Share</strong> button at the
              bottom of Safari, then select <strong>Add to Home Screen</strong>.
            </div>
          )}
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {statusMessage}
        </p>
      </main>

      <footer className="footer-links">
        <a
          href="https://github.com/wdekker/deqr"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Source on GitHub
        </a>
        <span className="dot" aria-hidden="true">
          •
        </span>
        <a
          href="https://www.dekker.dev/contact/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Contact
        </a>
      </footer>
    </div>
  );
}

export default App;
