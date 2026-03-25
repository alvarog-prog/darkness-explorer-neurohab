import { DashboardVisualLayerProvider } from "@/contexts/DashboardVisualLayerContext";
import { fetchDashboardSessions } from "@/lib/dashboard/fetchSessions";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { sessions, source, message } = await fetchDashboardSessions();

  return (
    <DashboardVisualLayerProvider>
      <DashboardClient sessions={sessions} dataSource={source} dataMessage={message} />
    </DashboardVisualLayerProvider>
  );
}
