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
      messages: conversationHistory,
    });

    // Add assistant response to conversation history
    this.messageStore.addMessage({
      threadId,
      role: 'assistant',
      content: text,
    });

    console.log(this.messageStore.getMessages({ threadId }));

    return text;
  }
}
