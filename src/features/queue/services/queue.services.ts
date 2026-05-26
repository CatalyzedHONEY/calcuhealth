import { supabase } from "@/lib/supabase"
import { canTransition } from "../utils/queue-machine"
export const queueService = {
  enqueue,
  getQueue,
  advanceQueue,
  completeConsultation,
  cancelQueue,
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

async function advanceQueue(
  queueId: string
) {

  const { data: current } =
    await supabase

      .from("queue_items")

      .select("status")

      .eq(
        "id",
        queueId
      )

      .single()

  if (
    !current ||
    !canTransition(
      current.status,
      "called"
    )
  ) {
    throw new Error(
      "Invalid transition"
    )
  }

  const { data, error } =
    await supabase

      .from("queue_items")

      .update({

        status:
          "called",

        called_at:
          new Date()

      })

      .eq(
        "id",
        queueId
      )

      .select()

      .single()

  if (error)
    throw error

  return data
}

async function completeConsultation(
  queueId: string
) {

  const { data: current } =
    await supabase

      .from("queue_items")

      .select("status")

      .eq(
        "id",
        queueId
      )

      .single()

  if (
    !current ||
    !canTransition(
      current.status,
      "completed"
    )
  ) {
    throw new Error(
      "Invalid transition"
    )
  }

  const { data, error } =
    await supabase

      .from("queue_items")

      .update({

        status:
          "completed",

        completed_at:
          new Date()

      })

      .eq(
        "id",
        queueId
      )

      .select()

      .single()

  if (error)
    throw error

  return data

}

async function cancelQueue(
  queueId: string
) {

  const { data: current } =
    await supabase

      .from("queue_items")

      .select("status")

      .eq(
        "id",
        queueId
      )

      .single()

  if (
    !current ||
    !canTransition(
      current.status,
      "cancelled"
    )
  ) {
    throw new Error(
      "Invalid transition"
    )
  }

  const { data, error } =
    await supabase

      .from("queue_items")

      .update({

        status:
          "cancelled",

        cancelled_at:
          new Date()

      })

      .eq(
        "id",
        queueId
      )

      .select()

      .single()

  if (error)
    throw error

  return data

}

