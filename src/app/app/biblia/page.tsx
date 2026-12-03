import { createClient } from "@/lib/supabase/server";
import {
  BibliaModule,
  type BibleBookItem,
  type BibleVerseItem,
  type DevotionalNoteItem,
  type PlanDayItem,
  type PrayerItem,
} from "@/components/modules/BibliaModule";
import type { BiblicalLocationItem } from "@/components/modules/BiblicalMap";

export default async function BibliaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [
    profileRes,
    booksRes,
    versesRes,
    highlightsRes,
    plansRes,
    daysRes,
    progressRes,
    locationsRes,
    prayersRes,
    notesRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("font_size_preference")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("bible_books")
      .select("id, name, abbrev, testament, chapters_count")
      .order("id", { ascending: true }),
    supabase
      .from("bible_verses")
      .select("id, book_id, chapter, verse, content")
      .order("book_id", { ascending: true })
      .order("chapter", { ascending: true })
      .order("verse", { ascending: true }),
    supabase
      .from("verse_highlights")
      .select("verse_id, color")
      .eq("user_id", user.id),
    supabase.from("reading_plans").select("id, title").limit(1),
    supabase
      .from("reading_plan_days")
      .select(
        "id, day_number, passage_ref, devotional_title, historical_context, pentecostal_application, practical_application, reflection_question"
      )
      .order("day_number", { ascending: true }),
    supabase
      .from("user_reading_progress")
      .select("plan_day_id")
      .eq("user_id", user.id)
      .eq("completed", true),
    supabase
      .from("biblical_locations")
      .select(
        "id, name, region, latitude, longitude, historical_summary, key_verses"
      )
      .order("name", { ascending: true }),
    supabase
      .from("prayer_requests")
      .select("id, title, description, answered, answered_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("devotional_notes")
      .select("id, reference_key, content, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);

  const initialHighlights: Record<number, "gold" | "emerald"> = {};
  (highlightsRes.data ?? []).forEach((h) => {
    initialHighlights[Number(h.verse_id)] = h.color as "gold" | "emerald";
  });

  return (
    <BibliaModule
      userId={user.id}
      fontSizePreference={
        (profileRes.data?.font_size_preference as
          | "small"
          | "medium"
          | "large") ?? "medium"
      }
      initialBooks={(booksRes.data ?? []) as BibleBookItem[]}
      initialVerses={(versesRes.data ?? []) as BibleVerseItem[]}
      initialHighlights={initialHighlights}
      initialPlanTitle={
        plansRes.data?.[0]?.title ?? "Pilares da Jornada Espiritual"
      }
      initialPlanDays={(daysRes.data ?? []) as PlanDayItem[]}
      initialCompletedDayIds={(progressRes.data ?? []).map(
        (p) => p.plan_day_id
      )}
      initialLocations={(locationsRes.data ?? []) as BiblicalLocationItem[]}
      initialPrayers={(prayersRes.data ?? []) as PrayerItem[]}
      initialNotes={(notesRes.data ?? []) as DevotionalNoteItem[]}
    />
  );
}
