"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { BRAND } from "@/config/brand";
import { VerticeBackdrop } from "@/components/VerticeBackdrop";
import { createClient } from "@/lib/supabase/client";

const STORAGE_KEY = "vertice_login_guard";
const MIN_ATTEMPT_BUFFER_MS = 2500; // Buffer mínimo de 2,5s entre tentativas
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

interface GuardState {
  failedCount: number;
  blockedUntil: number;
}

function readGuard(): GuardState {
  if (typeof window === "undefined") return { failedCount: 0, blockedUntil: 0 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { failedCount: 0, blockedUntil: 0 };
    return JSON.parse(raw) as GuardState;
  } catch {
    return { failedCount: 0, blockedUntil: 0 };
  }
}

function writeGuard(state: GuardState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignora caso storage esteja indisponível
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Inicializa e atualiza o contador regressivo do buffer de login
  useEffect(() => {
    const syncCountdown = () => {
      const { blockedUntil } = readGuard();
      const remaining = Math.ceil((blockedUntil - Date.now()) / 1000);
      setCooldownSeconds(remaining > 0 ? remaining : 0);
    };

    syncCountdown();
    const interval = setInterval(syncCountdown, 500);
    return () => clearInterval(interval);
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const guard = readGuard();
    if (guard.blockedUntil > Date.now()) {
      const remaining = Math.ceil((guard.blockedUntil - Date.now()) / 1000);
      setCooldownSeconds(remaining);
      setError(`Aguarde ${remaining}s antes de tentar entrar novamente.`);
      return;
    }

    if (!email.trim() || !password) {
      setError("Preencha seu e-mail e sua senha.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        const nextFailed = guard.failedCount + 1;
        const isLockout = nextFailed >= MAX_FAILED_ATTEMPTS;
        const waitMs = isLockout ? LOCKOUT_SECONDS * 1000 : MIN_ATTEMPT_BUFFER_MS;
        const blockedUntil = Date.now() + waitMs;

        writeGuard({
          failedCount: isLockout ? 0 : nextFailed,
          blockedUntil,
        });
        setCooldownSeconds(Math.ceil(waitMs / 1000));

        if (isLockout) {
          setError(
            `Muitas tentativas incorretas. Por segurança, aguarde ${LOCKOUT_SECONDS} segundos para tentar novamente.`
          );
        } else if (signInError.message.toLowerCase().includes("invalid login")) {
          setError("E-mail ou senha incorretos. Confira e tente novamente.");
        } else if (signInError.message.toLowerCase().includes("email not confirmed")) {
          setError("Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.");
        } else {
          setError(signInError.message);
        }
        return;
      }

      // Login bem-sucedido: limpa o buffer de segurança
      writeGuard({ failedCount: 0, blockedUntil: 0 });
      router.push("/app");
      router.refresh();
    } catch {
      setError("Não foi possível conectar agora. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  const isBlocked = cooldownSeconds > 0;

  return (
    <VerticeBackdrop>
      <main className="vertice-glass animate-aparecer w-full max-w-[440px] rounded-[22px] p-7 sm:p-9">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-xs text-[#829084] transition hover:text-[#f4f5ef]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar
        </Link>

        <div className="mb-6 text-center">
          <p className="mb-2 text-xs font-bold tracking-[0.55em] text-[#b9d3b8] pl-[0.55em]">
            {BRAND.name}
          </p>
          <h1 className="text-2xl font-medium tracking-tight text-[#f4f5ef]">
            Bem-vindo de volta
          </h1>
          <p className="mt-1.5 text-sm text-[#a9b3aa]">
            Acesse sua conta para continuar sua jornada.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-xs leading-relaxed text-red-200"
          >
            {error}
          </div>
        )}

        {isBlocked && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#be9d5f]/35 bg-[#b18a43]/15 px-4 py-2.5 text-xs text-[#d3b77f]">
            <Clock className="h-4 w-4 shrink-0" />
            <span>
              Proteção ativa: nova tentativa liberada em{" "}
              <strong>{cooldownSeconds}s</strong>.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
            >
              E-mail
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-3 pl-10 pr-4 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#c5d4c5]"
              >
                Senha
              </label>
              <Link
                href="/recuperar-senha"
                className="text-[11px] text-[#d3b77f] hover:underline"
              >
                Esqueci minha senha
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-3 pl-10 pr-11 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#829084] transition hover:text-[#d3b77f]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || isBlocked}
            className="vertice-btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading
              ? "Entrando..."
              : isBlocked
                ? `Aguarde (${cooldownSeconds}s)`
                : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#829084]">
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="font-medium text-[#d3b77f] hover:underline">
            Criar minha conta
          </Link>
        </p>
      </main>
    </VerticeBackdrop>
  );
}
