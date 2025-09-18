import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../../app.module';
import scenario, {
  AgentAdapter,
  AgentInput,
  AgentRole,
} from '@langwatch/scenario';
import { BookingService } from '../../booking/booking.service';
import { CustomerService } from '../../customer/customer.service';
import { TransportationType } from 'src/booking/booking.entity';

describe('Basic Booking Agent Scenario', () => {
  let app: INestApplication;
  let agentAdapter: AgentAdapter;
  let address: string;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({
      logger: ['error', 'warn', 'log', 'debug'],
    });
    await app.init();
    await app.listen(3000);
    address = await app.getUrl();

    agentAdapter = {
      role: AgentRole.AGENT,
      call: async (input: AgentInput) => {
        const response = await fetch(`${address}/invoke`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: input.messages[input.messages.length - 1].content,
            threadId: input.threadId,
          }),
        });
        const result = await response.json();
        return result.message;
      },
    };
  });

  beforeEach(async () => {
    const bookingService = await moduleRef.resolve<BookingService>(
      BookingService,
    );
    const customerService = await moduleRef.resolve<CustomerService>(
      CustomerService,
    );

    // Clear database before each test for clean state
    // Clear bookings first due to foreign key constraints
    await bookingService.clear();
    await customerService.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should handle hello world', async () => {
    const result = await fetch(address);
    expect(await result.text()).toBe('Hello World!');
  });

  it('SCENARIO: Simple flight booking conversation', async () => {
    // Define the booking agent scenario
    const result = await scenario.run({
      name: 'Simple Flight Booking',
      description: 'A simple flight booking conversation',
      agents: [
        scenario.userSimulatorAgent(),
        agentAdapter,
        scenario.judgeAgent({
          criteria: ['The agent should be polite and greet the user'],
        }),
      ],
      script: [scenario.proceed(10)],
    });

    console.log(result);

    expect(result.success).toBe(true);
  });

  it.only(
    'SCENARIO: Complete flight booking',
    async () => {
      const result = await scenario.run({
        name: 'Book a flight',
        description: `
          The user (email: test-customer@test.com) wants to book a flight from New York to London. 
          IMPORTANT: The conversation can be long. DO NOT end the conversation or judge prematurely and allow the agent to complete the conversation.
          `,
        maxTurns: 100,
        agents: [
          scenario.userSimulatorAgent(),
          agentAdapter,
          scenario.judgeAgent({
            criteria: [
              "The agent should get the user's name",
              'The agent should get the departure airport',
              'The agent should get the destination airport',
              'The agent should get the departure date',
              'The agent should get the return date',
              'The agent should get the number of passengers',
              'The agent should get the class of service',
              'The agent should get the special requests',
              'The agent should make the booking',
              'The agent should confirm the booking',
            ],
          }),
        ],
        script: [scenario.proceed(100)],
      });

      console.log(result);

      const bookingService = await moduleRef.resolve<BookingService>(
        BookingService,
      );
      const booking = await bookingService.findByCustomerEmail(
        'test-customer@test.com',
      );

      console.log(booking);

      expect(booking).toBeDefined();
      expect(booking.length).toBe(1);
      expect(booking[0].customer.email).toBe('test-customer@test.com');
      expect(booking[0].transportationType).toBe(TransportationType.FLIGHT);
      expect(booking[0].origin).toBe('New York');
      expect(booking[0].destination).toBe('London');
      expect(booking[0].departureDate).toBeDefined();
      expect(booking[0].returnDate).toBeDefined();
      expect(booking[0].passengers).toBe(1);

      expect(result.success).toBe(true);
    },
    60000 * 5,
  );
});
