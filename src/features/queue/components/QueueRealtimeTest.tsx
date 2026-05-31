import { useQueue } from "../hooks/useQueue"

interface QueueRealtimeTestProps {
  clinicId: string
}

export function QueueRealtimeTest({
  clinicId,
}: QueueRealtimeTestProps) {

  const {
    queue,
    loading,
  } = useQueue(clinicId)

  if (loading) {
    return <div>Loading queue...</div>
  }

  return (
    <div>
      <h3>Queue Test</h3>

      {queue.map((item: any) => (
        <div key={item.id}>
          {item.position}
          {" - "}
          {item.status}
        </div>
      ))}
    </div>
  )
}