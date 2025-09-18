import { Controller, Post, Body } from '@nestjs/common';
import { AgentService } from './agent.service';

@Controller()
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post('invoke')
  async invoke(@Body() body: { message: string }) {
    const response = await this.agentService.processMessage(body.message);
    return { message: response };
  }
}
