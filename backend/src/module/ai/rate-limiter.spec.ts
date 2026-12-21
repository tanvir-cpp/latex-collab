import { RateLimiter } from './rate-limiter.js';

describe('RateLimiter', () => {
  it('allows the limit and then refuses', () => {
    const limiter = new RateLimiter(2, 1000);
    expect(limiter.tryTake('a', 0)).toBe(true);
    expect(limiter.tryTake('a', 10)).toBe(true);
    expect(limiter.tryTake('a', 20)).toBe(false);
  });

  it('counts each person separately', () => {
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.tryTake('a', 0)).toBe(true);
    expect(limiter.tryTake('b', 0)).toBe(true);
  });

  it('lets people back in when the window has passed', () => {
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.tryTake('a', 0)).toBe(true);
    expect(limiter.tryTake('a', 999)).toBe(false);
    expect(limiter.tryTake('a', 1000)).toBe(true);
  });
});
