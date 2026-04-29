'use client';

import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ChatMessage as ChatMessageType } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { MessageActions } from './MessageActions';

interface ChatMessageProps {
  message: ChatMessageType;
  messageIndex: number;
  onRegenerate?: (messageIndex: number) => void;
}

export function ChatMessage({ message, messageIndex, onRegenerate }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`group flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[80%] rounded-lg px-4 py-2 ${
          isUser
            ? 'bg-gray-100 text-gray-900'
            : 'bg-gray-100 text-gray-900'
        }`}
      >
        {isUser ? (
          <p className="text-sm font-medium text-black">{message.content}</p>
        ) : (
          <div className="text-sm text-black">
            <ReactMarkdown
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const isInline = !className || !match;
                  return !isInline ? (
                    <SyntaxHighlighter
                      style={oneLight}
                      language={match[1]}
                      PreTag="div"
                      className="text-xs"
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code
                      className="bg-gray-200 text-gray-800 px-1 py-0.5 rounded text-xs"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                p({ children }) {
                  return <p className="mb-2 last:mb-0">{children}</p>;
                },
                ul({ children }) {
                  return <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>;
                },
                ol({ children }) {
                  return <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>;
                },
                li({ children }) {
                  return <li className="ml-2">{children}</li>;
                },
                h1({ children }) {
                  return <h1 className="text-lg font-bold mb-2">{children}</h1>;
                },
                h2({ children }) {
                  return <h2 className="text-md font-bold mb-2">{children}</h2>;
                },
                h3({ children }) {
                  return <h3 className="text-sm font-bold mb-1">{children}</h3>;
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        <div
          className={`text-xs mt-1 ${
            isUser ? 'text-gray-600' : 'text-gray-600'
          }`}
        >
          {formatDate(message.timestamp)}
        </div>
      </div>

      {/* Message Actions - Outside the message box */}
      <MessageActions
        content={message.content}
        messageIndex={messageIndex}
        isAssistantMessage={!isUser}
        onRegenerate={onRegenerate}
      />
    </div>
  );
}