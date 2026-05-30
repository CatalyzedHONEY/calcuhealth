import { useEffect, useState } from "react"
import { queueService } from "../services/queue.service.ts"

export function useQueue(
  clinicId: string
) {

  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)

  async function loadQueue() {

    try {

      const data =
        await queueService.getQueue(
          clinicId
        )

      setQueue(data ?? [])

    } finally {

      setLoading(false)

    }
  }

  useEffect(() => {

    loadQueue()

  }, [clinicId])

  return {
    queue,
    loading,
    refresh: loadQueue,
    setQueue,
  }
}