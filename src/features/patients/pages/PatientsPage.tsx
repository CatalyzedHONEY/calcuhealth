import { usePatients } from "../hooks/usePatients";

export function PatientsPage() {
  const { patients, loading } = usePatients();

  if (loading) {
    return <div>Loading patients...</div>;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">
        Patients
      </h1>

      <div className="grid gap-4">
        {patients.map((patient) => (
          <div
            key={patient.id}
            className="border rounded-xl p-4"
          >
            <h2 className="font-semibold">
              {patient.first_name} {patient.last_name}
            </h2>

            <p>{patient.phone}</p>
          </div>
        ))}
      </div>
    </div>
  );
}