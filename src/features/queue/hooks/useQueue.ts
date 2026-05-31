import {
  useCallback,
  useEffect,
  useState,
} from "react"
import { useRealtimeQueue } from "./useRealtimeQueue"
import { queueService } from "../services/queue.service.ts"

export function useQueue(
  clinicId: string
) {

  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)

  const loadQueue = useCallback(async () => {

    try {

      const data =
        await queueService.getQueue(
          clinicId
        )

      setQueue(data ?? [])

    } finally {

      setLoading(false)

    }
  }, [clinicId])

  useRealtimeQueue({
    clinicId,
    onChange: loadQueue,
  })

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