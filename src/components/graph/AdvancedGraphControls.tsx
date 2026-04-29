'use client';

import { useState, useCallback } from 'react';
import { Core } from 'cytoscape';
import {
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  XMarkIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import { MapIcon } from 'lucide-react';

interface AdvancedGraphControlsProps {
  cyRef: React.RefObject<Core | null>;
  nodeCount: number;
  edgeCount: number;
  showMinimap: boolean;
  setShowMinimap: (show: boolean) => void;
  showFilters: boolean;
  setShowFilters: (show: boolean) => void;
  isChatCollapsed?: boolean;
}

export function AdvancedGraphControls({
  cyRef,
  showMinimap,
  setShowMinimap,
  showFilters,
  setShowFilters,
  isChatCollapsed = false
}: AdvancedGraphControlsProps) {
  const [zoomLevel, setZoomLevel] = useState(100);
  const [nodeTypeFilters, setNodeTypeFilters] = useState({
    document: true,
    chunk: true,
    entity: true,
    relationship: true,
    person: true,
    user: true,
    location: true,
    place: true,
    organization: true,
    company: true,
    event: true,
    date: true,
    time: true,
  });

  const handleZoomIn = useCallback(() => {
    if (cyRef.current) {
      const cy = cyRef.current;
      const currentZoom = cy.zoom();
      const newZoom = Math.min(currentZoom * 1.2, 3);
      cy.zoom(newZoom);
      setZoomLevel(Math.round(newZoom * 100));
    }
  }, [cyRef]);

  const handleZoomOut = useCallback(() => {
    if (cyRef.current) {
      const cy = cyRef.current;
      const currentZoom = cy.zoom();
      const newZoom = Math.max(currentZoom * 0.8, 0.1);
      cy.zoom(newZoom);
      setZoomLevel(Math.round(newZoom * 100));
    }
  }, [cyRef]);

  const handleZoomReset = useCallback(() => {
    if (cyRef.current) {
      cyRef.current.fit();
      const newZoom = cyRef.current.zoom();
      setZoomLevel(Math.round(newZoom * 100));
    }
  }, [cyRef]);


  const handleFilterChange = useCallback((nodeType: keyof typeof nodeTypeFilters) => {
    setNodeTypeFilters(prev => {
      const newFilters = { ...prev, [nodeType]: !prev[nodeType] };
      
      if (cyRef.current) {
        const cy = cyRef.current;
        
        // Show/hide nodes based on filters
        Object.entries(newFilters).forEach(([type, visible]) => {
          const nodes = cy.nodes(`.${type}`);
          if (visible) {
            nodes.style('display', 'element');
          } else {
            nodes.style('display', 'none');
          }
        });
        
        // Update layout
        cy.layout({
          name: 'cose',
          animate: true,
          animationDuration: 500,
        }).run();
      }
      
      return newFilters;
    });
  }, [cyRef]);


  return (
    <>

      {/* Zoom Controls - Medium priority, should not cover search */}
      <div className="fixed bottom-4 right-4 z-40">
        <div className="bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-white/20 p-3">
          <div className="flex flex-col items-center space-y-2">
            <div className="text-xs font-medium text-gray-700 mb-2 text-center">
              Zoom: {zoomLevel}%
            </div>
            
            <div className="flex flex-col space-y-1">
              <button
                onClick={handleZoomIn}
                className="p-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
                title="Zoom In"
              >
                <MagnifyingGlassPlusIcon className="h-4 w-4" />
              </button>
              
              <button
                onClick={handleZoomReset}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded transition-colors font-medium"
                title="Fit to Screen"
              >
                Fit
              </button>
              
              <button
                onClick={handleZoomOut}
                className="p-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
                title="Zoom Out"
              >
                <MagnifyingGlassMinusIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Minimap - Modal overlay when active */}
      {showMinimap && (
        <div className={`fixed bottom-20 z-50 w-64 h-48 transition-all duration-300 ${
          isChatCollapsed ? 'left-24' : 'left-[480px]'
        }`}>
          <div className="bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-white/20 p-4 h-full">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-2">
                <MapIcon className="h-3 w-3" />
                Graph Overview
              </h3>
              <button
                onClick={() => setShowMinimap(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <XMarkIcon className="h-3 w-3" />
              </button>
            </div>
            <div 
              id="minimap-container" 
              className="w-full h-32 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200 relative overflow-hidden"
            >
              <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">
                Minimap View
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters Panel - Modal overlay when active */}
      {showFilters && (
        <div className={`fixed bottom-20 z-50 w-72 transition-all duration-300 ${
          isChatCollapsed ? 'left-24' : 'left-[480px]'
        }`}>
          <div className="bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-white/20 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-2">
                <FunnelIcon className="h-3 w-3" />
                Node Type Filters
              </h3>
              <button
                onClick={() => setShowFilters(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <XMarkIcon className="h-3 w-3" />
              </button>
            </div>
            
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {Object.entries(nodeTypeFilters).map(([type, enabled]) => (
                <label key={type} className="flex items-center space-x-3 cursor-pointer group px-2 py-1 rounded hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => handleFilterChange(type as keyof typeof nodeTypeFilters)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-0 transition-colors"
                  />
                  <span className="text-xs font-medium text-gray-700 capitalize group-hover:text-gray-900 transition-colors">
                    {type}
                  </span>
                  <div className={`w-2 h-2 rounded-full ml-auto transition-opacity ${enabled ? 'opacity-100' : 'opacity-30'}`} 
                       style={{
                         backgroundColor: {
                           document: '#FFD86E',
                           chunk: '#AD85FF', 
                           entity: '#FF6C7C',
                           relationship: '#4C9AFF',
                           person: '#57C7E3',
                           user: '#57C7E3',
                           location: '#FFB74D',
                           place: '#FFB74D',
                           organization: '#A5D6A7',
                           company: '#A5D6A7',
                           event: '#FFAB91',
                           date: '#FFAB91',
                           time: '#FFAB91'
                         }[type] || '#68BDF6'
                       }}
                  ></div>
                </label>
              ))}
            </div>
            
            <div className="mt-4 pt-3 border-t border-gray-200">
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    const allTrue = Object.fromEntries(
                      Object.keys(nodeTypeFilters).map(key => [key, true])
                    ) as typeof nodeTypeFilters;
                    setNodeTypeFilters(allTrue);
                  }}
                  className="flex-1 px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors"
                >
                  All
                </button>
                <button
                  onClick={() => {
                    const allFalse = Object.fromEntries(
                      Object.keys(nodeTypeFilters).map(key => [key, false])
                    ) as typeof nodeTypeFilters;
                    setNodeTypeFilters(allFalse);
                  }}
                  className="flex-1 px-3 py-1.5 text-xs font-medium bg-gray-50 text-gray-700 rounded hover:bg-gray-100 transition-colors"
                >
                  None
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
