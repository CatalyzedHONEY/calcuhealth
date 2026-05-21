import { useState } from "react"
import { validateDoctorAvailability }
from "../services/appointments/appointments.service"

export function useDoctorSchedule() {

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState<string | null>(null)

  async function checkAvailability(
    doctorId: string,
    startAt: string,
    endAt: string
  ) {

    try {

      setLoading(true)

      const available =
        await validateDoctorAvailability(
          doctorId,
          startAt,
          endAt
        )

      setError(null)

      return available

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Schedule check failed"
      )

      return false

    } finally {

      setLoading(false)

    }

  }

  return {
    checkAvailability,
    loading,
    error
  }

}