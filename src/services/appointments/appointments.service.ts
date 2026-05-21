import { supabase }
from "@/lib/supabase"

import {
  validateCreateAppointment
} from "./appointments.validation"

import type {
  CreateAppointmentInput
} from "./appointments.validation"



export async function createAppointment(
  input: CreateAppointmentInput
) {
  const validated =
    validateCreateAppointment(input)

  const { data, error } =
    await supabase
      .from("appointments")
      .insert({
        tenant_id:
          validated.tenantId,

        patient_id:
          validated.patientId,

        doctor_id:
          validated.doctorId,

        start_at:
          validated.startAt,

        end_at:
          validated.endAt,

        reason:
          validated.reason
      })
      .select()
      .single()

  if (error)
    throw error

  return data
}