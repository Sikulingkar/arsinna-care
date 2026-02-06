/*
  # Schema Awal Aplikasi Arsinna Care

  ## Deskripsi
  Migration ini membuat struktur database lengkap untuk aplikasi pelayanan bidan yang mencakup manajemen pasien, jadwal pemeriksaan, rekam medis, dan layanan.

  ## 1. Tabel Baru

  ### `patients` - Data Pasien
  - `id` (uuid, primary key) - ID unik pasien
  - `user_id` (uuid, foreign key) - Referensi ke auth.users (bidan yang mengelola)
  - `name` (text) - Nama lengkap pasien
  - `date_of_birth` (date) - Tanggal lahir
  - `phone` (text) - Nomor telepon
  - `address` (text) - Alamat lengkap
  - `blood_type` (text) - Golongan darah
  - `pregnancy_status` (text) - Status kehamilan (pregnant, postpartum, none)
  - `last_menstruation_date` (date, nullable) - HPHT untuk ibu hamil
  - `estimated_due_date` (date, nullable) - HPL (Hari Perkiraan Lahir)
  - `created_at` (timestamptz) - Waktu pembuatan record
  - `updated_at` (timestamptz) - Waktu update terakhir

  ### `appointments` - Jadwal Pemeriksaan
  - `id` (uuid, primary key) - ID unik jadwal
  - `user_id` (uuid, foreign key) - Referensi ke auth.users (bidan)
  - `patient_id` (uuid, foreign key) - Referensi ke patients
  - `appointment_date` (timestamptz) - Tanggal dan waktu pemeriksaan
  - `service_type` (text) - Jenis layanan (ANC, KB, Imunisasi, Nifas, dll)
  - `status` (text) - Status jadwal (scheduled, completed, cancelled)
  - `notes` (text, nullable) - Catatan tambahan
  - `created_at` (timestamptz) - Waktu pembuatan record
  - `updated_at` (timestamptz) - Waktu update terakhir

  ### `medical_records` - Rekam Medis
  - `id` (uuid, primary key) - ID unik rekam medis
  - `user_id` (uuid, foreign key) - Referensi ke auth.users (bidan)
  - `patient_id` (uuid, foreign key) - Referensi ke patients
  - `appointment_id` (uuid, foreign key, nullable) - Referensi ke appointments
  - `visit_date` (timestamptz) - Tanggal kunjungan
  - `service_type` (text) - Jenis layanan
  - `complaints` (text, nullable) - Keluhan pasien
  - `examination_results` (jsonb) - Hasil pemeriksaan (TD, BB, tinggi fundus, dll)
  - `diagnosis` (text, nullable) - Diagnosis
  - `treatment` (text, nullable) - Tindakan/pengobatan
  - `notes` (text, nullable) - Catatan tambahan
  - `created_at` (timestamptz) - Waktu pembuatan record
  - `updated_at` (timestamptz) - Waktu update terakhir

  ### `services` - Jenis Layanan
  - `id` (uuid, primary key) - ID unik layanan
  - `user_id` (uuid, foreign key) - Referensi ke auth.users (bidan)
  - `name` (text) - Nama layanan
  - `description` (text, nullable) - Deskripsi layanan
  - `price` (integer) - Harga layanan (dalam rupiah)
  - `duration_minutes` (integer) - Durasi estimasi (menit)
  - `is_active` (boolean) - Status aktif/nonaktif
  - `created_at` (timestamptz) - Waktu pembuatan record
  - `updated_at` (timestamptz) - Waktu update terakhir

  ## 2. Security (Row Level Security)
  
  Semua tabel mengaktifkan RLS dengan kebijakan:
  - Bidan (authenticated user) dapat melihat, membuat, mengupdate, dan menghapus data mereka sendiri
  - Data terisolasi per bidan menggunakan user_id
  
  ## 3. Indexes
  
  - Index pada foreign keys untuk performa query
  - Index pada tanggal untuk pencarian berdasarkan periode
  - Index pada status untuk filtering

  ## 4. Catatan Penting
  
  - Semua timestamp menggunakan timezone
  - JSONB digunakan untuk data pemeriksaan yang fleksibel
  - Soft delete tidak diimplementasi (hapus permanen)
  - Harga dalam integer (rupiah penuh, bukan desimal)
*/

-- Tabel Patients
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  date_of_birth date NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  blood_type text,
  pregnancy_status text DEFAULT 'none' CHECK (pregnancy_status IN ('pregnant', 'postpartum', 'none')),
  last_menstruation_date date,
  estimated_due_date date,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Tabel Appointments
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  patient_id uuid REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  appointment_date timestamptz NOT NULL,
  service_type text NOT NULL,
  status text DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Tabel Medical Records
CREATE TABLE IF NOT EXISTS medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  patient_id uuid REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  appointment_id uuid REFERENCES appointments(id) ON DELETE SET NULL,
  visit_date timestamptz DEFAULT now() NOT NULL,
  service_type text NOT NULL,
  complaints text,
  examination_results jsonb DEFAULT '{}'::jsonb,
  diagnosis text,
  treatment text,
  notes text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Tabel Services
CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  price integer DEFAULT 0 NOT NULL,
  duration_minutes integer DEFAULT 30 NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Indexes untuk performa
CREATE INDEX IF NOT EXISTS idx_patients_user_id ON patients(user_id);
CREATE INDEX IF NOT EXISTS idx_patients_pregnancy_status ON patients(pregnancy_status);
CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_medical_records_user_id ON medical_records(user_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_visit_date ON medical_records(visit_date);
CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);

-- Enable Row Level Security
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- RLS Policies untuk patients
CREATE POLICY "Bidan can view own patients"
  ON patients FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Bidan can create own patients"
  ON patients FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can update own patients"
  ON patients FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can delete own patients"
  ON patients FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies untuk appointments
CREATE POLICY "Bidan can view own appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Bidan can create own appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can update own appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can delete own appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies untuk medical_records
CREATE POLICY "Bidan can view own medical records"
  ON medical_records FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Bidan can create own medical records"
  ON medical_records FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can update own medical records"
  ON medical_records FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can delete own medical records"
  ON medical_records FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies untuk services
CREATE POLICY "Bidan can view own services"
  ON services FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Bidan can create own services"
  ON services FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can update own services"
  ON services FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Bidan can delete own services"
  ON services FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Function untuk auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers untuk auto-update updated_at
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medical_records_updated_at BEFORE UPDATE ON medical_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();