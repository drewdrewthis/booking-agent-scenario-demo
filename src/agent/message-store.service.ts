import { Injectable } from '@nestjs/common';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

@Injectable()
export class MessageStoreService {
  private readonly conversations = new Map<string, Message[]>();

  /**
   * Add a message to a conversation thread
   */
  addMessage({
    threadId,
    role,
    content,
  }: {
    threadId: string;
    role: 'user' | 'assistant';
    content: string;
  }): void {
    if (!this.conversations.has(threadId)) {
      this.conversations.set(threadId, []);
    }

    const messages = this.conversations.get(threadId);

    if (!messages) {
      throw new Error('Thread not found');
    }

    console.log('message length', messages.length);

    messages.push({
      role,
      content,
      timestamp: new Date(),
    });
  }

  /**
   * Get all messages for a conversation thread
   */
  getMessages({ threadId }: { threadId: string }): Message[] {
    return this.conversations.get(threadId) || [];
  }

  /**
   * Clear all messages for a conversation thread
   */
  clearThread({ threadId }: { threadId: string }): void {
    this.conversations.delete(threadId);
  }

  /**
   * Get conversation history formatted for AI model
   */
  getConversationHistory({
    threadId,
  }: {
    threadId: string;
  }): Array<{ role: string; content: string }> {
    const messages = this.getMessages({ threadId });
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }
}
