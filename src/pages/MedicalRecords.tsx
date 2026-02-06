import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { MedicalRecord, Patient } from '../types';

export default function MedicalRecords() {
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    patient_id: '',
    visit_date: new Date().toISOString().slice(0, 16),
    service_type: '',
    complaints: '',
    examination_results: {
      blood_pressure: '',
      weight: '',
      fundal_height: '',
      fetal_heart_rate: '',
      temperature: '',
    },
    diagnosis: '',
    treatment: '',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [recordsRes, patientsRes] = await Promise.all([
        supabase
          .from('medical_records')
          .select('*, patient:patients(*)')
          .order('visit_date', { ascending: false }),
        supabase.from('patients').select('*').order('name', { ascending: true }),
      ]);

      if (recordsRes.error) throw recordsRes.error;
      if (patientsRes.error) throw patientsRes.error;

      setRecords(recordsRes.data || []);
      setPatients(patientsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const dataToSave = {
        ...formData,
        user_id: user.id,
        examination_results: formData.examination_results,
      };

      if (editingRecord) {
        const { error } = await supabase
          .from('medical_records')
          .update(dataToSave)
          .eq('id', editingRecord.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('medical_records').insert([dataToSave]);
        if (error) throw error;
      }

      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving record:', error);
      alert('Gagal menyimpan rekam medis');
    }
  };

  const handleEdit = (record: MedicalRecord) => {
    setEditingRecord(record);
    setFormData({
      patient_id: record.patient_id,
      visit_date: new Date(record.visit_date).toISOString().slice(0, 16),
      service_type: record.service_type,
      complaints: record.complaints || '',
      examination_results: {
        blood_pressure: record.examination_results.blood_pressure || '',
        weight: record.examination_results.weight || '',
        fundal_height: record.examination_results.fundal_height || '',
        fetal_heart_rate: record.examination_results.fetal_heart_rate || '',
        temperature: record.examination_results.temperature || '',
      },
      diagnosis: record.diagnosis || '',
      treatment: record.treatment || '',
      notes: record.notes || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus rekam medis ini?')) return;

    try {
      const { error } = await supabase.from('medical_records').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting record:', error);
      alert('Gagal menghapus rekam medis');
    }
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      visit_date: new Date().toISOString().slice(0, 16),
      service_type: '',
      complaints: '',
      examination_results: {
        blood_pressure: '',
        weight: '',
        fundal_height: '',
        fetal_heart_rate: '',
        temperature: '',
      },
      diagnosis: '',
      treatment: '',
      notes: '',
    });
    setEditingRecord(null);
    setShowForm(false);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Memuat...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <a href="/" className="text-blue-600 hover:text-blue-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </a>
              <h1 className="text-2xl font-bold text-gray-900">Rekam Medis</h1>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Tambah Rekam Medis
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  {editingRecord ? 'Edit Rekam Medis' : 'Tambah Rekam Medis'}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Pasien</label>
                      <select
                        value={formData.patient_id}
                        onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      >
                        <option value="">Pilih Pasien</option>
                        {patients.map((patient) => (
                          <option key={patient.id} value={patient.id}>
                            {patient.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Kunjungan</label>
                      <input
                        type="datetime-local"
                        value={formData.visit_date}
                        onChange={(e) => setFormData({ ...formData, visit_date: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Layanan</label>
                    <select
                      value={formData.service_type}
                      onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Pilih Layanan</option>
                      <option value="ANC">Pemeriksaan ANC</option>
                      <option value="Persalinan">Persalinan</option>
                      <option value="Nifas">Pemeriksaan Nifas</option>
                      <option value="KB">Pelayanan KB</option>
                      <option value="Imunisasi">Imunisasi</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Keluhan</label>
                    <textarea
                      value={formData.complaints}
                      onChange={(e) => setFormData({ ...formData, complaints: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={2}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Hasil Pemeriksaan</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Tekanan Darah (mmHg)</label>
                        <input
                          type="text"
                          placeholder="120/80"
                          value={formData.examination_results.blood_pressure}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              examination_results: {
                                ...formData.examination_results,
                                blood_pressure: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Berat Badan (kg)</label>
                        <input
                          type="text"
                          placeholder="55"
                          value={formData.examination_results.weight}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              examination_results: {
                                ...formData.examination_results,
                                weight: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Tinggi Fundus (cm)</label>
                        <input
                          type="text"
                          placeholder="28"
                          value={formData.examination_results.fundal_height}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              examination_results: {
                                ...formData.examination_results,
                                fundal_height: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">DJJ (x/menit)</label>
                        <input
                          type="text"
                          placeholder="140"
                          value={formData.examination_results.fetal_heart_rate}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              examination_results: {
                                ...formData.examination_results,
                                fetal_heart_rate: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Suhu (°C)</label>
                        <input
                          type="text"
                          placeholder="36.5"
                          value={formData.examination_results.temperature}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              examination_results: {
                                ...formData.examination_results,
                                temperature: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis</label>
                    <textarea
                      value={formData.diagnosis}
                      onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={2}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tindakan/Pengobatan</label>
                    <textarea
                      value={formData.treatment}
                      onChange={(e) => setFormData({ ...formData, treatment: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={2}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={2}
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{record.patient?.name}</h3>
                  <p className="text-sm text-gray-600">
                    {new Date(record.visit_date).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded">
                  {record.service_type}
                </span>
              </div>

              {record.complaints && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-gray-700">Keluhan:</p>
                  <p className="text-sm text-gray-600">{record.complaints}</p>
                </div>
              )}

              <div className="mb-3">
                <p className="text-sm font-medium text-gray-700 mb-2">Hasil Pemeriksaan:</p>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {record.examination_results.blood_pressure && (
                    <div className="text-sm">
                      <span className="text-gray-600">TD: </span>
                      <span className="font-medium">{record.examination_results.blood_pressure} mmHg</span>
                    </div>
                  )}
                  {record.examination_results.weight && (
                    <div className="text-sm">
                      <span className="text-gray-600">BB: </span>
                      <span className="font-medium">{record.examination_results.weight} kg</span>
                    </div>
                  )}
                  {record.examination_results.fundal_height && (
                    <div className="text-sm">
                      <span className="text-gray-600">TFU: </span>
                      <span className="font-medium">{record.examination_results.fundal_height} cm</span>
                    </div>
                  )}
                  {record.examination_results.fetal_heart_rate && (
                    <div className="text-sm">
                      <span className="text-gray-600">DJJ: </span>
                      <span className="font-medium">{record.examination_results.fetal_heart_rate} x/mnt</span>
                    </div>
                  )}
                  {record.examination_results.temperature && (
                    <div className="text-sm">
                      <span className="text-gray-600">Suhu: </span>
                      <span className="font-medium">{record.examination_results.temperature} °C</span>
                    </div>
                  )}
                </div>
              </div>

              {record.diagnosis && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-gray-700">Diagnosis:</p>
                  <p className="text-sm text-gray-600">{record.diagnosis}</p>
                </div>
              )}

              {record.treatment && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-gray-700">Tindakan:</p>
                  <p className="text-sm text-gray-600">{record.treatment}</p>
                </div>
              )}

              {record.notes && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-gray-700">Catatan:</p>
                  <p className="text-sm text-gray-600">{record.notes}</p>
                </div>
              )}

              <div className="flex gap-2 pt-3 border-t border-gray-100">
                <button
                  onClick={() => handleEdit(record)}
                  className="px-3 py-2 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(record.id)}
                  className="px-3 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>

        {records.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">Belum ada rekam medis</p>
          </div>
        )}
      </main>
    </div>
  );
}
