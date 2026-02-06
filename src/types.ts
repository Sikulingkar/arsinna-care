export interface Patient {
  id: string;
  user_id: string;
  name: string;
  date_of_birth: string;
  phone: string;
  address: string;
  blood_type?: string;
  pregnancy_status: 'pregnant' | 'postpartum' | 'none';
  last_menstruation_date?: string;
  estimated_due_date?: string;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  user_id: string;
  patient_id: string;
  appointment_date: string;
  service_type: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
}

export interface MedicalRecord {
  id: string;
  user_id: string;
  patient_id: string;
  appointment_id?: string;
  visit_date: string;
  service_type: string;
  complaints?: string;
  examination_results: Record<string, any>;
  diagnosis?: string;
  treatment?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
}

export interface Service {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
