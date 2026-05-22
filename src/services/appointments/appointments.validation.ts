const STATUS_TRANSITIONS = {

  scheduled: [
    "checked_in",
    "cancelled",
    "no_show"
  ],

  checked_in: [
    "in_consultation"
  ],

  in_consultation: [
    "completed"
  ],

  completed: [],

  cancelled: [],

  no_show: []

}


export type CreateAppointmentInput = {
  tenantId: string
  patientId: string
  doctorId: string
  startAt: string
  endAt: string
  reason?: string
}

export function validateCreateAppointment(
  input: CreateAppointmentInput
) {
  if (!input.tenantId)
    throw new Error("tenantId required")

  if (!input.patientId)
    throw new Error("patientId required")

  if (!input.doctorId)
    throw new Error("doctorId required")

  if (!input.startAt)
    throw new Error("startAt required")

  if (!input.endAt)
    throw new Error("endAt required")

  if (
    new Date(input.startAt) >=
    new Date(input.endAt)
  ) {
    throw new Error(
      "endAt must be after startAt"
    )
  }

  if (
  new Date(input.startAt) <
  new Date()
) {
  throw new Error(
    "Cannot schedule appointments in the past"
  )
}

  return input
}
export function validateStatusTransition(

  current: string,

  next: string

) {

  const allowed =

    STATUS_TRANSITIONS[
      current as keyof typeof STATUS_TRANSITIONS
    ]

  if (
    !allowed?.includes(next)
  ) {

    throw new Error(

      `Cannot move appointment from ${current} → ${next}`

    )

  }

}