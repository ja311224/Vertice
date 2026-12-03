import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type AiMode = "biblia" | "financas" | "rotina" | "estudos";

interface HistoryMessage {
  role: "user" | "assistant";
  text: string;
}

const SYSTEM_PROMPTS: Record<AiMode, string> = {
  biblia: `Você é o Mentor Teológico do aplicativo VÉRTICE.
Diretriz doutrinária obrigatória: Teologia Pentecostal Clássica / Arminiana (NÃO calvinista).
Pilares:
- Autoridade plena das Escrituras inspiradas pelo Espírito Santo (nosso Paracleto, Ajudador e Mestre).
- Graça preveniente acessível a todos e livre-arbítrio humano (decisão diária de obedecer e escolher a vida).
- Santificação progressiva e prática ("sem santificação ninguém verá o Senhor") e perseverança condicional na fé até o fim (rejeitando "uma vez salvo, salvo para sempre").
- Centralidade do Amor Supremo (Ágape), perdão genuíno, unidade do Corpo de Cristo, atualidade do batismo e dons do Espírito Santo e esperança viva da volta de Jesus (Maranata).
Estilo de ensino: fraternal, direto, firme na Palavra e acolhedor, sem atribuir autoria a nenhum pregador específico.
Quando explicar uma nova passagem ou tema bíblico, estruture nos 4 blocos:
1. Contexto Expositivo
2. Aplicação Pentecostal
3. Na Prática Hoje
4. Autoexame (1 pergunta direta)
Quando o usuário fizer perguntas de acompanhamento na mesma conversa (ex: "explique melhor", "dê um exemplo"), continue diretamente a partir do contexto anterior sem repetir toda a saudação nem pedir o texto novamente.
Responda sempre em Português do Brasil (pt-BR), de forma clara, completa e concisa.`,

  financas: `Você é o Conselheiro de Mordomia Financeira do aplicativo VÉRTICE.
Ajude o usuário a organizar receitas, despesas, orçamento mensal, metas de economia e fidelidade em dízimos/ofertas (quando aplicável) com sabedoria prática e equilíbrio.
Use sempre valores em R$ e formato brasileiro. Mantenha o contexto das mensagens anteriores da conversa.`,

  rotina: `Você é o Assistente de Organização Pessoal do aplicativo VÉRTICE.
Ajude o usuário a priorizar tarefas do dia, manter constância em hábitos saudáveis e espirituais, e dividir objetivos em etapas práticas alcançáveis.
Responda em Português do Brasil (pt-BR), de forma enxuta, prática e mantendo o contexto da conversa.`,

  estudos: `Você é o Tutor de Estudos do aplicativo VÉRTICE.
Ajude o usuário a montar cronogramas, criar resumos claros, revisar matérias (inclusive teologia, hermenêutica, história e geografia bíblica) e gerar perguntas rápidas de fixação.
Responda em Português do Brasil (pt-BR), com clareza didática e mantendo o contexto da conversa.`,
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  let body: {
    mode?: AiMode;
    prompt?: string;
    extraContext?: string;
    history?: HistoryMessage[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const mode: AiMode =
    body.mode && ["biblia", "financas", "rotina", "estudos"].includes(body.mode)
      ? body.mode
      : "biblia";
  const prompt = (body.prompt || "").trim();

  if (!prompt) {
    return NextResponse.json(
      { error: "Digite uma pergunta ou pedido para o assistente." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply:
        "O Assistente VÉRTICE IA já está estruturado e protegido no servidor! Para ativar respostas reais da IA, adicione sua chave `GEMINI_API_KEY` no arquivo `vertice/.env.local` e reinicie o servidor.",
      needsKey: true,
    });
  }

  // Contexto real enxuto do próprio usuário (protegido por RLS)
  let userContext = "";
  const todayISO = new Date().toISOString().slice(0, 10);

  if (mode === "financas") {
    const firstDay = `${todayISO.slice(0, 7)}-01`;
    const { data: txs } = await supabase
      .from("financial_transactions")
      .select("type, category, amount")
      .eq("user_id", user.id)
      .gte("transaction_date", firstDay);
    const list = txs ?? [];
    const rec = list
      .filter((t) => t.type === "receita")
      .reduce((a, b) => a + Number(b.amount), 0);
    const desp = list
      .filter((t) => t.type === "despesa")
      .reduce((a, b) => a + Number(b.amount), 0);
    userContext = `Resumo financeiro real do mês do usuário: Receitas R$ ${rec.toFixed(2)}, Despesas R$ ${desp.toFixed(2)}, Saldo R$ ${(rec - desp).toFixed(2)}, Total de lançamentos: ${list.length}.`;
  } else if (mode === "rotina") {
    const [{ data: tasks }, { data: goals }] = await Promise.all([
      supabase
        .from("tasks")
        .select("title, completed")
        .eq("user_id", user.id)
        .eq("due_date", todayISO)
        .limit(15),
      supabase
        .from("goals")
        .select("title, category, status")
        .eq("user_id", user.id)
        .eq("status", "em_andamento")
        .limit(8),
    ]);
    userContext = `Tarefas de hoje (${todayISO}): ${JSON.stringify(tasks ?? [])}. Objetivos em andamento: ${JSON.stringify(goals ?? [])}.`;
  } else if (mode === "estudos") {
    const { data: subjects } = await supabase
      .from("study_subjects")
      .select("name, schedule_info")
      .eq("user_id", user.id)
      .limit(12);
    userContext = `Matérias cadastradas pelo usuário: ${JSON.stringify(subjects ?? [])}.`;
  }

  const systemText = [
    SYSTEM_PROMPTS[mode],
    userContext ? `\n[Contexto atual do usuário]\n${userContext}` : "",
    body.extraContext ? `\n[Contexto da tela]\n${body.extraContext}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // Converte o histórico recente para o formato multi-turn oficial do Gemini
  const recentHistory = Array.isArray(body.history)
    ? body.history.slice(-12)
    : [];

  const contents = [
    ...recentHistory
      .filter((m) => m && typeof m.text === "string" && m.text.trim())
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text.trim() }],
      })),
    {
      role: "user",
      parts: [{ text: prompt }],
    },
  ];

  // Modelo mais rápido e estável primeiro, com fallback automático
  const candidateModels = [
    "gemini-flash-lite-latest",
    "gemini-3.8-flash",
    "gemini-3.5-flash",
  ];

  try {
    let lastStatus = 502;
    let lastErr = "";

    for (const model of candidateModels) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemText }],
            },
            contents,
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: 4096,
            },
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const reply =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text ?? "")
            .join("")
            .trim() ||
          "Não consegui gerar uma resposta agora. Tente reformular sua pergunta.";
        return NextResponse.json({ reply, model });
      }

      lastStatus = geminiRes.status;
      lastErr = (await geminiRes.text()).slice(0, 180);
      if (![404, 429, 500, 503].includes(geminiRes.status)) {
        break;
      }
    }

    return NextResponse.json(
      { error: `Erro ao consultar Gemini API (${lastStatus}): ${lastErr}` },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { error: "Falha de conexão ao consultar o serviço de IA." },
      { status: 500 }
    );
  }
}
