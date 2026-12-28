import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useState } from 'react';
import { buildWhatsAppUrl, formatUsd } from '../lib/pricing';
import { BrandLogo } from './BrandLogo';

interface WhatsAppSheetProps {
  open: boolean;
  onClose: () => void;
  message: string;
  totalUsd: number;
  distanceKm: number;
}

export function WhatsAppSheet({
  open,
  onClose,
  message,
  totalUsd,
  distanceKm,
}: WhatsAppSheetProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const waUrl = buildWhatsAppUrl(message);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-[#111111]/55 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-[#D8DCE0] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-[#D8DCE0] rounded-full mx-auto mt-3" aria-hidden="true" />

        <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-3 border-b border-[#E2E6EA]">
          <div className="flex items-center gap-3">
            <BrandLogo variant="crest" className="w-8 h-10 shrink-0" />
            <div>
              <h2 id="wa-sheet-title" className="text-base font-bold text-[#111111]">
                Listo para enviar al grupo
              </h2>
              <p className="text-xs text-[#5A5E62] mt-0.5 tabular-nums">
                {distanceKm.toFixed(1)} km · Total aproximado{' '}
                <span className="font-mono font-semibold text-[#111111]">{formatUsd(totalUsd)} USD</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#5A5E62] hover:bg-slate-100 hover:text-[#111111] transition-colors cursor-pointer"
            aria-label="Cerrar vista previa"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto space-y-3">
          <p className="text-xs text-[#5A5E62] leading-relaxed">
            Abre WhatsApp para seleccionar el grupo de mensajeros, o copia el mensaje y pégalo directamente en el chat.
          </p>
          <pre className="rounded-xl border border-[#E2E6EA] bg-[#F8F9FA] p-4 text-xs leading-relaxed text-[#111111] whitespace-pre-wrap font-sans select-all">
            {message}
          </pre>
        </div>

        <div className="px-5 py-4 border-t border-[#E2E6EA] bg-[#F8F9FA] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              copied
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#A6ACB2] bg-white text-[#111111] hover:bg-slate-100'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Mensaje copiado' : 'Copiar mensaje'}</span>
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white px-4 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Abrir WhatsApp</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
