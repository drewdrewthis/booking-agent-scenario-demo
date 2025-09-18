import { Injectable } from '@nestjs/common';
import { CustomerService } from '../customer/customer.service';
import { BookingService } from '../booking/booking.service';

@Injectable()
export class AgentService {
  constructor(
    private readonly customerService: CustomerService,
    private readonly bookingService: BookingService,
  ) {}

  async processMessage(message: string): Promise<string> {
    return 'Hello, world!';
  }
}
