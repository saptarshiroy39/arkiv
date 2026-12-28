"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "@/components/ui/swipe-toast";
import { IconFilesFilled } from "@tabler/icons-react";
import { Blocks } from "loading-dev";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { UploadView } from "../_components/upload-view";
import { FilesView } from "../_components/files-view";
import { ChatView } from "../_components/chat-view";
import { RightPanel } from "../_components/right-panel";
import { useChat } from "../_components/chat-context";
import { ViewState, Message, ChatSession, UploadedFile } from "../types";
import {
  MAX_FILE_SIZE,
  MAX_FILE_COUNT,
  formatChatTitle,
  isAllowedFileType,
  API_URL,
} from "../utils";
import { chatStore } from "@/lib/chat-store";

function ChatInterface({ initialChatId }: { initialChatId?: string }) {
  const router = useRouter();
  const { chats, setChats, settings } = useChat();

  const [uploadedFiles, setUploadedFiles] = React.useState<UploadedFile[]>(() =>
    chatStore.getStoredFiles(initialChatId)
  );

  const [messages, setMessages] = React.useState<Message[]>(() =>
    chatStore.getStoredMessages(initialChatId)
  );

  const isMissingSession =
    Boolean(initialChatId) &&
    messages.length === 0 &&
    uploadedFiles.length === 0 &&
    !chats.some((c) => c.id === initialChatId);

  const [view, setView] = React.useState<ViewState>(
    initialChatId ? "chat" : "upload"
  );

  const activeChat = chats.find((c) => c.id === initialChatId);
  const chatTitle =
    activeChat?.title ?? (initialChatId ? formatChatTitle(initialChatId) : "");

  const [inputValue, setInputValue] = React.useState("");
  const [isRightPanelOpen, setIsRightPanelOpen] = React.useState(false);
  const [uploadStatus, setUploadStatus] = React.useState<{
    status: "idle" | "working" | "done" | "error";
    elapsed?: number;
  }>({ status: "idle" });
  const isUploading =
    uploadStatus.status === "working" || uploadStatus.status === "done";
  const [isAsking, setIsAsking] = React.useState(false);
  const [askingStatus, setAskingStatus] = React.useState<{
    status: "working" | "done" | "error";
    elapsed?: number;
  }>({ status: "working" });

  const abortControllerRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    if (isMissingSession) {
      router.replace("/chat");
    }
  }, [isMissingSession, router]);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const currentFilesCount = uploadedFiles.length;
    const selectedFiles = Array.from(files);

    const supportedFiles = selectedFiles.filter((f) =>
      isAllowedFileType(f.name)
    );
    if (supportedFiles.length < selectedFiles.length) {
      toast.error(
        "Some files were skipped because their format is unsupported."
      );
    }

    if (supportedFiles.length === 0) return;

    if (currentFilesCount + supportedFiles.length > MAX_FILE_COUNT) {
      toast.error(`You can only upload up to ${MAX_FILE_COUNT} files.`);
      return;
    }

    const filteredFiles = supportedFiles.filter((f) => f.size <= MAX_FILE_SIZE);
    if (filteredFiles.length < supportedFiles.length) {
      toast.error("Some files were skipped because they exceed the 5MB limit.");
    }

    if (filteredFiles.length === 0) return;

    const newFiles = filteredFiles.map((f) => ({
      name: f.name,
      size: f.size,
      file: f,
    }));

    setUploadedFiles((prev) => [...prev, ...newFiles]);
    setView("files");
  };

  const handleRemoveFile = (index: number) => {
    if (isUploading) return;
    const newFiles = [...uploadedFiles];
    newFiles.splice(index, 1);
    setUploadedFiles(newFiles);
    if (newFiles.length === 0) setView("upload");
  };

  const handleResetUploadStatus = () => {
    setUploadStatus({ status: "idle" });
  };

  const startChat = async () => {
    if (uploadedFiles.length === 0 || isUploading) return;

    setUploadStatus({ status: "working" });
    const startTime = performance.now();
    const newChatId = Date.now().toString();
    const formData = new FormData();
    uploadedFiles.forEach((f) => {
      if (f.file) formData.append("files", f.file);
    });
    formData.append("session_id", newChatId);

    try {
      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let errMessage = "Upload failed";
        try {
          const errData = await response.json();
          if (errData && typeof errData.detail === "string") {
            errMessage = errData.detail;
          } else if (errData && Array.isArray(errData.detail)) {
            errMessage = errData.detail
              .map((d: { msg?: string }) => d.msg || JSON.stringify(d))
              .join(", ");
          }
        } catch {}
        throw new Error(errMessage);
      }

      const elapsed =
        Math.round(((performance.now() - startTime) / 1000) * 10) / 10;
      setUploadStatus({ status: "done", elapsed });

      const newChat: ChatSession = {
        id: newChatId,
        title: formatChatTitle(newChatId),
        date: "Just now",
      };

      setChats((prev) => {
        if (prev.some((c) => c.id === newChat.id)) return prev;
        return [newChat, ...prev];
      });

      const initMessages: Message[] = [
        {
          id: "1",
          role: "assistant",
          content: "Your files have been processed. How can I help you today?",
          timestamp: Number(newChatId) || Date.now(),
        },
      ];

      setMessages(initMessages);

      const fileMetadata = uploadedFiles.map((f) => ({
        name: f.name,
        size: f.size,
      }));
      chatStore.saveStoredSession(newChatId, {
        messages: initMessages,
        files: fileMetadata,
      });

      await new Promise((resolve) => setTimeout(resolve, 500));
      router.push(`/chat/${newChatId}`);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error instanceof Error ? error.message : "Upload failed");
      const elapsed =
        Math.round(((performance.now() - startTime) / 1000) * 10) / 10;
      setUploadStatus({ status: "error", elapsed });

      setTimeout(() => {
        setUploadStatus((current) =>
          current.status === "error" ? { status: "idle" } : current
        );
      }, 3500);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setIsAsking(false);
  };

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = (
      typeof textOverride === "string" ? textOverride : inputValue
    ).trim();
    if (!textToSend || isAsking || !initialChatId) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const now = Date.now();
    const userMessage: Message = {
      id: now.toString(),
      role: "user",
      content: textToSend,
      timestamp: now,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    chatStore.saveStoredMessages(initialChatId, newMessages);
    setInputValue("");
    setAskingStatus({ status: "working" });
    setIsAsking(true);
    const startTime = performance.now();

    let isTimeout = false;
    const timeoutId = setTimeout(() => {
      isTimeout = true;
      controller.abort();
    }, 30000);

    const history = messages
      .filter((m) => m.id !== "1" && m.status !== "error" && m.content)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: textToSend,
          session_id: initialChatId,
          history,
          top_k: Math.round(settings.top_k),
          temperature: Number(settings.temperature),
          score_threshold: Number(settings.score_threshold),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errMessage = "Failed to get answer";
        try {
          const errData = await response.json();
          if (errData && typeof errData.detail === "string") {
            errMessage = errData.detail;
          } else if (errData && Array.isArray(errData.detail)) {
            errMessage = errData.detail
              .map((d: { msg?: string }) => d.msg || JSON.stringify(d))
              .join(", ");
          }
        } catch {}
        throw new Error(errMessage);
      }

      const data = await response.json();
      const elapsed =
        Math.round(((performance.now() - startTime) / 1000) * 10) / 10;
      setAskingStatus({ status: "done", elapsed });
      await new Promise((resolve) => setTimeout(resolve, 350));

      const now = Date.now();
      const aiMessage: Message = {
        id: (now + 1).toString(),
        role: "assistant",
        content: data.answer,
        status: "done",
        elapsed,
        timestamp: now,
      };
      const updatedMessages = [...newMessages, aiMessage];
      setMessages(updatedMessages);
      chatStore.saveStoredMessages(initialChatId, updatedMessages);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        if (!isTimeout) return;
      }
      console.error("Ask error:", error);
      const detailMsg =
        error instanceof Error ? error.message : "Failed to get answer";
      const errorContent = isTimeout
        ? "The request timed out. The server took too long to respond."
        : detailMsg;

      const elapsed =
        Math.round(((performance.now() - startTime) / 1000) * 10) / 10;
      setAskingStatus({ status: "error", elapsed });
      await new Promise((resolve) => setTimeout(resolve, 350));

      const now = Date.now();
      const errorMessage: Message = {
        id: (now + 1).toString(),
        role: "assistant",
        content: errorContent,
        status: "error",
        elapsed,
        timestamp: now,
      };
      setMessages([...newMessages, errorMessage]);
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        setIsAsking(false);
      }
    }
  };

  if (isMissingSession) return null;

  return (
    <>
      <SidebarInset className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <header
          className={cn(
            "bg-sidebar flex h-14 shrink-0 items-center justify-between gap-2 px-4",
            view === "chat" ? "border-b" : "md:hidden"
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="size-8 shrink-0 md:hidden [&_svg]:size-5" />
            {view === "chat" && chatTitle && (
              <h1 className="truncate font-serif text-xl font-normal">
                {chatTitle}
              </h1>
            )}
          </div>
          {view === "chat" && !isRightPanelOpen && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsRightPanelOpen(true)}
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ml-auto size-8 shrink-0 rounded-md transition-colors md:size-7"
            >
              <IconFilesFilled size={20} />
            </Button>
          )}
        </header>

        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col">
            {view === "upload" && <UploadView onUpload={handleFileSelect} />}
            {view === "files" && (
              <FilesView
                files={uploadedFiles}
                onAddFile={handleFileSelect}
                onStartChat={startChat}
                onRemoveFile={handleRemoveFile}
                uploadStatus={uploadStatus}
                onResetUploadStatus={handleResetUploadStatus}
              />
            )}
            {view === "chat" && (
              <ChatView
                messages={messages}
                inputValue={inputValue}
                isAsking={isAsking}
                askingStatus={askingStatus}
                onInputChange={setInputValue}
                onSendMessage={handleSendMessage}
                onStop={handleStop}
              />
            )}
          </div>
        </main>
      </SidebarInset>

      {view === "chat" && (
        <RightPanel
          files={uploadedFiles}
          onClose={() => setIsRightPanelOpen(false)}
          isOpen={isRightPanelOpen}
        />
      )}
    </>
  );
}

export default function ChatPage() {
  const params = useParams();
  const initialChatId = (params.id as string[] | undefined)?.[0];
  const { isLoadingChats } = useChat();

  if (isLoadingChats) {
    return (
      <div className="bg-sidebar flex flex-1 flex-col items-center justify-center gap-4">
        <Blocks size={32} sweep="diagonal" className="text-primary" />
        <p className="text-muted-foreground animate-pulse font-sans text-sm font-medium">
          Initializing session...
        </p>
      </div>
    );
  }

  return (
    <ChatInterface key={initialChatId || "new"} initialChatId={initialChatId} />
  );
}
