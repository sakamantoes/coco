import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Calendar, 
  AlertTriangle, 
  Droplet,
  TrendingUp,
  Clock
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import StatsCard from '../components/StatsCard';
import { patientAPI, predictionAPI } from '../services/api';

const Home = () => {
  const [stats, setStats] = useState({
    totalPatients: 0,
    avgStay: 0,
    ssiRate: 0,
    pphRate: 0
  });
  const [recentPatients, setRecentPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modelPerformance, setModelPerformance] = useState({});

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch data from backend
      const [statsData, patientsData, performanceData] = await Promise.all([
        patientAPI.getStatistics(),
        patientAPI.getAllPatients(),
        predictionAPI.getModelPerformance()
      ]);
      
      setStats(statsData.data || {});
      setRecentPatients(patientsData.data?.slice(0, 5) || []);
      setModelPerformance(performanceData.data || {});
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Patients',
      value: stats.totalPatients || 0,
      icon: Users,
      color: 'bg-blue-500',
      trend: 12
    },
    {
      title: 'Avg. Length of Stay',
      value: `${stats.avgStay || 0} days`,
      icon: Calendar,
      color: 'bg-green-500',
      trend: -5
    },
    {
      title: 'SSI Rate',
      value: `${stats.ssiRate || 0}%`,
      icon: AlertTriangle,
      color: 'bg-yellow-500',
      trend: 2
    },
    {
      title: 'PPH Rate',
      value: `${stats.pphRate || 0}%`,
      icon: Droplet,
      color: 'bg-red-500',
      trend: -1
    }
  ];

  const chartData = [
    { month: 'Jan', ssi: 12, pph: 2, los: 4.2 },
    { month: 'Feb', ssi: 19, pph: 3, los: 4.5 },
    { month: 'Mar', ssi: 3, pph: 20, los: 3.8 },
    { month: 'Apr', ssi: 5, pph: 5, los: 4.0 },
    { month: 'May', ssi: 2, pph: 1, los: 3.5 },
    { month: 'Jun', ssi: 3, pph: 4, los: 4.2 },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Real-time insights and predictions for surgical outcomes</p>
        </div>
        <button className="btn-primary flex items-center gap-2 px-4 py-2">
          <TrendingUp size={20} />
          Generate Report
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <StatsCard key={index} {...stat} delay={index * 0.1} />
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Monthly Trends</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="ssi" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  name="SSI Cases" 
                  dot={{ r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="pph" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="PPH Cases" 
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Risk Distribution</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { risk: 'Low', patients: 65, color: '#10b981' },
                { risk: 'Medium', patients: 25, color: '#f59e0b' },
                { risk: 'High', patients: 10, color: '#ef4444' }
              ]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="risk" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Bar 
                  dataKey="patients" 
                  name="Patients"
                  shape={(props) => {
                    const { x, y, width, height, payload } = props;
                    return (
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        fill={payload.color}
                        rx={4}
                      />
                    );
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Recent Patients & Model Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Patients */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Recent Assessments</h2>
            <Clock size={20} className="text-gray-400" />
          </div>
          <div className="space-y-4">
            {recentPatients.length > 0 ? (
              recentPatients.map((patient, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Patient #{patient.patient_id}</p>
                    <p className="text-sm text-gray-600">{patient.age} years • {patient.occupation}</p>
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      patient.SurgicalOutcome?.ssi_status === 'Yes' 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {patient.SurgicalOutcome?.ssi_status === 'Yes' ? 'High Risk' : 'Low Risk'}
                    </span>
                    <p className="text-sm text-gray-600 mt-1">
                      LOS: {patient.SurgicalOutcome?.length_of_stay || 'N/A'} days
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-8">No recent assessments found</p>
            )}
          </div>
        </div>

        {/* Model Performance */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Model Performance</h2>
          <div className="space-y-6">
            {modelPerformance.ssi_accuracy && (
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">SSI Prediction Accuracy</span>
                  <span className="text-sm font-bold text-gray-900">{modelPerformance.ssi_accuracy}%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full"
                    style={{ width: `${modelPerformance.ssi_accuracy}%` }}
                  ></div>
                </div>
              </div>
            )}
            
            {modelPerformance.pph_accuracy && (
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">PPH Prediction Accuracy</span>
                  <span className="text-sm font-bold text-gray-900">{modelPerformance.pph_accuracy}%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${modelPerformance.pph_accuracy}%` }}
                  ></div>
                </div>
              </div>
            )}
            
            <div className="pt-6 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">System Status</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">{modelPerformance.total_outcomes || 0}</p>
                  <p className="text-sm text-gray-600">Total Predictions</p>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{modelPerformance.ssi_predictions?.correct || 0}</p>
                  <p className="text-sm text-gray-600">Correct SSI Predictions</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;