"use client";

import { useState, type FormEvent } from "react";
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  HeartHandshake,
  Highlighter,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { createClient } from "@/lib/supabase/client";
import {
  BiblicalMap,
  type BiblicalLocationItem,
} from "@/components/modules/BiblicalMap";

export interface BibleBookItem {
  id: number;
  name: string;
  abbrev: string;
  testament: string;
  chapters_count: number;
}

export interface BibleVerseItem {
  id: number;
  book_id: number;
  chapter: number;
  verse: number;
  content: string;
}

export interface PlanDayItem {
  id: string;
  day_number: number;
  passage_ref: string;
  devotional_title: string;
  historical_context: string | null;
  pentecostal_application: string | null;
  practical_application: string | null;
  reflection_question: string | null;
}

export interface PrayerItem {
  id: string;
  title: string;
  description: string | null;
  answered: boolean;
  answered_at: string | null;
}

export interface DevotionalNoteItem {
  id: string;
  reference_key: string;
  content: string;
  updated_at: string;
}

interface BibliaModuleProps {
  userId: string;
  fontSizePreference: "small" | "medium" | "large";
  initialBooks: BibleBookItem[];
  initialVerses: BibleVerseItem[];
  initialHighlights: Record<number, "gold" | "emerald">;
  initialPlanTitle: string;
  initialPlanDays: PlanDayItem[];
  initialCompletedDayIds: string[];
  initialLocations: BiblicalLocationItem[];
  initialPrayers: PrayerItem[];
  initialNotes: DevotionalNoteItem[];
}

export function BibliaModule({
  userId,
  fontSizePreference,
  initialBooks,
  initialVerses,
  initialHighlights,
  initialPlanTitle,
  initialPlanDays,
  initialCompletedDayIds,
  initialLocations,
  initialPrayers,
  initialNotes,
}: BibliaModuleProps) {
  const supabase = createClient();

  const [tab, setTab] = useState<"leitor" | "jornada" | "mapa" | "diario">(
    "jornada"
  );

  // Leitor Bíblico
  const [selectedBookId, setSelectedBookId] = useState<number>(
    initialBooks[0]?.id ?? 55
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [highlights, setHighlights] =
    useState<Record<number, "gold" | "emerald">>(initialHighlights);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Jornada Diária
  const [selectedDay, setSelectedDay] = useState<PlanDayItem | null>(
    initialPlanDays[0] ?? null
  );
  const [completedDayIds, setCompletedDayIds] = useState<Set<string>>(
    () => new Set(initialCompletedDayIds)
  );

  // Diário & Oração
  const [notes, setNotes] = useState<DevotionalNoteItem[]>(initialNotes);
  const [noteRef, setNoteRef] = useState("2 Timóteo 4:1-8");
  const [noteContent, setNoteContent] = useState("");

  const [prayers, setPrayers] = useState<PrayerItem[]>(initialPrayers);
  const [prayerTitle, setPrayerTitle] = useState("");
  const [prayerDesc, setPrayerDesc] = useState("");
  const [visibleNotes, setVisibleNotes] = useState(8);
  const [visiblePrayers, setVisiblePrayers] = useState(8);

  const bookMap = new Map(initialBooks.map((b) => [b.id, b.name]));

  const visibleVerses = initialVerses.filter((v) => {
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const bName = (bookMap.get(v.book_id) || "").toLowerCase();
      return (
        v.content.toLowerCase().includes(q) ||
        `${bName} ${v.chapter}:${v.verse}`.includes(q)
      );
    }
    return v.book_id === selectedBookId;
  });

  const fontClass =
    fontSizePreference === "large"
      ? "text-lg leading-9"
      : fontSizePreference === "small"
        ? "text-sm leading-7"
        : "text-base leading-8";

  async function toggleHighlight(verseId: number) {
    const current = highlights[verseId];
    if (!current) {
      setHighlights((prev) => ({ ...prev, [verseId]: "gold" }));
      await supabase.from("verse_highlights").upsert({
        user_id: userId,
        verse_id: verseId,
        color: "gold",
      });
    } else if (current === "gold") {
      setHighlights((prev) => ({ ...prev, [verseId]: "emerald" }));
      await supabase
        .from("verse_highlights")
        .update({ color: "emerald" })
        .eq("user_id", userId)
        .eq("verse_id", verseId);
    } else {
      const copy = { ...highlights };
      delete copy[verseId];
      setHighlights(copy);
      await supabase
        .from("verse_highlights")
        .delete()
        .eq("user_id", userId)
        .eq("verse_id", verseId);
    }
  }

  async function shareVerseCard(v: BibleVerseItem) {
    const refText = `${bookMap.get(v.book_id) ?? ""} ${v.chapter}:${v.verse}`;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fundo verde profundo VÉRTICE
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, "#080d0b");
    grad.addColorStop(0.5, "#111b16");
    grad.addColorStop(1, "#080b09");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Moldura dourada sutil
    ctx.strokeStyle = "rgba(211, 183, 127, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(70, 70, 940, 940);

    // Marca
    ctx.fillStyle = "#b9d3b8";
    ctx.font = "bold 28px Arial";
    ctx.textAlign = "center";
    ctx.fillText(BRAND.name, 540, 165);

    // Linha dourada
    ctx.fillStyle = "#d3b77f";
    ctx.fillRect(490, 195, 100, 3);

    // Quebra de linhas do versículo
    ctx.fillStyle = "#f4f5ef";
    ctx.font = "44px Georgia, serif";
    const words = `“${v.content}”`.split(" ");
    const lines: string[] = [];
    let currentLine = "";
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > 800) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    const startY = 540 - (lines.length * 60) / 2;
    lines.forEach((line, i) => {
      ctx.fillText(line, 540, startY + i * 62);
    });

    // Referência
    ctx.fillStyle = "#d3b77f";
    ctx.font = "bold 30px Arial";
    ctx.fillText(refText.toUpperCase(), 540, startY + lines.length * 62 + 65);

    // Rodapé
    ctx.fillStyle = "#829084";
    ctx.font = "20px Arial";
    ctx.fillText(BRAND.footerPillars, 540, 945);

    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `vertice-${refText.replace(/\s+|:/g, "-").toLowerCase()}.png`;
    link.href = dataUrl;
    link.click();

    setShareFeedback(`Card "${refText}" salvo! Pronto para compartilhar.`);
    setTimeout(() => setShareFeedback(null), 3500);
  }

  async function toggleCompleteDay(day: PlanDayItem) {
    const done = completedDayIds.has(day.id);
    const next = new Set(completedDayIds);
    if (done) {
      next.delete(day.id);
      setCompletedDayIds(next);
      await supabase
        .from("user_reading_progress")
        .delete()
        .eq("user_id", userId)
        .eq("plan_day_id", day.id);
    } else {
      next.add(day.id);
      setCompletedDayIds(next);
      await supabase.from("user_reading_progress").upsert({
        user_id: userId,
        plan_day_id: day.id,
        completed: true,
      });
      await supabase
        .from("profiles")
        .update({ bible_streak: next.size })
        .eq("id", userId);
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!noteContent.trim()) return;
    const { data, error } = await supabase
      .from("devotional_notes")
      .insert({
        user_id: userId,
        reference_key: noteRef.trim() || "Reflexão",
        content: noteContent.trim(),
      })
      .select("id, reference_key, content, updated_at")
      .single();

    if (!error && data) {
      setNotes((prev) => [data, ...prev]);
      setNoteContent("");
    }
  }

  async function deleteNote(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await supabase.from("devotional_notes").delete().eq("id", id);
  }

  async function handleAddPrayer(e: FormEvent) {
    e.preventDefault();
    if (!prayerTitle.trim()) return;
    const { data, error } = await supabase
      .from("prayer_requests")
      .insert({
        user_id: userId,
        title: prayerTitle.trim(),
        description: prayerDesc.trim() || null,
      })
      .select("id, title, description, answered, answered_at")
      .single();

    if (!error && data) {
      setPrayers((prev) => [data, ...prev]);
      setPrayerTitle("");
      setPrayerDesc("");
    }
  }

  async function togglePrayerAnswered(prayer: PrayerItem) {
    const next = !prayer.answered;
    const answeredAt = next ? new Date().toISOString().slice(0, 10) : null;
    setPrayers((prev) =>
      prev.map((p) =>
        p.id === prayer.id ? { ...p, answered: next, answered_at: answeredAt } : p
      )
    );
    await supabase
      .from("prayer_requests")
      .update({ answered: next, answered_at: answeredAt })
      .eq("id", prayer.id);
  }

  async function deletePrayer(id: string) {
    setPrayers((prev) => prev.filter((p) => p.id !== id));
    await supabase.from("prayer_requests").delete().eq("id", id);
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 animate-aparecer">
      {/* Cabeçalho */}
      <div className="flex w-full min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d3b77f]">
            Teologia
          </p>
          <h1 className="mt-1 text-2xl font-medium text-[#f4f5ef]">
            Bíblia, Contexto &amp; Geografia
          </h1>
        </div>

        {/* 4 Sub-abas */}
        <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-[#b5ceb5]/15 bg-[#0a110e]/70 p-1 sm:flex sm:w-auto sm:items-center sm:gap-1">
          {(
            [
              ["jornada", "Jornada Diária", Flame],
              ["leitor", "Bíblia", BookOpen],
              ["mapa", "Mapa Bíblico", Compass],
              ["diario", "Diário & Oração", HeartHandshake],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === id
                  ? "bg-[#087a4a]/30 text-[#f4f5ef]"
                  : "text-[#829084] hover:text-[#f4f5ef]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#d3b77f]" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* SUB-ABA 1: JORNADA DIÁRIA NOS 4 BLOCOS */}
      {tab === "jornada" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="vertice-glass rounded-2xl p-5 lg:col-span-2 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#d3b77f]">
              Plano Ativo
            </p>
            <h2 className="font-serif text-xl font-medium text-[#f4f5ef]">
              {initialPlanTitle}
            </h2>
            <div className="space-y-2 pt-2">
              {initialPlanDays.map((day) => {
                const done = completedDayIds.has(day.id);
                const active = selectedDay?.id === day.id;
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                      active
                        ? "border-[#be9d5f]/50 bg-[#087a4a]/25"
                        : "border-[#b5ceb5]/12 bg-[#080d0b]/45 hover:border-[#527d5b]/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#d3b77f]">
                        Dia {day.day_number} · {day.passage_ref}
                      </p>
                      <p className="truncate text-xs text-[#f4f5ef]">
                        {day.devotional_title}
                      </p>
                    </div>
                    {done && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#a9c9a9]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="vertice-glass rounded-2xl p-6 lg:col-span-3 space-y-5">
            {selectedDay ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#b5ceb5]/12 pb-4">
                  <div>
                    <span className="inline-block rounded-full border border-[#be9d5f]/35 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-[#d3b77f]">
                      DIA {selectedDay.day_number} · {selectedDay.passage_ref}
                    </span>
                    <h2 className="mt-2 font-serif text-2xl font-medium text-[#f4f5ef]">
                      {selectedDay.devotional_title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCompleteDay(selectedDay)}
                    className={
                      completedDayIds.has(selectedDay.id)
                        ? "vertice-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#a9c9a9]"
                        : "vertice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {completedDayIds.has(selectedDay.id)
                      ? "Leitura Concluída"
                      : "Concluir Dia"}
                  </button>
                </div>

                {/* 4 Blocos do Guia Editorial */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#a9c9a9]">
                      1. Contexto Expositivo
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#d9e2d8]">
                      {selectedDay.historical_context}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#be9d5f]/30 bg-[#b18a43]/10 p-4">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#d3b77f]">
                      <Sparkles className="h-3.5 w-3.5" />
                      2. Aplicação Pentecostal
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#f4f5ef]">
                      {selectedDay.pentecostal_application}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#a9c9a9]">
                      3. Na Prática Hoje
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#d9e2d8]">
                      {selectedDay.practical_application}
                    </p>
                  </div>

                  {selectedDay.reflection_question && (
                    <div className="rounded-xl border border-[#527d5b]/35 bg-[#087a4a]/15 p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#d3b77f]">
                        4. Autoexame &amp; Decisão do Dia
                      </h3>
                      <p className="mt-1.5 font-serif text-lg italic text-[#f4f5ef]">
                        {selectedDay.reflection_question}
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#829084]">
                Selecione um dia da jornada ao lado.
              </p>
            )}
          </div>
        </div>
      )}

      {/* SUB-ABA 2: LEITOR BÍBLICO */}
      {tab === "leitor" && (
        <div className="vertice-glass rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {initialBooks.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => {
                    setSelectedBookId(book.id);
                    setSearchQuery("");
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedBookId === book.id && !searchQuery
                      ? "border border-[#be9d5f]/45 bg-[#087a4a]/30 text-[#d3b77f]"
                      : "border border-[#b5ceb5]/15 bg-white/[0.03] text-[#a9b3aa] hover:text-[#f4f5ef]"
                  }`}
                >
                  {book.name}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829084]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar versículo..."
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-2 pl-9 pr-3 text-xs text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
            </div>
          </div>

          {shareFeedback && (
            <div className="rounded-xl border border-[#527d5b]/45 bg-[#087a4a]/20 px-4 py-2.5 text-xs text-[#c5d4c5]">
              {shareFeedback}
            </div>
          )}

          <div className="space-y-3 border-t border-[#b5ceb5]/10 pt-5">
            {visibleVerses.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#829084]">
                Nenhum versículo encontrado para essa busca.
              </p>
            ) : (
              visibleVerses.map((v) => {
                const hl = highlights[v.id];
                const hlClass =
                  hl === "gold"
                    ? "border-[#be9d5f]/45 bg-[#b18a43]/18"
                    : hl === "emerald"
                      ? "border-[#527d5b]/50 bg-[#087a4a]/22"
                      : "border-transparent bg-white/[0.02]";

                return (
                  <div
                    key={v.id}
                    className={`group flex items-start justify-between gap-3 rounded-xl border px-4 py-3 transition ${hlClass}`}
                  >
                    <p className={`font-serif text-[#f4f5ef] ${fontClass}`}>
                      <span className="mr-2 font-sans text-xs font-bold text-[#d3b77f]">
                        {bookMap.get(v.book_id)} {v.chapter}:{v.verse}
                      </span>
                      {v.content}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleHighlight(v.id)}
                        title="Destacar versículo (Dourado / Esmeralda)"
                        className="rounded-lg p-1.5 text-[#829084] hover:bg-white/5 hover:text-[#d3b77f]"
                      >
                        <Highlighter className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => shareVerseCard(v)}
                        title="Gerar Card Visual VÉRTICE"
                        className="rounded-lg p-1.5 text-[#829084] hover:bg-white/5 hover:text-[#a9c9a9]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SUB-ABA 3: MAPA BÍBLICO INTERATIVO */}
      {tab === "mapa" && <BiblicalMap locations={initialLocations} />}

      {/* SUB-ABA 4: DIÁRIO DE SANTIFICAÇÃO & CADERNO DE ORAÇÃO */}
      {tab === "diario" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Diário de Santificação */}
          <section className="vertice-glass rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#f4f5ef]">
              Diário de Santificação &amp; Notas
            </h2>
            <form onSubmit={handleAddNote} className="space-y-2.5">
              <input
                type="text"
                value={noteRef}
                onChange={(e) => setNoteRef(e.target.value)}
                placeholder="Passagem ou tema (ex: 2 Timóteo 4)"
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2 text-xs text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
              />
              <textarea
                rows={3}
                required
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Registre o que Deus falou ao seu coração hoje..."
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <button
                type="submit"
                className="vertice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                Salvar no Diário
              </button>
            </form>

            <div className="space-y-2.5">
              {notes.slice(0, visibleNotes).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#d3b77f]">
                      {n.reference_key}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteNote(n.id)}
                      aria-label="Excluir anotação"
                      className="text-[#829084] hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#c5d4c5] whitespace-pre-wrap">
                    {n.content}
                  </p>
                </div>
              ))}
              {notes.length > visibleNotes && (
                <button
                  type="button"
                  onClick={() => setVisibleNotes((v) => v + 8)}
                  className="vertice-btn-secondary w-full rounded-xl py-2 text-xs font-semibold"
                >
                  Ver mais anotações ({notes.length - visibleNotes} restantes)
                </button>
              )}
            </div>
          </section>

          {/* Caderno de Oração */}
          <section className="vertice-glass rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#f4f5ef]">
              Caderno de Oração &amp; Propósitos
            </h2>
            <form onSubmit={handleAddPrayer} className="space-y-2.5">
              <input
                type="text"
                required
                value={prayerTitle}
                onChange={(e) => setPrayerTitle(e.target.value)}
                placeholder="Pedido de oração ou propósito de jejum..."
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <input
                type="text"
                value={prayerDesc}
                onChange={(e) => setPrayerDesc(e.target.value)}
                placeholder="Detalhes (opcional)"
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2 text-xs text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <button
                type="submit"
                className="vertice-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                Registrar Pedido
              </button>
            </form>

            <div className="space-y-2.5">
              {prayers.slice(0, visiblePrayers).map((p) => (
                <div
                  key={p.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                    p.answered
                      ? "border-[#527d5b]/45 bg-[#087a4a]/18"
                      : "border-[#b5ceb5]/12 bg-[#080d0b]/45"
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-[#f4f5ef]">
                      {p.title}
                    </p>
                    {p.description && (
                      <p className="mt-0.5 text-xs text-[#a9b3aa]">
                        {p.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => togglePrayerAnswered(p)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d3b77f] hover:underline"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {p.answered ? "Oração Respondida ✓" : "Marcar como respondida"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePrayer(p.id)}
                    aria-label="Excluir pedido"
                    className="text-[#829084] hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {prayers.length > visiblePrayers && (
                <button
                  type="button"
                  onClick={() => setVisiblePrayers((v) => v + 8)}
                  className="vertice-btn-secondary w-full rounded-xl py-2 text-xs font-semibold"
                >
                  Ver mais pedidos ({prayers.length - visiblePrayers} restantes)
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
