import { supabase } from "../../lib/supabase"
import { TRANSITIONS } from "../../features/appointments/constants/status"
import { queueService } from "../../features/queue/services/queue.service"
export async function createAppointment(payload: {
  tenantId: string
  patientId: string
  doctorId: string
  startAt: string
  endAt: string
  reason: string
}) {


 
 

  const { data, error } =
    await supabase
      .from("appointments")
      .insert({
        tenant_id: payload.tenantId,
        patient_id: payload.patientId,
        doctor_id: payload.doctorId,
        start_at: payload.startAt,
        end_at: payload.endAt,
        reason: payload.reason,
        status: "scheduled"
      })
      .select()
      .single()
      

  if (error) {
  
  throw error
  
  }
  await queueService.enqueue({
    clinicId: payload.tenantId,
    patientId: payload.patientId,
    appointmentId: data.id,
  })

  return data
}

export async function getAppointments() {

  const {
    data,
    error
  } = await supabase
    .from("appointments")
    .select("*")
    .order(
      "start_at",
      {
        ascending: true
      }
    )

  if (error) {
    throw error
  }

  return data
}

export async function transitionAppointmentStatus(

  appointmentId: string,

  currentStatus: string,

  nextStatus: string

) {

  const allowed =

    TRANSITIONS[
      currentStatus as keyof typeof TRANSITIONS
    ]

  if (

    !allowed?.includes(
      nextStatus
    )

  ) {

    throw new Error(

      `Cannot move appointment from ${currentStatus} → ${nextStatus}`

    )

  }

  const {
    data,
    error
  } =
    await supabase
      .from("appointments")
      .update({
        status: nextStatus
      })
      .eq(
        "id",
        appointmentId
      )
      .select()
      .single()

  if (error) {
    throw error
  }

  return data
}

export async function cancelAppointment(

  appointmentId: string

) {

  return transitionAppointmentStatus(

    appointmentId,

    "scheduled",

    "cancelled"

  )

}