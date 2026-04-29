'use client';

import { 
  DocumentTextIcon, 
  ChatBubbleLeftRightIcon, 
  ShareIcon 
} from '@heroicons/react/24/outline';
import clsx from 'clsx';

interface SidebarProps {
  activeTab: 'documents' | 'chat' | 'graph';
  onTabChange: (tab: 'documents' | 'chat' | 'graph') => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const tabs = [
    {
      id: 'documents' as const,
      label: 'Documents',
      icon: DocumentTextIcon,
      description: 'Upload and manage documents',
    },
    {
      id: 'chat' as const,
      label: 'Chat',
      icon: ChatBubbleLeftRightIcon,
      description: 'Ask questions about your documents',
    },
    {
      id: 'graph' as const,
      label: 'Graph',
      icon: ShareIcon,
      description: 'Explore the knowledge graph',
    },
  ];

  return (
    <div className="w-16 bg-gray-900 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center justify-center border-b border-gray-700">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <ShareIcon className="w-5 h-5 text-white" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col py-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={clsx(
                'flex flex-col items-center justify-center py-3 px-2 text-xs font-medium rounded-md mx-2 mb-2 transition-colors group relative',
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              )}
              title={tab.description}
            >
              <Icon className="w-6 h-6 mb-1" />
              <span className="hidden group-hover:block absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap z-10">
                {tab.description}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <div className="text-xs text-gray-500 text-center">
          VisualizerAI
        </div>
      </div>
    </div>
  );
}