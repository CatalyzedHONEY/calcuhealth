import type { QueueItem } from "../types/queue.types"
import { useQueueActions } from "../hooks/useQueueActions"

interface QueueCardProps {
  item: QueueItem
}

export function QueueCard({
  item,
}: QueueCardProps) {

  const {
    advanceQueue,
    checkInPatient,
    startConsultation,
    completeConsultation,
    cancelQueue,
    markNoShow,
  } = useQueueActions()

  const actionsByStatus = {
    waiting: (
      <div className="mt-3 flex gap-2">
        <button
          onClick={() =>
            advanceQueue(item.id)
          }
          className="rounded bg-blue-600 px-3 py-1 text-white"
        >
          Call
        </button>

        <button
          onClick={() =>
            cancelQueue(item.id)
          }
          className="rounded bg-red-600 px-3 py-1 text-white"
        >
          Cancel
        </button>

        <button
          onClick={() =>
            markNoShow(item.id)
          }
          className="rounded bg-yellow-600 px-3 py-1 text-white"
        >
          No Show
        </button>
      </div>
    ),

    called: (
      <div className="mt-3 flex gap-2">
        <button
          onClick={() =>
            checkInPatient(item.id)
          }
          className="rounded bg-emerald-600 px-3 py-1 text-white"
        >
          Check In
        </button>

        <button
          onClick={() =>
            cancelQueue(item.id)
          }
          className="rounded bg-red-600 px-3 py-1 text-white"
        >
          Cancel
        </button>

        <button
          onClick={() =>
            markNoShow(item.id)
          }
          className="rounded bg-yellow-600 px-3 py-1 text-white"
        >
          No Show
        </button>
      </div>
    ),

    checked_in: (
      <div className="mt-3">
        <button
          onClick={() =>
            startConsultation(item.id)
          }
          className="rounded bg-purple-600 px-3 py-1 text-white"
        >
          Start Consultation
        </button>
      </div>
    ),

    consulting: (
      <div className="mt-3">
        <button
          onClick={() =>
            completeConsultation(item.id)
          }
          className="rounded bg-green-700 px-3 py-1 text-white"
        >
          Complete Consultation
        </button>
      </div>
    ),

    completed: (
      <div className="mt-3">
        <span className="rounded bg-green-100 px-3 py-1 text-sm">
          Completed
        </span>
      </div>
    ),

    cancelled: (
      <div className="mt-3">
        <span className="rounded bg-red-100 px-3 py-1 text-sm">
          Cancelled
        </span>
      </div>
    ),

    no_show: (
      <div className="mt-3">
        <span className="rounded bg-yellow-100 px-3 py-1 text-sm">
          No Show
        </span>
      </div>
    ),
  } as const

  return (
    <div className="rounded-lg border p-4">

      <p className="font-semibold">
        Position #{item.position}
      </p>

      <p className="mt-2">
        {
          item.patients?.name ??
          item.patientId
        }
      </p>

      <p className="mt-1 text-sm text-muted-foreground">
        {item.status}
      </p>

      {
        actionsByStatus[
          item.status as keyof typeof actionsByStatus
        ]
      }

    </div>
  )
}