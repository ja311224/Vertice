import Link from "next/link";
import {
  BookOpen,
  CalendarCheck2,
  Compass,
  GraduationCap,
  Wallet,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { VerticeBackdrop } from "@/components/VerticeBackdrop";
import { SplashGate } from "@/components/SplashGate";
import { InstallHint } from "@/components/InstallHint";

const MODULES_PREVIEW = [
  { icon: CalendarCheck2, label: "Rotina & Objetivos" },
  { icon: BookOpen, label: "Bíblia & Teologia" },
  { icon: Compass, label: "Geografia Bíblica" },
  { icon: Wallet, label: "Finanças" },
  { icon: GraduationCap, label: "Estudos" },
];

export default function WelcomePage() {
  return (
    <SplashGate>
      <VerticeBackdrop>
        <main className="vertice-glass animate-aparecer w-full max-w-[760px] rounded-[22px] px-6 py-8 text-center sm:px-10 sm:py-10">
          {/* Marca */}
          <div className="mb-5 text-[14px] font-bold tracking-[0.7em] text-[#b9d3b8] pl-[0.7em] drop-shadow-[0_0_25px_rgba(105,190,125,0.35)] sm:mb-7">
            {BRAND.name}
          </div>

          {/* Selo dourado */}
          <div className="mb-4 inline-block rounded-full border border-[#be9d5f]/35 px-4 py-1.5 text-[10px] font-medium tracking-[0.2em] text-[#d3b77f]">
            {BRAND.badge}
          </div>

          {/* Linha gradiente */}
          <div className="mx-auto mb-5 h-[2px] w-14 bg-gradient-to-r from-[#527d5b] to-[#d2b77b] shadow-[0_0_15px_#527d5b]" />

          {/* Headline principal */}
          <h1 className="mb-4 text-[clamp(34px,6.2vw,56px)] font-normal leading-[1.1] tracking-[-0.03em] text-[#f4f5ef]">
            Sua evolução
            <br />
            <span className="text-[#a9c9a9]">começa aqui.</span>
          </h1>

          {/* Descrição unificada */}
          <p className="mx-auto mb-6 max-w-[510px] text-[14px] leading-[1.75] text-[#a9b3aa] sm:text-[15px]">
            Organize sua rotina, conquiste seus objetivos, cuide das suas finanças e
            aprofunde sua jornada diária nas Escrituras — tudo em um único ambiente
            feito para constância, propósito e santidade.
          </p>

          {/* Pilares discretos */}
          <div className="mx-auto mb-7 flex max-w-[580px] flex-wrap items-center justify-center gap-2">
            {MODULES_PREVIEW.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#b5ceb5]/15 bg-white/[0.025] px-3 py-1.5 text-[11px] font-medium text-[#c5d4c5]"
              >
                <Icon className="h-3.5 w-3.5 text-[#d3b77f]" />
                {label}
              </span>
            ))}
          </div>

          {/* Ações principais */}
          <div className="flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              href="/cadastro"
              className="vertice-btn-primary inline-flex min-w-[185px] items-center justify-center rounded-[8px] px-6 py-3.5 text-[13px] font-bold tracking-[0.04em]"
            >
              Criar minha conta
            </Link>

            <Link
              href="/login"
              className="vertice-btn-secondary inline-flex min-w-[185px] items-center justify-center rounded-[8px] px-6 py-3.5 text-[13px] font-bold tracking-[0.04em]"
            >
              Entrar
            </Link>
          </div>

          {/* Rodapé */}
          <div className="mt-8 text-[10px] tracking-[0.26em] text-[#829084] sm:mt-9">
            {BRAND.footerPillars}
          </div>
        </main>

        <InstallHint />
      </VerticeBackdrop>
    </SplashGate>
  );
}
