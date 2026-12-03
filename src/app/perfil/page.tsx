import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { VerticeBackdrop } from "@/components/VerticeBackdrop";
import { ProfileForm } from "@/components/ProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, enable_tithe_tracker, font_size_preference")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <VerticeBackdrop>
      <main className="vertice-glass animate-aparecer w-full max-w-[520px] rounded-[22px] p-7 sm:p-9">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 text-xs text-[#829084] transition hover:text-[#f4f5ef]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao Painel
          </Link>
          <SignOutButton />
        </div>

        <h1 className="text-2xl font-medium tracking-tight text-[#f4f5ef]">
          Perfil e Preferências
        </h1>
        <p className="mt-1 mb-6 text-sm text-[#a9b3aa]">
          Personalize sua conta no VÉRTICE.
        </p>

        <ProfileForm
          userId={user.id}
          email={user.email ?? ""}
          initialFullName={
            profile?.full_name ??
            (user.user_metadata?.full_name as string | undefined) ??
            ""
          }
          initialTitheTracker={profile?.enable_tithe_tracker ?? true}
          initialFontSize={
            (profile?.font_size_preference as "small" | "medium" | "large") ??
            "medium"
          }
        />
      </main>
    </VerticeBackdrop>
  );
}
