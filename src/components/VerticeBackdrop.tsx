import type { ReactNode } from "react";

interface VerticeBackdropProps {
  children: ReactNode;
  className?: string;
}

export function VerticeBackdrop({ children, className = "" }: VerticeBackdropProps) {
  return (
    <div
      className={`vertice-bg relative min-h-dvh w-full overflow-x-hidden flex flex-col items-center justify-center px-4 py-8 safe-top safe-bottom ${className}`}
    >
      {/* Grade decorativa */}
      <div
        aria-hidden="true"
        className="vertice-grid pointer-events-none fixed inset-0 z-0"
      />

      {/* Luzes ambientes flutuantes */}
      <div
        aria-hidden="true"
        className="animate-flutuar pointer-events-none fixed -top-44 -left-28 z-0 h-[380px] w-[380px] rounded-full bg-[#087a4a] opacity-[0.26] blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="animate-flutuar-delay pointer-events-none fixed -bottom-52 -right-24 z-0 h-[380px] w-[380px] rounded-full bg-[#b18a43] opacity-[0.24] blur-[100px]"
      />

      <div className="relative z-10 w-full flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  );
}
