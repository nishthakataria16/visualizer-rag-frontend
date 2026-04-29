import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface DocumentInfo {
  id: string;
  filename: string;
  size: number;
  chunk_count: number;
  entity_count: number;
  created_at: string;
  status: string;
  progress?: number;  // 0.0 to 1.0
  message?: string;   // Progress message
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatResponse {
  response: string;
  session_id: string;
  retrieved_context: unknown[];
  graph_data?: GraphData;
  parameters_used: unknown;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  properties: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  properties: Record<string, unknown>;
}

export interface RAGParameters {
  top_k: number;
  similarity_threshold: number;
  max_hops: number;
  include_entities: boolean;
  include_relationships: boolean;
  temperature: number;
  max_tokens: number;
  model_name: string;
}

// Document API
export const documentAPI = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  list: () => api.get<DocumentInfo[]>('/api/documents/'),
  
  get: (id: string) => api.get<DocumentInfo>(`/api/documents/${id}`),
  
  delete: (id: string) => api.delete(`/api/documents/${id}`),
  
  getStatus: (id: string) => api.get(`/api/documents/${id}/status`),
};

// Chat API
export const chatAPI = {
  sendMessage: (data: {
    message: string;
    parameters?: Partial<RAGParameters>;
  }) => api.post<ChatResponse>('/api/chat/', data),
};;

// Graph API
export const graphAPI = {
  getGraph: (params: {
    node_limit?: number;
    include_embeddings?: boolean;
    node_types?: string;
    document_id?: string;
    include_chunks?: boolean;
  } = {}) => api.get<GraphData>('/api/graph/', { params }),

  queryGraph: (data: {
    query?: string;
    node_limit?: number;
    include_embeddings?: boolean;
  }) => api.post<GraphData>('/api/graph/query', data),

  getStats: () => api.get('/api/graph/stats'),
  
  searchNodes: (params: {
    q: string;
    node_types?: string;
    limit?: number;
  }) => api.get('/api/graph/search', { params }),
  
  getNeighbors: (nodeId: string, params: {
    max_hops?: number;
    relationship_types?: string;
  } = {}) => api.get<GraphData>(`/api/graph/neighbors/${nodeId}`, { params }),
};

// Health check
export const healthAPI = {
  check: () => api.get('/health'),
};