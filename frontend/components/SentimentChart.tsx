'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, PieLabelRenderProps } from 'recharts';

interface SentimentChartProps {
  data: {
    positive_count: number;
    negative_count: number;
    neutral_count: number;
  };
}

export default function SentimentChart({ data }: SentimentChartProps) {
  const chartData = [
    { name: 'Positif', value: data.positive_count, color: '#10b981' },
    { name: 'Négatif', value: data.negative_count, color: '#ef4444' },
    { name: 'Neutre', value: data.neutral_count, color: '#6b7280' },
  ];

  const COLORS = ['#10b981', '#ef4444', '#6b7280'];

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Répartition des Sentiments
      </h2>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            dataKey="value"
            outerRadius={100}
            fill="#8884d8"
            label={(props: PieLabelRenderProps) => {
              // Forcer le type en number
              const percent = props.percent as number;
              const name = props.name ?? '';
              return `${name} ${(percent * 100).toFixed(0)}%`;
            }}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      {/* Stats détaillées */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        {chartData.map((item, index) => (
          <div key={index} className="text-center">
            <div
              className="w-4 h-4 rounded-full mx-auto mb-2"
              style={{ backgroundColor: item.color }}
            />
            <p className="text-sm text-gray-600">{item.name}</p>
            <p className="text-xl font-bold text-gray-900">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
