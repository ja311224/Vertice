"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Loader2, RotateCcw, Send, Sparkles, X } from "lucide-react";

type AiMode = "biblia" | "financas" | "rotina" | "estudos";

interface Message {
  role: "user" | "assistant";
  text: string;
}

const MODE_META: Record<
  AiMode,
  { label: string; placeholder: string; suggestions: string[] }
> = {
  biblia: {
    label: "Teologia & Bíblia",
    placeholder: "Pergunte sobre uma passagem, contexto ou tema bíblico...",
    suggestions: [
      "Me explique 2 Timóteo 4:1-8 de forma clara",
      "O que Hebreus 12 ensina sobre perseverar na fé?",
      "Qual a diferença entre fogo purificador e fogo consumidor?",
    ],
  },
  financas: {
    label: "Finanças",
    placeholder: "Peça ajuda com seu orçamento, saldo ou metas...",
    suggestions: [
      "Analise meu saldo e receitas deste mês",
      "Como organizar meu orçamento separando dízimo e reserva?",
    ],
  },
  rotina: {
    label: "Rotina & Objetivos",
    placeholder: "Peça ajuda para priorizar o dia ou quebrar metas...",
    suggestions: [
      "Ajude a priorizar minhas tarefas de hoje",
      "Sugira etapas práticas para meus objetivos em andamento",
    ],
  },
  estudos: {
    label: "Estudos",
    placeholder: "Peça um plano de revisão, resumo ou perguntas...",
    suggestions: [
      "Monte um plano semanal com minhas matérias",
      "Crie 3 perguntas de revisão sobre Teologia e Salvação",
    ],
  },
};

function detectMode(pathname: string): AiMode {
  if (pathname.startsWith("/app/financas")) return "financas";
  if (pathname.startsWith("/app/rotina")) return "rotina";
  if (pathname.startsWith("/app/estudos")) return "estudos";
  return "biblia";
}

function renderInlineMarkdown(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#f4f5ef]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*")) {
      return (
        <em key={i} className="italic text-[#d3b77f]">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

function FormattedAiMessage({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line === "---") {
          return <hr key={idx} className="my-2 border-[#b5ceb5]/15" />;
        }
        if (line.startsWith("### ") || line.startsWith("## ")) {
          return (
            <h4
              key={idx}
              className="pt-1 text-xs font-bold uppercase tracking-wider text-[#d3b77f]"
            >
              {line.replace(/^#{2,3}\s+/, "")}
            </h4>
          );
        }
        if (line.startsWith("* ") || line.startsWith("- ")) {
          return (
            <p key={idx} className="pl-3 relative">
              <span className="absolute left-0 text-[#d3b77f]">•</span>
              {renderInlineMarkdown(line.slice(2))}
            </p>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

export function VerticeAiDrawer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AiMode>(() => detectMode(pathname));
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMode(detectMode(pathname));
  }, [pathname]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendPrompt(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    const historySnapshot = messages.slice(-12);
    setMessages((prev) => [...prev, { role: "user", text: clean }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          prompt: clean,
          history: historySnapshot,
        }),
      });
      const data = await res.json();
      const reply = data.reply || data.error || "Sem resposta no momento.";
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Erro de conexão com o assistente. Tente novamente.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendPrompt(input);
  }

  const currentMeta = MODE_META[mode];

  return (
    <>
      {/* Botão Flutuante Discreto */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir Assistente VÉRTICE IA"
        className="fixed right-4 bottom-24 z-40 inline-flex items-center gap-2 rounded-full border border-[#be9d5f]/45 bg-gradient-to-br from-[#1f422e] to-[#0f1f17] px-4 py-2.5 text-xs font-bold text-[#d3b77f] shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition hover:scale-[1.03] hover:border-[#d3b77f] lg:bottom-6 lg:right-6"
      >
        <Sparkles className="h-4 w-4" />
        <span>VÉRTICE IA</span>
      </button>

      {/* Painel Lateral / Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#b5ceb5]/15 bg-[#0a110e] shadow-2xl">
            {/* Topo */}
            <div className="flex items-center justify-between border-b border-[#b5ceb5]/12 px-5 py-4 safe-top">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#d3b77f]" />
                <div>
                  <h2 className="text-sm font-semibold text-[#f4f5ef]">
                    Assistente VÉRTICE IA
                  </h2>
                  <p className="text-[11px] text-[#829084]">
                    Modo ativo: {currentMeta.label}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    title="Limpar conversa"
                    className="rounded-lg p-1.5 text-[#829084] hover:bg-white/5 hover:text-[#f4f5ef]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar assistente"
                  className="rounded-lg p-1.5 text-[#829084] hover:bg-white/5 hover:text-[#f4f5ef]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Seletor de Modo */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-[#b5ceb5]/10 px-4 py-2.5">
              {(Object.keys(MODE_META) as AiMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    mode === m
                      ? "border border-[#be9d5f]/40 bg-[#087a4a]/30 text-[#d3b77f]"
                      : "bg-white/[0.03] text-[#829084] hover:text-[#f4f5ef]"
                  }`}
                >
                  {MODE_META[m].label}
                </button>
              ))}
            </div>

            {/* Mensagens */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[#a9b3aa]">
                    Pergunte qualquer coisa sobre{" "}
                    <strong className="text-[#f4f5ef]">
                      {currentMeta.label}
                    </strong>{" "}
                    ou toque em uma sugestão abaixo:
                  </p>
                  <div className="space-y-2">
                    {currentMeta.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => sendPrompt(sug)}
                        className="block w-full rounded-xl border border-[#b5ceb5]/15 bg-white/[0.025] px-3.5 py-2.5 text-left text-xs text-[#c5d4c5] transition hover:border-[#527d5b]/60 hover:bg-[#087a4a]/15"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "ml-8 bg-[#087a4a]/25 text-[#f4f5ef] border border-[#527d5b]/35 whitespace-pre-wrap"
                        : "mr-4 bg-[#0f1813] text-[#d9e2d8] border border-[#b5ceb5]/15"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <FormattedAiMessage text={msg.text} />
                    ) : (
                      msg.text
                    )}
                  </div>
                ))
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#829084]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d3b77f]" />
                  Respondendo...
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Campo de Envio */}
            <form
              onSubmit={handleSubmit}
              className="flex gap-2 border-t border-[#b5ceb5]/12 p-3 safe-bottom"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={currentMeta.placeholder}
                className="flex-1 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b] px-3.5 py-2.5 text-xs text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Enviar mensagem"
                className="vertice-btn-primary inline-flex items-center justify-center rounded-xl px-3.5 py-2.5 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
