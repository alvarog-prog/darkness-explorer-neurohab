'use client';

import { useRouter } from 'next/navigation';
import DarknessExplorer from '@/components/games/DarknessExplorer/DarknessExplorer';
import { getDemoConfig } from '@/lib/session/types';

interface GameWrapperProps {
  sessionId: string;
  /** Mismo valor que `sessions.patient_id` en Supabase (p. ej. usuario de Ana). */
  patientId: string;
}

export default function GameWrapper({ sessionId, patientId }: GameWrapperProps) {
  const router = useRouter();
  const config = { ...getDemoConfig(), patient_id: patientId };

  return (
    <DarknessExplorer
      patientConfig={config}
      sessionId={sessionId}
      onExit={() => router.push('/')}
    />
  );
}
