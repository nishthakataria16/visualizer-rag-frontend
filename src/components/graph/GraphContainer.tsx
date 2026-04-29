'use client';

import dynamic from 'next/dynamic';
import { GraphErrorBoundary } from './GraphErrorBoundary';
import { RAGParameters } from '@/lib/api';
import { GraphSkeleton } from './EnhancedLoadingStates';

interface GraphContainerProps {
  nodeLimit?: number;
  onNodeSelect?: (nodeId: string | null, nodeData?: GraphNode | null) => void;
  parameters?: RAGParameters;
  onParametersChange?: (params: RAGParameters) => void;
  isChatCollapsed?: boolean;
  onToggleChat?: () => void;
  onLoadFullGraph?: () => void;
  graphType?: 'full' | 'retrieved';
}

interface GraphNode {
  id: string;
  label: string;
  type: string;
  data?: Record<string, unknown>;
}

// Simple loading component 
const EnhancedLoadingComponent = () => (
  <div className="h-full bg-gradient-to-br from-background via-surface to-surface-hover">
    <GraphSkeleton />
  </div>
);

// Neural Graph themed error fallback
const SimpleErrorFallback = ({ onRetry }: { onRetry: () => void }) => (
  <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-background to-surface">
    <div className="text-center max-w-sm mx-auto px-6">
      <div className="w-20 h-20 bg-gradient-to-br from-destructive/10 to-destructive/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-destructive/20">
        <svg className="w-10 h-10 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h2 className="text-xl font-semibold text-text-primary mb-3 tracking-tight">
        Graph Visualization Error
      </h2>
      <p className="text-text-secondary mb-6 leading-relaxed">
        Neural graph engine encountered an error. Please try refreshing the visualization.
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-accent text-primary-foreground rounded-lg font-medium shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 border border-white/10"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        Retry Visualization
      </button>
    </div>
  </div>
);

// Interactive graph visualization component with React 19/Next.js 15 compatibility
const GraphComponentDynamic = dynamic(
  () => import('./InteractiveGraph').then(mod => ({ default: mod.InteractiveGraph })),
  {
    ssr: false,
    loading: EnhancedLoadingComponent,
  }
);

// Main graph container component with error handling
export function GraphContainer(props: GraphContainerProps) {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <GraphErrorBoundary fallback={<SimpleErrorFallback onRetry={handleRetry} />}>
      <GraphComponentDynamic {...props} />
    </GraphErrorBoundary>
  );
}