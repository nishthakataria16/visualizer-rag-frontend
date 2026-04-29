'use client';

import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  FolderOpenIcon
} from 'lucide-react';
import { chatAPI, RAGParameters, ChatMessage, GraphData, documentAPI } from '@/lib/api';
import { ChatMessage as ChatMessageComponent } from './ChatMessage';
import { SuggestedActions } from './SuggestedActions';
import { DocumentList } from '@/components/documents/DocumentList';
import { DocumentUpload } from '@/components/documents/DocumentUpload';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

interface ChatPanelProps {
  parameters: RAGParameters;
  onGraphDataReceived?: (data: GraphData | null) => void;
  hasDocuments?: boolean;
}

export function ChatPanel({
  parameters,
  onGraphDataReceived,
  hasDocuments = false
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isDocumentsOpen, setIsDocumentsOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Query documents for count badge
  const { data: documents } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const response = await documentAPI.list();
      return response.data;
    },
    staleTime: 2000
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const chatMutation = useMutation({
    mutationFn: chatAPI.sendMessage,
    onSuccess: (response) => {
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.data.response,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (response.data.graph_data && onGraphDataReceived) {
        onGraphDataReceived(response.data.graph_data);
      }
    },
    onError: (error: unknown) => {
      const errorMessage = error && typeof error === 'object' && 'response' in error
        ? (error.response as { data?: { detail?: string } })?.data?.detail || 'Failed to send message'
        : 'Failed to send message';
      toast.error(errorMessage);
    },
  });

  const sendMessage = (messageText: string) => {
    if (!messageText.trim() || chatMutation.isPending) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: messageText.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);

    chatMutation.mutate({
      message: messageText.trim(),
      parameters,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
    setInput('');
  };

  const handleSuggestedAction = (query: string) => {
    setInput(query);
    // If it's a complete query (not a template), send it immediately
    if (!query.includes('[') && !query.endsWith(' ')) {
      sendMessage(query);
      setInput('');
    }
  };

  const handleRegenerate = (messageIndex: number) => {
    // Find the user message that triggered this assistant response
    const userMessage = messages[messageIndex - 1];
    if (userMessage && userMessage.role === 'user') {
      // Remove the assistant message and regenerate
      setMessages(prev => prev.slice(0, messageIndex));
      sendMessage(userMessage.content);
    }
  };

  const clearChat = () => {
    setMessages([]);
    if (onGraphDataReceived) {
      onGraphDataReceived(null);
    }
  };

  const documentCount = documents?.length || 0;
  const processingCount = documents?.filter(doc => doc.status === 'processing').length || 0;

  return (
    <div className="h-full flex flex-col relative">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-white">
        <h2 className="text-lg font-semibold text-gray-900">VisualizerAI</h2>
        <div className="flex items-center space-x-2">
          {/* Documents Button with Badge */}
          <button
            onClick={() => setIsDocumentsOpen(true)}
            className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Document Management"
          >
            <FolderOpenIcon className="h-5 w-5" />
            {documentCount > 0 && (
              <span className={`absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] text-[10px] font-bold rounded-full ${processingCount > 0 ? 'bg-yellow-500 animate-pulse' : 'bg-blue-600'} text-white px-1`}>
                {documentCount}
              </span>
            )}
          </button>

          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="text-sm px-3 py-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-auto p-4">
        {messages.length === 0 ? (
          <div className="py-8">
            <div className="text-center text-gray-500 space-y-2 mb-8">
              <p className="text-sm">Start a conversation</p>
              <p className="text-xs">
                {hasDocuments
                  ? 'Ask questions about your uploaded documents'
                  : 'Upload documents to enable AI knowledge features'
                }
              </p>
            </div>

            {/* Suggested Actions */}
            <SuggestedActions
              onActionClick={handleSuggestedAction}
              hasDocuments={hasDocuments}
              className="max-w-2xl mx-auto"
            />
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => (
              <ChatMessageComponent
                key={index}
                message={message}
                messageIndex={index}
                onRegenerate={handleRegenerate}
              />
            ))}
            {chatMutation.isPending && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg px-4 py-2 max-w-xs">
                  <div className="flex items-center space-x-1">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t p-4">
        <form onSubmit={handleSubmit} className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your documents..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={chatMutation.isPending}
          />
          <button
            type="submit"
            disabled={!input.trim() || chatMutation.isPending}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </form>
      </div>

      {/* Document Management Sheet */}
      <Sheet open={isDocumentsOpen} onOpenChange={setIsDocumentsOpen}>
        <SheetContent side="right" className="w-full sm:max-w-sm overflow-y-auto">
          <SheetHeader className="px-3">
            <SheetTitle className="text-base flex items-center gap-2">
              <FolderOpenIcon className="h-4 w-4" />
              Document Management
            </SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4 px-3">
            <DocumentUpload />
            <DocumentList />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}