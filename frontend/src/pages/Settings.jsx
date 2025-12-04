import React from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Bell, Shield, Database, Cpu, Users } from 'lucide-react';

const Settings = () => {
  const settingsSections = [
    {
      title: 'General Settings',
      icon: SettingsIcon,
      items: [
        { label: 'Hospital Name', value: 'General Hospital', type: 'text' },
        { label: 'Time Zone', value: 'UTC+01:00', type: 'select' },
        { label: 'Date Format', value: 'DD/MM/YYYY', type: 'select' },
      ]
    },
    {
      title: 'Notifications',
      icon: Bell,
      items: [
        { label: 'Email Alerts', value: true, type: 'toggle' },
        { label: 'SMS Alerts', value: false, type: 'toggle' },
        { label: 'High Risk Notifications', value: true, type: 'toggle' },
      ]
    },
    {
      title: 'Security',
      icon: Shield,
      items: [
        { label: 'Two-Factor Authentication', value: false, type: 'toggle' },
        { label: 'Session Timeout', value: '30 minutes', type: 'select' },
        { label: 'Password Policy', value: 'Strong', type: 'select' },
      ]
    },
    {
      title: 'Data Management',
      icon: Database,
      items: [
        { label: 'Auto Backup', value: true, type: 'toggle' },
        { label: 'Backup Frequency', value: 'Daily', type: 'select' },
        { label: 'Data Retention', value: '2 years', type: 'select' },
      ]
    },
    {
      title: 'ML Model Settings',
      icon: Cpu,
      items: [
        { label: 'Model Version', value: 'v1.2.3', type: 'text', readOnly: true },
        { label: 'Prediction Threshold', value: '0.3', type: 'slider' },
        { label: 'Auto Retrain', value: true, type: 'toggle' },
      ]
    },
    {
      title: 'User Management',
      icon: Users,
      items: [
        { label: 'Max Users', value: '10', type: 'number' },
        { label: 'User Permissions', value: 'Role-based', type: 'select' },
        { label: 'Audit Log', value: true, type: 'toggle' },
      ]
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-2">Configure system preferences and manage application settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {settingsSections.map((section, sectionIndex) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: sectionIndex * 0.1 }}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary-100 rounded-lg">
                <section.icon className="h-6 w-6 text-primary-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
            </div>

            <div className="space-y-4">
              {section.items.map((item, itemIndex) => (
                <div key={item.label} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{item.label}</p>
                    {item.description && (
                      <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center">
                    {item.type === 'toggle' ? (
                      <button
                        className={`relative inline-flex h-6 w-11 items-center rounded-full ${
                          item.value ? 'bg-primary-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            item.value ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    ) : item.type === 'select' ? (
                      <select
                        className="px-3 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        disabled={item.readOnly}
                      >
                        <option>{item.value}</option>
                      </select>
                    ) : item.type === 'slider' ? (
                      <div className="w-32">
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          defaultValue={item.value}
                          className="w-full"
                        />
                        <div className="text-sm text-gray-600 text-center mt-1">{item.value}</div>
                      </div>
                    ) : (
                      <input
                        type={item.type}
                        defaultValue={item.value}
                        readOnly={item.readOnly}
                        className={`px-3 py-1 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                          item.readOnly 
                            ? 'bg-gray-50 border-gray-200 text-gray-500' 
                            : 'border-gray-300'
                        }`}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <button className="w-full py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-lg transition-colors">
                Save {section.title}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-white rounded-xl shadow-sm border border-red-200 p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-red-900 mb-2">Danger Zone</h3>
            <p className="text-red-700">Irreversible actions. Use with caution.</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 border border-red-300 text-red-700 font-medium rounded-lg hover:bg-red-50 transition-colors">
              Clear All Data
            </button>
            <button className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors">
              Reset System
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Settings;