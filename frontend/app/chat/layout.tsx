"use client";

import * as React from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./_components/app-sidebar";
import { ChatProvider } from "./_components/chat-context";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ChatProvider>
      <SidebarProvider>
        <div className="bg-background text-foreground flex h-dvh w-full overflow-hidden">
          <AppSidebar />
          {children}
        </div>
      </SidebarProvider>
    </ChatProvider>
  );
}
