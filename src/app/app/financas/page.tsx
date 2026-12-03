import { createClient } from "@/lib/supabase/server";
import {
  FinancasModule,
  type SavingsGoalItem,
  type TransactionItem,
} from "@/components/modules/FinancasModule";

export default async function FinancasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const todayISO = new Date().toISOString().slice(0, 10);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const sixMonthsAgoISO = sixMonthsAgo.toISOString().slice(0, 10);

  const [profileRes, txRes, savingsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("enable_tithe_tracker")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("financial_transactions")
      .select("id, type, category, amount, description, transaction_date")
      .eq("user_id", user.id)
      .gte("transaction_date", sixMonthsAgoISO)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("savings_goals")
      .select("id, title, target_amount, current_amount, target_date")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const initialTransactions: TransactionItem[] = (txRes.data ?? []).map((t) => ({
    ...t,
    type: t.type as "receita" | "despesa",
    amount: Number(t.amount),
  }));

  const initialSavings: SavingsGoalItem[] = (savingsRes.data ?? []).map((s) => ({
    ...s,
    target_amount: Number(s.target_amount),
    current_amount: Number(s.current_amount),
  }));

  return (
    <FinancasModule
      userId={user.id}
      todayISO={todayISO}
      enableTitheTracker={profileRes.data?.enable_tithe_tracker ?? true}
      initialTransactions={initialTransactions}
      initialSavings={initialSavings}
    />
  );
}
