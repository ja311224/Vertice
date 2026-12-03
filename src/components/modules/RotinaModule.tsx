"use client";

import { useState, type FormEvent } from "react";
import {
  BookOpen,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Repeat,
  Target,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface TaskItem {
  id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  completed: boolean;
}

export interface HabitItem {
  id: string;
  title: string;
  frequency: "daily" | "weekly";
  is_bible_habit: boolean;
}

export interface GoalStepItem {
  id: string;
  goal_id: string;
  title: string;
  completed: boolean;
  order_index: number;
}

export interface GoalItem {
  id: string;
  title: string;
  category: "pessoal" | "profissional" | "espiritual" | "financeiro" | "estudos";
  description: string | null;
  target_date: string | null;
  status: "em_andamento" | "concluido";
}

interface RotinaModuleProps {
  userId: string;
  todayISO: string;
  initialTab?: "rotina" | "objetivos";
  initialTasks: TaskItem[];
  initialHabits: HabitItem[];
  initialCompletedHabitIds: string[];
  initialGoals: GoalItem[];
  initialGoalSteps: GoalStepItem[];
}

const CATEGORY_LABELS: Record<GoalItem["category"], string> = {
  pessoal: "Pessoal",
  profissional: "Profissional",
  espiritual: "Espiritual",
  financeiro: "Financeiro",
  estudos: "Estudos",
};

function formatDateBR(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function RotinaModule({
  userId,
  todayISO,
  initialTab = "rotina",
  initialTasks,
  initialHabits,
  initialCompletedHabitIds,
  initialGoals,
  initialGoalSteps,
}: RotinaModuleProps) {
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<"rotina" | "objetivos">(initialTab);
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [taskFilter, setTaskFilter] = useState<"todas" | "pendentes" | "concluidas">("todas");
  const [periodFilter, setPeriodFilter] = useState<"hoje" | "7dias" | "todas">("7dias");
  const [visibleCount, setVisibleCount] = useState(20);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDate, setTaskDate] = useState(todayISO);
  const [taskTime, setTaskTime] = useState("");

  const [habits, setHabits] = useState<HabitItem[]>(initialHabits);
  const [completedHabitIds, setCompletedHabitIds] = useState<Set<string>>(
    () => new Set(initialCompletedHabitIds)
  );
  const [habitTitle, setHabitTitle] = useState("");
  const [habitIsBible, setHabitIsBible] = useState(false);

  const [goals, setGoals] = useState<GoalItem[]>(initialGoals);
  const [steps, setSteps] = useState<GoalStepItem[]>(initialGoalSteps);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState<GoalItem["category"]>("espiritual");
  const [goalDescription, setGoalDescription] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [newStepByGoal, setNewStepByGoal] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);

  // --- TAREFAS ---
  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: userId,
        title: taskTitle.trim(),
        due_date: taskDate || todayISO,
        due_time: taskTime || null,
      })
      .select("id, title, due_date, due_time, completed")
      .single();

    if (!error && data) {
      setTasks((prev) => [data, ...prev]);
      setTaskTitle("");
      setTaskTime("");
    }
    setBusy(false);
  }

  async function toggleTask(task: TaskItem) {
    const next = !task.completed;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: next } : t))
    );
    await supabase.from("tasks").update({ completed: next }).eq("id", task.id);
  }

  async function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await supabase.from("tasks").delete().eq("id", id);
  }

  // --- HÁBITOS ---
  async function handleAddHabit(e: FormEvent) {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("habits")
      .insert({
        user_id: userId,
        title: habitTitle.trim(),
        frequency: "daily",
        is_bible_habit: habitIsBible,
      })
      .select("id, title, frequency, is_bible_habit")
      .single();

    if (!error && data) {
      setHabits((prev) => [data, ...prev]);
      setHabitTitle("");
      setHabitIsBible(false);
    }
    setBusy(false);
  }

  async function toggleHabitToday(habitId: string) {
    const isDone = completedHabitIds.has(habitId);
    const nextSet = new Set(completedHabitIds);
    if (isDone) {
      nextSet.delete(habitId);
      setCompletedHabitIds(nextSet);
      await supabase
        .from("habit_logs")
        .delete()
        .eq("habit_id", habitId)
        .eq("log_date", todayISO);
    } else {
      nextSet.add(habitId);
      setCompletedHabitIds(nextSet);
      await supabase.from("habit_logs").upsert({
        habit_id: habitId,
        user_id: userId,
        log_date: todayISO,
        completed: true,
      });
    }
  }

  async function deleteHabit(id: string) {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    await supabase.from("habits").delete().eq("id", id);
  }

  // --- OBJETIVOS & ETAPAS ---
  async function handleAddGoal(e: FormEvent) {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: userId,
        title: goalTitle.trim(),
        category: goalCategory,
        description: goalDescription.trim() || null,
        target_date: goalDate || null,
      })
      .select("id, title, category, description, target_date, status")
      .single();

    if (!error && data) {
      setGoals((prev) => [data, ...prev]);
      setGoalTitle("");
      setGoalDescription("");
      setGoalDate("");
    }
    setBusy(false);
  }

  async function toggleGoalStatus(goal: GoalItem) {
    const next: GoalItem["status"] =
      goal.status === "concluido" ? "em_andamento" : "concluido";
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, status: next } : g))
    );
    await supabase.from("goals").update({ status: next }).eq("id", goal.id);
  }

  async function deleteGoal(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setSteps((prev) => prev.filter((s) => s.goal_id !== id));
    await supabase.from("goals").delete().eq("id", id);
  }

  async function handleAddStep(goalId: string) {
    const title = (newStepByGoal[goalId] || "").trim();
    if (!title) return;
    const goalStepsCount = steps.filter((s) => s.goal_id === goalId).length;
    const { data, error } = await supabase
      .from("goal_steps")
      .insert({
        goal_id: goalId,
        user_id: userId,
        title,
        order_index: goalStepsCount,
      })
      .select("id, goal_id, title, completed, order_index")
      .single();

    if (!error && data) {
      setSteps((prev) => [...prev, data]);
      setNewStepByGoal((prev) => ({ ...prev, [goalId]: "" }));
    }
  }

  async function toggleStep(step: GoalStepItem) {
    const next = !step.completed;
    setSteps((prev) =>
      prev.map((s) => (s.id === step.id ? { ...s, completed: next } : s))
    );
    await supabase
      .from("goal_steps")
      .update({ completed: next })
      .eq("id", step.id);
  }

  async function deleteStep(id: string) {
    setSteps((prev) => prev.filter((s) => s.id !== id));
    await supabase.from("goal_steps").delete().eq("id", id);
  }

  const sevenDaysAgoISO = new Date(
    new Date(`${todayISO}T12:00:00`).getTime() - 7 * 86400000
  )
    .toISOString()
    .slice(0, 10);

  const filteredTasks = tasks.filter((t) => {
    if (periodFilter === "hoje" && t.due_date !== todayISO) return false;
    if (periodFilter === "7dias" && t.due_date < sevenDaysAgoISO) return false;
    if (taskFilter === "pendentes") return !t.completed;
    if (taskFilter === "concluidas") return t.completed;
    return true;
  });

  const visibleTasks = filteredTasks.slice(0, visibleCount);
  const hasMoreTasks = filteredTasks.length > visibleCount;

  return (
    <div className="space-y-6 animate-aparecer">
      {/* Cabeçalho e Alternador de Sub-abas */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#d3b77f]">
            Módulo 01
          </p>
          <h1 className="mt-1 text-2xl font-medium text-[#f4f5ef]">
            Minha Rotina &amp; Objetivos
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-[#b5ceb5]/15 bg-[#0a110e]/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("rotina")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === "rotina"
                ? "bg-[#087a4a]/30 text-[#f4f5ef]"
                : "text-[#829084] hover:text-[#f4f5ef]"
            }`}
          >
            <CalendarCheck2 className="h-3.5 w-3.5 text-[#d3b77f]" />
            Rotina &amp; Hábitos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("objetivos")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === "objetivos"
                ? "bg-[#087a4a]/30 text-[#f4f5ef]"
                : "text-[#829084] hover:text-[#f4f5ef]"
            }`}
          >
            <Target className="h-3.5 w-3.5 text-[#d3b77f]" />
            Meus Objetivos ({goals.length})
          </button>
        </div>
      </div>

      {activeTab === "rotina" ? (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Coluna Esquerda: Tarefas */}
          <section className="vertice-glass rounded-2xl p-5 lg:col-span-3 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[#f4f5ef]">Tarefas</h2>
                <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-[#829084]">
                  {filteredTasks.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["hoje", "Hoje"],
                    ["7dias", "7 dias"],
                    ["todas", "Todas"],
                  ] as const
                ).map(([p, label]) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPeriodFilter(p);
                      setVisibleCount(20);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      periodFilter === p
                        ? "border border-[#527d5b]/50 bg-[#087a4a]/25 text-[#a9c9a9]"
                        : "bg-white/[0.03] text-[#829084] hover:text-[#f4f5ef]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <span className="mx-0.5 self-center text-[#829084]/40">|</span>
                {(
                  [
                    ["todas", "Todas"],
                    ["pendentes", "Pendentes"],
                    ["concluidas", "Concluídas"],
                  ] as const
                ).map(([f, label]) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setTaskFilter(f);
                      setVisibleCount(20);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      taskFilter === f
                        ? "bg-[#087a4a]/30 text-[#d3b77f] border border-[#be9d5f]/35"
                        : "bg-white/[0.03] text-[#829084] hover:text-[#f4f5ef]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddTask} className="space-y-2.5">
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Nova tarefa (ex: Ler 2 Timóteo 4, pagar conta...)"
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-4 py-3 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3 py-2 text-xs text-[#c5d4c5] focus:border-[#527d5b] focus:outline-none"
                />
                <input
                  type="time"
                  value={taskTime}
                  onChange={(e) => setTaskTime(e.target.value)}
                  className="rounded-lg border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3 py-2 text-xs text-[#c5d4c5] focus:border-[#527d5b] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="vertice-btn-primary ml-auto inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {visibleTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#b5ceb5]/15 py-8 text-center text-xs text-[#829084]">
                  Nenhuma tarefa neste filtro. Adicione sua primeira atividade acima.
                </p>
              ) : (
                <>
                  {visibleTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 px-3.5 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTask(task)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#a9c9a9]" />
                        ) : (
                          <Circle className="h-5 w-5 shrink-0 text-[#829084]" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`truncate text-sm ${
                              task.completed
                                ? "text-[#829084] line-through"
                                : "text-[#f4f5ef]"
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-2 text-[11px] text-[#829084]">
                            <span>{formatDateBR(task.due_date)}</span>
                            {task.due_time && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {task.due_time.slice(0, 5)}
                              </span>
                            )}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label="Excluir tarefa"
                        className="text-[#829084] transition hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {hasMoreTasks && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + 20)}
                      className="vertice-btn-secondary w-full rounded-xl py-2.5 text-xs font-semibold"
                    >
                      Carregar mais tarefas ({filteredTasks.length - visibleCount}{" "}
                      restantes)
                    </button>
                  )}
                </>
              )}
            </div>
          </section>

          {/* Coluna Direita: Hábitos Recorrentes */}
          <section className="vertice-glass rounded-2xl p-5 lg:col-span-2 space-y-5">
            <div className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-[#d3b77f]" />
              <h2 className="text-base font-semibold text-[#f4f5ef]">
                Hábitos de Hoje
              </h2>
            </div>

            <form onSubmit={handleAddHabit} className="space-y-2.5">
              <input
                type="text"
                required
                value={habitTitle}
                onChange={(e) => setHabitTitle(e.target.value)}
                placeholder="Novo hábito diário (ex: Oração matinal)"
                className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-[#a9b3aa] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={habitIsBible}
                    onChange={(e) => setHabitIsBible(e.target.checked)}
                    className="accent-[#087a4a]"
                  />
                  Hábito Bíblico
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="vertice-btn-secondary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Criar
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {habits.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#b5ceb5]/15 py-6 text-center text-xs text-[#829084]">
                  Crie hábitos recorrentes para acompanhar sua constância diária.
                </p>
              ) : (
                habits.map((habit) => {
                  const done = completedHabitIds.has(habit.id);
                  return (
                    <div
                      key={habit.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 transition ${
                        done
                          ? "border-[#527d5b]/45 bg-[#087a4a]/20"
                          : "border-[#b5ceb5]/12 bg-[#080d0b]/45"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleHabitToday(habit.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            done
                              ? "border-[#a9c9a9] bg-[#087a4a] text-white"
                              : "border-[#829084]/50"
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span className="truncate text-sm text-[#f4f5ef]">
                          {habit.title}
                        </span>
                        {habit.is_bible_habit && (
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#d3b77f]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.id)}
                        aria-label="Excluir hábito"
                        className="text-[#829084] transition hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      ) : (
        /* ABA OBJETIVOS */
        <div className="space-y-6">
          <form
            onSubmit={handleAddGoal}
            className="vertice-glass rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-[#f4f5ef]">
              Novo Objetivo
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Ex: Ler o Novo Testamento em 90 dias"
                className="sm:col-span-2 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-4 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <select
                value={goalCategory}
                onChange={(e) =>
                  setGoalCategory(e.target.value as GoalItem["category"])
                }
                className="rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/80 px-3 py-2.5 text-sm text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={goalDescription}
                onChange={(e) => setGoalDescription(e.target.value)}
                placeholder="Descrição ou motivação (opcional)"
                className="sm:col-span-2 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-4 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="flex-1 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3 py-2 text-xs text-[#c5d4c5] focus:border-[#527d5b] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="vertice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Criar
                </button>
              </div>
            </div>
          </form>

          {goals.length === 0 ? (
            <div className="vertice-glass rounded-2xl p-10 text-center text-xs text-[#829084]">
              Nenhum objetivo cadastrado ainda. Defina sua primeira meta acima e
              divida em etapas!
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {goals.map((goal) => {
                const goalSteps = steps.filter((s) => s.goal_id === goal.id);
                const doneSteps = goalSteps.filter((s) => s.completed).length;
                const progress =
                  goal.status === "concluido"
                    ? 100
                    : goalSteps.length > 0
                      ? Math.round((doneSteps / goalSteps.length) * 100)
                      : 0;

                return (
                  <div
                    key={goal.id}
                    className="vertice-glass rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block rounded-full border border-[#be9d5f]/35 px-2.5 py-0.5 text-[10px] font-medium text-[#d3b77f]">
                          {CATEGORY_LABELS[goal.category]}
                        </span>
                        <h3 className="mt-2 text-base font-semibold text-[#f4f5ef]">
                          {goal.title}
                        </h3>
                        {goal.description && (
                          <p className="mt-1 text-xs text-[#a9b3aa]">
                            {goal.description}
                          </p>
                        )}
                        {goal.target_date && (
                          <p className="mt-1 text-[11px] text-[#829084]">
                            Prazo: {formatDateBR(goal.target_date)}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleGoalStatus(goal)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            goal.status === "concluido"
                              ? "border-[#527d5b] bg-[#087a4a]/30 text-[#a9c9a9]"
                              : "border-[#b5ceb5]/20 text-[#a9b3aa] hover:border-[#d3b77f]/50"
                          }`}
                        >
                          {goal.status === "concluido" ? "Concluído" : "Concluir"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteGoal(goal.id)}
                          aria-label="Excluir objetivo"
                          className="text-[#829084] transition hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex justify-between text-[11px] text-[#a9b3aa]">
                        <span>Progresso</span>
                        <span className="font-semibold text-[#d3b77f]">
                          {progress}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#527d5b] to-[#d3b77f] transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Etapas */}
                    <div className="space-y-2 border-t border-[#b5ceb5]/10 pt-3">
                      {goalSteps.map((step) => (
                        <div
                          key={step.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => toggleStep(step)}
                            className="flex items-center gap-2 text-left"
                          >
                            {step.completed ? (
                              <CheckCircle2 className="h-4 w-4 text-[#a9c9a9]" />
                            ) : (
                              <Circle className="h-4 w-4 text-[#829084]" />
                            )}
                            <span
                              className={
                                step.completed
                                  ? "text-[#829084] line-through"
                                  : "text-[#c5d4c5]"
                              }
                            >
                              {step.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStep(step.id)}
                            aria-label="Excluir etapa"
                            className="text-[#829084] hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}

                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={newStepByGoal[goal.id] ?? ""}
                          onChange={(e) =>
                            setNewStepByGoal((prev) => ({
                              ...prev,
                              [goal.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddStep(goal.id);
                            }
                          }}
                          placeholder="Adicionar etapa..."
                          className="flex-1 rounded-lg border border-[#b5ceb5]/15 bg-[#080d0b]/50 px-3 py-1.5 text-xs text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddStep(goal.id)}
                          className="vertice-btn-secondary rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
