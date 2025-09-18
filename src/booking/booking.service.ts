import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Booking, BookingStatus, TransportationType } from './booking.entity';

@Injectable()
export class BookingService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
  ) {}

  async create(bookingData: Partial<Booking>): Promise<Booking> {
    const booking = this.bookingRepository.create(bookingData);
    return this.bookingRepository.save(booking);
  }

  async findById(id: string): Promise<Booking | null> {
    return this.bookingRepository.findOne({
      where: { id },
      relations: ['customer'],
    });
  }

  async findByCustomerId(customerId: string): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: { customer: { id: customerId } },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByCustomerEmail(email: string): Promise<Booking[]> {
    return await this.bookingRepository.find({
      where: { customer: { email } },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByDateRange(startDate: Date, endDate: Date): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: {
        departureDate: Between(startDate, endDate),
      },
      relations: ['customer'],
      order: { departureDate: 'ASC' },
    });
  }

  async findByStatus(status: BookingStatus): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: { status },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByTransportationType(type: TransportationType): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: { transportationType: type },
      relations: ['customer'],
      order: { departureDate: 'ASC' },
    });
  }

  async update(
    id: string,
    updateData: Partial<Booking>,
  ): Promise<Booking | null> {
    await this.bookingRepository.update(id, updateData);
    return this.findById(id);
  }

  async updateStatus(
    id: string,
    status: BookingStatus,
  ): Promise<Booking | null> {
    await this.bookingRepository.update(id, { status });
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.bookingRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async findAll(): Promise<Booking[]> {
    return this.bookingRepository.find({
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async clear(): Promise<void> {
    await this.bookingRepository.query('DELETE FROM bookings');
  }
}
