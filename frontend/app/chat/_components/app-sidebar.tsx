"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { IconPlus, IconTrash, IconCheck } from "@tabler/icons-react";
import { Blocks } from "loading-dev";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuAction,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { HoldButton } from "@/components/ui/hold-button";
import { useChat } from "./chat-context";

export function AppSidebar() {
  const params = useParams();
  const router = useRouter();
  const activeChatId = (params.id as string[] | undefined)?.[0] ?? null;

  const { state, open, isMobile, setOpen, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed" && !isMobile;
  const {
    chats,
    isLoadingChats,
    isDeletingAll,
    deletingChatId,
    deleteChat,
    deleteAllChats,
  } = useChat();

  const handleChatSelect = (id: string) => {
    router.push(`/chat/${id}`);
    if (isMobile) setOpenMobile(false);
  };

  const handleNewChat = () => {
    router.push("/chat");
    if (isMobile) setOpenMobile(false);
  };

  const handleDeleteChat = async (id: string) => {
    try {
      await deleteChat(id);
      if (activeChatId === id) {
        handleNewChat();
      }
    } catch {}
  };

  const handleDeleteAll = async () => {
    await deleteAllChats(() => {
      handleNewChat();
    });
  };

  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const userLargeScreenPreference = useRef(true);

  const lastWidth = useRef(
    typeof window !== "undefined" ? window.innerWidth : 1280
  );

  useEffect(() => {
    if (isMobile) return;

    const handleResize = () => {
      const width = window.innerWidth;
      const wasLarge = lastWidth.current >= 1280;
      const isLarge = width >= 1280;

      if (!isLarge && wasLarge) {
        userLargeScreenPreference.current = openRef.current;
        setOpen(false);
      } else if (isLarge && !wasLarge) {
        setOpen(userLargeScreenPreference.current);
      }
      lastWidth.current = width;
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isMobile, setOpen]);

  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <SidebarHeader
        className={cn(
          "flex h-14 flex-row items-center justify-between px-4",
          isCollapsed && "h-auto flex-col gap-2 px-0 pt-2 pb-0"
        )}
      >
        <div
          className={cn(
            "group/logo relative flex items-center",
            !isCollapsed && "gap-2"
          )}
        >
          <div className="relative flex size-7 shrink-0 items-center justify-center">
            <Image
              src="/logo.png"
              alt="Arkiv Logo"
              height={28}
              width={28}
              priority
              className={cn(
                "size-7 object-contain transition-all duration-200",
                !isMobile &&
                  "group-focus-within/logo:scale-75 group-focus-within/logo:opacity-0 group-hover/logo:scale-75 group-hover/logo:opacity-0"
              )}
            />
            {!isMobile && (
              <SidebarTrigger
                title={isCollapsed ? "Open sidebar" : "Collapse sidebar"}
                className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground absolute inset-0 size-7 scale-75 rounded-md opacity-0 transition-all duration-200 group-focus-within/logo:scale-100 group-focus-within/logo:opacity-100 group-hover/logo:scale-100 group-hover/logo:opacity-100 [&_svg]:size-5"
              />
            )}
          </div>
          {!isCollapsed && (
            <span className="font-mono text-xl leading-none font-bold">
              ARKIV
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle
            className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex size-7 items-center justify-center rounded-md transition-colors"
            title={isCollapsed ? "Toggle theme" : undefined}
          />
          {isMobile && (
            <SidebarTrigger className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground size-7 rounded-md transition-colors [&_svg]:size-5" />
          )}
        </div>
      </SidebarHeader>
      <SidebarContent
        className={cn("space-y-4 p-2", isCollapsed && "space-y-2 px-1 pt-2")}
      >
        <Button
          onClick={handleNewChat}
          variant="ghost"
          className={cn(
            "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground h-10 w-full justify-start gap-3 rounded-lg px-2 font-serif text-sm font-normal transition-all",
            isCollapsed && "mx-auto size-7 justify-center rounded-md p-0"
          )}
          title={isCollapsed ? "NEW CHAT" : undefined}
        >
          <IconPlus size={20} stroke={2.5} />
          {!isCollapsed && <span>NEW CHAT</span>}
        </Button>

        {!isCollapsed && (
          <div className="mt-2 space-y-1">
            <p className="text-muted-foreground px-2 font-serif text-xs font-normal tracking-wider uppercase">
              RECENT CHATS
            </p>
            <SidebarMenu>
              {isLoadingChats ? (
                <div className="flex flex-col items-center justify-center gap-3 py-8">
                  <Blocks size={24} sweep="diagonal" className="text-primary" />
                  <p className="text-muted-foreground animate-pulse text-xs font-medium tracking-wider uppercase">
                    Loading chats...
                  </p>
                </div>
              ) : (
                <>
                  {chats.map((chat) => (
                    <SidebarMenuItem key={chat.id}>
                      <SidebarMenuButton
                        isActive={activeChatId === chat.id}
                        onClick={() => handleChatSelect(chat.id)}
                        className={cn(
                          "h-10 rounded-lg px-2 text-sm transition-colors",
                          "font-normal data-active:bg-transparent data-active:font-normal",
                          activeChatId === chat.id
                            ? "text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span>{chat.title}</span>
                      </SidebarMenuButton>
                      <SidebarMenuAction
                        className={cn(
                          "hover:text-destructive size-7 rounded-md hover:bg-transparent data-active:bg-transparent",
                          deletingChatId === chat.id
                            ? "text-destructive"
                            : "text-muted-foreground"
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat.id);
                        }}
                        disabled={deletingChatId === chat.id}
                      >
                        {deletingChatId === chat.id ? (
                          <Blocks
                            size={14}
                            sweep="diagonal"
                            className="text-destructive"
                          />
                        ) : (
                          <IconTrash size={16} />
                        )}
                        <span className="sr-only">Delete Chat</span>
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  ))}
                  {chats.length === 0 && (
                    <p className="text-muted-foreground px-2 py-4 text-center text-xs italic">
                      No chats yet
                    </p>
                  )}
                </>
              )}
            </SidebarMenu>
          </div>
        )}
      </SidebarContent>
      <SidebarFooter className={cn("p-2", isCollapsed && "px-1")}>
        <HoldButton
          size="md"
          radius={8}
          holdTime={1500}
          releaseTime={200}
          pressScale={0.97}
          disabled={chats.length === 0 || isDeletingAll}
          doneLabel={isCollapsed ? "" : "DELETED"}
          holdLabel={isCollapsed ? "" : isDeletingAll ? "DELETING..." : "HOLD"}
          icon={<IconTrash size={18} stroke={2} />}
          doneIcon={<IconCheck size={18} stroke={2} />}
          className={cn(
            "h-10 w-full rounded-lg border-0 font-mono text-sm font-bold tracking-wider shadow-none transition-all",
            isCollapsed && "mx-auto size-7 justify-center rounded-md p-0"
          )}
          title={isCollapsed ? "HOLD TO DELETE ALL" : undefined}
          onHold={handleDeleteAll}
        >
          {isCollapsed ? "" : isDeletingAll ? "DELETING..." : "DELETE ALL"}
        </HoldButton>
      </SidebarFooter>
    </Sidebar>
  );
}
