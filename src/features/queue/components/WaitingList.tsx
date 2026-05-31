import type { QueueItem } from "../types/queue.types"
import { QueueCard } from "./QueueCard"

interface WaitingListProps {
  items: QueueItem[]
}

export function WaitingList({
  items,
}: WaitingListProps) {

  if (items.length === 0) {
    return (
      <div className="rounded-lg border p-4">
        No patients waiting
      </div>
    )
  }

  return (
    <div className="space-y-3">

      {items.map((item) => (
        <QueueCard
          key={item.id}
          item={item}
        />
      ))}

    </div>
  )
}