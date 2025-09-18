import { Injectable } from '@nestjs/common';
import { CustomerService } from '../customer/customer.service';
import { BookingService } from '../booking/booking.service';
import { MessageStoreService } from './message-store.service';
import { generateText, ToolSet } from 'ai';
import { openai } from '@ai-sdk/openai';
import { TransportationType, BookingStatus } from '../booking/booking.entity';
import { z } from 'zod';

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
    - At the end of the conversation, confirm all of the information and the booking

    When you have collected all the required information, use the tools to:
    1. Create or update the customer with their information
    2. Create a booking with all the details
    `;
  }

  private getTools(): ToolSet {
    return {
      upsertCustomer: {
        description: 'Create or update a customer with their information',
        inputSchema: z.object({
          name: z.string().describe('Customer name'),
          email: z.string().email().describe('Customer email'),
          phone: z.string().optional().describe('Customer phone number'),
        }),
        execute: async ({
          name,
          email,
          phone,
        }: {
          name: string;
          email: string;
          phone?: string;
        }) => {
          const customer = await this.customerService.upsert({
            name,
            email,
            phone,
          });
          return { success: true, customer };
        },
      },
      createBooking: {
        description: 'Create a booking for a customer',
        inputSchema: z.object({
          customerEmail: z.string().email().describe('Customer email'),
          transportationType: z
            .nativeEnum(TransportationType)
            .describe('Type of transportation'),
          origin: z.string().describe('Origin location'),
          destination: z.string().describe('Destination location'),
          departureDate: z.string().describe('Departure date in ISO format'),
          returnDate: z
            .string()
            .optional()
            .describe('Return date in ISO format'),
          passengers: z.number().int().min(1).describe('Number of passengers'),
          notes: z.string().optional().describe('Special requests or notes'),
        }),
        execute: async (params: {
          customerEmail: string;
          transportationType: TransportationType;
          origin: string;
          destination: string;
          departureDate: string;
          returnDate?: string;
          passengers: number;
          notes?: string;
        }) => {
          const customer = await this.customerService.findByEmail(
            params.customerEmail,
          );
          if (!customer) {
            throw new Error(
              'Customer not found. Please create customer first.',
            );
          }

          const booking = await this.bookingService.create({
            customer,
            transportationType: params.transportationType,
            origin: params.origin,
            destination: params.destination,
            departureDate: new Date(params.departureDate),
            returnDate: params.returnDate
              ? new Date(params.returnDate)
              : undefined,
            passengers: params.passengers,
            notes: params.notes,
            status: BookingStatus.CONFIRMED,
          });

          return { success: true, booking };
        },
      },
    };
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
    const { text, toolCalls } = await generateText({
      model: openai('gpt-4o-mini'),
      messages: [
        { role: 'system', content: this.buildSystemPrompt() },
        ...conversationHistory,
      ],
      tools: this.getTools(),
      maxToolRoundtrips: 5,
    });

    // Log tool calls for debugging
    if (toolCalls && toolCalls.length > 0) {
      console.log(
        'Tool calls executed:',
        toolCalls.map((tc) => tc.toolName),
      );
    }

    // Add assistant response to conversation history
    this.messageStore.addMessage({
      threadId,
      role: 'assistant',
      content: text,
    });

    return text;
  }
}
