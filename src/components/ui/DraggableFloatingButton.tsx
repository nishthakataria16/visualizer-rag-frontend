'use client';

import { useState } from 'react';
import { 
  DndContext, 
  useDraggable,
  DragStartEvent,
  DragOverlay,
  closestCenter
} from '@dnd-kit/core';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';
import { Cog6ToothIcon } from '@heroicons/react/24/outline';
import { CompactParameterPanel } from '../parameters/CompactParameterPanel';
import { RAGParameters } from '@/lib/api';

interface DraggableFloatingButtonProps {
  parameters: RAGParameters;
  onParametersChange: (params: RAGParameters) => void;
}

interface FloatingButtonProps {
  isDragging?: boolean;
  isOverlay?: boolean;
  onClick?: () => void;
}

// The actual button component
function FloatingButton({ isDragging = false, isOverlay = false, onClick }: FloatingButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-4 py-2.5
        bg-card/95 hover:bg-card
        text-card-foreground 
        rounded-xl 
        shadow-lg hover:shadow-xl 
        border border-border/60
        backdrop-blur-sm
        transition-all duration-200 ease-out
        hover:scale-[1.02] active:scale-95
        hover:border-primary/30
        ${isDragging ? 'cursor-grabbing scale-[1.02] opacity-90 border-primary/50' : 'cursor-grab hover:cursor-pointer'}
        ${isOverlay ? 'z-50' : ''}
      `}
      title="Drag to move, click to open parameters"
    >
      <Cog6ToothIcon className="h-4 w-4 text-primary" />
      <span className="text-sm font-medium">Parameters</span>
    </button>
  );
}

// Draggable wrapper component
function DraggableButton({ onOpenSheet }: { onOpenSheet: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: 'floating-parameters-button',
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
    >
      <FloatingButton 
        isDragging={isDragging} 
        onClick={!isDragging ? onOpenSheet : undefined}
      />
    </div>
  );
}

export function DraggableFloatingButton({ 
  parameters, 
  onParametersChange 
}: DraggableFloatingButtonProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);

  const handleDragStart = (event: DragStartEvent) => {
    setIsDragging(true);
    setDraggedItem(event.active.id as string);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setDraggedItem(null);
  };

  const handleOpenSheet = () => {
    if (!isDragging) {
      setSheetOpen(true);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-50">
      <DndContext
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          {/* Initial position container - right middle */}
          <div className="absolute top-1/2 right-8 -translate-y-1/2 pointer-events-auto">
            <SheetTrigger asChild>
              <div>
                <DraggableButton onOpenSheet={handleOpenSheet} />
              </div>
            </SheetTrigger>
          </div>
          
          <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Cog6ToothIcon className="h-5 w-5 text-primary" />
                AI Parameters
              </SheetTitle>
              <SheetDescription>
                Adjust the parameters to fine-tune your AI queries and knowledge retrieval.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              <CompactParameterPanel 
                parameters={parameters} 
                onParametersChange={onParametersChange} 
              />
            </div>
          </SheetContent>
        </Sheet>

        {/* Drag overlay for smoother dragging experience */}
        <DragOverlay>
          {draggedItem ? (
            <FloatingButton isDragging={true} isOverlay={true} />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}