import React, { useEffect, useRef, useState } from "react";
import { X, AlertCircle } from "lucide-react";
import Button from "./ui/Button";

interface BarcodeScannerProps {
  onDetected: (code: string) => void;
  onClose: () => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({
  onDetected,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let intervalId: any = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;

          if ("BarcodeDetector" in window) {
            // @ts-ignore
            const barcodeDetector = new window.BarcodeDetector({
              formats: ["ean_13", "ean_8", "code_128", "qr_code"],
            });

            intervalId = setInterval(async () => {
              if (videoRef.current) {
                try {
                  const barcodes = await barcodeDetector.detect(
                    videoRef.current,
                  );
                  if (barcodes.length > 0) {
                    const code = barcodes[0].rawValue;
                    const audio = new Audio(
                      "https://actions.google.com/sounds/v1/alarms/beep_short.ogg",
                    );
                    audio.play().catch(() => {});
                    onDetected(code);
                  }
                } catch (e) {}
              }
            }, 500);
          } else {
            setError(
              "Navegador sem suporte a leitura nativa. Digite o código.",
            );
          }
        }
      } catch (err) {
        setError("Erro ao acessar câmera. Verifique permissões.");
      }
    };

    startCamera();

    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop());
      if (intervalId) clearInterval(intervalId);
    };
  }, [onDetected]);

  return (
    <div className="fixed inset-0 bg-black z-[70] flex flex-col items-center justify-center">
      <div className="absolute top-4 right-4 z-20">
        <button
          onClick={onClose}
          className="p-2 bg-white/20 rounded-full text-white"
        >
          <X size={24} />
        </button>
      </div>
      {error ? (
        <div className="p-6 bg-card text-card-foreground rounded-lg max-w-xs text-center border border-border">
          <AlertCircle className="mx-auto text-destructive mb-2" size={32} />
          <p className="text-foreground mb-4">{error}</p>
          <Button onClick={onClose}>Fechar</Button>
        </div>
      ) : (
        <div className="relative w-full h-full flex flex-col items-center justify-center bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-64 h-48 border-2 border-emerald-500 rounded-lg relative">
              <div className="absolute top-1/2 w-full h-0.5 bg-red-500/50"></div>
              <p className="absolute -bottom-8 w-full text-center text-white font-medium text-sm drop-shadow-md">
                Aponte para o código
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarcodeScanner;
