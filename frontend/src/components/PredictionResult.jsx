import React from 'react';
import { motion } from 'framer-motion';
import { 
  AlertTriangle, 
  Droplet, 
  Calendar, 
  TrendingUp,
  TrendingDown,
  Activity,
  Download,
  Share2,
  FileText
} from 'lucide-react';
import { 
  RadialBarChart, 
  RadialBar, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

const PredictionResult = ({ prediction, loading }) => {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="spinner mx-auto mb-4"></div>
            <p className="text-gray-600">Generating predictions...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="text-center py-8">
          <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Prediction Yet</h3>
          <p className="text-gray-600">Submit patient data to generate surgical outcome predictions</p>
        </div>
      </div>
    );
  }

  const { ssi_risk, pph_risk, length_of_stay, risk_factors = [], recommendations = [] } = prediction;

  // Calculate risk levels
  const getRiskLevel = (risk) => {
    if (risk < 0.3) return { level: 'Low', color: '#10b981', bgColor: 'bg-green-100', textColor: 'text-green-800' };
    if (risk < 0.6) return { level: 'Medium', color: '#f59e0b', bgColor: 'bg-yellow-100', textColor: 'text-yellow-800' };
    return { level: 'High', color: '#ef4444', bgColor: 'bg-red-100', textColor: 'text-red-800' };
  };

  const ssiRisk = getRiskLevel(ssi_risk);
  const pphRisk = getRiskLevel(pph_risk);

  // Length of stay category
  const getLOSCategory = (days) => {
    if (days <= 3) return { category: 'Short Stay', color: '#10b981', bgColor: 'bg-green-100' };
    if (days <= 7) return { category: 'Medium Stay', color: '#f59e0b', bgColor: 'bg-yellow-100' };
    return { category: 'Long Stay', color: '#ef4444', bgColor: 'bg-red-100' };
  };

  const losCategory = getLOSCategory(length_of_stay);

  // Data for charts
  const radialData = [
    { name: 'SSI Risk', value: ssi_risk * 100, fill: ssiRisk.color },
    { name: 'PPH Risk', value: pph_risk * 100, fill: pphRisk.color },
  ];

  const barData = [
    { name: 'Predicted Stay', days: length_of_stay, fill: losCategory.color }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Prediction Results</h2>
          <div className="flex items-center gap-2">
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
              <Download className="h-5 w-5" />
            </button>
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
              <Share2 className="h-5 w-5" />
            </button>
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
              <FileText className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Risk Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* SSI Risk Card */}
          <div className="bg-gradient-to-br from-white to-red-50 border border-red-100 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <span className="font-semibold text-gray-900">SSI Risk</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${ssiRisk.bgColor} ${ssiRisk.textColor}`}>
                {ssiRisk.level}
              </span>
            </div>
            <div className="text-center mb-4">
              <div className="relative inline-block">
                <ResponsiveContainer width={120} height={120}>
                  <RadialBarChart 
                    innerRadius="30%" 
                    outerRadius="100%" 
                    data={radialData.filter(d => d.name === 'SSI Risk')} 
                    startAngle={180} 
                    endAngle={0}
                  >
                    <RadialBar minAngle={15} background dataKey="value" />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {(ssi_risk * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500">Probability</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              {ssi_risk < 0.3 ? 'Low probability of surgical site infection.' :
               ssi_risk < 0.6 ? 'Moderate risk - monitor closely.' :
               'High risk - preventive measures recommended.'}
            </div>
          </div>

          {/* PPH Risk Card */}
          <div className="bg-gradient-to-br from-white to-blue-50 border border-blue-100 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Droplet className="h-5 w-5 text-blue-600" />
                </div>
                <span className="font-semibold text-gray-900">PPH Risk</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${pphRisk.bgColor} ${pphRisk.textColor}`}>
                {pphRisk.level}
              </span>
            </div>
            <div className="text-center mb-4">
              <div className="relative inline-block">
                <ResponsiveContainer width={120} height={120}>
                  <RadialBarChart 
                    innerRadius="30%" 
                    outerRadius="100%" 
                    data={radialData.filter(d => d.name === 'PPH Risk')} 
                    startAngle={180} 
                    endAngle={0}
                  >
                    <RadialBar minAngle={15} background dataKey="value" />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {(pph_risk * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500">Probability</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              {pph_risk < 0.25 ? 'Low probability of postpartum hemorrhage.' :
               pph_risk < 0.5 ? 'Moderate risk - prepare contingencies.' :
               'High risk - require careful monitoring and preparation.'}
            </div>
          </div>

          {/* Length of Stay Card */}
          <div className="bg-gradient-to-br from-white to-green-50 border border-green-100 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Calendar className="h-5 w-5 text-green-600" />
                </div>
                <span className="font-semibold text-gray-900">Length of Stay</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${losCategory.bgColor} text-gray-800`}>
                {losCategory.category}
              </span>
            </div>
            <div className="text-center mb-4">
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 21]} />
                    <Tooltip />
                    <Bar dataKey="days" fill={losCategory.color} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900 mb-1">
                {length_of_stay} days
              </div>
              <div className="text-sm text-gray-600">
                {length_of_stay <= 3 ? 'Expected short hospital stay.' :
                 length_of_stay <= 7 ? 'Moderate length hospital stay.' :
                 'Extended hospital stay anticipated.'}
              </div>
            </div>
          </div>
        </div>

        {/* Risk Factors */}
        {risk_factors.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Risk Factors Identified</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {risk_factors.map((factor, index) => (
                <div key={index} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-2">
                    {factor.impact?.includes('High') || factor.impact?.includes('Increases') ? (
                      <TrendingUp className="h-5 w-5 text-red-600" />
                    ) : (
                      <TrendingDown className="h-5 w-5 text-green-600" />
                    )}
                    <span className="font-medium text-gray-900">{factor.factor}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{factor.details}</p>
                  <span className="inline-block px-2 py-1 text-xs font-medium bg-primary-100 text-primary-800 rounded">
                    {factor.impact}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Clinical Recommendations</h3>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div key={index} className={`p-4 rounded-lg border ${
                  rec.priority === 'High' 
                    ? 'bg-red-50 border-red-200' 
                    : rec.priority === 'Medium'
                    ? 'bg-yellow-50 border-yellow-200'
                    : 'bg-blue-50 border-blue-200'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">{rec.action}</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      rec.priority === 'High'
                        ? 'bg-red-100 text-red-800'
                        : rec.priority === 'Medium'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {rec.priority} Priority
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Type: {rec.type}</span>
                    <span className="text-gray-500">Timing: {rec.timing}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <button className="px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-lg transition-all duration-300">
          Add to Care Plan
        </button>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 border border-gray-300 hover:border-gray-400 text-gray-700 font-medium rounded-lg transition-colors">
            Schedule Follow-up
          </button>
          <button className="px-4 py-2 border border-gray-300 hover:border-gray-400 text-gray-700 font-medium rounded-lg transition-colors">
            Export Report
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default PredictionResult;