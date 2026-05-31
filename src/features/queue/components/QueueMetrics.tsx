interface QueueMetricsProps {
  waiting: number
  consulting: number
  completed: number
  avgWait: number
}

export function QueueMetrics({
  waiting,
  consulting,
  completed,
  avgWait,
}: QueueMetricsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <MetricCard
        title="Waiting"
        value={waiting}
      />

      <MetricCard
        title="Consulting"
        value={consulting}
      />

      <MetricCard
        title="Completed"
        value={completed}
      />

      <MetricCard
        title="Avg Wait"
        value={`${avgWait} min`}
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