"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { BRAND } from "@/config/brand";
import { VerticeBackdrop } from "@/components/VerticeBackdrop";
import { createClient } from "@/lib/supabase/client";

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Informe o e-mail da sua conta.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/nova-senha`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSent(true);
    } catch {
      setError("Não foi possível enviar o link agora. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <VerticeBackdrop>
      <main className="vertice-glass animate-aparecer w-full max-w-[440px] rounded-[22px] p-7 sm:p-9">
        <Link
          href="/login"
          className="mb-6 inline-flex items-center gap-2 text-xs text-[#829084] transition hover:text-[#f4f5ef]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao login
        </Link>

        <div className="mb-6 text-center">
          <p className="mb-2 text-xs font-bold tracking-[0.55em] text-[#b9d3b8] pl-[0.55em]">
            {BRAND.name}
          </p>
          <h1 className="text-2xl font-medium tracking-tight text-[#f4f5ef]">
            Recuperar senha
          </h1>
          <p className="mt-1.5 text-sm text-[#a9b3aa]">
            Enviaremos um link seguro para redefinir sua senha.
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-[#527d5b]/40 bg-[#087a4a]/15 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-[#a9c9a9]" />
            <h2 className="text-base font-semibold text-[#f4f5ef]">Link enviado</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c5d4c5]">
              Se houver uma conta para <strong>{email}</strong>, você receberá as
              instruções no seu e-mail em instantes.
            </p>
            <Link
              href="/login"
              className="vertice-btn-secondary mt-5 inline-flex w-full items-center justify-center rounded-lg py-3 text-xs font-bold"
            >
              Voltar para o Login
            </Link>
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
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
                >
                  E-mail cadastrado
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

              <button
                type="submit"
                disabled={loading}
                className="vertice-btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-bold disabled:opacity-70"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Enviando..." : "Enviar link de recuperação"}
              </button>
            </form>
          </>
        )}
      </main>
    </VerticeBackdrop>
  );
}
