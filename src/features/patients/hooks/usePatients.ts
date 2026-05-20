import { useEffect, useState } from "react";
import { patientService } from "../services/patient.service";
import { Patient } from "../types/patient.types";

export function usePatients() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchPatients() {
    try {
      const data = await patientService.getPatients();
      setPatients(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPatients();
  }, []);

  return {
    patients,
    loading,
    refetch: fetchPatients,
  };
}