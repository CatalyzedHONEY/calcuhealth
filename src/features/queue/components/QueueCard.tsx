import type { QueueItem } from "../types/queue.types"

interface QueueCardProps {
  item: QueueItem
}

export function QueueCard({
  item,
}: QueueCardProps) {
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

    </div>
  )
}