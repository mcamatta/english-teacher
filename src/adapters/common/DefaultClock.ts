import { Clock } from '../../application/ports/Clock';

export class DefaultClock implements Clock {
  now(): Date {
    return new Date();
  }
}
