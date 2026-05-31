interface QueueMetricsProps {
  waiting: number
  called: number
  consulting: number
  completed: number
}

export function QueueMetrics({
  waiting,
  called,
  consulting,
  completed,
}: QueueMetricsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-4">

      <MetricCard
        title="Waiting"
        value={waiting}
      />

      <MetricCard
        title="Called"
        value={called}
      />

      <MetricCard
        title="Consulting"
        value={consulting}
      />

      <MetricCard
        title="Completed"
        value={completed}
      />

    </div>
  )
}

interface MetricCardProps {
  title: string
  value: string | number
}

function MetricCard({
  title,
  value,
}: MetricCardProps) {
  return (
    <div className="rounded-lg border p-4">

      <p className="text-sm text-muted-foreground">
        {title}
      </p>

      <p className="mt-2 text-2xl font-bold">
        {value}
      </p>

    </div>
  )
}
