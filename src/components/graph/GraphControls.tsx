'use client';

import { useState } from 'react';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowsPointingOutIcon,
  ArrowPathIcon,
  CircleStackIcon,
} from '@heroicons/react/24/outline';

interface GraphControlsProps {
  onLayout: (layout: string) => void;
  onFit: () => void;
  onCenter: () => void;
  onRefresh: () => void;
  selectedNode: string | null;
  nodeCount: number;
  edgeCount: number;
  onLoadFullGraph?: () => void;
  graphType?: 'full' | 'retrieved';
}

export function GraphControls({
  onLayout,
  onFit,
  onCenter,
  onRefresh,
  selectedNode,
  nodeCount,
  edgeCount,
  onLoadFullGraph,
  graphType = 'retrieved'
}: GraphControlsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showStats, setShowStats] = useState(true);

  return (
    <div className="fixed top-4 right-4 z-20 w-64">
      {/* Compact Main Panel */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg shadow-lg border border-white/20">
        
        {/* Always Visible Header with Essential Actions */}
        <div className="p-3 border-b border-gray-200/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-900">Graph</span>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
              title={isExpanded ? "Collapse controls" : "Expand controls"}
            >
              {isExpanded ? (
                <ChevronUpIcon className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronDownIcon className="h-4 w-4 text-gray-500" />
              )}
            </button>
          </div>
          
          {/* Essential Quick Actions */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              <button
                onClick={onFit}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-all"
                title="Fit to screen"
              >
                <ArrowsPointingOutIcon className="h-4 w-4" />
              </button>
              <button
                onClick={onRefresh}
                className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded transition-all"
                title="Refresh"
              >
                <ArrowPathIcon className="h-4 w-4" />
              </button>
              {onLoadFullGraph && (
                <button
                  onClick={onLoadFullGraph}
                  className={`p-2 rounded transition-all ${
                    graphType === 'full'
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'text-gray-600 hover:text-indigo-600 hover:bg-indigo-50'
                  }`}
                  title={graphType === 'full' ? 'Full knowledge graph loaded' : 'Load full knowledge graph'}
                >
                  <CircleStackIcon className="h-4 w-4" />
                </button>
              )}
            </div>
            
            {/* Compact Stats */}
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
                {nodeCount}
              </span>
              <span className="text-gray-400">nodes</span>
            </div>
          </div>
        </div>

        {/* Expandable Content */}
        {isExpanded && (
          <div className="p-3 space-y-3">
            
            {/* Layout Selection - Simplified to most used */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Layout</label>
              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={() => onLayout('cose')}
                  className="px-3 py-2 text-xs font-medium bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  Auto
                </button>
                <button
                  onClick={() => onLayout('circle')}
                  className="px-3 py-2 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Circle
                </button>
                <button
                  onClick={() => onLayout('grid')}
                  className="px-3 py-2 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Grid
                </button>
                <button
                  onClick={() => onLayout('breadthfirst')}
                  className="px-3 py-2 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Tree
                </button>
              </div>
            </div>

            {/* View Actions */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">View</label>
              <div className="flex gap-1">
                <button
                  onClick={onFit}
                  className="flex-1 px-3 py-2 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Fit All
                </button>
                <button
                  onClick={onCenter}
                  className="flex-1 px-3 py-2 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  Center
                </button>
              </div>
            </div>


            {/* Stats Toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200/50">
              <span className="text-xs text-gray-600">Show details</span>
              <button
                onClick={() => setShowStats(!showStats)}
                className={`w-8 h-4 rounded-full transition-colors ${
                  showStats ? 'bg-blue-500' : 'bg-gray-200'
                }`}
              >
                <div className={`w-3 h-3 bg-white rounded-full transition-transform ${
                  showStats ? 'translate-x-4' : 'translate-x-0.5'
                }`}></div>
              </button>
            </div>

            {/* Detailed Stats - Only when enabled */}
            {showStats && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-blue-50 p-2 rounded">
                    <div className="font-medium text-blue-700">Nodes</div>
                    <div className="text-blue-900 font-semibold">{nodeCount}</div>
                  </div>
                  <div className="bg-green-50 p-2 rounded">
                    <div className="font-medium text-green-700">Edges</div>
                    <div className="text-green-900 font-semibold">{edgeCount}</div>
                  </div>
                </div>
                
                {/* Selected Node Info */}
                {selectedNode && (
                  <div className="bg-indigo-50 p-2 rounded">
                    <div className="text-xs font-medium text-indigo-700 mb-1">Selected</div>
                    <div className="text-xs text-indigo-900 font-semibold truncate" title={selectedNode}>
                      {selectedNode}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        )}
      </div>

      {/* Compact Legend - Only most important node types */}
      {isExpanded && showStats && (
        <div className="mt-3 bg-white/95 backdrop-blur-md rounded-lg shadow-lg border border-white/20 p-3">
          <div className="text-xs font-medium text-gray-700 mb-2">Node Types</div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-2 bg-yellow-400 rounded-sm"></div>
              <span className="text-xs text-gray-600">Documents</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
              <span className="text-xs text-gray-600">Chunks</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-400" style={{clipPath: 'polygon(50% 0%, 0% 38%, 38% 100%, 100% 62%)'}}></div>
              <span className="text-xs text-gray-600">Entities</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}