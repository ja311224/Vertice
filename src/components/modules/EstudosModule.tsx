"use client";

import { useState, type FormEvent } from "react";
import { BookMarked, Clock, GraduationCap, Plus, Trash2 } from "lucide-react";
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

export interface StudySubjectItem {
  id: string;
  name: string;
  schedule_info: string | null;
}

export interface StudySessionItem {
  id: string;
  subject_id: string;
  duration_minutes: number;
  notes: string | null;
  studied_at: string;
}

interface EstudosModuleProps {
  userId: string;
  initialSubjects: StudySubjectItem[];
  initialSessions: StudySessionItem[];
}

export function EstudosModule({
  userId,
  initialSubjects,
  initialSessions,
}: EstudosModuleProps) {
  const supabase = createClient();

  const [subjects, setSubjects] = useState<StudySubjectItem[]>(initialSubjects);
  const [sessions, setSessions] = useState<StudySessionItem[]>(initialSessions);

  const [subName, setSubName] = useState("");
  const [subSchedule, setSubSchedule] = useState("");

  const [sesSubjectId, setSesSubjectId] = useState(initialSubjects[0]?.id ?? "");
  const [sesMinutes, setSesMinutes] = useState("45");
  const [sesNotes, setSesNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAddSubject(e: FormEvent) {
    e.preventDefault();
    if (!subName.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("study_subjects")
      .insert({
        user_id: userId,
        name: subName.trim(),
        schedule_info: subSchedule.trim() || null,
      })
      .select("id, name, schedule_info")
      .single();

    if (!error && data) {
      setSubjects((prev) => [data, ...prev]);
      if (!sesSubjectId) setSesSubjectId(data.id);
      setSubName("");
      setSubSchedule("");
    }
    setBusy(false);
  }

  async function deleteSubject(id: string) {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    setSessions((prev) => prev.filter((ses) => ses.subject_id !== id));
    await supabase.from("study_subjects").delete().eq("id", id);
  }

  async function handleAddSession(e: FormEvent) {
    e.preventDefault();
    const minutes = Number(sesMinutes);
    if (!sesSubjectId || !minutes || minutes <= 0) return;

    setBusy(true);
    const { data, error } = await supabase
      .from("study_sessions")
      .insert({
        user_id: userId,
        subject_id: sesSubjectId,
        duration_minutes: minutes,
        notes: sesNotes.trim() || null,
      })
      .select("id, subject_id, duration_minutes, notes, studied_at")
      .single();

    if (!error && data) {
      setSessions((prev) => [data, ...prev]);
      setSesNotes("");
    }
    setBusy(false);
  }

  async function deleteSession(id: string) {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    await supabase.from("study_sessions").delete().eq("id", id);
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const totalMinutes = sessions.reduce((acc, s) => acc + s.duration_minutes, 0);
  const totalHoursLabel = (totalMinutes / 60).toFixed(1).replace(".", ",");

  const chartData = subjects.map((sub) => {
    const mins = sessions
      .filter((ses) => ses.subject_id === sub.id)
      .reduce((acc, ses) => acc + ses.duration_minutes, 0);
    return {
      materia: sub.name.length > 24 ? `${sub.name.slice(0, 24)}…` : sub.name,
      horas: Number((mins / 60).toFixed(1)),
    };
  });

  return (
    <div className="space-y-6 animate-aparecer">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#d3b77f]">
            Módulo 03
          </p>
          <h1 className="mt-1 text-2xl font-medium text-[#f4f5ef]">
            Meus Estudos
          </h1>
          <p className="mt-1 text-sm text-[#a9b3aa]">
            Matérias, cronogramas, sessões com controle de horas e evolução.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#527d5b]/40 bg-[#087a4a]/20 px-4 py-1.5 text-xs font-semibold text-[#a9c9a9]">
          <Clock className="h-3.5 w-3.5 text-[#d3b77f]" />
          Total acumulado: {totalHoursLabel}h
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Matérias & Cronograma */}
        <section className="vertice-glass rounded-2xl p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#d3b77f]" />
            <h2 className="text-base font-semibold text-[#f4f5ef]">
              Matérias &amp; Cronograma
            </h2>
          </div>

          <form onSubmit={handleAddSubject} className="space-y-2.5">
            <input
              type="text"
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Ex: Teologia, Hermenêutica, Geografia Bíblica..."
              className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={subSchedule}
                onChange={(e) => setSubSchedule(e.target.value)}
                placeholder="Horário (ex: Ter e Qui • 20h)"
                className="flex-1 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2 text-xs text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="vertice-btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                Criar
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {subjects.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#b5ceb5]/15 py-6 text-center text-xs text-[#829084]">
                Cadastre sua primeira matéria para começar a registrar horas.
              </p>
            ) : (
              subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 px-3.5 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#f4f5ef]">
                      {sub.name}
                    </p>
                    {sub.schedule_info && (
                      <p className="mt-0.5 text-[11px] text-[#829084]">
                        {sub.schedule_info}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSubject(sub.id)}
                    aria-label="Excluir matéria"
                    className="text-[#829084] hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Sessões + Gráfico */}
        <div className="space-y-6 lg:col-span-3">
          <section className="vertice-glass rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#a9c9a9]" />
              <h2 className="text-base font-semibold text-[#f4f5ef]">
                Registrar Sessão de Estudo
              </h2>
            </div>

            {subjects.length === 0 ? (
              <p className="text-xs text-[#829084]">
                Cadastre uma matéria ao lado para liberar o registro de sessões.
              </p>
            ) : (
              <form onSubmit={handleAddSession} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={sesSubjectId}
                    onChange={(e) => setSesSubjectId(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/80 px-3 py-2.5 text-sm text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <input
                      type="number"
                      min={5}
                      max={600}
                      required
                      value={sesMinutes}
                      onChange={(e) => setSesMinutes(e.target.value)}
                      placeholder="45"
                      aria-label="Duração em minutos"
                      className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 py-2.5 pl-3.5 pr-12 text-sm text-[#f4f5ef] focus:border-[#527d5b] focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#829084]">
                      min
                    </span>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={sesNotes}
                  onChange={(e) => setSesNotes(e.target.value)}
                  placeholder="Resumo ou anotações desta sessão (opcional)..."
                  className="w-full rounded-xl border border-[#b5ceb5]/20 bg-[#080d0b]/60 px-3.5 py-2.5 text-sm text-[#f4f5ef] placeholder:text-[#829084]/70 focus:border-[#527d5b] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="vertice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Salvar Sessão
                </button>
              </form>
            )}
          </section>

          {/* Gráfico de Horas por Matéria */}
          <section className="vertice-glass rounded-2xl p-5">
            <h2 className="mb-4 text-sm font-semibold text-[#f4f5ef]">
              Horas Estudadas por Matéria
            </h2>
            {chartData.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#829084]">
                Registre sessões para visualizar sua evolução nos estudos.
              </p>
            ) : (
              <div
                className="w-full"
                style={{ height: Math.max(190, chartData.length * 42) }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(181,206,181,0.1)" />
                    <XAxis
                      type="number"
                      tick={{ fill: "#829084", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit="h"
                    />
                    <YAxis
                      type="category"
                      dataKey="materia"
                      tick={{ fill: "#c5d4c5", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={140}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f1813",
                        border: "1px solid rgba(181,206,181,0.2)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#f4f5ef",
                      }}
                      formatter={(val) => [`${val ?? 0}h`, "Horas estudadas"]}
                    />
                    <Bar dataKey="horas" fill="#527d5b" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Histórico Recente */}
          {sessions.length > 0 && (
            <section className="vertice-glass rounded-2xl p-5 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#829084]">
                Sessões Recentes
              </h3>
              {sessions.slice(0, 8).map((ses) => (
                <div
                  key={ses.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#b5ceb5]/12 bg-[#080d0b]/45 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#f4f5ef]">
                      {subjectMap.get(ses.subject_id) ?? "Matéria"}{" "}
                      <span className="text-xs font-normal text-[#d3b77f]">
                        · {ses.duration_minutes} min
                      </span>
                    </p>
                    {ses.notes && (
                      <p className="mt-1 text-xs text-[#a9b3aa]">{ses.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSession(ses.id)}
                    aria-label="Excluir sessão"
                    className="text-[#829084] hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
