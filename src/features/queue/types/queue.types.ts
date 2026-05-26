export type QueueStatus =
    | "waiting"
    | "called"
    | "checked_in"
    | "consulting"
    | "completed"
    | "cancelled"
    | "no_show"

export interface QueueItem {
    id: string

    clinicId: string

    patientId: string

    appointmentId: string

    doctorId?: string

    position: number

    status: QueueStatus

    queuedAt: string

    startedAt?: string

    completedAt?: string

    cancelledAt?: string
}