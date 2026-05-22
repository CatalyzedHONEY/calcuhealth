import { useState } from "react"

import {
  useCreateAppointment
} from "@/hooks/useCreateAppointment"

export function AppointmentForm() {

  const [form, setForm] =
    useState({

      patientId: "",

      doctorId: "",

      startAt: "",

      endAt: "",

      reason: ""

    })

  const {
    create,
    loading,
    error
  } = 
  useCreateAppointment()


  async function handleSubmit() {

  try {

    await create({

      tenantId: "",

      patientId:
        form.patientId,

      doctorId:
        form.doctorId,

      startAt:
        form.startAt,

      endAt:
        form.endAt,

      reason:
        form.reason

    })

    console.log(
      "appointment created"
    )

  } catch (err) {

    console.error(
      err
    )

  }

}

  return (

  <div className="rounded-xl border p-6">

    <h2 className="text-lg font-semibold">

      New Appointment

    </h2>

    <p className="text-sm text-muted-foreground">

      Appointment creation UI coming next

    </p>

    <div className="mt-4">

      <button disabled>

        Create Appointment (coming next)

      </button>

    </div>

  </div>

)
}