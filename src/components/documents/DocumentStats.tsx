'use client';

import { useQuery } from '@tanstack/react-query';
import {
  DocumentTextIcon,
  CircleStackIcon,
  CubeIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { documentAPI, DocumentInfo } from '@/lib/api';
import { formatBytes } from '@/lib/utils';

export function DocumentStats() {
  const { data: documents, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const response = await documentAPI.list();
      return response.data;
    }
  });

  if (isLoading || !documents || documents.length === 0) {
    return null;
  }

  // Calculate statistics
  const totalDocuments = documents.length;
  const completedDocuments = documents.filter(
    (doc: DocumentInfo) => doc.status === 'completed'
  ).length;
  const processingDocuments = documents.filter(
    (doc: DocumentInfo) => doc.status === 'processing'
  ).length;
  const totalSize = documents.reduce(
    (acc: number, doc: DocumentInfo) => acc + doc.size,
    0
  );
  const totalChunks = documents.reduce(
    (acc: number, doc: DocumentInfo) => acc + doc.chunk_count,
    0
  );
  const totalEntities = documents.reduce(
    (acc: number, doc: DocumentInfo) => acc + doc.entity_count,
    0
  );

  const stats = [
    {
      label: 'Documents',
      value: totalDocuments,
      subtext: `${completedDocuments} completed`,
      icon: DocumentTextIcon,
      color: 'blue',
      bgColor: 'bg-blue-50',
      iconColor: 'text-blue-600'
    },
    {
      label: 'Storage',
      value: formatBytes(totalSize),
      subtext: 'Total size',
      icon: CircleStackIcon,
      color: 'green',
      bgColor: 'bg-green-50',
      iconColor: 'text-green-600'
    },
    {
      label: 'Chunks',
      value: totalChunks.toLocaleString(),
      subtext: 'Text segments',
      icon: CubeIcon,
      color: 'purple',
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-600'
    },
    {
      label: 'Entities',
      value: totalEntities.toLocaleString(),
      subtext: 'Extracted',
      icon: ClockIcon,
      color: 'orange',
      bgColor: 'bg-orange-50',
      iconColor: 'text-orange-600'
    }
  ];

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-900">Statistics</h3>

      {processingDocuments > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600"></div>
            <p className="text-xs text-yellow-700">
              {processingDocuments} document{processingDocuments !== 1 ? 's' : ''} processing...
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className={`${stat.bgColor} rounded-lg p-3 border border-gray-200`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-xs text-gray-600 font-medium">
                    {stat.label}
                  </p>
                  <p className={`text-lg font-bold mt-1 ${stat.iconColor}`}>
                    {stat.value}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {stat.subtext}
                  </p>
                </div>
                <div
                  className={`p-2 rounded-lg bg-white/50 ${stat.iconColor}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Insights */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
        <p className="text-xs font-medium text-gray-700 mb-2">
          Quick Insights
        </p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Avg. chunks per doc</span>
            <span className="font-medium text-gray-900">
              {totalDocuments > 0
                ? Math.round(totalChunks / totalDocuments)
                : 0}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Avg. entities per doc</span>
            <span className="font-medium text-gray-900">
              {totalDocuments > 0
                ? Math.round(totalEntities / totalDocuments)
                : 0}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Completion rate</span>
            <span className="font-medium text-gray-900">
              {totalDocuments > 0
                ? Math.round((completedDocuments / totalDocuments) * 100)
                : 0}
              %
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
