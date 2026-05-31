import { supabase } from "@/lib/supabase"

import type { QueueStatus }
from "../types/queue.types"

import { canTransition } from "../utils/queue-machine"
export const queueService = {
  enqueue,
  getQueue,

  updateStatus,

  advanceQueue,
  checkInPatient,
  startConsultation,

  completeConsultation,

  cancelQueue,
  markNoShow,
}

async function enqueue(
  payload: {
    clinicId: string
    patientId: string
    appointmentId?: string
    doctorId?: string
  }
) {

  const { data: last } =
    await supabase
      .from("queue_items")
      .select("position")
      .eq("clinic_id", payload.clinicId)
      .order("position", {
        ascending: false
      })
      .limit(1)
      .single()

  const position =
    (last?.position ?? 0) + 1

  const { data, error } =
    await supabase
      .from("queue_items")
      .insert({

        clinic_id:
          payload.clinicId,

        patient_id:
          payload.patientId,

        appointment_id:
          payload.appointmentId,

        doctor_id:
          payload.doctorId,

        position,

        status:
          "waiting"

      })
      .select()
      .single()

  if (error)
    throw error

  return data
}

async function getQueue(
  clinicId: string
) {

  const { data, error } =
    await supabase

      .from("queue_items")

      .select(`
        *,
        patients(*)
      `)

      .eq(
        "clinic_id",
        clinicId
      )

      .order(
        "position"
      )

  if (error)
    throw error

  return data

}

async function updateStatus(
  queueId: string,
  nextStatus: QueueStatus
) {

  const { data: current, error: currentError } =
    await supabase
      .from("queue_items")
      .select("status")
      .eq("id", queueId)
      .single()

  if (currentError)
    throw currentError

  console.log(
    "[TRANSITION CHECK]",
    {
      currentStatus: current?.status,
      nextStatus,
    }
  )
  
  if (
    !current ||
    !canTransition(
      current.status,
      nextStatus
    )
  ) {
    throw new Error(
      "Invalid queue transition"
    )
  }
  const now =
    new Date().toISOString()

  const updates: any = {
    status: nextStatus,
  }

  switch (nextStatus) {

    case "called":
      updates.called_at = now
      break

    case "checked_in":
      updates.checked_in_at = now
      break

    case "consulting":
      updates.consultation_started_at = now
      break

    case "completed":
      updates.completed_at = now
      break

    case "cancelled":
      updates.cancelled_at = now
      break

    case "no_show":
      updates.no_show_at = now
      break
  }

  const { data, error } =
    await supabase
      .from("queue_items")
      .update(updates)
      .eq("id", queueId)
      .select()
      .single()

  if (error)
    throw error

  return data
}

async function advanceQueue(
  queueId: string
) {
  return updateStatus(
    queueId,
    "called"
  )
}

async function checkInPatient(
  queueId: string
) {
  return updateStatus(
    queueId,
    "checked_in"
  )
}

async function startConsultation(
  queueId: string
) {
  return updateStatus(
    queueId,
    "consulting"
  )
}

async function completeConsultation(
  queueId: string
) {
  return updateStatus(
    queueId,
    "completed"
  )
}


async function cancelQueue(
  queueId: string
) {
  return updateStatus(
    queueId,
    "cancelled"
  )
}


async function markNoShow(
  queueId: string
) {
  return updateStatus(
    queueId,
    "no_show"
  )
}

