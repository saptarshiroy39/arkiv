"use client";

import { LatticeLoader } from "@/components/ui/lattice-loader";
import { cn } from "@/lib/utils";

export interface CitationItem {
  id: string;
  fileName: string;
  page?: string | number;
}

interface CitationProps {
  index: number;
  className?: string;
}

interface CitationsProps {
  citations: CitationItem[];
  className?: string;
}

function CitationBadge({
  value,
  className,
}: {
  value: number | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-primary bg-muted inline-flex size-5 shrink-0 items-center justify-center rounded-sm font-mono text-xs leading-none font-bold select-none",
        className
      )}
    >
      {value}
    </span>
  );
}

export function Citation({ index, className }: CitationProps) {
  return (
    <span className="not-prose mx-0.5 inline-block align-middle no-underline">
      <CitationBadge value={index} className={className} />
    </span>
  );
}

export function Citations({ citations, className }: CitationsProps) {
  if (!citations || citations.length === 0) return null;

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      <div className="flex items-center gap-2 leading-none">
        <LatticeLoader
          status="done"
          mark="source"
          doneLabel="Source(s)"
          doneColor="oklch(0.795 0.184 86.047)"
          showTimer={false}
        />
        <CitationBadge value={citations.length} />
      </div>

      <div className="space-y-1">
        {citations.map((citation, i) => (
          <div
            key={citation.id || `${citation.fileName}-${i}`}
            className="flex items-center gap-2 py-0.5 text-sm"
          >
            <CitationBadge value={i + 1} />
            <span className="text-foreground/90 truncate font-medium">
              {citation.fileName}
            </span>
            {citation.page ? (
              <span className="text-muted-foreground shrink-0 font-mono text-xs">
                Page {citation.page}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
