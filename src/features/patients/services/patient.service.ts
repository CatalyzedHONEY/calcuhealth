import { supabase } from "@/lib/supabase";
import { Patient } from "../types/patient.types";

export const patientService = {
  async getPatients(): Promise<Patient[]> {
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  },

  async createPatient(
    patient: Partial<Patient>
  ): Promise<Patient> {
    const { data, error } = await supabase
      .from("patients")
      .insert(patient)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  },
};