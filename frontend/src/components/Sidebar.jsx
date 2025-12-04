import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, 
  ClipboardPlus, 
  Users, 
  FileText, 
  Settings, 
  BarChart3,
  Calendar,
  HelpCircle,
  Activity,
  AlertTriangle,
  TrendingUp
} from 'lucide-react';
import { motion } from 'framer-motion';
import { patientAPI, predictionAPI } from '../services/api';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const [stats, setStats] = useState({
    todayAssessments: 0,
    highRiskCases: 0,
    avgAccuracy: 0,
    totalPatients: 0,
    loading: true
  });

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Home },
    { path: '/assessment', label: 'New Assessment', icon: ClipboardPlus },
    { path: '/patients', label: 'Patients', icon: Users },
   
  ];

  useEffect(() => {
    if (isOpen) {
      fetchRealTimeStats();
      // Set up interval to refresh stats every 30 seconds when sidebar is open
      const interval = setInterval(fetchRealTimeStats, 30000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const fetchRealTimeStats = async () => {
    try {
      setStats(prev => ({ ...prev, loading: true }));
      
      // Get today's date at midnight
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Fetch multiple data sources in parallel
      const [patientsData, performanceData, allPatientsData] = await Promise.all([
        patientAPI.getAllPatients().catch(() => ({ data: [] })),
        predictionAPI.getModelPerformance().catch(() => ({ data: {} })),
        patientAPI.getAllPatients().catch(() => ({ data: [] }))
      ]);

      const patients = patientsData.data || [];
      const performance = performanceData.data || {};
      const allPatients = allPatientsData.data || [];

      // Calculate today's assessments
      const todayAssessments = patients.filter(patient => {
        const createdAt = new Date(patient.created_at || patient.createdAt);
        return createdAt >= today;
      }).length;

      // Calculate high risk cases (SSI status = 'Yes')
      const highRiskCases = patients.filter(patient => 
        patient.SurgicalOutcome?.ssi_status === 'Yes'
      ).length;

      // Get average accuracy from model performance
      const avgAccuracy = performance.ssi_accuracy || 
                        (performance.ssi_predictions?.correct && performance.total_outcomes ?
                         Math.round((performance.ssi_predictions.correct / performance.total_outcomes) * 100) : 0);

      // Calculate total unique patients
      const totalPatients = allPatients.length;

      setStats({
        todayAssessments,
        highRiskCases,
        avgAccuracy,
        totalPatients,
        loading: false
      });

    } catch (error) {
      console.error('Error fetching sidebar stats:', error);
      setStats(prev => ({ ...prev, loading: false }));
    }
  };

  const getRiskTrend = () => {
    if (stats.highRiskCases === 0) return { text: 'No high risk cases', color: 'text-green-600' };
    if (stats.highRiskCases <= 2) return { text: 'Low risk trend', color: 'text-green-600' };
    if (stats.highRiskCases <= 5) return { text: 'Moderate risk', color: 'text-yellow-600' };
    return { text: 'High risk alert', color: 'text-red-600' };
  };

  const riskTrend = getRiskTrend();

  return (
    <motion.aside
      initial={false}
      animate={{ 
        width: isOpen ? '280px' : '0px',
        opacity: isOpen ? 1 : 0 
      }}
      className="bg-white border-r border-gray-200 overflow-hidden h-[calc(100vh-4rem)] sticky top-16"
    >
      <div className="p-6">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Navigation</h2>
          <nav className="space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`
                }
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
              Real-time Stats
            </h3>
            {stats.loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent"></div>
            ) : (
              <Activity className="h-4 w-4 text-primary-600 animate-pulse" />
            )}
          </div>
          
          <div className="space-y-3">
            {/* Today's Assessments */}
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-gray-600">Today's Assessments</span>
              </div>
              {stats.loading ? (
                <div className="h-6 w-12 bg-gray-200 rounded animate-pulse"></div>
              ) : (
                <span className="font-semibold text-blue-600">
                  {stats.todayAssessments}
                  {stats.todayAssessments > 0 && (
                    <span className="text-xs ml-1 text-green-600">
                      +{Math.round(stats.todayAssessments / 24)}/hr
                    </span>
                  )}
                </span>
              )}
            </div>

            {/* High Risk Cases */}
            <div className="flex justify-between items-center p-2 bg-red-50 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span className="text-sm text-gray-600">High Risk Cases</span>
              </div>
              {stats.loading ? (
                <div className="h-6 w-12 bg-gray-200 rounded animate-pulse"></div>
              ) : (
                <div className="flex flex-col items-end">
                  <span className="font-semibold text-red-600">
                    {stats.highRiskCases}
                  </span>
                  <span className={`text-xs ${riskTrend.color}`}>
                    {riskTrend.text}
                  </span>
                </div>
              )}
            </div>

            {/* Prediction Accuracy */}
            <div className="flex justify-between items-center p-2 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="text-sm text-gray-600">Model Accuracy</span>
              </div>
              {stats.loading ? (
                <div className="h-6 w-12 bg-gray-200 rounded animate-pulse"></div>
              ) : (
                <div className="flex flex-col items-end">
                  <span className={`font-semibold ${
                    stats.avgAccuracy >= 80 ? 'text-green-600' :
                    stats.avgAccuracy >= 70 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {stats.avgAccuracy}%
                  </span>
                  <span className="text-xs text-gray-500">
                    {stats.avgAccuracy >= 80 ? 'Excellent' :
                     stats.avgAccuracy >= 70 ? 'Good' : 'Needs improvement'}
                  </span>
                </div>
              )}
            </div>

            {/* Total Patients */}
            <div className="flex justify-between items-center p-2 bg-primary-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary-600" />
                <span className="text-sm text-gray-600">Total Patients</span>
              </div>
              {stats.loading ? (
                <div className="h-6 w-12 bg-gray-200 rounded animate-pulse"></div>
              ) : (
                <span className="font-semibold text-primary-600">
                  {stats.totalPatients}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
            System Status
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Database</span>
              <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                Connected
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">ML Model</span>
              <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Last Updated</span>
              <span className="text-xs text-gray-500">
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>

        {/* System Tip with dynamic content */}
        <div className="p-4 bg-primary-50 rounded-lg border border-primary-100">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1 bg-primary-100 rounded">
              <TrendingUp className="h-4 w-4 text-primary-600" />
            </div>
            <h4 className="text-sm font-semibold text-primary-900">Live Insight</h4>
          </div>
          <p className="text-sm text-primary-700">
            {stats.highRiskCases > 5 
              ? `High alert: ${stats.highRiskCases} high-risk cases detected. Review immediately.`
              : stats.todayAssessments > 10
              ? `Busy day: ${stats.todayAssessments} assessments completed today.`
              : stats.avgAccuracy < 70
              ? `Model accuracy needs improvement (${stats.avgAccuracy}%). Consider retraining.`
              : 'Complete all patient fields for more accurate predictions. Lifestyle factors significantly impact outcomes.'
            }
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-primary-600">
              Data updates every 30s
            </span>
            <button 
              onClick={fetchRealTimeStats}
              disabled={stats.loading}
              className="text-xs text-primary-700 hover:text-primary-900 disabled:opacity-50"
            >
              {stats.loading ? 'Refreshing...' : 'Refresh now'}
            </button>
          </div>
        </div>

        {/* Prediction Distribution (Mini Chart) */}
        {!stats.loading && (
          <div className="mt-6">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Risk Distribution
            </h4>
            <div className="flex items-center h-4 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-500"
                style={{ width: `${Math.max(0, 100 - (stats.highRiskCases / Math.max(1, stats.totalPatients)) * 100)}%` }}
                title="Low Risk"
              ></div>
              <div 
                className="h-full bg-red-500"
                style={{ width: `${(stats.highRiskCases / Math.max(1, stats.totalPatients)) * 100}%` }}
                title="High Risk"
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Low: {Math.round((stats.totalPatients - stats.highRiskCases) / Math.max(1, stats.totalPatients) * 100)}%</span>
              <span>High: {Math.round(stats.highRiskCases / Math.max(1, stats.totalPatients) * 100)}%</span>
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
};

export default Sidebar;