'use client';

import { ChatPanel } from './ChatPanel';
import { RAGParameters, GraphData } from '@/lib/api';

interface ChatLayoutProps {
  parameters: RAGParameters;
  onGraphDataReceived?: (data: GraphData | null) => void;
  hasDocuments?: boolean;
  className?: string;
}

export function ChatLayout({
  parameters,
  onGraphDataReceived,
  hasDocuments = false,
  className = ""
}: ChatLayoutProps) {
  return (
    <div className={`flex h-full ${className}`}>
      {/* Main Chat Area - Full Width */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Simple Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-card/50 backdrop-blur-sm">
          <div className="flex items-center space-x-3">
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                AI Assistant
              </h1>
              <p className="text-sm text-muted-foreground">
                Ask questions and explore your knowledge graph
              </p>
            </div>
          </div>
        </div>

        {/* Chat Panel - Full Width */}
        <div className="flex-1">
          <ChatPanel
            parameters={parameters}
            onGraphDataReceived={onGraphDataReceived}
            hasDocuments={hasDocuments}
          />
        </div>
      </div>
    </div>
  );
}