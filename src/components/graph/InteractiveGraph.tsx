'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  SlidersHorizontalIcon,
  ChevronRight,
  ChevronLeft,
  MapIcon,
  FilterIcon
} from 'lucide-react';
import { graphAPI, RAGParameters, GraphData } from '@/lib/api';
import cytoscape, { Core } from 'cytoscape';
import { GraphSkeleton } from './EnhancedLoadingStates';
import { GraphControls } from './GraphControls';
import { AdvancedGraphControls } from './AdvancedGraphControls';
import { CompactParameterPanel } from '@/components/parameters/CompactParameterPanel';
import { Button } from '@/components/ui/button';
import { debugLog, debugError } from '@/lib/debug';

interface GraphNode {
  id: string;
  type: string;
  label: string;
  properties?: Record<string, unknown>;
}

interface InteractiveGraphProps {
  nodeLimit?: number;
  onNodeSelect?: (nodeId: string | null, nodeData?: GraphNode | null) => void;
  parameters?: RAGParameters;
  onParametersChange?: (params: RAGParameters) => void;
  isChatCollapsed?: boolean;
  onToggleChat?: () => void;
  onLoadFullGraph?: () => void;
  graphType?: 'full' | 'retrieved';
}

export function InteractiveGraph({
  nodeLimit = 100,
  onNodeSelect,
  parameters,
  onParametersChange,
  isChatCollapsed = false,
  onToggleChat,
  onLoadFullGraph,
  graphType = 'retrieved'
}: InteractiveGraphProps) {
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const layoutRef = useRef<cytoscape.Layouts | null>(null);
  const isResizingRef = useRef<boolean>(false);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showParameters, setShowParameters] = useState(false);
  const [showMinimap, setShowMinimap] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Enhanced layout control with smooth transitions
  const handleLayout = useCallback((layoutName: string) => {
    if (!cyRef.current) return;

    const cy = cyRef.current;

    // Check if there are nodes to layout
    if (cy.nodes().length === 0) return;

    // Add pre-transition effects
    cy.elements().addClass('transitioning');

    // Get container dimensions with fallback
    const width = cy.width() || 800;
    const height = cy.height() || 600;

    // Enhanced layout configurations for different algorithms
    const layoutConfigs: Record<string, cytoscape.LayoutOptions> = {
      cose: {
        name: 'cose',
        animate: true,
        animationDuration: 1500,
        animationEasing: 'ease-out',
        fit: true,
        padding: 60,
        nodeRepulsion: 400000,
        nodeOverlap: 10,
        idealEdgeLength: 100,
        edgeElasticity: 100,
        nestingFactor: 1.2,
        gravity: 1,
        numIter: 1000,
        initialTemp: 1000,
        coolingFactor: 0.99,
        minTemp: 1.0
      },
      circle: {
        name: 'circle',
        animate: true,
        animationDuration: 1200,
        animationEasing: 'ease-out-cubic',
        fit: true,
        padding: 60,
        radius: Math.min(width, height) / 3,
        startAngle: -Math.PI / 2,
        sweep: Math.PI * 2,
        clockwise: true,
        sort: (a: cytoscape.NodeSingular, b: cytoscape.NodeSingular) => a.data('type').localeCompare(b.data('type'))
      },
      grid: {
        name: 'grid',
        animate: true,
        animationDuration: 1000,
        animationEasing: 'ease-in-out-cubic',
        fit: true,
        padding: 60,
        rows: Math.ceil(Math.sqrt(cy.nodes().length)),
        cols: Math.ceil(Math.sqrt(cy.nodes().length)),
        position: (node: cytoscape.NodeSingular) => {
          // Group by node type for better organization
          const type = node.data('type') || 'unknown';
          return { row: type.charCodeAt(0) % 3, col: type.charCodeAt(1) % 3 };
        }
      },
      breadthfirst: {
        name: 'breadthfirst',
        animate: true,
        animationDuration: 1300,
        animationEasing: 'ease-out',
        fit: true,
        padding: 60,
        directed: true,
        roots: cy.nodes().filter(node => node.indegree() === 0).map(n => n.id()),
        spacingFactor: 1.75,
        circle: false,
        grid: false,
        avoidOverlap: true
      },
      concentric: {
        name: 'concentric',
        animate: true,
        animationDuration: 1400,
        animationEasing: 'ease-out',
        fit: true,
        padding: 60,
        startAngle: -Math.PI / 2,
        sweep: Math.PI * 2,
        clockwise: true,
        equidistant: false,
        minNodeSpacing: 80,
        levelWidth: (nodes: cytoscape.NodeCollection) => nodes.maxDegree() / 4,
        concentric: (node: cytoscape.NodeSingular) => node.degree(),
        height: height,
        width: width
      }
    };

    const config = layoutConfigs[layoutName] || layoutConfigs.cose;

    // Run the layout with enhanced configuration
    const layout = cy.layout(config);

    // Enhanced animation lifecycle
    layout.on('layoutstart', () => {
      // Add visual feedback during transition
      cy.elements().style('opacity', 0.6);
    });

    layout.on('layoutstop', () => {
      // Smooth finish with staggered animations
      cy.elements().removeClass('transitioning');

      // Animate nodes back to full opacity with stagger
      cy.nodes().forEach((node, index) => {
        setTimeout(() => {
          node.animate({
            style: {
              'opacity': 1,
              'border-width': 3
            }
          }, {
            duration: 300,
            easing: 'ease-out'
          }).promiseOn('complete').then(() => {
            // Reset border width after animation
            setTimeout(() => {
              node.style('border-width', 2);
            }, 100);
          });
        }, index * 20); // Stagger by 20ms per node
      });

      // Animate edges with slight delay
      setTimeout(() => {
        cy.edges().animate({
          style: { 'opacity': 1 }
        }, {
          duration: 400,
          easing: 'ease-out'
        });
      }, 200);
    });

    layout.run();
  }, []);

  const handleFit = useCallback(() => {
    if (!cyRef.current) return;

    const cy = cyRef.current;

    // Smooth animated fit
    cy.animate({
      fit: {
        eles: cy.elements(),
        padding: 60
      }
    }, {
      duration: 800,
      easing: 'ease-out-cubic'
    });
  }, []);

  const handleCenter = useCallback(() => {
    if (!cyRef.current) return;

    const cy = cyRef.current;

    // Smooth animated center
    cy.animate({
      center: {
        eles: cy.nodes()
      }
    }, {
      duration: 600,
      easing: 'ease-out'
    });
  }, []);

  // Fetch graph data first
  const { data: graphData, isLoading, error, refetch } = useQuery<GraphData>({
    queryKey: ['graph', nodeLimit],
    queryFn: async () => {
      const response = await graphAPI.getGraph({
        node_limit: nodeLimit,
        include_chunks: true
      });
      return response.data;
    },
    staleTime: 0, // Always refetch when invalidated
    refetchOnMount: true, // Refetch when component mounts
    gcTime: 0, // Don't cache results (formerly cacheTime)
  });

  const handleRefresh = useCallback(async () => {
    if (!cyRef.current) return;

    const cy = cyRef.current;

    try {
      // Clear the current graph elements immediately
      cy.elements().remove();

      // Reset selected node state
      setSelectedNode(null);
      onNodeSelect?.(null, null);

      // Invalidate the cache first, then refetch to force fresh data from server
      await queryClient.invalidateQueries({ queryKey: ['graph'] });
      await refetch();
    } catch (error) {
      debugError('Failed to refresh graph:', error);
    }
  }, [refetch, onNodeSelect, queryClient]);

  // Enhanced zoom with smooth transitions
  const handleZoomIn = useCallback(() => {
    if (!cyRef.current) return;

    const cy = cyRef.current;
    const currentZoom = cy.zoom();
    const newZoom = Math.min(currentZoom * 1.3, 4);

    cy.animate({
      zoom: newZoom,
      center: { eles: cy.nodes() }
    }, {
      duration: 400,
      easing: 'ease-out'
    });
  }, []);

  const handleZoomOut = useCallback(() => {
    if (!cyRef.current) return;

    const cy = cyRef.current;
    const currentZoom = cy.zoom();
    const newZoom = Math.max(currentZoom * 0.7, 0.1);

    cy.animate({
      zoom: newZoom,
      center: { eles: cy.nodes() }
    }, {
      duration: 400,
      easing: 'ease-out'
    });
  }, []);

  // Keyboard shortcuts for power users
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!cyRef.current) return;

    const cy = cyRef.current;
    const isCtrlOrCmd = event.ctrlKey || event.metaKey;
    const isShift = event.shiftKey;

    // Help shortcut (? key)
    if (event.code === 'Slash' && isShift && !isCtrlOrCmd && !event.altKey) {
      event.preventDefault();
      setShowShortcuts(!showShortcuts);
      return;
    }

    // Prevent default behavior for our shortcuts
    const shortcuts = [
      'KeyF', 'KeyC', 'KeyR', 'Equal', 'Minus', 'Digit0',
      'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
      'KeyA', 'Escape', 'Delete', 'Backspace'
    ];

    if (shortcuts.includes(event.code) && (isCtrlOrCmd || isShift || event.altKey)) {
      event.preventDefault();
    }

    // Layout shortcuts (Alt + number)
    if (event.altKey && !isCtrlOrCmd) {
      switch (event.code) {
        case 'Digit1':
          handleLayout('cose');
          break;
        case 'Digit2':
          handleLayout('circle');
          break;
        case 'Digit3':
          handleLayout('grid');
          break;
        case 'Digit4':
          handleLayout('breadthfirst');
          break;
        case 'Digit5':
          handleLayout('concentric');
          break;
      }
      return;
    }

    // Navigation shortcuts
    if (isCtrlOrCmd || isShift) {
      switch (event.code) {
        // Zoom controls
        case 'Equal': // Ctrl/Cmd + =
        case 'NumpadAdd':
          if (isCtrlOrCmd) handleZoomIn();
          break;
        case 'Minus': // Ctrl/Cmd + -
        case 'NumpadSubtract':
          if (isCtrlOrCmd) handleZoomOut();
          break;
        case 'Digit0': // Ctrl/Cmd + 0
        case 'Numpad0':
          if (isCtrlOrCmd) handleFit();
          break;

        // View controls
        case 'KeyF': // Ctrl/Cmd + F
          if (isCtrlOrCmd) handleFit();
          break;
        case 'KeyC': // Ctrl/Cmd + C
          if (isCtrlOrCmd) handleCenter();
          break;
        case 'KeyR': // Ctrl/Cmd + R
          if (isCtrlOrCmd) handleRefresh();
          break;

        // Selection controls
        case 'KeyA': // Ctrl/Cmd + A
          if (isCtrlOrCmd) {
            cy.elements().select();
          }
          break;
        case 'Escape': // Escape
          cy.elements().unselect();
          setSelectedNode(null);
          onNodeSelect?.(null, null);
          break;

        // Delete selected elements
        case 'Delete':
        case 'Backspace':
          const selected = cy.elements(':selected');
          if (selected.length > 0) {
            selected.animate({
              style: { 'opacity': 0 }
            }, {
              duration: 200,
              complete: () => selected.remove()
            });
          }
          break;
      }
    }

    // Arrow key navigation
    if (!isCtrlOrCmd && !event.altKey) {
      const selected = cy.nodes(':selected');
      if (selected.length === 1) {
        let nextNode = null;
        const currentNode = selected[0];
        const neighbors = currentNode.neighborhood().nodes();

        switch (event.code) {
          case 'ArrowUp':
            nextNode = neighbors.filter(n => n.position().y < currentNode.position().y).first();
            break;
          case 'ArrowDown':
            nextNode = neighbors.filter(n => n.position().y > currentNode.position().y).first();
            break;
          case 'ArrowLeft':
            nextNode = neighbors.filter(n => n.position().x < currentNode.position().x).first();
            break;
          case 'ArrowRight':
            nextNode = neighbors.filter(n => n.position().x > currentNode.position().x).first();
            break;
        }

        if (nextNode && nextNode.length > 0) {
          event.preventDefault();
          cy.elements().unselect();
          nextNode.select();

          // Animate to the new node
          cy.animate({
            center: { eles: nextNode },
            zoom: Math.max(cy.zoom(), 1.5)
          }, {
            duration: 300,
            easing: 'ease-out'
          });

          // Update selection
          const nodeData = nextNode.data();
          setSelectedNode(nodeData);
          onNodeSelect?.(nodeData.id, nodeData);
        }
      }
    }
  }, [handleLayout, handleZoomIn, handleZoomOut, handleFit, handleCenter, handleRefresh, onNodeSelect, showShortcuts]);

  // Initialize Cytoscape
  useEffect(() => {
    debugLog('[Cytoscape] Init useEffect running, container:', !!containerRef.current, 'graphData:', !!graphData);

    if (!containerRef.current || !graphData) {
      debugLog('[Cytoscape] Early return - missing container or data');
      return;
    }

    // Always destroy and recreate Cytoscape instance when graph data changes
    // This ensures the canvas is properly rendered
    if (cyRef.current) {
      try {
        // Stop any running layout first
        if (layoutRef.current) {
          layoutRef.current.stop();
          layoutRef.current = null;
        }
        // Stop any animations and destroy
        cyRef.current.stop();
        cyRef.current.destroy();
      } catch {
        // Ignore errors during cleanup
      }
      cyRef.current = null;
    }

    // Debug: Log edge data
    debugLog('[Graph] Total edges received:', graphData.edges.length);
    debugLog('[Graph] Sample edge:', graphData.edges[0]);

    // Declare variables outside try block so cleanup can access them
    let cy: Core | undefined;
    let resizeTimer: NodeJS.Timeout | undefined;
    let resizeObserver: ResizeObserver | undefined;

    try {
      debugLog('[Cytoscape] About to create instance...');
      cy = cytoscape({
        container: containerRef.current,
        autoungrabify: false,
        autolock: false,
        autounselectify: false,
        elements: [
          ...graphData.nodes.map((node: GraphNode) => ({
            data: { ...node },
            classes: node.type?.toLowerCase() || '',
          })),
          // Filter out self-loop edges (where source === target) to avoid Cytoscape warnings
          ...graphData.edges
            .filter((edge: { id: string; source: string; target: string }) => {
              const isSelfLoop = edge.source === edge.target;
              if (isSelfLoop) {
                debugLog('[Edge Filter] Removing self-loop edge:', edge.id, 'source:', edge.source, 'target:', edge.target);
              }
              return !isSelfLoop;
            })
            .map((edge: { id: string; source: string; target: string }) => ({
              data: { id: edge.id, source: edge.source, target: edge.target },
            })),
        ],
        style: [
          // Default node styles (Base for all nodes)
          {
            selector: 'node',
            style: {
              'label': 'data(label)',
              'text-valign': 'center',
              'text-halign': 'center',
              'font-size': '10px', // Smaller font
              'font-family': 'Inter, system-ui, sans-serif',
              'font-weight': 500,
              'color': '#374151', // Gray-700
              'text-outline-width': 2,
              'text-outline-color': '#ffffff',
              'text-margin-y': -5, // Move label up slightly
              'width': 12,  // Small dot size
              'height': 12, // Small dot size
              'border-width': 0, // No border by default for cleaner look
              'background-opacity': 1,
              'overlay-opacity': 0,
            },
          },
          // Document nodes
          {
            selector: 'node[type = "document"], node[type = "Document"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#F59E0B', // Amber-500
              'width': 16, // Slightly larger for main nodes
              'height': 16,
            },
          },
          // Text chunk nodes
          {
            selector: 'node[type = "chunk"], node[type = "Chunk"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#8B5CF6', // Violet-500
              'width': 10,
              'height': 10,
              'opacity': 0.8, // Slightly transparent
            },
          },
          // Entity nodes (Now dots instead of stars)
          {
            selector: 'node[type = "entity"], node[type = "Entity"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#EF4444', // Red-500
              'width': 12,
              'height': 12,
            },
          },
          // People nodes
          {
            selector: 'node[type = "person"], node[type = "Person"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#06B6D4', // Cyan-500
              'width': 12,
              'height': 12,
            },
          },
          // Organization nodes
          {
            selector: 'node[type = "organization"], node[type = "Organization"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#10B981', // Emerald-500
              'width': 12,
              'height': 12,
            },
          },
          // Place/Location nodes
          {
            selector: 'node[type = "place"], node[type = "Place"], node[type = "location"], node[type = "Location"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#F97316', // Orange-500
              'width': 12,
              'height': 12,
            },
          },
          // Relation nodes
          {
            selector: 'node[type = "relation"], node[type = "Relation"]',
            style: {
              'shape': 'ellipse',
              'background-color': '#3B82F6', // Blue-500
              'width': 8, // Smallest
              'height': 8,
              'opacity': 0.7,
            },
          },
          // Hover effects
          {
            selector: 'node:active',
            style: {
              'overlay-opacity': 0.2,
              'overlay-color': '#3B82F6',
            },
          },
          // Selected nodes
          {
            selector: 'node:selected',
            style: {
              'border-width': 2,
              'border-color': '#111827', // Dark border for selection
              'width': 20, // Enlarge on selection
              'height': 20,
              'z-index': 999,
            },
          },
          // Edge styles
          {
            selector: 'edge',
            style: {
              'width': 1, // Thinner edges
              'line-color': '#E5E7EB', // Gray-200 (Very subtle)
              'target-arrow-color': '#D1D5DB', // Gray-300
              'target-arrow-shape': 'triangle',
              'arrow-scale': 0.8,
              'curve-style': 'bezier',
              'opacity': 0.6,
            },
          },
          // Active edge styles
          {
            selector: 'edge:active',
            style: {
              'line-color': '#9CA3AF',
              'target-arrow-color': '#9CA3AF',
              'width': 2,
              'opacity': 0.8,
            },
          },
          // Transitioning state styles
          {
            selector: 'node.transitioning',
            style: {
              'transition-property': 'background-color, width, height',
              'transition-duration': 0.3,
              'transition-timing-function': 'ease-out',
            },
          },
          {
            selector: 'edge.transitioning',
            style: {
              'transition-property': 'line-color, width, opacity',
              'transition-duration': 0.3,
              'transition-timing-function': 'ease-out',
            },
          },
          // Highlighted elements (for search results)
          {
            selector: 'node.highlighted',
            style: {
              'border-width': 2,
              'border-color': '#10B981',
              'width': 20,
              'height': 20,
              'z-index': 10,
              'background-opacity': 1,
            },
          },
          {
            selector: 'edge.highlighted',
            style: {
              'line-color': '#10B981',
              'target-arrow-color': '#10B981',
              'width': 2,
              'opacity': 0.8,
              'z-index': 10,
            },
          },
          // Faded elements (for search context)
          {
            selector: 'node.faded',
            style: {
              'opacity': 0.1,
              'text-opacity': 0.1,
            },
          },
          {
            selector: 'edge.faded',
            style: {
              'opacity': 0.05,
            },
          },
        ],
        layout: {
          name: 'cose',
          animate: false,
          padding: 50,
          nodeRepulsion: 4500,
          idealEdgeLength: 60,
          edgeElasticity: 100,
          nestingFactor: 1.2,
          gravity: 0.25,
          numIter: 1000,
          initialTemp: 200,
          coolingFactor: 0.95,
          minTemp: 1.0
        },
      });
      debugLog('[Cytoscape] ✅ cytoscape() call returned successfully');
      debugLog('[Cytoscape] cy object:', typeof cy, cy ? 'exists' : 'null');

      // Node click handler
      cy.on('tap', 'node', (event) => {
        const nodeData = event.target.data() as GraphNode;
        setSelectedNode(nodeData);
        onNodeSelect?.(nodeData.id, nodeData);
      });

      cyRef.current = cy;
      debugLog('[Cytoscape] Instance assigned to ref, container exists:', !!containerRef.current);

      // Setup resize observer NOW that cy and container exist
      let lastWidth = containerRef.current.clientWidth;
      let lastHeight = containerRef.current.clientHeight;

      debugLog('[Resize] Observer setup - initial size:', lastWidth, 'x', lastHeight);

      const handleResize = (entries: ResizeObserverEntry[]) => {
        debugLog('[Resize] Observer fired, cyRef.current:', !!cyRef.current, 'isResizing:', isResizingRef.current);

        const entry = entries[0];
        if (!entry) {
          debugLog('[Resize] No entry found');
          return;
        }

        const newWidth = entry.contentRect.width;
        const newHeight = entry.contentRect.height;

        debugLog('[Resize] Detected size change:', newWidth, 'x', newHeight, 'vs last:', lastWidth, 'x', lastHeight);

        // Only resize if dimensions actually changed significantly (> 10px)
        if (Math.abs(newWidth - lastWidth) < 10 && Math.abs(newHeight - lastHeight) < 10) {
          debugLog('[Resize] Change too small, ignoring');
          return;
        }

        // Only proceed if Cytoscape is initialized
        if (!cyRef.current) {
          debugLog('[Resize] Cytoscape not initialized yet');
          return;
        }

        if (isResizingRef.current) {
          debugLog('[Resize] Already resizing, skipping');
          return;
        }

        debugLog('✅ Container size changed from', lastWidth, 'x', lastHeight, 'to', newWidth, 'x', newHeight);

        lastWidth = newWidth;
        lastHeight = newHeight;

        // Clear any pending resize
        if (resizeTimer) {
          clearTimeout(resizeTimer);
        }

        // Debounce resize to ensure animation is complete
        resizeTimer = setTimeout(() => {
          const cy = cyRef.current;
          if (!cy || cy.nodes().length === 0) {
            debugLog('[Resize] Cytoscape unavailable or no nodes');
            return;
          }

          try {
            // Mark as resizing to prevent layout conflicts
            isResizingRef.current = true;

            // Save current viewport state BEFORE resize
            const oldZoom = cy.zoom();
            const oldPan = cy.pan();

            debugLog('[Resize] Before resize - zoom:', oldZoom, 'pan:', oldPan);

            // Store all current node positions to prevent layout shift
            const nodePositions: { [key: string]: { x: number; y: number } } = {};
            cy.nodes().forEach((node) => {
              const pos = node.position();
              nodePositions[node.id()] = { x: pos.x, y: pos.y };
            });

            // Get the center point of the viewport in graph coordinates BEFORE resize
            const extent = cy.extent();
            const centerX = (extent.x1 + extent.x2) / 2;
            const centerY = (extent.y1 + extent.y2) / 2;

            // Resize the Cytoscape canvas
            cy.resize();

            // Restore exact node positions to prevent any movement
            cy.nodes().forEach((node) => {
              const savedPos = nodePositions[node.id()];
              if (savedPos) {
                node.position(savedPos);
              }
            });

            // Restore the zoom level first
            cy.zoom(oldZoom);

            // Calculate new pan to keep the same center point visible
            // The center point in graph coordinates should map to the center of the new viewport
            const newPan = {
              x: (newWidth / 2) - (centerX * oldZoom),
              y: (newHeight / 2) - (centerY * oldZoom)
            };

            // Apply the corrected pan
            cy.pan(newPan);

            debugLog('✅ Graph resized - positions locked, center maintained:', centerX, centerY);
          } catch (error) {
            debugError('❌ Error during resize:', error);
          } finally {
            // Mark resize as complete
            setTimeout(() => {
              isResizingRef.current = false;
            }, 100);
          }
        }, 350); // 350ms debounce to ensure 300ms animation is complete
      };

      // Use ResizeObserver to detect container size changes
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(containerRef.current);

      debugLog('[Resize] Observer attached to container');

      // Run layout after DOM has fully rendered and container has dimensions
      if (cy.nodes().length > 0) {
        requestAnimationFrame(() => {
          // Double RAF to ensure layout happens after paint
          requestAnimationFrame(() => {
            if (!cy) return;
            const width = cy.width();
            const height = cy.height();

            // Only run layout if container has valid dimensions
            if (width && height && width > 0 && height > 0) {
              // Store layout reference so we can stop it during cleanup
              layoutRef.current = cy.layout({
                name: 'cose',
                animate: true,
                animationDuration: 1500,
                fit: true,
                padding: 60,
                nodeRepulsion: 400000,
                nodeOverlap: 10,
                idealEdgeLength: 100,
                edgeElasticity: 100,
                nestingFactor: 1.2,
                gravity: 1,
                numIter: 1000,
                initialTemp: 1000,
                coolingFactor: 0.99,
                minTemp: 1.0,
                // Explicitly provide boundingBox to avoid Cytoscape bug
                boundingBox: {
                  x1: 0,
                  y1: 0,
                  x2: width,
                  y2: height
                }
              });

              layoutRef.current?.run();
            }
          });
        });
      }
    } catch (error) {
      debugError('='.repeat(80));
      debugError('❌ [Cytoscape] CAUGHT ERROR during initialization or setup!');
      debugError('❌ [Cytoscape] Error:', error);
      debugError('❌ [Cytoscape] Error type:', typeof error);
      debugError('❌ [Cytoscape] Error message:', error instanceof Error ? error.message : String(error));
      debugError('❌ [Cytoscape] Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
      debugError('='.repeat(80));
      // Don't re-throw - we want the component to gracefully handle errors
    }

    // Cleanup function to stop animations when component unmounts or data changes
    return () => {
      debugLog('[Resize] Cleanup - disconnecting observer');
      if (resizeTimer) {
        clearTimeout(resizeTimer);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }

      if (layoutRef.current) {
        try {
          layoutRef.current.stop();
        } catch {
          // Ignore errors during cleanup
        }
        layoutRef.current = null;
      }
      if (cyRef.current) {
        try {
          cyRef.current.stop();
        } catch {
          // Ignore errors during cleanup
        }
      }
    };
  }, [graphData, onNodeSelect]); // Add onNodeSelect to dependencies

  // Keyboard event listener
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Make container focusable
    container.tabIndex = 0;
    container.style.outline = 'none';

    // Focus container on mount
    container.focus();

    // Add keyboard event listener
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  if (isLoading) {
    return <GraphSkeleton />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <h3 className="text-lg font-semibold text-red-600 mb-2">Failed to load graph</h3>
        <p className="text-gray-600 mb-4">
          {error instanceof Error ? error.message : 'An error occurred while loading the graph'}
        </p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!graphData) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-600">No graph data available</p>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Main graph container */}
      <div className="flex-1 relative">
        {/* Graph Controls Overlay */}
        <GraphControls
          onLayout={handleLayout}
          onFit={handleFit}
          onCenter={handleCenter}
          onRefresh={handleRefresh}
          selectedNode={selectedNode?.id || null}
          nodeCount={graphData?.nodes?.length || 0}
          edgeCount={graphData?.edges?.length || 0}
          onLoadFullGraph={onLoadFullGraph}
          graphType={graphType}
        />

        <div
          ref={containerRef}
          className="w-full h-full"
        />

        {/* Advanced Graph Controls */}
        <AdvancedGraphControls
          cyRef={cyRef}
          nodeCount={graphData?.nodes?.length || 0}
          edgeCount={graphData?.edges?.length || 0}
          showMinimap={showMinimap}
          setShowMinimap={setShowMinimap}
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          isChatCollapsed={isChatCollapsed}
        />

        {/* Action Buttons - Top Left */}
        <div className="absolute top-4 left-4 z-30 flex gap-2">
          {/* Toggle Chat Sidebar Button */}
          {onToggleChat && (
            <Button
              variant="outline"
              size="icon"
              onClick={onToggleChat}
              className="h-10 w-10 bg-white/95 backdrop-blur-md shadow-lg border-white/20 hover:bg-white/100"
              title={isChatCollapsed ? "Expand Chat Sidebar" : "Collapse Chat Sidebar"}
            >
              {isChatCollapsed ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <ChevronLeft className="h-5 w-5" />
              )}
            </Button>
          )}

          {/* Parameters Button */}
          {onParametersChange && parameters && (
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowParameters(!showParameters)}
              className={`h-10 w-10 backdrop-blur-md shadow-lg border transition-all ${showParameters
                ? 'bg-blue-600 hover:bg-blue-700 border-blue-600 text-white'
                : 'bg-white/95 hover:bg-white border-white/20 text-gray-700'
                }`}
              title="Adjust Parameters"
            >
              <SlidersHorizontalIcon className="h-5 w-5" />
            </Button>
          )}

          {/* Keyboard Shortcuts Help Button */}
          <button
            onClick={() => setShowShortcuts(!showShortcuts)}
            className="p-2 bg-white/95 backdrop-blur-md rounded-lg shadow-lg border border-white/20 hover:bg-white/100 transition-all duration-200 text-gray-700 hover:text-gray-900"
            title="Keyboard Shortcuts (Press ? for help)"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
        </div>

        {/* Bottom-Left Toggle Buttons - Minimap and Filters (Right beside chat panel) */}
        <div className={`fixed bottom-4 z-50 flex flex-row gap-2 transition-all duration-300 ${isChatCollapsed ? 'left-24' : 'left-[480px]'
          }`}>
          {/* Minimap Toggle Button */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowMinimap(!showMinimap)}
            className={`h-10 w-10 backdrop-blur-md shadow-lg border transition-all ${showMinimap
              ? 'bg-blue-600 hover:bg-blue-700 border-blue-600 text-white'
              : 'bg-white/95 hover:bg-white border-white/20 text-gray-700'
              }`}
            title="Toggle Minimap"
          >
            <MapIcon className="h-5 w-5" />
          </Button>

          {/* Filters Toggle Button */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowFilters(!showFilters)}
            className={`h-10 w-10 backdrop-blur-md shadow-lg border transition-all ${showFilters
              ? 'bg-blue-600 hover:bg-blue-700 border-blue-600 text-white'
              : 'bg-white/95 hover:bg-white border-white/20 text-gray-700'
              }`}
            title="Toggle Filters"
          >
            <FilterIcon className="h-5 w-5" />
          </Button>
        </div>

        {/* Parameters Panel (Collapsible) */}
        {showParameters && onParametersChange && parameters && (
          <div className="absolute top-20 left-4 z-30 w-80 max-h-[calc(100vh-120px)] overflow-y-auto bg-white/95 backdrop-blur-md rounded-lg shadow-xl border border-white/20 p-4">
            <CompactParameterPanel
              parameters={parameters}
              onParametersChange={onParametersChange}
            />
          </div>
        )}

        {/* Keyboard Shortcuts Modal */}
        {showShortcuts && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl p-6 max-w-2xl mx-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Keyboard Shortcuts</h3>
                <button
                  onClick={() => setShowShortcuts(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">Layout Controls</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Alt + 1</span>
                      <span className="font-medium">Force Layout</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Alt + 2</span>
                      <span className="font-medium">Circle Layout</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Alt + 3</span>
                      <span className="font-medium">Grid Layout</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Alt + 4</span>
                      <span className="font-medium">Tree Layout</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Alt + 5</span>
                      <span className="font-medium">Concentric Layout</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">View Controls</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + F</span>
                      <span className="font-medium">Fit to Screen</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + C</span>
                      <span className="font-medium">Center View</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + R</span>
                      <span className="font-medium">Refresh Graph</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + +</span>
                      <span className="font-medium">Zoom In</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + -</span>
                      <span className="font-medium">Zoom Out</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + 0</span>
                      <span className="font-medium">Reset Zoom</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">Selection</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ctrl/Cmd + A</span>
                      <span className="font-medium">Select All</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Escape</span>
                      <span className="font-medium">Clear Selection</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Delete/Backspace</span>
                      <span className="font-medium">Remove Selected</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Arrow Keys</span>
                      <span className="font-medium">Navigate Nodes</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">General</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shift + ?</span>
                      <span className="font-medium">Show/Hide Help</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  <strong>Tip:</strong> Click on nodes to select them, drag to pan the view, and use the mouse wheel to zoom.
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}