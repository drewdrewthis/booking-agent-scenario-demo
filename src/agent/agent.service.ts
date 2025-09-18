import { Injectable } from '@nestjs/common';
import { CustomerService } from '../customer/customer.service';
import { BookingService } from '../booking/booking.service';
import { MessageStoreService } from './message-store.service';
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

@Injectable()
export class AgentService {
  constructor(
    private readonly customerService: CustomerService,
    private readonly bookingService: BookingService,
    private readonly messageStore: MessageStoreService,
  ) {}

  private buildSystemPrompt(): string {
    return `
    You are a helpful booking agent

    Rules:
    - You must be polite and greet the user when they start the conversation
    `;
  }

  async processMessage({
    message,
    threadId,
  }: {
    message: string;
    threadId: string;
  }): Promise<string> {
    // Add user message to conversation history
    this.messageStore.addMessage({
      threadId,
      role: 'user',
      content: message,
    });

    // Get conversation history for context
    const conversationHistory = this.messageStore.getConversationHistory({
      threadId,
    });

    // Generate response using conversation history
    const { text } = await generateText({
      model: openai('gpt-4o-mini'),
      messages: [
        { role: 'system', content: this.buildSystemPrompt() },
        ...conversationHistory,
      ],
    });

    // Add assistant response to conversation history
    this.messageStore.addMessage({
      threadId,
      role: 'assistant',
      content: text,
    });

    return text;
  }
}
