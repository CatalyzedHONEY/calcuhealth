import type { QueueItem } from "../types/queue.types"

interface CurrentPatientProps {
  patient?: QueueItem
}

export function CurrentPatient({
  patient,
}: CurrentPatientProps) {

  if (!patient) {
    return (
      <div className="rounded-lg border p-4">
        <h3 className="font-semibold">
          Current Patient
        </h3>

        <p className="mt-2 text-muted-foreground">
          No active consultation
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border p-4">

      <h3 className="font-semibold">
        Current Patient
      </h3>

      <div className="mt-3 space-y-2">

        <p>
          <strong>Patient:</strong>{" "}
          {
            patient.patients?.name ??
            patient.patientId
          }
        </p>

        <p>
          <strong>Doctor:</strong>{" "}
          {
            patient.doctorId ??
            "Unassigned"
          }
        </p>

        <p>
          <strong>Queue Position:</strong>{" "}
          {patient.position}
        </p>

        <p>
          <strong>Started:</strong>{" "}
          {
            patient.consultationStartedAt
              ? new Date(
                  patient.consultationStartedAt
                ).toLocaleTimeString()
              : "Not started"
          }
        </p>

      </div>

    </div>
  )
}