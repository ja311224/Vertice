"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BRAND } from "@/config/brand";

interface SplashGateProps {
  children: ReactNode;
}

export function SplashGate({ children }: SplashGateProps) {
  const [phase, setPhase] = useState<"visible" | "fading" | "done">("visible");

  useEffect(() => {
    const seen = sessionStorage.getItem("vertice_splash_seen");
    if (seen) {
      setPhase("done");
      return;
    }

    const fadeTimer = setTimeout(() => setPhase("fading"), 1200);
    const doneTimer = setTimeout(() => {
      sessionStorage.setItem("vertice_splash_seen", "1");
      setPhase("done");
    }, 1700);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <>
      {phase !== "done" && (
        <div
          aria-label={`Carregando ${BRAND.name}`}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center vertice-bg transition-opacity duration-500 ${
            phase === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <div className="vertice-grid pointer-events-none absolute inset-0" />
          <div className="relative z-10 flex flex-col items-center text-center px-6 animate-aparecer">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#b18a43]/40 bg-[#0f1813]/70 shadow-[0_0_40px_rgba(8,122,74,0.28)]">
              <span className="font-serif text-3xl font-semibold tracking-wider text-[#d3b77f]">
                V
              </span>
            </div>
            <p className="text-base font-bold tracking-[0.65em] text-[#b9d3b8] pl-[0.65em] drop-shadow-[0_0_25px_rgba(105,190,125,0.35)]">
              {BRAND.name}
            </p>
            <div className="animate-pulse-linha my-5 h-[2px] w-14 bg-gradient-to-r from-[#527d5b] to-[#d2b77b] shadow-[0_0_15px_#527d5b]" />
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#829084]">
              {BRAND.slogan}
            </p>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
