"use client";

import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";
import { BRAND } from "@/config/brand";

export function InstallHint() {
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem("vertice_ios_hint_dismissed");
    if (dismissed) return;

    const ua = navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isIos && !isStandalone) {
      setShowIosHint(true);
    }
  }, []);

  if (!showIosHint) return null;

  return (
    <div className="mt-6 w-full max-w-[760px] rounded-2xl border border-[#b18a43]/30 bg-[#0f1813]/75 px-4 py-3 text-left backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-[#087a4a]/20 p-1.5 text-[#d3b77f]">
            <Share className="h-4 w-4" />
          </div>
          <p className="text-xs leading-relaxed text-[#a9b3aa]">
            <strong className="text-[#f4f5ef]">Instale o {BRAND.name} no seu iPhone:</strong>{" "}
            toque no ícone <span className="text-[#d3b77f]">Compartilhar</span> do Safari e
            selecione <span className="text-[#f4f5ef]">Adicionar à Tela de Início</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem("vertice_ios_hint_dismissed", "1");
            setShowIosHint(false);
          }}
          aria-label="Fechar aviso de instalação"
          className="text-[#829084] transition hover:text-[#f4f5ef]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
