import { randomUUID } from 'crypto';
import { IdGenerator } from '../../application/ports/IdGenerator';

export class UuidIdGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
