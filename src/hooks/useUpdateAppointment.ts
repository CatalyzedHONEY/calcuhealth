import { useState } from "react"

export function useUpdateAppointment() {

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState<string | null>(null)

  async function update() {

    try {

      setLoading(true)

      setError(null)

      console.log("update hook ready")

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Update failed"
      )

    } finally {

      setLoading(false)

    }

  }

  return {
    update,
    loading,
    error
  }

}