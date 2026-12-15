import { useCallback, useEffect, useState } from "react";
import {
  getActiveSession,
  getClinicById,
  listAppointments,
  listConsultations,
  listPatients,
  listQueue,
  subscribeStore,
} from "@/lib/calcuhealth-store";
import type {
  Appointment,
  AuthSessionUser,
  Clinic,
  Consultation,
  Patient,
  QueueItem,
} from "@/types/calcuhealth";

export function useClinicWorkspace() {
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const session = await getActiveSession();
      setUser(session);
      if (!session) {
        setClinic(null);
        setPatients([]);
        setAppointments([]);
        setQueue([]);
        setConsultations([]);
        setLoading(false);
        return;
      }

      const [clinicData, patientList, apptList, queueList, consultList] =
        await Promise.all([
          getClinicById(session.clinicId),
          listPatients(session.clinicId),
          listAppointments(session.clinicId),
          listQueue(session.clinicId),
          listConsultations(session.clinicId),
        ]);

      setClinic(clinicData);
      setPatients(patientList);
      setAppointments(apptList);
      setQueue(queueList);
      setConsultations(consultList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubLocal = subscribeStore(() => {
      load();
    }, user?.clinicId);
    return () => {
      unsubLocal();
    };
  }, [load, user?.clinicId]);

  return {
    user,
    clinic,
    patients,
    appointments,
    queue,
    consultations,
    loading,
    refresh: load,
  };
}
