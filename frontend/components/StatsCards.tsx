import { TrendingUp, TrendingDown, Users } from 'lucide-react';

interface StatsCardsProps {
  data: {
    total_reviews: number;
    positive_count: number;
    negative_count: number;
    neutral_count: number;
    positive_percentage: number;
    negative_percentage: number;
    neutral_percentage: number;
  };
}

export default function StatsCards({ data }: StatsCardsProps) {
  const stats = [
    {
      title: 'Total Avis',
      value: data?.total_reviews || 0,
      icon: Users,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Avis Positifs',
      value: data?.positive_count || 0,
      percentage: data?.positive_percentage,
      icon: TrendingUp,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Avis Négatifs',
      value: data?.negative_count || 0,
      percentage: data?.negative_percentage,
      icon: TrendingDown,
      color: 'bg-red-500',
      textColor: 'text-red-600',
      bgColor: 'bg-red-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-lg ${stat.bgColor}`}>
              <stat.icon className={`h-6 w-6 ${stat.textColor}`} />
            </div>
            {stat.percentage !== undefined && (
              <span className={`text-sm font-semibold ${stat.textColor}`}>
                {stat.percentage.toFixed(1)}%
              </span>
            )}
          </div>
          <h3 className="text-gray-500 text-sm font-medium mb-1">
            {stat.title}
          </h3>
          <p className="text-3xl font-bold text-gray-900">
            {(stat.value || 0).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}