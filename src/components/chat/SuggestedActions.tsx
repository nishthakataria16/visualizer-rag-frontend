'use client';

import { Button } from '@/components/ui/button';
import {
  DocumentTextIcon,
  ChartBarIcon,
  QuestionMarkCircleIcon,
  MagnifyingGlassIcon,
  LightBulbIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';

interface SuggestedAction {
  id: string;
  text: string;
  query: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'document' | 'analysis' | 'general';
}

interface SuggestedActionsProps {
  onActionClick: (query: string) => void;
  hasDocuments?: boolean;
  className?: string;
}

const suggestedActions: SuggestedAction[] = [
  // Document-specific actions
  {
    id: 'summarize',
    text: 'Summarize documents',
    query: 'Can you provide a summary of the key information in my uploaded documents?',
    icon: ClipboardDocumentListIcon,
    category: 'document'
  },
  {
    id: 'key-entities',
    text: 'Show key entities',
    query: 'What are the main entities and concepts mentioned in the documents?',
    icon: ChartBarIcon,
    category: 'analysis'
  },
  {
    id: 'relationships',
    text: 'Find relationships',
    query: 'What relationships exist between the entities in my documents?',
    icon: MagnifyingGlassIcon,
    category: 'analysis'
  },
  {
    id: 'insights',
    text: 'Generate insights',
    query: 'What interesting insights or patterns can you find in my document collection?',
    icon: LightBulbIcon,
    category: 'analysis'
  },
  // General help actions
  {
    id: 'how-to-use',
    text: 'How to use VisualizerAI',
    query: 'How can I use VisualizerAI to analyze my documents and visualize knowledge graphs?',
    icon: QuestionMarkCircleIcon,
    category: 'general'
  },
  {
    id: 'search-specific',
    text: 'Search for specific topic',
    query: 'Tell me about [specific topic] in my documents',
    icon: MagnifyingGlassIcon,
    category: 'document'
  }
];

export function SuggestedActions({
  onActionClick,
  hasDocuments = true,
  className = ''
}: SuggestedActionsProps) {
  // Filter actions based on whether documents are available
  const availableActions = suggestedActions.filter(action => {
    if (!hasDocuments && action.category === 'document') {
      return false;
    }
    if (!hasDocuments && action.category === 'analysis') {
      return false;
    }
    return true;
  });

  const handleActionClick = (action: SuggestedAction) => {
    if (action.id === 'search-specific') {
      // For search-specific, we'll just put the template in the input
      onActionClick('Tell me about ');
    } else {
      onActionClick(action.query);
    }
  };

  if (availableActions.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {hasDocuments ? 'Suggested actions:' : 'Getting started:'}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {availableActions.map((action) => {
          const IconComponent = action.icon;
          return (
            <Button
              key={action.id}
              variant="outline"
              size="sm"
              onClick={() => handleActionClick(action)}
              className="h-auto p-3 justify-start text-left bg-white hover:bg-gray-50 dark:bg-gray-900 dark:hover:bg-gray-800 border-gray-200 dark:border-gray-700 whitespace-normal"
              title={action.query}
            >
              <IconComponent className="h-4 w-4 mr-2 flex-shrink-0 text-blue-600 dark:text-blue-400" />
              <span className="text-sm text-gray-700 dark:text-gray-300 break-words">
                {action.text}
              </span>
            </Button>
          );
        })}
      </div>

      {!hasDocuments && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start space-x-2">
            <DocumentTextIcon className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Tip:</strong> Upload documents first to unlock more powerful AI features like entity analysis and knowledge graph exploration.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}