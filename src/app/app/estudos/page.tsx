import { createClient } from "@/lib/supabase/server";
import {
  EstudosModule,
  type StudySessionItem,
  type StudySubjectItem,
} from "@/components/modules/EstudosModule";

export default async function EstudosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [subjectsRes, sessionsRes] = await Promise.all([
    supabase
      .from("study_subjects")
      .select("id, name, schedule_info")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("study_sessions")
      .select("id, subject_id, duration_minutes, notes, studied_at")
      .eq("user_id", user.id)
      .order("studied_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <EstudosModule
      userId={user.id}
      initialSubjects={(subjectsRes.data ?? []) as StudySubjectItem[]}
      initialSessions={(sessionsRes.data ?? []) as StudySessionItem[]}
    />
  );
}
