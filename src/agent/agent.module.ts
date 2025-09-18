import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { MessageStoreService } from './message-store.service';
import { CustomerModule } from '../customer/customer.module';
import { BookingModule } from '../booking/booking.module';

@Module({
  imports: [CustomerModule, BookingModule],
  controllers: [AgentController],
  providers: [AgentService, MessageStoreService],
})
export class AgentModule {}
