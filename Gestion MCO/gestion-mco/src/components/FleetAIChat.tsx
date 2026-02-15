/**
 * Assistant IA unifié : Chat (questions/actions) + Raccourcis (@ véhicules, import Excel, mises à jour).
 */

import { useState, useRef, useEffect } from "react";
import { Bot, X, Send, Loader2, MessageSquare, AtSign } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { ScrollArea } from "./ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import { toast } from "sonner";
import { useData } from "@/contexts/DataContext";
import {
  callFleetChat,
  executeFleetChatActions,
  buildFleetChatContext,
  type FleetChatAction,
} from "@/services/fleetChatService";
import { SmartAssistant } from "./SmartAssistant";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  actionsDone?: string[];
}

interface FleetAIChatProps {
  organizationId: string | null;
}

export function FleetAIChat({ organizationId }: FleetAIChatProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "0",
      role: "assistant",
      content:
        "Bonjour ! Je suis votre assistant IA flotte. Posez-moi des questions techniques (révision, vidange, CT…), financières (TVA, crédits) ou demandez une action, par exemple : « Ajoute 500 km au compteur du Berlingo ».",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { vehicles, interventions, refreshData } = useData();

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-user`,
        role: "user",
        content: text,
        timestamp: new Date(),
      },
    ]);
    setLoading(true);

    try {
      const context = buildFleetChatContext(vehicles, interventions);
      const history = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const { reply, actions } = await callFleetChat(text, context, history);

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: reply,
          timestamp: new Date(),
        },
      ]);

      if (actions?.length) {
        const { done, errors } = await executeFleetChatActions(
          actions as FleetChatAction[],
          vehicles
        );
        if (refreshData) await refreshData();
        if (done.length) toast.success(done.join(" • "));
        if (errors.length) toast.error(errors.join(" • "));
        if (done.length) {
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last.role === "assistant") {
              return [
                ...prev.slice(0, -1),
                { ...last, actionsDone: done },
              ];
            }
            return prev;
          });
        }
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : "Erreur réseau";
      toast.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-error`,
          role: "assistant",
          content: `Désolé, une erreur s'est produite : ${err}. Réessayez.`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative h-10 w-10 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300"
          aria-label="Ouvrir l'assistant IA"
          data-testid="assistant-ia"
        >
          <Bot className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full sm:w-[540px] p-0 overflow-hidden flex flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"
      >
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-slate-700 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div>
                <SheetTitle className="text-white text-lg font-bold">
                  Assistant IA Flotte
                </SheetTitle>
                <SheetDescription className="text-slate-400 text-xs">
                  Chat, raccourcis @ et import Excel
                </SheetDescription>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-white hover:bg-slate-700"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </SheetHeader>

        <Tabs defaultValue="chat" className="flex-1 flex flex-col min-h-0">
          <TabsList className="w-full grid grid-cols-2 mx-4 mt-3 bg-slate-800/80 border border-slate-600">
            <TabsTrigger value="chat" className="gap-1.5 data-[state=active]:bg-violet-600 data-[state=active]:text-white">
              <MessageSquare className="h-4 w-4" />
              Chat IA
            </TabsTrigger>
            <TabsTrigger value="raccourcis" className="gap-1.5 data-[state=active]:bg-violet-600 data-[state=active]:text-white">
              <AtSign className="h-4 w-4" />
              Raccourcis
            </TabsTrigger>
          </TabsList>
          <TabsContent value="chat" className="flex-1 flex flex-col min-h-0 mt-0 data-[state=inactive]:hidden">
            <ScrollArea className="flex-1 px-4 py-3 min-h-0">
              <div className="space-y-4 pb-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                        m.role === "user"
                          ? "bg-violet-600 text-white"
                          : "bg-slate-700/80 text-slate-100"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                      {m.actionsDone?.length ? (
                        <p className="text-xs mt-2 text-emerald-300">
                          ✓ {m.actionsDone.join(" • ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl px-4 py-2.5 bg-slate-700/80 text-slate-300 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">Réflexion…</span>
                    </div>
                  </div>
                )}
                <div ref={scrollRef} />
              </div>
            </ScrollArea>
            <div className="p-4 border-t border-slate-700 shrink-0">
              <div className="flex gap-2">
                <Input
                  placeholder="Question ou action (ex: Quand est la révision du Partner ?)"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={loading || !organizationId}
                  className="flex-1 bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                />
                <Button
                  onClick={handleSend}
                  disabled={loading || !input.trim() || !organizationId}
                  size="icon"
                  className="bg-violet-600 hover:bg-violet-700 shrink-0"
                  aria-label="Envoyer"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="raccourcis" className="flex-1 flex flex-col min-h-0 mt-0 data-[state=inactive]:hidden overflow-hidden" data-testid="smart-assistant">
            {organizationId ? (
              <SmartAssistant
                organizationId={organizationId}
                embedded
                onClose={() => setOpen(false)}
              />
            ) : (
              <div className="p-4 text-slate-400 text-sm">Sélectionnez une organisation.</div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
