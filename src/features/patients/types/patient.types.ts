export interface Patient {
  id: string;
  clinic_id: string;

  first_name: string;
  last_name: string;

  phone: string | null;
  email: string | null;

  gender: string | null;
  date_of_birth: string | null;

  created_at: string;
}