import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import scenario, {
  AgentAdapter,
  AgentInput,
  AgentRole,
} from '@langwatch/scenario';

describe('Basic Booking Agent Scenario', () => {
  let app: INestApplication;
  let agentAdapter: AgentAdapter;
  let address: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({
      logger: ['error', 'warn', 'log'],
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
          The wants to book a flight from New York to London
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
              'The agent should inform the user that the flight has been booked',
            ],
          }),
        ],
      });

      console.log(result);

      expect(result.success).toBe(true);
    },
    60000 * 5,
  );
});
