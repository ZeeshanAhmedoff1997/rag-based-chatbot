export default async function AdminChatSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>
}) {
  const { sessionId } = await params

  return (
    <div className="min-h-screen bg-canvas p-6">
      <h1 className="text-lg font-semibold tracking-[-0.01em] text-ink">Admin chat session</h1>
      <p className="mt-1 font-mono text-[13px] text-ink-muted">{sessionId}</p>
    </div>
  )
}
