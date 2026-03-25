import type { Json } from "@/types/database";
import { MOCK_SESSIONS } from "@/lib/mockData";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type DashboardSessionMetrics = {
  avg_reaction_time_ms: number;
  avg_discovery_time_ms: number;
  avg_eye_hand_latency_ms: number;
  avg_precision_px: number;
  neglect_index: number;
  coverage_percent: number;
  asymmetry_reaction: number;
  fatigue_detected: boolean;
};

export type DashboardSession = {
  id: string;
  date: string;
  duration_seconds: number;
  total_reps: number;
  completed_reps: number;
  end_reason: string;
  metrics: DashboardSessionMetrics;
  heatmap_grid: number[][] | null;
};

function n(v: number | null | undefined, fallback: number): number {
  return v != null && Number.isFinite(v) ? v : fallback;
}

function parseHeatmapGrid(raw: Json | null): number[][] | null {
  if (raw == null || !Array.isArray(raw) || raw.length === 0) return null;
  const first = raw[0];
  if (!Array.isArray(first)) return null;
  return raw as number[][];
}

type MetricsRow = {
  avg_reaction_time_ms: number | null;
  avg_discovery_time_ms: number | null;
  avg_eye_hand_latency_ms: number | null;
  avg_precision_px: number | null;
  neglect_index: number | null;
  coverage_percent: number | null;
  asymmetry_reaction: number | null;
  fatigue_detected: boolean | null;
  heatmap_grid: Json | null;
  created_at: string | null;
};

function pickLatestMetric(rows: MetricsRow[] | MetricsRow | null): MetricsRow | null {
  if (!rows) return null;
  const list = Array.isArray(rows) ? rows : [rows];
  if (list.length === 0) return null;
  return [...list].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  })[0];
}

function mapSessionRow(row: {
  id: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  total_reps: number | null;
  completed_reps: number | null;
  end_reason: string | null;
  session_metrics: MetricsRow[] | MetricsRow | null;
}): DashboardSession | null {
  const m = pickLatestMetric(row.session_metrics);
  if (!m) return null;

  const ended = row.ended_at ?? row.started_at;
  const date = ended.split("T")[0] ?? row.started_at.split("T")[0];

  return {
    id: row.id,
    date,
    duration_seconds: n(row.duration_seconds, 0),
    total_reps: n(row.total_reps, 0),
    completed_reps: n(row.completed_reps, 0),
    end_reason: row.end_reason ?? "completed",
    heatmap_grid: parseHeatmapGrid(m.heatmap_grid),
    metrics: {
      avg_reaction_time_ms: n(m.avg_reaction_time_ms, 500),
      avg_discovery_time_ms: n(m.avg_discovery_time_ms, 500),
      avg_eye_hand_latency_ms: n(m.avg_eye_hand_latency_ms, 400),
      avg_precision_px: n(m.avg_precision_px, 30),
      neglect_index: n(m.neglect_index, 0.5),
      coverage_percent: n(m.coverage_percent, 50),
      asymmetry_reaction: n(m.asymmetry_reaction, 1.2),
      fatigue_detected: Boolean(m.fatigue_detected),
    },
  };
}

async function loadForPatient(
  patientId: string,
  useServiceRole: boolean,
): Promise<{ sessions: DashboardSession[]; error: string | null }> {
  const client = useServiceRole ? createServiceRoleClient() : await createClient();
  if (!client) {
    return { sessions: [], error: "Cliente Supabase no disponible" };
  }

  const { data, error } = await client
    .from("sessions")
    .select(
      `
      id,
      started_at,
      ended_at,
      duration_seconds,
      total_reps,
      completed_reps,
      end_reason,
      session_metrics (
        avg_reaction_time_ms,
        avg_discovery_time_ms,
        avg_eye_hand_latency_ms,
        avg_precision_px,
        neglect_index,
        coverage_percent,
        asymmetry_reaction,
        fatigue_detected,
        heatmap_grid,
        created_at
      )
    `,
    )
    .eq("patient_id", patientId)
    .not("ended_at", "is", null)
    .order("started_at", { ascending: true });

  if (error) {
    return { sessions: [], error: error.message };
  }

  const sessions = (data ?? [])
    .map((row) => mapSessionRow(row as Parameters<typeof mapSessionRow>[0]))
    .filter((s): s is DashboardSession => s != null);

  return { sessions, error: null };
}

function mockToDashboardSession(s: (typeof MOCK_SESSIONS)[0]): DashboardSession {
  return {
    id: s.id,
    date: s.date,
    duration_seconds: s.duration_seconds,
    total_reps: s.total_reps,
    completed_reps: s.completed_reps,
    end_reason: s.end_reason,
    heatmap_grid: null,
    metrics: { ...s.metrics },
  };
}

export type DashboardDataSource = "supabase" | "mock";

/**
 * 1) Usuario logueado (Ana demo) → patient_id = auth.uid()
 * 2) Opcional: SUPABASE_SERVICE_ROLE_KEY + NEUROHAB_PATIENT_ID
 * 3) DASHBOARD_USE_MOCK=1 → datos ficticios (desarrollo)
 * 4) Sin sesión → vacío + mensaje
 */
export async function fetchDashboardSessions(): Promise<{
  sessions: DashboardSession[];
  source: DashboardDataSource;
  message: string | null;
}> {
  if (process.env.DASHBOARD_USE_MOCK === "1") {
    return {
      sessions: [...MOCK_SESSIONS].map(mockToDashboardSession),
      source: "mock",
      message: "Modo demo (DASHBOARD_USE_MOCK=1).",
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { sessions, error } = await loadForPatient(user.id, false);
      if (error) {
        return {
          sessions: [],
          source: "supabase",
          message: `No se pudieron cargar las sesiones: ${error}. Revisa políticas RLS en Supabase (lectura de sessions/session_metrics para el usuario).`,
        };
      }
      if (sessions.length === 0) {
        return {
          sessions: [],
          source: "supabase",
          message:
            "Aún no hay partidas guardadas. Termina una sesión en el juego para ver métricas aquí.",
        };
      }
      return { sessions, source: "supabase", message: null };
    }
  } catch {
    /* sin env */
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const envPatientId = process.env.NEUROHAB_PATIENT_ID?.trim();
  if (serviceKey && envPatientId) {
    const { sessions, error } = await loadForPatient(envPatientId, true);
    if (error) {
      return {
        sessions: [],
        source: "supabase",
        message: `Error Supabase (service role): ${error}`,
      };
    }
    if (sessions.length === 0) {
      return {
        sessions: [],
        source: "supabase",
        message: "No hay sesiones para NEUROHAB_PATIENT_ID o faltan métricas asociadas.",
      };
    }
    return { sessions, source: "supabase", message: null };
  }

  return {
    sessions: [],
    source: "supabase",
    message:
      'Inicia sesión con «Jugar como Ana» para ver el historial, o configura SUPABASE_SERVICE_ROLE_KEY + NEUROHAB_PATIENT_ID en .env.local.',
  };
}
