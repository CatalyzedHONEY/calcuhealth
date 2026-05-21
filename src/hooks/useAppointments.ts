import { useEffect, useState } from "react"

import {
  getAppointments
} from "../services/appointments/appointments.service"

export function useAppointments() {

  const [appointments, setAppointments] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState<string | null>(null)

  async function refetch() {

    try {

      setLoading(true)

      const data =
        await getAppointments()

      setAppointments(
        data ?? []
      )

      setError(null)

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Failed to fetch appointments"
      )

    } finally {

      setLoading(false)

    }

  }

  useEffect(() => {
    refetch()
  }, [])

  return {
    appointments,
    loading,
    error,
    refetch
  }

}