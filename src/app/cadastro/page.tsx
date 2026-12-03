"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { BRAND } from "@/config/brand";
import { VerticeBackdrop } from "@/components/VerticeBackdrop";
import { createClient } from "@/lib/supabase/client";

export default function CadastroPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Informe seu nome para continuarmos.");
      return;
    }

    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/app`,
        },
      });

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes("already registered")) {
          setError("Este e-mail já está cadastrado. Tente entrar na sua conta.");
        } else {
          setError(signUpError.message);
        }
        return;
      }

      if (data.session) {
        router.push("/app");
        router.refresh();
      } else {
        setConfirmationSent(true);
      }
    } catch {
      setError("Não foi possível criar sua conta agora. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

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
            Criar minha conta
          </h1>
          <p className="mt-1.5 text-sm text-[#a9b3aa]">
            Comece sua jornada de organização e aprofundamento.
          </p>
        </div>

        {confirmationSent ? (
          <div className="rounded-2xl border border-[#527d5b]/40 bg-[#087a4a]/15 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-[#a9c9a9]" />
            <h2 className="text-base font-semibold text-[#f4f5ef]">
              Verifique seu e-mail
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c5d4c5]">
              Enviamos um link de confirmação para <strong>{email}</strong>. Após
              confirmar, você já poderá acessar o {BRAND.name}.
            </p>
            <Link
              href="/login"
              className="vertice-btn-primary mt-5 inline-flex w-full items-center justify-center rounded-lg py-3 text-xs font-bold"
            >
              Ir para o Login
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-xs leading-relaxed text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
                >
                  Nome completo
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
                  <input
                    id="name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Como deseja ser chamado"
                    autoComplete="name"
                    className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-3 pl-10 pr-4 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
                  />
                </div>
              </div>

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
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
                >
                  Senha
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
                    autoComplete="new-password"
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
                  Confirmar senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita sua senha"
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-3 pl-10 pr-11 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={
                      showConfirmPassword ? "Ocultar confirmação" : "Mostrar confirmação"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#829084] transition hover:text-[#d3b77f]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="vertice-btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-bold disabled:opacity-70"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Criando conta..." : "Criar minha conta"}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-xs text-[#829084]">
          Já possui uma conta?{" "}
          <Link href="/login" className="font-medium text-[#d3b77f] hover:underline">
            Entrar
          </Link>
        </p>
      </main>
    </VerticeBackdrop>
  );
}
