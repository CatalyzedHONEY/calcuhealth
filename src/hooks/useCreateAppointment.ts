import { useState } from "react"

import {
  createAppointment
} from "../services/appointments/appointments.service"

export function useCreateAppointment() {

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState<string | null>(null)

  async function create(input: any) {

    try {

      setLoading(true)

      const result =
        await createAppointment(input)

      setError(null)

      return result

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Failed to create appointment"
      )

      throw err

    } finally {

      setLoading(false)

    }

  }

  return {
    create,
    loading,
    error
  }

}