
import {
  useState
}
from "react"

import {
  transitionAppointmentStatus
}
from "../services/appointments/appointments.service"
export function useUpdateAppointment() {

  const [

    loading,

    setLoading

  ] = useState(
    false
  )

  const [

    error,

    setError

  ] = useState<
    string | null
  >(
    null
  )

  async function update(

    appointmentId: string,

    current: string,

    next: string

  ) {

    try {

      setLoading(
        true
      )

      const result =

        await transitionAppointmentStatus(

          appointmentId,

          current,

          next

        )

      setError(
        null
      )

      return result

    }

    catch (
      err
    ) {

      setError(

        err instanceof Error

          ? err.message

          : "Update failed"

      )

      throw err

    }

    finally {

      setLoading(
        false
      )

    }

  }

  return {

    update,

    loading,

    error

  }

}