"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { IconFileTextDown } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import { toast } from "@/components/ui/swipe-toast";
import { parseCitations } from "@/lib/citations";
import { Message, UploadedFile } from "@/app/chat/types";
import {
  formatFileSize,
  formatMessageTimestamp,
  getFileIcon,
} from "@/app/chat/utils";
import { cn } from "@/lib/utils";

interface ExportPdfButtonProps {
  title: string;
  messages: Message[];
  files: UploadedFile[];
  chatId?: string;
  disabled?: boolean;
}

const waitForPaint = (el: Element | null) =>
  Promise.all([
    document.fonts?.ready,
    ...Array.from(el?.querySelectorAll("img") ?? []).map((img) =>
      img.complete
        ? null
        : new Promise((r) => {
            img.addEventListener("load", r, { once: true });
            img.addEventListener("error", r, { once: true });
          })
    ),
  ]).then(
    () =>
      new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      )
  );

function ChatPrintDocument({
  title,
  messages,
  files,
  chatId,
  exportedAt,
}: Omit<ExportPdfButtonProps, "disabled"> & { exportedAt: string }) {
  return (
    <div data-arkiv-print="" className="arkiv-print-root">
      <header className="arkiv-print-header">
        <div className="arkiv-print-brand">
          <Image
            src="/logo.png"
            alt="Arkiv"
            width={28}
            height={28}
            priority
            unoptimized
            className="arkiv-print-logo"
          />
          <div>
            <div className="arkiv-print-wordmark">ARKIV</div>
            <h1 className="arkiv-print-title">{title || "Chat Export"}</h1>
          </div>
        </div>
        <div className="arkiv-print-meta">
          <div>Exported {exportedAt}</div>
          <div>
            {messages.length} message{messages.length === 1 ? "" : "s"}
            {files.length > 0 &&
              ` · ${files.length} file${files.length === 1 ? "" : "s"}`}
          </div>
        </div>
      </header>

      {files.length > 0 && (
        <section className="arkiv-print-files" aria-label="Uploaded files">
          <div className="arkiv-print-section-label">
            <span>Documents</span>
            <span className="arkiv-print-badge">{files.length}</span>
          </div>
          {files.map((file, i) => {
            const Icon = getFileIcon(file.name);
            return (
              <div key={`${file.name}-${i}`} className="arkiv-print-file-chip">
                <span className="arkiv-print-file-icon-box" aria-hidden="true">
                  <Icon className="arkiv-print-file-icon" />
                </span>
                <span className="arkiv-print-file-name">{file.name}</span>
                <span className="arkiv-print-file-size">
                  {formatFileSize(file.size)}
                </span>
              </div>
            );
          })}
        </section>
      )}

      {messages.map((message) => {
        const isAssistant = message.role === "assistant";
        const isError = message.status === "error";
        const { processedContent, citations } = isAssistant
          ? parseCitations(message.content)
          : { processedContent: message.content, citations: [] };
        const time = formatMessageTimestamp(
          message.timestamp || message.id || chatId
        );

        if (!isAssistant) {
          return (
            <article key={message.id} className="arkiv-print-msg-user-wrap">
              <div className="arkiv-print-bubble-user">
                <Markdown content={processedContent} />
              </div>
              <div className="arkiv-print-msg-meta arkiv-print-msg-meta-user">
                <span className="arkiv-print-role arkiv-print-role-user">
                  YOU
                </span>
                {time && <span className="arkiv-print-time">{time}</span>}
              </div>
            </article>
          );
        }

        return (
          <article key={message.id} className="arkiv-print-msg-assistant">
            <div className="arkiv-print-msg-meta">
              <span
                className={cn(
                  "arkiv-print-role",
                  isError
                    ? "arkiv-print-role-error"
                    : "arkiv-print-role-assistant"
                )}
              >
                {isError ? "ARKIV · ERROR" : "ARKIV"}
              </span>
              {message.elapsed != null && (
                <span className="arkiv-print-elapsed">
                  {message.elapsed.toFixed(1)}s
                </span>
              )}
              {time && <span className="arkiv-print-time">{time}</span>}
            </div>

            <Markdown content={processedContent} />

            {citations.length > 0 && (
              <div className="arkiv-print-sources">
                <div className="arkiv-print-sources-title">
                  <span>SOURCE(s)</span>
                  <span className="arkiv-print-badge">{citations.length}</span>
                </div>
                {citations.map((citation, idx) => (
                  <div
                    key={citation.id || `${citation.fileName}-${idx}`}
                    className="arkiv-print-source-row"
                  >
                    <span className="arkiv-print-badge">{idx + 1}</span>
                    <span className="arkiv-print-source-name">
                      {citation.fileName}
                    </span>
                    {citation.page && (
                      <span className="arkiv-print-source-page">
                        Page {citation.page}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </article>
        );
      })}

      <footer className="arkiv-print-footer">
        Generated by{" "}
        <a
          href="https://arkiv.saptarshiroy.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "#007a55", fontWeight: 700, textDecoration: "none" }}
        >
          Arkiv
        </a>{" "}
        • © 2026{" "}
        <a
          href="https://saptarshiroy.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: "inherit",
            textDecoration: "underline",
            textUnderlineOffset: "2px",
          }}
        >
          SR
        </a>
        . All rights reserved.
      </footer>
    </div>
  );
}

export function ExportPdfButton({
  disabled = false,
  ...props
}: ExportPdfButtonProps) {
  const [exportedAt, setExportedAt] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!exportedAt) return;
    let cancelled = false;
    const prevTitle = document.title;
    const clean = () => {
      document.documentElement.removeAttribute("data-printing-chat");
      document.title = prevTitle;
    };
    const onAfterPrint = () => {
      clean();
      setExportedAt(null);
    };

    document.title = `Arkiv - ${props.title || "Chat"}`
      .replace(/[\\/:*?"<>|]+/g, "-")
      .trim();
    document.documentElement.setAttribute("data-printing-chat", "true");

    waitForPaint(document.querySelector("[data-arkiv-print]"))
      .then(() => {
        if (cancelled) return;
        window.addEventListener("afterprint", onAfterPrint, { once: true });
        window.print();
      })
      .catch((err) => {
        console.error("Print error:", err);
        toast.error("Failed to open print dialog.");
        onAfterPrint();
      });

    return () => {
      cancelled = true;
      window.removeEventListener("afterprint", onAfterPrint);
      clean();
    };
  }, [exportedAt, props.title]);

  const handleExport = () => {
    if (typeof window.print !== "function") {
      toast.error("PDF export is not supported in this browser.");
      return;
    }
    setExportedAt(formatMessageTimestamp(Date.now()));
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        disabled={
          disabled || exportedAt !== null || props.messages.length === 0
        }
        onClick={handleExport}
        aria-label="Export chat as PDF"
        title="Export chat as PDF"
        className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground size-8 shrink-0 rounded-md transition-colors md:size-7"
      >
        <IconFileTextDown size={20} />
      </Button>

      {exportedAt &&
        createPortal(
          <ChatPrintDocument {...props} exportedAt={exportedAt} />,
          document.body
        )}
    </>
  );
}
