"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  HeartHandshake,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createClient } from "@/lib/supabase/client";

export interface TransactionItem {
  id: string;
  type: "receita" | "despesa";
  category: string;
  amount: number;
  description: string | null;
  transaction_date: string;
}

export interface SavingsGoalItem {
  id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
}

interface FinancasModuleProps {
  userId: string;
  todayISO: string;
  enableTitheTracker: boolean;
  initialTransactions: TransactionItem[];
  initialSavings: SavingsGoalItem[];
}

const INCOME_CATEGORIES = ["Salário", "Freelance", "Negócio", "Investimentos", "Outros"];
const EXPENSE_CATEGORIES = [
  "Dízimo",
  "Oferta",
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Educação",
  "Lazer",
  "Outros",
];

function formatBRL(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(v);
}

function formatDateBR(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function FinancasModule({
  userId,
  todayISO,
  enableTitheTracker,
  initialTransactions,
  initialSavings,
}: FinancasModuleProps) {
  const supabase = createClient();

  const [transactions, setTransactions] =
    useState<TransactionItem[]>(initialTransactions);
  const [selectedMonth, setSelectedMonth] = useState<string>(
    todayISO.slice(0, 7)
  );
  const [savings, setSavings] = useState<SavingsGoalItem[]>(initialSavings);

  const [txType, setTxType] = useState<"receita" | "despesa">("despesa");
  const [txCategory, setTxCategory] = useState("Alimentação");
  const [txAmount, setTxAmount] = useState("");
  const [txDesc, setTxDesc] = useState("");
  const [txDate, setTxDate] = useState(todayISO);

  const [savTitle, setSavTitle] = useState("");
  const [savTarget, setSavTarget] = useState("");
  const [savDate, setSavDate] = useState("");
  const [depositByGoal, setDepositByGoal] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);

  const categories = txType === "receita" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function switchType(nextType: "receita" | "despesa") {
    setTxType(nextType);
    setTxCategory(
      nextType === "receita" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
  }

  async function handleAddTx(e: FormEvent) {
    e.preventDefault();
    const numeric = Number(txAmount.replace(",", "."));
    if (!numeric || numeric <= 0) return;

    setBusy(true);
    const { data, error } = await supabase
      .from("financial_transactions")
      .insert({
        user_id: userId,
        type: txType,
        category: txCategory,
        amount: numeric,
        description: txDesc.trim() || null,
        transaction_date: txDate || todayISO,
      })
      .select("id, type, category, amount, description, transaction_date")
      .single();

    if (!error && data) {
      setTransactions((prev) => [
        { ...data, amount: Number(data.amount) },
        ...prev,
      ]);
      setTxAmount("");
      setTxDesc("");
    }
    setBusy(false);
  }

  async function deleteTx(id: string) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    await supabase.from("financial_transactions").delete().eq("id", id);
  }

  async function handleAddSaving(e: FormEvent) {
    e.preventDefault();
    const target = Number(savTarget.replace(",", "."));
    if (!savTitle.trim() || !target || target <= 0) return;

    setBusy(true);
    const { data, error } = await supabase
      .from("savings_goals")
      .insert({
        user_id: userId,
        title: savTitle.trim(),
        target_amount: target,
        current_amount: 0,
        target_date: savDate || null,
      })
      .select("id, title, target_amount, current_amount, target_date")
      .single();

    if (!error && data) {
      setSavings((prev) => [
        {
          ...data,
          target_amount: Number(data.target_amount),
          current_amount: Number(data.current_amount),
        },
        ...prev,
      ]);
      setSavTitle("");
      setSavTarget("");
      setSavDate("");
    }
    setBusy(false);
  }

  async function handleDeposit(goal: SavingsGoalItem) {
    const add = Number((depositByGoal[goal.id] || "").replace(",", "."));
    if (!add || add <= 0) return;

    const nextAmount = Number(goal.current_amount) + add;
    setSavings((prev) =>
      prev.map((g) =>
        g.id === goal.id ? { ...g, current_amount: nextAmount } : g
      )
    );
    setDepositByGoal((prev) => ({ ...prev, [goal.id]: "" }));
    await supabase
      .from("savings_goals")
      .update({ current_amount: nextAmount })
      .eq("id", goal.id);
  }

  async function deleteSaving(id: string) {
    setSavings((prev) => prev.filter((s) => s.id !== id));
    await supabase.from("savings_goals").delete().eq("id", id);
  }

  // Meses disponíveis nos lançamentos + mês atual
  const availableMonths = Array.from(
    new Set([
      todayISO.slice(0, 7),
      ...transactions.map((t) => t.transaction_date.slice(0, 7)),
    ])
  ).sort((a, b) => (a < b ? 1 : -1));

  function formatMonthLabel(ym: string) {
    const [y, m] = ym.split("-");
    const date = new Date(Number(y), Number(m) - 1, 1);
    return new Intl.DateTimeFormat("pt-BR", {
      month: "short",
      year: "numeric",
    }).format(date);
  }

  const monthTransactions =
    selectedMonth === "todos"
      ? transactions
      : transactions.filter((t) => t.transaction_date.startsWith(selectedMonth));

  const totalReceitas = monthTransactions
    .filter((t) => t.type === "receita")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const totalDespesas = monthTransactions
    .filter((t) => t.type === "despesa")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const saldo = totalReceitas - totalDespesas;

  const titheEstimate = totalReceitas * 0.1;
  const titheAndOfferings = monthTransactions
    .filter(
      (t) =>
        t.type === "despesa" &&
        (t.category === "Dízimo" || t.category === "Oferta")
    )
    .reduce((acc, t) => acc + Number(t.amount), 0);

  // Dados para gráfico por categoria (despesas do mês selecionado)
  const expenseByCategoryMap = new Map<string, number>();
  monthTransactions
    .filter((t) => t.type === "despesa")
    .forEach((t) => {
      expenseByCategoryMap.set(
        t.category,
        (expenseByCategoryMap.get(t.category) ?? 0) + Number(t.amount)
      );
    });

  const chartData = Array.from(expenseByCategoryMap.entries()).map(
    ([categoria, valor]) => ({ categoria, valor })
  );

  return (
    <div className="space-y-6 animate-aparecer">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#d3b77f]">
            Módulo 02
          </p>
          <h1 className="mt-1 text-2xl font-medium text-[#f4f5ef]">
            Minhas Finanças
          </h1>
          <p className="mt-1 text-sm text-[#a9b3aa]">
            Mordomia financeira: receitas, despesas, metas de economia e histórico
            mensal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#b5ceb5]/15 bg-[#0a110e]/70 p-1">
          {availableMonths.map((ym) => (
            <button
              key={ym}
              type="button"
              onClick={() => setSelectedMonth(ym)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                selectedMonth === ym
                  ? "bg-[#087a4a]/30 text-[#d3b77f]"
                  : "text-[#829084] hover:text-[#f4f5ef]"
              }`}
            >
              {formatMonthLabel(ym)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedMonth("todos")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              selectedMonth === "todos"
                ? "bg-[#087a4a]/30 text-[#d3b77f]"
                : "text-[#829084] hover:text-[#f4f5ef]"
            }`}
          >
            Todos
          </button>
        </div>
      </div>

      {/* Cartões Resumo */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="vertice-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#829084]">
            <span>Saldo do Mês</span>
            <Wallet className="h-4 w-4 text-[#d3b77f]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#f4f5ef]">
            {formatBRL(saldo)}
          </p>
        </div>

        <div className="vertice-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#829084]">
            <span>Receitas</span>
            <ArrowUpCircle className="h-4 w-4 text-[#a9c9a9]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#a9c9a9]">
            {formatBRL(totalReceitas)}
          </p>
        </div>

        <div className="vertice-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#829084]">
            <span>Despesas</span>
            <ArrowDownCircle className="h-4 w-4 text-[#d3b77f]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#f4f5ef]">
            {formatBRL(totalDespesas)}
          </p>
        </div>

        {enableTitheTracker && (
          <div className="vertice-glass rounded-2xl border-[#be9d5f]/30 p-4">
            <div className="flex items-center justify-between text-xs text-[#d3b77f]">
              <span>Dízimo (10%) &amp; Ofertas</span>
              <HeartHandshake className="h-4 w-4 text-[#d3b77f]" />
            </div>
            <p className="mt-2 text-xl font-semibold text-[#d3b77f]">
              {formatBRL(titheEstimate)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#829084]">
              Lançado no mês: {formatBRL(titheAndOfferings)}
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Lançamento + Histórico */}
        <section className="vertice-glass rounded-2xl p-5 lg:col-span-3 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#f4f5ef]">
              Novo Lançamento
            </h2>
            <div className="inline-flex rounded-lg border border-[#b5ceb5]/15 bg-[#080d0b]/60 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => switchType("despesa")}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  txType === "despesa"
                    ? "bg-[#b18a43]/30 text-[#d3b77f]"
                    : "text-[#829084]"
                }`}
              >
                Despesa
              </button>
              <button
                type="button"
                onClick={() => switchType("receita")}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  txType === "receita"
                    ? "bg-[#087a4a]/35 text-[#a9c9a9]"
                    : "text-[#829084]"
                }`}
              >
                Receita
              </button>
            </div>
          </div>

          <form onSubmit={handleAddTx} className="grid gap-3 sm:grid-cols-2">
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/80 px-3 py-2.5 text-sm text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input
              type="text"
              inputMode="decimal"
              required
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="Valor em R$ (ex: 150,00)"
              className="rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-4 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
            />

            <input
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="Descrição (opcional)"
              className="rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-4 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
            />

            <div className="flex gap-2">
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="flex-1 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3 py-2 text-xs text-[#c5d4c5] focus:border-[#527d5b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="vertice-btn-primary inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                Lançar
              </button>
            </div>
          </form>

          {/* Lista de Movimentações */}
          <div className="space-y-2 border-t border-[#b5ceb5]/10 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#829084]">
              Movimentações ({monthTransactions.length})
            </h3>
            {monthTransactions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#b5ceb5]/15 py-6 text-center text-xs text-[#829084]">
                Nenhum lançamento registrado neste período.
              </p>
            ) : (
              monthTransactions.slice(0, 30).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#f4f5ef]">
                      {tx.category}
                      {tx.description ? ` · ${tx.description}` : ""}
                    </p>
                    <p className="text-[11px] text-[#829084]">
                      {formatDateBR(tx.transaction_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-semibold ${
                        tx.type === "receita"
                          ? "text-[#a9c9a9]"
                          : "text-[#d3b77f]"
                      }`}
                    >
                      {tx.type === "receita" ? "+" : "-"}{" "}
                      {formatBRL(Number(tx.amount))}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteTx(tx.id)}
                      aria-label="Excluir lançamento"
                      className="text-[#829084] hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Coluna Direita: Gráfico + Metas de Economia */}
        <div className="space-y-6 lg:col-span-2">
          <section className="vertice-glass rounded-2xl p-5">
            <h2 className="mb-4 text-sm font-semibold text-[#f4f5ef]">
              Despesas por Categoria
            </h2>
            {chartData.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#829084]">
                Lance despesas para visualizar o gráfico financeiro.
              </p>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(181,206,181,0.1)" />
                    <XAxis
                      dataKey="categoria"
                      tick={{ fill: "#829084", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#829084", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f1813",
                        border: "1px solid rgba(181,206,181,0.2)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#f4f5ef",
                      }}
                      formatter={(val) => formatBRL(Number(val ?? 0))}
                    />
                    <Bar dataKey="valor" fill="#d3b77f" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="vertice-glass rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <PiggyBank className="h-4 w-4 text-[#d3b77f]" />
              <h2 className="text-sm font-semibold text-[#f4f5ef]">
                Metas de Economia
              </h2>
            </div>

            <form onSubmit={handleAddSaving} className="space-y-2">
              <input
                type="text"
                required
                value={savTitle}
                onChange={(e) => setSavTitle(e.target.value)}
                placeholder="Ex: Reserva de emergência"
                className="w-full rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3 py-2 text-xs text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={savTarget}
                  onChange={(e) => setSavTarget(e.target.value)}
                  placeholder="Meta R$"
                  className="w-1/2 rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3 py-2 text-xs text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
                />
                <input
                  type="date"
                  value={savDate}
                  onChange={(e) => setSavDate(e.target.value)}
                  className="w-1/2 rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-2.5 py-2 text-xs text-[#c5d4c5] focus:border-[#527d5b] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="vertice-btn-secondary w-full rounded-lg py-2 text-xs font-semibold"
              >
                + Criar Meta
              </button>
            </form>

            <div className="space-y-3">
              {savings.map((goal) => {
                const pct = Math.min(
                  100,
                  Math.round(
                    (Number(goal.current_amount) / Number(goal.target_amount)) *
                      100
                  )
                );
                return (
                  <div
                    key={goal.id}
                    className="rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#f4f5ef]">
                        {goal.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => deleteSaving(goal.id)}
                        aria-label="Excluir meta"
                        className="text-[#829084] hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#a9b3aa]">
                      <span>
                        {formatBRL(Number(goal.current_amount))} /{" "}
                        {formatBRL(Number(goal.target_amount))}
                      </span>
                      <span className="text-[#d3b77f] font-semibold">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#527d5b] to-[#d3b77f]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={depositByGoal[goal.id] ?? ""}
                        onChange={(e) =>
                          setDepositByGoal((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        placeholder="Aportar R$"
                        className="flex-1 rounded-lg border border-[#b5ceb5]/15 bg-[#080d0b]/60 px-2.5 py-1 text-xs text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeposit(goal)}
                        className="vertice-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-bold"
                      >
                        + Somar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
