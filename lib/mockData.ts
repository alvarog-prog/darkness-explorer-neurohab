const TOTAL_DAYS = 14;

function lerp(start: number, end: number, i: number): number {
  return start + ((end - start) * i) / (TOTAL_DAYS - 1);
}

function r(value: number, decimals = 0): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}

function dateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split("T")[0];
}

function buildSession(i: number) {
  const dayNumber = i + 1;
  const daysAgo = TOTAL_DAYS - 1 - i;

  const isBadDay = dayNumber === 5;
  const fatigue = dayNumber === 3 || dayNumber === 7;

  let reaction = i === TOTAL_DAYS - 1 ? 360 : r(lerp(820, 360, i));
  const discovery = r(lerp(680, 280, i));
  const eyeHand = r(lerp(620, 220, i));
  const precision = r(lerp(45, 18, i), 1);
  let neglect = r(lerp(0.42, 0.79, i), 2);
  const coverage = r(lerp(45, 82, i), 1);
  let asymmetry = r(lerp(1.8, 1.15, i), 2);

  if (isBadDay) {
    reaction = r(lerp(820, 360, i - 1) * 1.15);
    neglect = r(lerp(0.42, 0.79, i - 1) * 0.85, 2);
    asymmetry = r(lerp(1.8, 1.15, i - 1) * 1.1, 2);
  }

  const totalReps = 40 + i * 2;
  const completedReps = isBadDay
    ? Math.round(totalReps * 0.75)
    : Math.round(lerp(28, totalReps, i));

  const endReason = fatigue ? "fatigue" : "completed";

  return {
    id: `mock-session-${String(dayNumber).padStart(2, "0")}`,
    date: dateStr(daysAgo),
    duration_seconds: isBadDay ? 1100 : r(lerp(1200, 2100, i)),
    total_reps: totalReps,
    completed_reps: completedReps,
    end_reason: endReason,
    metrics: {
      avg_reaction_time_ms: reaction,
      avg_discovery_time_ms: discovery,
      avg_eye_hand_latency_ms: eyeHand,
      avg_precision_px: precision,
      neglect_index: neglect,
      coverage_percent: coverage,
      asymmetry_reaction: asymmetry,
      fatigue_detected: fatigue,
    },
  };
}

export const MOCK_SESSIONS = Array.from({ length: TOTAL_DAYS }, (_, i) => buildSession(i));
