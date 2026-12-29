"use client";

import { useRef, useState, DragEvent } from "react";
import { IconTrayArrowUp } from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { ACCEPTED_FILE_TYPES } from "@/app/chat/utils";
import { cn } from "@/lib/utils";

interface UploadViewProps {
  onUpload: (files: FileList | null) => void;
}

export function UploadView({ onUpload }: UploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUpload(e.dataTransfer.files);
    }
  };

  return (
    <div className="bg-sidebar flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto p-4 text-center sm:p-8">
      <h2 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">
        {"Let's get to work..."}
      </h2>

      <input
        type="file"
        multiple
        className="hidden"
        ref={fileInputRef}
        onChange={(e) => {
          onUpload(e.target.files);
          e.target.value = "";
        }}
        accept={ACCEPTED_FILE_TYPES}
      />

      <Card
        onClick={() => fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "hover:bg-accent/50 group flex aspect-auto min-h-[220px] w-[90%] max-w-md cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed ring-0 transition-all sm:aspect-2/1 sm:w-full sm:max-w-2xl",
          isDragging && "border-primary bg-primary/5"
        )}
      >
        <div className="bg-primary/10 dark:bg-primary/20 text-primary group-hover:bg-primary/15 dark:group-hover:bg-primary/25 flex size-16 items-center justify-center rounded-xl border-0 transition-all duration-200 group-hover:scale-105">
          <IconTrayArrowUp className="size-8" />
        </div>
        <div className="space-y-2">
          <p className="font-serif text-lg font-normal sm:text-xl">
            <span className="sm:hidden">Tap to upload files</span>
            <span className="hidden sm:inline">Click or drag files here</span>
          </p>
          <div className="text-muted-foreground space-y-1 text-xs sm:text-sm">
            <p>PDF, CSV, TXT, MD, TEX, DOCX, XLSX, PPTX</p>
            <p>(Up to 6 files • Max 5MB per file)</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
