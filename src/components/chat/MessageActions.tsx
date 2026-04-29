'use client';

import { useState } from 'react';
import {
  ClipboardIcon,
  ArrowPathIcon,
  CheckIcon
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';

interface MessageActionsProps {
  content: string;
  messageIndex: number;
  isAssistantMessage: boolean;
  onRegenerate?: (messageIndex: number) => void;
}

export function MessageActions({
  content,
  messageIndex,
  isAssistantMessage,
  onRegenerate
}: MessageActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success('Copied to clipboard');

      // Reset copied state after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleRegenerate = () => {
    if (onRegenerate) {
      onRegenerate(messageIndex);
      toast.success('Regenerating response...');
    }
  };

  return (
    <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        className="h-6 px-2 text-xs text-black hover:bg-gray-200 dark:hover:bg-gray-800"
      >
        {copied ? (
          <CheckIcon className="h-3 w-3 text-green-600" />
        ) : (
          <ClipboardIcon className="h-3 w-3 text-black" />
        )}
        <span className="ml-1">{copied ? 'Copied' : 'Copy'}</span>
      </Button>

      {isAssistantMessage && onRegenerate && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRegenerate}
          className="h-6 px-2 text-xs text-black hover:bg-gray-200 dark:hover:bg-gray-800"
        >
          <ArrowPathIcon className="h-3 w-3 text-black" />
          <span className="ml-1">Regenerate</span>
        </Button>
      )}
    </div>
  );
}