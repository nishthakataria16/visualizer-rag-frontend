import { cn } from '@/lib/utils';

export function ProgressiveLoader({ className }: { className?: string }) {
  return (
    <div className={cn(
      "flex flex-col items-center justify-center w-full h-screen p-8 space-y-8",
      className
    )}>
      {/* Simple Spinner */}
      <div className="relative w-16 h-16">
        <div
          className="w-16 h-16 border-4 border-muted rounded-full border-t-primary animate-spin"
          style={{ animationDuration: '1s' }}
        />
      </div>

      {/* Clean Loading Text */}
      <div className="flex flex-col items-center space-y-2">
        <p className="text-base font-medium text-foreground">
          Loading Graph
        </p>
        <div className="flex space-x-1">
          {[0, 150, 300].map((delay, i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function GraphSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(
      "flex flex-col items-center justify-center w-full h-full min-h-screen p-8",
      className
    )}>
      {/* Simple Spinner */}
      <div className="relative w-20 h-20">
        <div
          className="w-20 h-20 border-4 border-muted rounded-full border-t-primary animate-spin"
          style={{ animationDuration: '1.2s' }}
        />
      </div>

      {/* Clean Status Display */}
      <div className="mt-8 flex flex-col items-center space-y-4">
        <p className="text-base font-medium text-foreground">
          Initializing Graph
        </p>

        <div className="flex flex-col items-center space-y-2 text-sm text-muted-foreground">
          <span>Connecting nodes</span>
          <span>Processing relationships</span>
        </div>

        {/* Simple Progress Bar */}
        <div className="w-48 h-1 bg-muted rounded-full overflow-hidden mt-4">
          <div
            className="h-full bg-primary rounded-full animate-pulse"
            style={{ width: '60%' }}
          />
        </div>
      </div>
    </div>
  );
}