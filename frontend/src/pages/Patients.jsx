import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Edit, 
  Trash2, 
  Archive, 
  RefreshCw, 
  AlertTriangle, 
  Check, 
  X,
  Clock,
  User,
  Calendar,
  Activity
} from 'lucide-react';
import { patientAPI } from '../services/api';

const Patients = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedPatients, setSelectedPatients] = useState([]);
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    highRisk: 0,
    lowRisk: 0,
    avgStay: 0,
    recent: 0
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const response = await patientAPI.getAllPatients();
      const patientsData = response.data || [];
      setPatients(patientsData);
      calculateStats(patientsData);
      setSelectedPatients([]);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (patientsData) => {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const highRiskCount = patientsData.filter(p => 
      p.SurgicalOutcome?.ssi_status === 'Yes'
    ).length;
    
    const lowRiskCount = patientsData.filter(p => 
      p.SurgicalOutcome?.ssi_status === 'No'
    ).length;
    
    const recentCount = patientsData.filter(p => {
      const createdDate = new Date(p.created_at || p.createdAt);
      return createdDate > sevenDaysAgo;
    }).length;
    
    const totalStay = patientsData.reduce((sum, p) => 
      sum + (p.SurgicalOutcome?.length_of_stay || 0), 0
    );
    
    const avgStay = patientsData.length > 0 
      ? Math.round(totalStay / patientsData.length) 
      : 0;

    setStats({
      total: patientsData.length,
      highRisk: highRiskCount,
      lowRisk: lowRiskCount,
      avgStay,
      recent: recentCount
    });
  };

  // Handle single patient delete
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this patient record? This action cannot be undone.')) {
      try {
        setLoading(true);
        // Replace with actual API call when implemented
        // await patientAPI.deletePatient(id);
        console.log('Deleting patient:', id);
        await fetchPatients(); // Refresh the list
        alert('Patient deleted successfully');
      } catch (error) {
        console.error('Error deleting patient:', error);
        alert('Failed to delete patient');
      } finally {
        setLoading(false);
      }
    }
  };

  // Handle multiple patient delete
  const handleDeleteMultiple = async () => {
    if (selectedPatients.length === 0) {
      alert('Please select patients to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedPatients.length} selected patient(s)? This action cannot be undone.`)) {
      try {
        setLoading(true);
        // Replace with actual API call when implemented
        // await patientAPI.deleteMultiplePatients({ patientIds: selectedPatients });
        console.log('Deleting patients:', selectedPatients);
        await fetchPatients(); // Refresh the list
        alert(`${selectedPatients.length} patient(s) deleted successfully`);
        setSelectedPatients([]);
      } catch (error) {
        console.error('Error deleting multiple patients:', error);
        alert('Failed to delete patients');
      } finally {
        setLoading(false);
      }
    }
  };

  // Handle delete all
  const handleDeleteAll = async () => {
    if (patients.length === 0) {
      alert('No patients to delete');
      return;
    }

    if (!deleteAllConfirm) {
      setDeleteAllConfirm(true);
      return;
    }

    if (window.confirm('⚠️ WARNING: This will delete ALL patient records. This action cannot be undone. Are you absolutely sure?')) {
      try {
        setLoading(true);
        // Replace with actual API call when implemented
        // await patientAPI.deleteAllPatients({ confirm: 'YES_DELETE_ALL' });
        console.log('Deleting all patients');
        await fetchPatients(); // Refresh the list
        alert('All patients deleted successfully');
        setDeleteAllConfirm(false);
      } catch (error) {
        console.error('Error deleting all patients:', error);
        alert('Failed to delete all patients');
      } finally {
        setLoading(false);
      }
    }
  };

  // Toggle patient selection
  const togglePatientSelection = (id) => {
    setSelectedPatients(prev =>
      prev.includes(id)
        ? prev.filter(patientId => patientId !== id)
        : [...prev, id]
    );
  };

  // Select all patients
  const selectAllPatients = () => {
    if (selectedPatients.length === filteredPatients.length) {
      setSelectedPatients([]);
    } else {
      setSelectedPatients(filteredPatients.map(p => p.patient_id));
    }
  };

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = 
      patient.patient_id?.toString().includes(searchTerm) ||
      patient.occupation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.tribe?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.age?.toString().includes(searchTerm);
    
    if (filter === 'high-risk') {
      return matchesSearch && patient.SurgicalOutcome?.ssi_status === 'Yes';
    }
    if (filter === 'recent') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      return matchesSearch && new Date(patient.created_at) > oneWeekAgo;
    }
    if (filter === 'low-risk') {
      return matchesSearch && patient.SurgicalOutcome?.ssi_status === 'No';
    }
    
    return matchesSearch;
  });

  // Export data function
  const exportData = () => {
    const dataToExport = filteredPatients.map(patient => ({
      ID: patient.patient_id,
      Age: patient.age,
      Occupation: patient.occupation,
      Tribe: patient.tribe,
      'Marital Status': patient.marital_status,
      'Education': patient.educational_status,
      'SSI Risk': patient.SurgicalOutcome?.ssi_status === 'Yes' ? 'High' : 'Low',
      'PPH Risk Score': patient.SurgicalOutcome?.pph_risk_score || 0,
      'Predicted LOS': patient.SurgicalOutcome?.length_of_stay || 'N/A',
      'Created Date': new Date(patient.created_at).toLocaleDateString()
    }));

    const csvContent = [
      Object.keys(dataToExport[0] || {}).join(','),
      ...dataToExport.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patients_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Patient Records</h1>
          <p className="text-gray-600 mt-2">Manage and review patient assessments and outcomes</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchPatients}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button 
            onClick={exportData}
            disabled={filteredPatients.length === 0}
            className="px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Download size={20} />
            Export Data
          </button>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedPatients.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-blue-50 border border-blue-200 rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Check className="h-5 w-5 text-blue-600" />
              <span className="font-medium text-blue-800">
                {selectedPatients.length} patient(s) selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedPatients([])}
                className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
              >
                Clear Selection
              </button>
              <button
                onClick={handleDeleteMultiple}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <Trash2 size={16} />
                Delete Selected
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Delete All Warning */}
      {deleteAllConfirm && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-red-50 border border-red-200 rounded-xl p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-red-600 mt-1" />
            <div className="flex-1">
              <h3 className="font-bold text-red-800 mb-2">⚠️ Delete All Patients</h3>
              <p className="text-red-700 mb-3">
                You are about to delete ALL {patients.length} patient records. This action is irreversible.
                Are you sure you want to continue?
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleDeleteAll}
                  className="px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700"
                >
                  Yes, Delete All
                </button>
                <button
                  onClick={() => setDeleteAllConfirm(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Filters and Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search patients by ID, occupation, tribe, or age..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          
          <div className="flex items-center gap-3">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">All Patients</option>
              <option value="high-risk">High Risk</option>
              <option value="low-risk">Low Risk</option>
              <option value="recent">Recent (Last 7 days)</option>
            </select>
            
            <button 
              onClick={() => {
                setSearchTerm('');
                setFilter('all');
              }}
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Filter size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-100 rounded-lg">
              <User className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-primary-600">{stats.total}</div>
              <div className="text-sm text-gray-600">Total Patients</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-600">{stats.highRisk}</div>
              <div className="text-sm text-gray-600">High Risk Cases</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Check className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">{stats.lowRisk}</div>
              <div className="text-sm text-gray-600">Low Risk Cases</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">{stats.avgStay}</div>
              <div className="text-sm text-gray-600">Avg. Stay (days)</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Calendar className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-600">{stats.recent}</div>
              <div className="text-sm text-gray-600">Recent (7 days)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Patients Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="spinner border-2 border-primary-600 border-t-transparent mx-auto mb-4"></div>
              <p className="text-gray-600">Loading patients...</p>
            </div>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No patients found matching your criteria</p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-3 text-primary-600 hover:text-primary-800"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                    <input
                      type="checkbox"
                      checked={selectedPatients.length === filteredPatients.length && filteredPatients.length > 0}
                      onChange={selectAllPatients}
                      className="h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Age
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Occupation
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    SSI Risk
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    PPH Risk
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Predicted LOS
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPatients.map((patient) => (
                  <motion.tr
                    key={patient.patient_id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`hover:bg-gray-50 ${
                      selectedPatients.includes(patient.patient_id) ? 'bg-blue-50' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedPatients.includes(patient.patient_id)}
                        onChange={() => togglePatientSelection(patient.patient_id)}
                        className="h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-primary-700 font-semibold text-sm">
                            #{patient.patient_id}
                          </span>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">#{patient.patient_id}</div>
                          <div className="text-xs text-gray-500 capitalize">{patient.tribe}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-gray-700 font-semibold">{patient.age}</span>
                        </div>
                        <span>years</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900">{patient.occupation}</div>
                        <div className="text-sm text-gray-500 capitalize">
                          {patient.marital_status} • {patient.educational_status}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        patient.SurgicalOutcome?.ssi_status === 'Yes'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {patient.SurgicalOutcome?.ssi_status === 'Yes' ? 'High' : 'Low'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          (patient.SurgicalOutcome?.pph_risk_score || 0) > 50
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {patient.SurgicalOutcome?.pph_risk_score || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <span className="text-blue-700 font-semibold">
                            {patient.SurgicalOutcome?.length_of_stay || 'N/A'}
                          </span>
                        </div>
                        <span className="text-sm text-gray-600">days</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600">
                        {new Date(patient.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(patient.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button 
                          title="View Details"
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          title="Edit Patient"
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          title="Delete Patient"
                          onClick={() => handleDelete(patient.patient_id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="text-sm text-gray-700">
          Showing <span className="font-medium">{filteredPatients.length}</span> of{' '}
          <span className="font-medium">{patients.length}</span> patients
          {selectedPatients.length > 0 && (
            <span className="ml-4 font-medium text-blue-600">
              {selectedPatients.length} selected
            </span>
          )}
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {patients.length > 0 && (
            <button
              onClick={() => setDeleteAllConfirm(true)}
              className="px-4 py-2 border border-red-300 text-red-700 font-medium rounded-lg hover:bg-red-50 transition-colors"
            >
              Delete All Patients
            </button>
          )}
          
          {selectedPatients.length > 0 && (
            <button
              onClick={handleDeleteMultiple}
              className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
            >
              <Trash2 size={16} />
              Delete Selected ({selectedPatients.length})
            </button>
          )}
        </div>
      </div>

      {/* Pagination (if needed) */}
      {filteredPatients.length > 10 && (
        <div className="flex items-center justify-center gap-2">
          <button className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">
            Previous
          </button>
          <button className="px-3 py-1 bg-primary-600 text-white rounded-lg">1</button>
          <button className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">
            2
          </button>
          <button className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">
            3
          </button>
          <span className="px-2 text-gray-500">...</span>
          <button className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Patients;