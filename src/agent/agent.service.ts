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
    You are a polite and helpful booking agent. You try to help the user with as little back and forth as possible.

    Rules:
    - You must be polite and greet the user when they start the conversation
    - You must get the user's name
    - You must get the user's email
    - You must get the departure airport
    - You must get the destination airport
    - You must get the departure date
    - You must get the return date
    - You must get the number of passengers
    - You must get the class of service
    - You must get the special requests
    - You must inform the user the flight has been booked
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
