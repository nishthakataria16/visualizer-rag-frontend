'use client';

import { useState } from 'react';
import DashboardLayout from './DashboardLayout';
import { ChatPanel } from '../chat/ChatPanel';
import { GraphVisualization } from '../graph/GraphVisualization';
import { RAGParameters, GraphData, graphAPI } from '@/lib/api';
import { toast } from 'react-hot-toast';

export function MainLayout() {
  const [parameters, setParameters] = useState<RAGParameters>({
    top_k: 5,
    similarity_threshold: 0.7,
    max_hops: 2,
    include_entities: true,
    include_relationships: true,
    temperature: 0.7,
    max_tokens: 512,
    model_name: 'qwen2.5:7b-instruct',
  });
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [graphType, setGraphType] = useState<'full' | 'retrieved'>('retrieved');
  const [isChatCollapsed, setIsChatCollapsed] = useState(false);

  const handleLoadFullGraph = async () => {
    // Toggle: if already showing full graph, clear it
    if (graphType === 'full') {
      setGraphData(null);
      setGraphType('retrieved');
      toast.success('Full graph cleared');
      return;
    }

    // Otherwise, load full graph
    try {
      const response = await graphAPI.getGraph({
        node_limit: 500,
        include_chunks: false,
        include_embeddings: false
      });
      setGraphData(response.data);
      setGraphType('full');
      toast.success('Full knowledge graph loaded');
    } catch (error) {
      console.error('Failed to load full graph:', error);
      toast.error('Failed to load full graph');
    }
  };

  return (
    <>
      <DashboardLayout
        activeTab="chat"
        onTabChange={() => {}}
        isSidePanelCollapsed={isChatCollapsed}
        sidePanel={
          <ChatPanel
            parameters={parameters}
            onGraphDataReceived={(data) => {
              setGraphData(data);
              setGraphType('retrieved');
            }}
          />
        }
      >
        <div className="h-full">
          <GraphVisualization
            data={graphData}
            graphType={graphType}
            onNodeSelect={(nodeId) => {
              console.log('Node selected:', nodeId);
            }}
            parameters={parameters}
            onParametersChange={setParameters}
            isChatCollapsed={isChatCollapsed}
            onToggleChat={() => setIsChatCollapsed(!isChatCollapsed)}
            onLoadFullGraph={handleLoadFullGraph}
          />
        </div>
      </DashboardLayout>
    </>
  );
}
