import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from './customer.entity';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
  ) {}

  async create(customerData: Partial<Customer>): Promise<Customer> {
    const customer = this.customerRepository.create(customerData);
    return this.customerRepository.save(customer);
  }

  async findById(id: string): Promise<Customer | null> {
    return this.customerRepository.findOne({
      where: { id },
      relations: ['bookings'],
    });
  }

  async findByEmail(email: string): Promise<Customer | null> {
    return this.customerRepository.findOne({
      where: { email },
      relations: ['bookings'],
    });
  }

  async findAll(): Promise<Customer[]> {
    return this.customerRepository.find({ relations: ['bookings'] });
  }

  async update(
    id: string,
    updateData: Partial<Customer>,
  ): Promise<Customer | null> {
    await this.customerRepository.update(id, updateData);
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.customerRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async upsert(customerData: Partial<Customer>): Promise<Customer> {
    if (customerData.email) {
      const existing = await this.findByEmail(customerData.email);
      if (existing) {
        await this.customerRepository.update(existing.id, customerData);
        const updated = await this.findById(existing.id);
        if (!updated) {
          throw new Error('Failed to retrieve updated customer');
        }
        return updated;
      }
    }
    return this.create(customerData);
  }

  async clear(): Promise<void> {
    await this.customerRepository.query('DELETE FROM customers');
  }
}
