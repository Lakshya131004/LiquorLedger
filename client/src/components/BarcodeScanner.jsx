import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import toast from 'react-hot-toast';

export default function BarcodeScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'barcode-reader',
      { fps: 10, qrbox: { width: 250, height: 100 }, rememberLastUsedCamera: true },
      false
    );

    scanner.render(
      (decodedText) => {
        onScan(decodedText);
        scanner.clear().catch(() => {});
        toast.success(`Scanned: ${decodedText}`);
      },
      (error) => {
        // ignore scan errors (normal during scanning)
      }
    );

    scannerRef.current = scanner;
    setStarted(true);

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-amber-400 flex items-center gap-2">
            <span>📷</span> Barcode Scanner
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-400 transition-colors p-1 rounded"
          >
            ✕
          </button>
        </div>

        <div id="barcode-reader" className="rounded-xl overflow-hidden" />

        <p className="text-xs text-gray-500 text-center mt-3">
          Point your camera at the barcode on the bottle
        </p>
        <button onClick={onClose} className="btn-secondary w-full mt-4 text-sm">
          Cancel Scanning
        </button>
      </div>
    </div>
  );
}
