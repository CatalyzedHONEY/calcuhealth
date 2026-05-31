import { useQueue } from "../hooks/useQueue"
import { queueService } from "../services/queue.service"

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
    return (
      <div>
        Loading queue...
      </div>
    )
  }

  return (
    <div>
      <h3>Queue Test</h3>

      {queue.map((item: any) => (
        <div
          key={item.id}
          className="mb-4"
        >
          <div>
            {item.position}
            {" - "}
            {item.status}
          </div>

          <div className="flex gap-2 mt-2">

            <button
              onClick={() =>
                queueService.advanceQueue(
                  item.id
                )
              }
            >
              Call
            </button>

            <button
              onClick={() =>
                queueService.checkInPatient(
                  item.id
                )
              }
            >
              Check In
            </button>

            <button
              onClick={() =>
                queueService.startConsultation(
                  item.id
                )
              }
            >
              Consult
            </button>

            <button
              onClick={() =>
                queueService.completeConsultation(
                  item.id
                )
              }
            >
              Complete
            </button>

            <button
              onClick={() =>
                queueService.cancelQueue(
                  item.id
                )
              }
            >
              Cancel
            </button>

            <button
              onClick={() =>
                queueService.markNoShow(
                  item.id
                )
              }
            >
              No Show
            </button>

          </div>
        </div>
      ))}
    </div>
  )
}