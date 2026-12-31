export interface ChatConversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRecord {
  id: number | string;
  conversation_id?: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface ChatRequest {
  message: string;
  conversation_id: number;
}

export interface ChatResponse {
  answer: string;
  conversation_id: number;
}
