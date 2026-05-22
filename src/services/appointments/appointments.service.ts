import { supabase }
from "@/lib/supabase"

import {
  validateCreateAppointment
} from "./appointments.validation"

import type {
  CreateAppointmentInput
} from "./appointments.validation"

import {
  validateStatusTransition
}
from "./appointments.validation"


async function validateDoctorAvailability(
  doctorId: string,
  startAt: string,
  endAt: string
) {
  const { data, error } =
    await supabase
      .from("appointments")
      .select("id")

      .eq(
        "doctor_id",
        doctorId
      )

      .lt(
        "start_at",
        endAt
      )

      .gt(
        "end_at",
        startAt
      )

  if (error) {
    throw error
  }

  if (
    data &&
    data.length > 0
  ) {
    throw new Error(
      "Doctor already has an appointment during this time"
    )
  }
}



export async function createAppointment(
  input: CreateAppointmentInput
) {
  const validated =
    validateCreateAppointment(input)

  await validateDoctorAvailability(
  validated.doctorId,
  validated.startAt,
  validated.endAt
  )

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
          validated.reason,


        status: "scheduled",
      })
      .select()
      .single()

  if (error)
    throw error

  return data
}

export async function getAppointments() {

  const { data, error } =
    await supabase
      .from("appointments")
      .select(`
        *,
        patient:patients(
          id,
          full_name
        ),
        doctor:profiles!appointments_doctor_id_fkey(
          id,
          full_name
        )
      `)
      .order(
        "start_at",
        {
          ascending: false
        }
      )

  if (error) {
    throw error
  }

  return data
}

export async function getTodayAppointments() {

  const start = new Date()

  start.setHours(0, 0, 0, 0)

  const end = new Date()

  end.setHours(
    23,
    59,
    59,
    999
  )

  const {
    data,
    error
  } = await supabase
    .from("appointments")
    .select("*")
    .gte(
      "start_at",
      start.toISOString()
    )
    .lte(
      "start_at",
      end.toISOString()
    )

  if (error) {
    throw error
  }

  return data
}

export async function transitionAppointmentStatus(
  id: string,
  status: string
) {

  const {
    data,
    error
  } = await supabase
    .from("appointments")
    .update({
      status
    })
    .eq(
      "id",
      id
    )
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function transistionAppointmentStatus(

  appointmentId: string,

  currentStatus: string,

  nextStatus: string

) {

  validateStatusTransition(
    currentStatus,
    nextStatus
  )

  const {
    data,
    error
  } = await supabase

    .from(
      "appointments"
    )

    .update({

      status:
        nextStatus

    })

    .eq(
      "id",
      appointmentId
    )

    .select()

    .single()

  if (
    error
  ) {

    throw error

  }

  return data

}

export async function cancelAppointment(
  id: string
) {

  return updateAppointmentStatus(
    id,
    "cancelled"
  )

}

