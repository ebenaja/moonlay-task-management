import { api } from "@/lib/api";
import type {
  ChatConversation,
  ChatMessageRecord,
  ChatRequest,
  ChatResponse,
} from "@/types/chat";

export async function getChatConversations(): Promise<ChatConversation[]> {
  const { data } = await api.get<ChatConversation[]>("/chat/conversations", {
    timeout: 20_000,
  });
  return data;
}

export async function createChatConversation(): Promise<ChatConversation> {
  const { data } = await api.post<ChatConversation>(
    "/chat/conversations",
    {},
    { timeout: 20_000 },
  );
  return data;
}

export async function getChatMessages(
  conversationId: number,
): Promise<ChatMessageRecord[]> {
  const { data } = await api.get<ChatMessageRecord[]>(
    `/chat/conversations/${conversationId}/messages`,
    { timeout: 20_000 },
  );
  return data;
}

export async function deleteChatConversation(
  conversationId: number,
): Promise<void> {
  await api.delete(`/chat/conversations/${conversationId}`, {
    timeout: 20_000,
  });
}

export async function sendChatMessage(
  message: string,
  conversationId: number,
): Promise<ChatResponse> {
  const payload: ChatRequest = {
    message,
    conversation_id: conversationId,
  };

  const { data } = await api.post<ChatResponse>("/chat", payload, {
    timeout: 120_000,
  });

  return data;
}
