import { useQueue } from "../hooks/useQueue"
import { CurrentPatient } from "./CurrentPatient"
import { QueueMetrics } from "./QueueMetrics"
import { WaitingList } from "./WaitingList"

interface QueueBoardProps {
  clinicId: string
}

export function QueueBoard({
  clinicId,
}: QueueBoardProps) {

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

  const waiting =
    queue.filter(
      (q: any) =>
        q.status === "waiting"
    )

  const called =
    queue.filter(
      (q: any) =>
        q.status === "called"
    )

  const consulting =
    queue.filter(
      (q: any) =>
        q.status === "consulting"
    )

  const completed =
    queue.filter(
      (q: any) =>
        q.status === "completed"
    )

  const activePatient =
    queue.find(
      (q: any) =>
        q.status === "consulting"
    )

  return (
    <div className="space-y-6">

      <QueueMetrics
        waiting={waiting.length}
        called={called.length}
        consulting={consulting.length}
        completed={completed.length}
      />

      <CurrentPatient
        patient={activePatient}
      />

      <WaitingList
        items={
          queue.filter(
            (q: any) =>
              ![
                "completed",
                "cancelled",
                "no_show",
              ].includes(q.status)
          )
        }
      />

    </div>
  )
}