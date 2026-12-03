"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface ProfileFormProps {
  userId: string;
  email: string;
  initialFullName: string;
  initialTitheTracker: boolean;
  initialFontSize: "small" | "medium" | "large";
}

export function ProfileForm({
  userId,
  email,
  initialFullName,
  initialTitheTracker,
  initialFontSize,
}: ProfileFormProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [enableTitheTracker, setEnableTitheTracker] = useState(initialTitheTracker);
  const [fontSize, setFontSize] = useState<"small" | "medium" | "large">(initialFontSize);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const supabase = createClient();
      const { error: upsertError } = await supabase.from("profiles").upsert({
        id: userId,
        full_name: fullName.trim(),
        enable_tithe_tracker: enableTitheTracker,
        font_size_preference: fontSize,
        updated_at: new Date().toISOString(),
      });

      if (upsertError) {
        setError(upsertError.message);
        return;
      }
      setSaved(true);
    } catch {
      setError("Não foi possível salvar suas preferências agora.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-[#527d5b]/40 bg-[#087a4a]/20 px-4 py-3 text-xs text-[#c5d4c5]">
          <CheckCircle2 className="h-4 w-4 text-[#a9c9a9]" />
          Alterações salvas com segurança no seu perfil.
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#c5d4c5]">
          E-mail da conta
        </label>
        <input
          type="email"
          value={email}
          disabled
          className="w-full cursor-not-allowed rounded-lg border border-[#b5ceb5]/15 bg-[#080d0b]/40 px-4 py-3 text-sm text-[#829084]"
        />
      </div>

      <div>
        <label
          htmlFor="fullName"
          className="mb-1.5 block text-xs font-medium text-[#c5d4c5]"
        >
          Nome de exibição
        </label>
        <input
          id="fullName"
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Seu nome"
          className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-4 py-3 text-sm text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-[#b5ceb5]/15 bg-[#080d0b]/40 p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#f4f5ef]">
              Indicador de Dízimos e Ofertas (10%)
            </p>
            <p className="mt-0.5 text-xs text-[#829084]">
              Exibe referência opcional de 10% sobre receitas no módulo Finanças.
            </p>
          </div>
          <input
            type="checkbox"
            checked={enableTitheTracker}
            onChange={(e) => setEnableTitheTracker(e.target.checked)}
            className="h-5 w-5 accent-[#087a4a] cursor-pointer"
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-medium text-[#c5d4c5]">
          Tamanho da fonte no Leitor Bíblico
        </label>
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              ["small", "Pequena"],
              ["medium", "Média"],
              ["large", "Grande"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFontSize(value)}
              className={`rounded-lg border py-2.5 text-xs font-semibold transition ${
                fontSize === value
                  ? "border-[#d3b77f]/60 bg-[#087a4a]/25 text-[#f4f5ef]"
                  : "border-[#b5ceb5]/15 bg-[#080d0b]/40 text-[#a9b3aa] hover:border-[#b5ceb5]/35"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="vertice-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-bold disabled:opacity-70"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        {saving ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}
