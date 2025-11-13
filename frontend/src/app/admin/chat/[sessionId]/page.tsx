export default function AdminChatSessionPage({
  params,
}: {
  params: { sessionId: string }
}) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">Admin Chat Session</h1>
      <p className="text-base-content/70">Session ID: {params.sessionId}</p>
    </div>
  )
}

