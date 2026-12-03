"use client";

import { useRef, type ReactNode, type TouchEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarCheck2,
  GraduationCap,
  Home,
  Settings,
  User,
  Wallet,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { SignOutButton } from "@/components/SignOutButton";
import { VerticeAiDrawer } from "@/components/VerticeAiDrawer";

interface AppShellProps {
  displayName: string;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/app", label: "Início", icon: Home, exact: true },
  { href: "/app/rotina", label: "Rotina", icon: CalendarCheck2, exact: false },
  { href: "/app/biblia", label: "Bíblia", icon: BookOpen, exact: false },
  { href: "/app/financas", label: "Finanças", icon: Wallet, exact: false },
  { href: "/app/estudos", label: "Estudos", icon: GraduationCap, exact: false },
] as const;

export function AppShell({ displayName, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const currentTabIndex = NAV_ITEMS.findIndex(({ href, exact }) =>
    isActive(href, exact)
  );

  function shouldIgnoreSwipe(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (
      target.closest(
        ".leaflet-container, input, textarea, select, [data-no-swipe]"
      )
    ) {
      return true;
    }
    let el: HTMLElement | null = target;
    while (el) {
      const style = window.getComputedStyle(el);
      if (
        (style.overflowX === "auto" || style.overflowX === "scroll") &&
        el.scrollWidth > el.clientWidth + 4
      ) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function handleTouchStart(e: TouchEvent<HTMLElement>) {
    if (e.touches.length !== 1) return;
    if (shouldIgnoreSwipe(e.target)) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  }

  function handleTouchEnd(e: TouchEvent<HTMLElement>) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || currentTabIndex === -1 || e.changedTouches.length !== 1) {
      return;
    }

    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const elapsed = Date.now() - start.time;

    // Gesto claramente horizontal, rápido e intencional
    if (elapsed > 650) return;
    if (Math.abs(dx) < 70) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.6) return;

    if (dx < 0 && currentTabIndex < NAV_ITEMS.length - 1) {
      router.push(NAV_ITEMS[currentTabIndex + 1].href);
    } else if (dx > 0 && currentTabIndex > 0) {
      router.push(NAV_ITEMS[currentTabIndex - 1].href);
    }
  }

  return (
    <div className="vertice-bg relative min-h-dvh w-full max-w-full overflow-x-hidden text-[#f4f5ef]">
      {/* Grade sutil de fundo */}
      <div
        aria-hidden="true"
        className="vertice-grid pointer-events-none fixed inset-0 z-0"
      />

      <div className="relative z-10 flex min-h-dvh w-full">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#b5ceb5]/12 bg-[#0a110e]/80 backdrop-blur-xl">
          <div className="flex h-full flex-col px-5 py-7">
            <Link href="/app" className="mb-8 block px-2">
              <p className="text-sm font-bold tracking-[0.55em] text-[#b9d3b8]">
                {BRAND.name}
              </p>
              <p className="mt-1 text-[10px] tracking-[0.2em] text-[#829084]">
                {BRAND.slogan}
              </p>
            </Link>

            <nav className="flex-1 space-y-1.5" aria-label="Navegação principal">
              {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
                const active = isActive(href, exact);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                      active
                        ? "border border-[#527d5b]/45 bg-[#087a4a]/22 text-[#f4f5ef] shadow-[0_4px_20px_rgba(8,122,74,0.18)]"
                        : "border border-transparent text-[#a9b3aa] hover:bg-white/[0.04] hover:text-[#f4f5ef]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-[#d3b77f]" : "text-[#829084]"
                      }`}
                    />
                    {label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-6 space-y-2 border-t border-[#b5ceb5]/12 pt-5">
              <Link
                href="/perfil"
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#c5d4c5] transition hover:bg-white/[0.04]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#be9d5f]/40 bg-[#087a4a]/20 text-[11px] font-bold text-[#d3b77f]">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#f4f5ef]">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-[#829084]">Perfil e Configurações</p>
                </div>
                <Settings className="h-3.5 w-3.5 text-[#829084]" />
              </Link>
              <div className="px-1">
                <SignOutButton />
              </div>
            </div>
          </div>
        </aside>

        {/* Área Principal */}
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col lg:pl-64">
          {/* Header Mobile */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#b5ceb5]/12 bg-[#080d0b]/80 px-4 py-3 backdrop-blur-xl safe-top lg:hidden">
            <Link href="/app" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#be9d5f]/40 bg-[#0f1813] font-serif text-base font-semibold text-[#d3b77f]">
                V
              </span>
              <span className="text-xs font-bold tracking-[0.4em] text-[#b9d3b8]">
                {BRAND.name}
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href="/perfil"
                aria-label="Perfil e Configurações"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#b5ceb5]/20 bg-white/[0.03] text-[#d3b77f] transition hover:border-[#d3b77f]/50"
              >
                <User className="h-4 w-4" />
              </Link>
            </div>
          </header>

          {/* Conteúdo (com suporte a arrastar lateralmente entre as 5 abas) */}
          <main
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-36 sm:px-6 lg:px-8 lg:pt-8 lg:pb-24"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Barra de Navegação Inferior (Mobile — 5 Abas) */}
      <nav
        aria-label="Navegação inferior"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#b5ceb5]/15 bg-[#080d0b]/92 backdrop-blur-xl safe-bottom lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-2 pb-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                  active ? "text-[#f4f5ef]" : "text-[#829084] hover:text-[#c5d4c5]"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? "bg-[#087a4a]/30 text-[#d3b77f]" : ""
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span
                  className={`text-[10px] font-medium tracking-wide ${
                    active ? "text-[#d3b77f]" : ""
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
      {/* Assistente VÉRTICE IA contextual */}
      <VerticeAiDrawer />
    </div>
  );
}
