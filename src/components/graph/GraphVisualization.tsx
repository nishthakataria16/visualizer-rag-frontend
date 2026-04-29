'use client';

import { GraphData, RAGParameters } from '@/lib/api';
import { GraphContainer } from './GraphContainer';

interface GraphNode {
  id: string;
  label: string;
  type: string;
  data?: Record<string, unknown>;
}

interface GraphVisualizationProps {
  data?: GraphData | null;
  onNodeSelect?: (nodeId: string) => void;
  parameters?: RAGParameters;
  onParametersChange?: (params: RAGParameters) => void;
  graphType?: 'full' | 'retrieved';
  isChatCollapsed?: boolean;
  onToggleChat?: () => void;
  onLoadFullGraph?: () => void;
}

export function GraphVisualization({
  onNodeSelect,
  parameters,
  onParametersChange,
  graphType = 'retrieved',
  isChatCollapsed = false,
  onToggleChat,
  onLoadFullGraph
}: GraphVisualizationProps) {
  const handleNodeSelect = (nodeId: string | null, nodeData?: GraphNode | null) => {
    // nodeData is not used but required for the callback signature
    void nodeData;
    if (nodeId) {
      onNodeSelect?.(nodeId);
    }
  };

  return (
    <div className="relative h-full">
      <GraphContainer
        nodeLimit={100}
        onNodeSelect={handleNodeSelect}
        parameters={parameters}
        onParametersChange={onParametersChange}
        isChatCollapsed={isChatCollapsed}
        onToggleChat={onToggleChat}
        onLoadFullGraph={onLoadFullGraph}
        graphType={graphType}
      />
    </div>
  );
}