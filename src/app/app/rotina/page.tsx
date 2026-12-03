import { createClient } from "@/lib/supabase/server";
import {
  RotinaModule,
  type GoalItem,
  type GoalStepItem,
  type HabitItem,
  type TaskItem,
} from "@/components/modules/RotinaModule";

export default async function RotinaPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const params = await searchParams;
  const initialTab = params?.aba === "objetivos" ? "objetivos" : "rotina";
  const todayISO = new Date().toISOString().slice(0, 10);

  const [tasksRes, habitsRes, logsRes, goalsRes, stepsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_date, due_time, completed")
      .eq("user_id", user.id)
      .order("due_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("habits")
      .select("id, title, frequency, is_bible_habit")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("habit_logs")
      .select("habit_id")
      .eq("user_id", user.id)
      .eq("log_date", todayISO)
      .eq("completed", true),
    supabase
      .from("goals")
      .select("id, title, category, description, target_date, status")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("goal_steps")
      .select("id, goal_id, title, completed, order_index")
      .eq("user_id", user.id)
      .order("order_index", { ascending: true }),
  ]);

  return (
    <RotinaModule
      userId={user.id}
      todayISO={todayISO}
      initialTab={initialTab}
      initialTasks={(tasksRes.data ?? []) as TaskItem[]}
      initialHabits={(habitsRes.data ?? []) as HabitItem[]}
      initialCompletedHabitIds={(logsRes.data ?? []).map((l) => l.habit_id)}
      initialGoals={(goalsRes.data ?? []) as GoalItem[]}
      initialGoalSteps={(stepsRes.data ?? []) as GoalStepItem[]}
    />
  );
}
