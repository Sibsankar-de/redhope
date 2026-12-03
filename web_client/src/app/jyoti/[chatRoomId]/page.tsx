import { AppShell } from "@/components/layout/app-shell";
import { JyotiWorkspace } from "@/features/assistant/jyoti-workspace";

export default async function JyotiRoomPage({
  params,
}: {
  params: Promise<{ chatRoomId: string }>;
}) {
  const { chatRoomId } = await params;

  return (
    <AppShell title="Jyoti">
      <JyotiWorkspace chatRoomId={chatRoomId} />
    </AppShell>
  );
}
