"use client";

import { useRef } from "react";
import { IconX, IconPlus, IconArrowRight } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { UploadedFile } from "@/app/chat/types";
import {
  truncateFileName,
  formatFileSize,
  getFileIcon,
  MAX_FILE_COUNT,
  ACCEPTED_FILE_TYPES,
} from "@/app/chat/utils";
import { LatticeLoader } from "@/components/ui/lattice-loader";

interface FilesViewProps {
  files: UploadedFile[];
  onAddFile: (files: FileList | null) => void;
  onStartChat: () => void;
  onRemoveFile: (index: number) => void;
  uploadStatus?: {
    status: "idle" | "working" | "done" | "error";
    elapsed?: number;
  };
  onResetUploadStatus?: () => void;
}

export function FilesView({
  files,
  onAddFile,
  onStartChat,
  onRemoveFile,
  uploadStatus = { status: "idle" },
  onResetUploadStatus,
}: FilesViewProps) {
  const isUploading =
    uploadStatus.status === "working" || uploadStatus.status === "done";
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bg-sidebar relative flex min-h-0 flex-1 flex-col items-center justify-start gap-6 overflow-y-auto p-4 sm:justify-center sm:p-8">
      <h2 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">
        Ready to explore...
      </h2>

      <input
        type="file"
        multiple
        className="hidden"
        ref={fileInputRef}
        onChange={(e) => {
          onAddFile(e.target.files);
          e.target.value = "";
        }}
        accept={ACCEPTED_FILE_TYPES}
      />

      <div className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        {files.map((file, i) => {
          const Icon = getFileIcon(file.name);
          return (
            <Card
              key={`${i}-${file.name}-${file.size}`}
              className={cn(
                "group border-border bg-background/60 hover:bg-accent/50 relative flex h-28 flex-col items-center justify-center gap-2 border p-3 text-center shadow-none transition-colors sm:h-36 sm:gap-3 sm:p-4",
                isUploading && "opacity-50 grayscale-[0.5]"
              )}
            >
              <div className="bg-primary/10 dark:bg-primary/20 text-primary group-hover:bg-primary/15 dark:group-hover:bg-primary/25 flex size-12 items-center justify-center rounded-lg border-0 transition-all duration-200 group-hover:scale-105">
                <Icon size={24} />
              </div>
              <div className="w-full min-w-0 px-2">
                <p className="truncate text-sm font-semibold" title={file.name}>
                  {truncateFileName(file.name, 28)}
                </p>
                <p className="text-muted-foreground mt-1 text-xs font-medium tracking-wider uppercase tabular-nums">
                  {formatFileSize(file.size)}
                </p>
              </div>
              {!isUploading && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 absolute top-2 right-2 size-8 rounded-md transition-colors md:size-7"
                  onClick={() => onRemoveFile(i)}
                  title="Remove file"
                >
                  <IconX size={15} stroke={2} />
                  <span className="sr-only">Remove file</span>
                </Button>
              )}
            </Card>
          );
        })}
        {!isUploading && files.length < MAX_FILE_COUNT && (
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="hover:bg-accent/50 flex h-28 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed transition-all sm:h-36"
          >
            <IconPlus size={24} />
            <span className="text-xs font-medium">ADD MORE</span>
          </Button>
        )}
      </div>

      <div className="flex w-full flex-col items-center gap-4 sm:w-auto">
        {uploadStatus.status === "idle" ? (
          <Button
            size="lg"
            className="group w-full gap-2 font-bold sm:w-auto"
            onClick={onStartChat}
          >
            <span className="font-bold">ANALYZE</span>
            <IconArrowRight
              size={20}
              className="transition-transform group-hover:translate-x-1"
            />
          </Button>
        ) : (
          <div
            className={cn(
              "flex h-10 items-center justify-center rounded-md px-4",
              uploadStatus.status === "error" &&
                "hover:bg-muted/40 cursor-pointer"
            )}
            onClick={() => {
              if (uploadStatus.status === "error") {
                onResetUploadStatus?.();
              }
            }}
            title={
              uploadStatus.status === "error" ? "Click to retry" : undefined
            }
          >
            <LatticeLoader
              status={uploadStatus.status}
              elapsed={uploadStatus.elapsed}
              label="Processing..."
              doneLabel="Done in"
              errorLabel="Failed after"
              shape="square"
            />
          </div>
        )}
      </div>
    </div>
  );
}
