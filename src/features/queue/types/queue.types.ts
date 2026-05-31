export type QueueStatus =
    | "waiting"
    | "called"
    | "checked_in"
    | "consulting"
    | "completed"
    | "cancelled"
    | "no_show"

export interface QueuePatient {
  id: string
  name?: string

}
export interface QueueItem {
    id: string

    clinicId: string

    patientId: string

    calledAt?: string

    checkedInAt?: string

    consultationStartedAt?: string

    completedAt?: string

    cancelledAt?: string

    patients?: QueuePatient

    appointmentId: string

    doctorId?: string

    position: number

    status: QueueStatus

    queuedAt: string

    startedAt?: string

    noShowAt?: string

}