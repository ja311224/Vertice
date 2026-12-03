import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarCheck2,
  Flame,
  GraduationCap,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

function getGreeting(hour: number) {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function formatBRL(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const now = new Date();
  const todayISO = now.toISOString().slice(0, 10);
  const firstDayOfMonth = `${todayISO.slice(0, 7)}-01`;
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).toISOString();

  const [
    profileRes,
    tasksRes,
    goalsRes,
    finRes,
    subjectsRes,
    sessionsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, bible_streak, enable_tithe_tracker")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("tasks")
      .select("id, completed")
      .eq("user_id", user.id)
      .eq("due_date", todayISO),
    supabase.from("goals").select("id, status").eq("user_id", user.id),
    supabase
      .from("financial_transactions")
      .select("type, amount")
      .eq("user_id", user.id)
      .gte("transaction_date", firstDayOfMonth),
    supabase.from("study_subjects").select("id").eq("user_id", user.id),
    supabase
      .from("study_sessions")
      .select("duration_minutes")
      .eq("user_id", user.id)
      .gte("studied_at", sevenDaysAgo),
  ]);

  const profile = profileRes.data;
  const displayName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Amigo";

  const tasks = tasksRes.data ?? [];
  const tasksDone = tasks.filter((t) => t.completed).length;
  const tasksTotal = tasks.length;
  const tasksPct = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;

  const goals = goalsRes.data ?? [];
  const goalsDone = goals.filter((g) => g.status === "concluido").length;
  const goalsTotal = goals.length;
  const goalsPct = goalsTotal > 0 ? Math.round((goalsDone / goalsTotal) * 100) : 0;

  const transactions = finRes.data ?? [];
  const totalReceitas = transactions
    .filter((t) => t.type === "receita")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const totalDespesas = transactions
    .filter((t) => t.type === "despesa")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const saldoMes = totalReceitas - totalDespesas;
  const titheEstimate = totalReceitas * 0.1;

  const totalSubjects = (subjectsRes.data ?? []).length;
  const weeklyMinutes = (sessionsRes.data ?? []).reduce(
    (acc, s) => acc + Number(s.duration_minutes),
    0
  );
  const weeklyHours = (weeklyMinutes / 60).toFixed(1).replace(".", ",");

  const greeting = getGreeting(now.getHours());
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(now);

  return (
    <div className="space-y-6 animate-aparecer">
      {/* Cabeçalho de Saudação */}
      <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs capitalize tracking-wide text-[#829084]">
            {formattedDate}
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[#f4f5ef] sm:text-3xl">
            {greeting},{" "}
            <span className="text-[#a9c9a9]">{displayName.split(" ")[0]}</span>.
          </h1>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#be9d5f]/35 bg-[#b18a43]/12 px-3.5 py-1.5 text-xs font-medium text-[#d3b77f]">
          <Flame className="h-3.5 w-3.5" />
          Constância Bíblica: {profile?.bible_streak ?? 0} dias
        </div>
      </section>

      {/* Cartão Destaque — Jornada Bíblica do Dia */}
      <section className="vertice-glass relative overflow-hidden rounded-[22px] p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#087a4a]/25 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#be9d5f]/35 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-[#d3b77f]">
              <Sparkles className="h-3 w-3" />
              PALAVRA &amp; SANTIFICAÇÃO HOJE
            </div>
            <h2 className="font-serif text-2xl font-medium leading-snug text-[#f4f5ef] sm:text-[26px]">
              &ldquo;Combati o bom combate, acabei a carreira, guardei a fé.&rdquo;
            </h2>
            <p className="mt-1.5 text-xs text-[#a9b3aa]">
              2 Timóteo 4:7 · Perseverança e fidelidade até o fim — acesse seu leitor
              bíblico, contexto histórico e aplicação pentecostal.
            </p>
          </div>

          <Link
            href="/app/biblia"
            className="vertice-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold"
          >
            <BookOpen className="h-4 w-4" />
            Abrir Bíblia &amp; Estudo
          </Link>
        </div>
      </section>

      {/* Grade de 4 Indicadores Principais */}
      <section className="grid gap-4 sm:grid-cols-2">
        {/* Card 1 — Minha Rotina */}
        <Link
          href="/app/rotina"
          className="vertice-glass group rounded-2xl p-5 transition hover:border-[#527d5b]/50"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#087a4a]/20 text-[#a9c9a9]">
                <CalendarCheck2 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#f4f5ef]">
                  Tarefas de Hoje
                </h3>
                <p className="text-[11px] text-[#829084]">Minha Rotina</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#829084] transition group-hover:text-[#d3b77f]" />
          </div>

          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-semibold text-[#f4f5ef]">
              {tasksDone}
              <span className="text-sm font-normal text-[#829084]">
                /{tasksTotal}
              </span>
            </p>
            <span className="text-xs font-medium text-[#a9c9a9]">
              {tasksPct}% concluído
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#527d5b] to-[#d3b77f] transition-all"
              style={{ width: `${tasksPct}%` }}
            />
          </div>
        </Link>

        {/* Card 2 — Meus Objetivos */}
        <Link
          href="/app/rotina?aba=objetivos"
          className="vertice-glass group rounded-2xl p-5 transition hover:border-[#527d5b]/50"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b18a43]/20 text-[#d3b77f]">
                <Target className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#f4f5ef]">
                  Meus Objetivos
                </h3>
                <p className="text-[11px] text-[#829084]">Metas e Etapas</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#829084] transition group-hover:text-[#d3b77f]" />
          </div>

          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-semibold text-[#f4f5ef]">
              {goalsDone}
              <span className="text-sm font-normal text-[#829084]">
                /{goalsTotal}
              </span>
            </p>
            <span className="text-xs font-medium text-[#d3b77f]">
              {goalsPct}% alcançado
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b18a43] to-[#d3b77f] transition-all"
              style={{ width: `${goalsPct}%` }}
            />
          </div>
        </Link>

        {/* Card 3 — Minhas Finanças */}
        <Link
          href="/app/financas"
          className="vertice-glass group rounded-2xl p-5 transition hover:border-[#527d5b]/50"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#087a4a]/20 text-[#a9c9a9]">
                <Wallet className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#f4f5ef]">
                  Resumo Financeiro
                </h3>
                <p className="text-[11px] text-[#829084]">Saldo do mês atual</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#829084] transition group-hover:text-[#d3b77f]" />
          </div>

          <p className="text-2xl font-semibold text-[#f4f5ef]">
            {formatBRL(saldoMes)}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#829084]">
            <span>Receitas: {formatBRL(totalReceitas)}</span>
            {profile?.enable_tithe_tracker && (
              <span className="text-[#d3b77f]">
                Ref. Dízimo (10%): {formatBRL(titheEstimate)}
              </span>
            )}
          </div>
        </Link>

        {/* Card 4 — Meus Estudos */}
        <Link
          href="/app/estudos"
          className="vertice-glass group rounded-2xl p-5 transition hover:border-[#527d5b]/50"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b18a43]/20 text-[#d3b77f]">
                <GraduationCap className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#f4f5ef]">
                  Meus Estudos
                </h3>
                <p className="text-[11px] text-[#829084]">Últimos 7 dias</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#829084] transition group-hover:text-[#d3b77f]" />
          </div>

          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-semibold text-[#f4f5ef]">
              {weeklyHours}h
            </p>
            <span className="text-xs text-[#a9b3aa]">
              {totalSubjects} {totalSubjects === 1 ? "matéria" : "matérias"}
            </span>
          </div>

          <p className="mt-2.5 text-[11px] text-[#829084]">
            Organize cronogramas, sessões e trilhas teológicas.
          </p>
        </Link>
      </section>
    </div>
  );
}
