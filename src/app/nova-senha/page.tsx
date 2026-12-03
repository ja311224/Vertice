"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { BRAND } from "@/config/brand";
import { VerticeBackdrop } from "@/components/VerticeBackdrop";
import { createClient } from "@/lib/supabase/client";

export default function NovaSenhaPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.push("/app");
        router.refresh();
      }, 1400);
    } catch {
      setError("Erro ao atualizar sua senha. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <VerticeBackdrop>
      <main className="vertice-glass animate-aparecer w-full max-w-[440px] rounded-[22px] p-7 sm:p-9">
        <div className="mb-6 text-center">
          <p className="mb-2 text-xs font-bold tracking-[0.55em] text-[#b9d3b8] pl-[0.55em]">
            {BRAND.name}
          </p>
          <h1 className="text-2xl font-medium tracking-tight text-[#f4f5ef]">
            Definir nova senha
          </h1>
          <p className="mt-1.5 text-sm text-[#a9b3aa]">
            Escolha uma nova senha segura para a sua conta.
          </p>
        </div>

        {done ? (
          <div className="rounded-2xl border border-[#527d5b]/40 bg-[#087a4a]/15 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-[#a9c9a9]" />
            <p className="text-sm font-medium text-[#f4f5ef]">
              Senha atualizada! Redirecionando...
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-xs text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
                >
                  Nova senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo de 6 caracteres"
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

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
                >
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-3 pl-10 pr-4 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="vertice-btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-bold disabled:opacity-70"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Salvando..." : "Salvar nova senha"}
              </button>
            </form>
          </>
        )}
      </main>
    </VerticeBackdrop>
  );
}
