'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { graphAPI } from '@/lib/api';

interface GraphNode {
  id: string;
  type: string;
  label: string;
  properties?: Record<string, unknown>;
}

interface TableGraphProps {
  nodeLimit?: number;
  onNodeSelect?: (nodeId: string, nodeData: GraphNode) => void;
}

export function TableGraph({ nodeLimit = 100, onNodeSelect }: TableGraphProps) {
  const [selectedNodeType, setSelectedNodeType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const { data: graphData, isLoading, error, refetch } = useQuery({
    queryKey: ['graph', nodeLimit],
    queryFn: async () => {
      const response = await graphAPI.getGraph({ node_limit: nodeLimit });
      return response.data;
    },
    retry: 1,
    enabled: typeof window !== 'undefined',
  });

  // Filter nodes based on type and search term
  const filteredNodes = useMemo(() => {
    if (!graphData?.nodes) return [];
    
    let nodes = graphData.nodes;
    
    // Filter by type
    if (selectedNodeType !== 'all') {
      nodes = nodes.filter(node => node.type.toLowerCase() === selectedNodeType.toLowerCase());
    }
    
    // Filter by search term
    if (searchTerm) {
      nodes = nodes.filter(node => 
        node.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return nodes;
  }, [graphData?.nodes, selectedNodeType, searchTerm]);

  // Get unique node types
  const nodeTypes = useMemo(() => {
    if (!graphData?.nodes) return [];
    return Array.from(new Set(graphData.nodes.map(n => n.type)));
  }, [graphData?.nodes]);

  const handleNodeClick = (node: GraphNode) => {
    setSelectedNode(node);
    onNodeSelect?.(node.id, node);
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-700">Loading graph data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-700 mb-4">Failed to load graph</p>
          <p className="text-gray-500 text-sm mb-4">{error?.message}</p>
          <button 
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!graphData || graphData.nodes.length === 0) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-700 mb-4">No graph data available</p>
          <p className="text-gray-500">Upload documents to build your knowledge graph</p>
        </div>
      </div>
    );
  }

  // Enhanced table-based visualization with filtering and search
  return (
    <div className="h-screen flex overflow-hidden">
      {/* Main content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Knowledge Graph</h1>
            
            {/* Controls */}
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <label htmlFor="search" className="text-sm font-medium text-gray-700">Search:</label>
                <input
                  id="search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search nodes..."
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="nodeType" className="text-sm font-medium text-gray-700">Type:</label>
                <select
                  id="nodeType"
                  value={selectedNodeType}
                  onChange={(e) => setSelectedNodeType(e.target.value)}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Types</option>
                  {nodeTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-6 text-sm text-gray-600 mb-6">
              <span className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                Total Nodes: {graphData.nodes.length}
              </span>
              <span className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                Filtered: {filteredNodes.length}
              </span>
              <span className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                Edges: {graphData.edges.length}
              </span>
              <button
                onClick={() => refetch()}
                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-xs"
              >
                Refresh
              </button>
            </div>
          </div>

          {/* Nodes Table */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-4">
              Nodes {filteredNodes.length !== graphData.nodes.length && 
                `(${filteredNodes.length} of ${graphData.nodes.length})`
              }
            </h2>
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Label</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredNodes.slice(0, 50).map((node) => (
                    <tr 
                      key={node.id} 
                      className={`hover:bg-gray-50 cursor-pointer ${
                        selectedNode?.id === node.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                      }`}
                      onClick={() => handleNodeClick(node)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          node.type.toLowerCase() === 'document' ? 'bg-green-100 text-green-800' :
                          node.type.toLowerCase() === 'chunk' ? 'bg-blue-100 text-blue-800' :
                          node.type.toLowerCase() === 'entity' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {node.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                        <div className="truncate" title={node.label}>
                          {node.label}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 font-mono text-xs">
                        <code title={node.id}>{node.id.slice(0, 8)}...</code>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNodeClick(node);
                          }}
                          className="text-blue-600 hover:text-blue-800 text-xs"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredNodes.length > 50 && (
                <div className="px-6 py-3 bg-gray-50 text-sm text-gray-500 text-center">
                  Showing first 50 of {filteredNodes.length} filtered nodes
                </div>
              )}
            </div>
          </div>

        {/* Relationships Summary */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Relationships</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(
              graphData.edges.reduce((acc, edge) => {
                acc[edge.type] = (acc[edge.type] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            ).map(([type, count]) => (
              <div key={type} className="bg-white p-4 rounded-lg shadow border">
                <div className="text-sm font-medium text-gray-900">{type}</div>
                <div className="text-2xl font-bold text-blue-600">{count}</div>
              </div>
            ))}
          </div>
        </div>

          {/* Debug Info */}
          <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <h3 className="text-sm font-semibold mb-2 text-amber-800">Graph Visualization Status</h3>
            <div className="text-xs text-amber-700 space-y-1">
              <div><span className="font-medium">Total Nodes:</span> {graphData.nodes.length}</div>
              <div><span className="font-medium">Total Edges:</span> {graphData.edges.length}</div>
              <div><span className="font-medium">Node Types:</span> {nodeTypes.join(', ')}</div>
              <div><span className="font-medium">Edge Types:</span> {Array.from(new Set(graphData.edges.map(e => e.type))).join(', ')}</div>
              <div className="mt-3 p-2 bg-amber-100 rounded text-amber-800">
                <p className="font-medium">⚠️ Neo4j NVL Compatibility Issue</p>
                <p className="text-xs mt-1">The Neo4j NVL library is incompatible with React 19/Next.js 15. Using enhanced table view as alternative.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Side Panel for Node Details */}
      {selectedNode && (
        <div className="w-96 bg-white border-l border-gray-200 p-6 overflow-auto">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Node Details</h2>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                selectedNode?.type?.toLowerCase() === 'document' ? 'bg-green-100 text-green-800' :
                selectedNode?.type?.toLowerCase() === 'chunk' ? 'bg-blue-100 text-blue-800' :
                selectedNode?.type?.toLowerCase() === 'entity' ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {selectedNode?.type}
              </span>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Label:</label>
              <p className="mt-1 text-sm text-gray-900 break-words">{selectedNode?.label}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">ID:</label>
              <p className="mt-1 text-xs font-mono text-gray-500 break-all">{selectedNode?.id}</p>
            </div>

            {selectedNode?.properties && Object.keys(selectedNode.properties).length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-700">Properties:</label>
                <div className="mt-2 bg-gray-50 rounded-lg p-3">
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap overflow-hidden">
                    {JSON.stringify(selectedNode?.properties, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Related edges */}
            {(() => {
              const relatedEdges = graphData.edges.filter(
                edge => edge.source === selectedNode?.id || edge.target === selectedNode?.id
              );
              if (relatedEdges.length > 0) {
                return (
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Related Connections ({relatedEdges.length}):
                    </label>
                    <div className="mt-2 space-y-2">
                      {relatedEdges.slice(0, 10).map((edge) => (
                        <div key={edge.id} className="text-xs bg-gray-50 p-2 rounded">
                          <div className="font-medium text-gray-700">{edge.type}</div>
                          <div className="text-gray-500">
                            {edge.source === selectedNode?.id ? '→' : '←'} {
                              edge.source === selectedNode?.id
                                ? graphData.nodes.find(n => n.id === edge.target)?.label || edge.target.slice(0, 8)
                                : graphData.nodes.find(n => n.id === edge.source)?.label || edge.source.slice(0, 8)
                            }
                          </div>
                        </div>
                      ))}
                      {relatedEdges.length > 10 && (
                        <div className="text-xs text-gray-500">... and {relatedEdges.length - 10} more</div>
                      )}
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        </div>
      )}
    </div>
  );
}