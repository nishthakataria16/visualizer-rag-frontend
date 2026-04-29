'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FolderIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

// Types inspired by Vercel AI Chatbot
interface ChatSessionSummary {
  id: string;
  title?: string;
  created_at: string;
  last_activity: string;
  message_count: number;
  is_active: boolean;
  tags: string[];
  preview_message?: string;
}

interface ChatSidebarProps {
  currentSessionId?: string;
  onSessionSelect: (sessionId: string) => void;
  onNewChat: () => void;
  className?: string;
}

export function ChatSidebar({
  currentSessionId,
  onSessionSelect,
  onNewChat,
  className = ""
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const queryClient = useQueryClient();

  // Fetch chat sessions
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn: async (): Promise<ChatSessionSummary[]> => {
      const response = await fetch('/api/chat/sessions');
      if (!response.ok) throw new Error('Failed to fetch sessions');
      return response.json();
    },
    staleTime: 30 * 1000, // 30 seconds
  });

  // Search sessions
  const { data: searchResults = [], isLoading: isSearchLoading } = useQuery({
    queryKey: ['chat-sessions-search', searchQuery],
    queryFn: async (): Promise<ChatSessionSummary[]> => {
      if (!searchQuery.trim()) return [];
      const response = await fetch(`/api/chat/sessions/search?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Failed to search sessions');
      return response.json();
    },
    enabled: searchQuery.trim().length > 0,
    staleTime: 10 * 1000, // 10 seconds
  });

  // Delete session mutation
  const deleteMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await fetch(`/api/chat/${sessionId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete session');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-sessions'] });
      toast.success('Chat deleted successfully');
    },
    onError: () => {
      toast.error('Failed to delete chat');
    },
  });

  // Update session title mutation
  const updateTitleMutation = useMutation({
    mutationFn: async ({ sessionId, title }: { sessionId: string; title: string }) => {
      const response = await fetch(`/api/chat/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!response.ok) throw new Error('Failed to update title');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-sessions'] });
      toast.success('Title updated');
    },
    onError: () => {
      toast.error('Failed to update title');
    },
  });

  const displaySessions = isSearching && searchQuery ? searchResults : sessions;

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this chat?')) {
      deleteMutation.mutate(sessionId);
    }
  };

  const formatSessionTitle = (session: ChatSessionSummary) => {
    return session.title || session.preview_message || 'New Chat';
  };

  return (
    <div className={`flex flex-col h-full bg-white border-r border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Chats</h2>
          <button
            onClick={onNewChat}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            title="New Chat"
          >
            <PlusIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearching(e.target.value.length > 0);
            }}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-auto">
        {isLoading || isSearchLoading ? (
          <div className="p-4">
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-100 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </div>
        ) : displaySessions.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <FolderIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">
              {searchQuery ? 'No chats found' : 'No chats yet'}
            </p>
            {!searchQuery && (
              <p className="text-xs mt-1">Start a conversation to see your chat history</p>
            )}
          </div>
        ) : (
          <div className="p-2">
            {displaySessions.map((session) => (
              <div
                key={session.id}
                onClick={() => onSessionSelect(session.id)}
                className={`
                  group relative p-3 mb-2 rounded-lg cursor-pointer transition-all
                  ${currentSessionId === session.id
                    ? 'bg-blue-50 border border-blue-200'
                    : 'hover:bg-gray-50'
                  }
                `}
              >
                {/* Session Content */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900 truncate mb-1">
                      {formatSessionTitle(session)}
                    </h3>

                    <div className="flex items-center text-xs text-gray-500 space-x-2">
                      <span>{session.message_count} messages</span>
                      <span>•</span>
                      <span>{formatDistanceToNow(new Date(session.last_activity), { addSuffix: true })}</span>
                    </div>

                    {/* Tags */}
                    {session.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {session.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                        {session.tags.length > 2 && (
                          <span className="text-xs text-gray-400">+{session.tags.length - 2}</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const newTitle = prompt('Enter new title:', formatSessionTitle(session));
                          if (newTitle && newTitle !== formatSessionTitle(session)) {
                            updateTitleMutation.mutate({ sessionId: session.id, title: newTitle });
                          }
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded"
                        title="Rename"
                      >
                        <PencilIcon className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => handleDeleteSession(e, session.id)}
                        className="p-1 text-gray-400 hover:text-red-600 rounded"
                        title="Delete"
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 text-xs text-gray-500">
        {sessions.length > 0 && (
          <div className="text-center">
            {sessions.length} chat{sessions.length !== 1 ? 's' : ''} total
          </div>
        )}
      </div>
    </div>
  );
}