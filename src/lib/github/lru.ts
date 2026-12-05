/**
 * @file Two small helpers the repository reader builds its caches from: a cache bounded by the
 * size of what it holds, and a way to make several callers of the same slow call share one run.
 */

/** A cache that forgets the least recently used entries when what it holds gets too big. */
export type SizedCache<T> = {
  /**
   * Looks a value up. Reading a value makes it the most recently used one.
   * @param key - The key it was stored under.
   * @returns The value, or undefined when it is not there.
   */
  get: (key: string) => T | undefined;
  /**
   * Stores a value, dropping the least recently used ones until everything fits. A value that
   * is bigger than the whole cache is not stored at all.
   * @param key - The key to store it under.
   * @param value - The value.
   */
  set: (key: string, value: T) => void;
};

/**
 * Creates a cache bounded by size.
 * @param maxSize - The most the cache may hold, in whatever unit `sizeOf` counts.
 * @param sizeOf - Measures a value.
 * @returns The cache.
 * @example
 * const cache = createSizedCache<string>(1024, (text) => Buffer.byteLength(text));
 */
export const createSizedCache = <T>(
  maxSize: number,
  sizeOf: (value: T) => number,
): SizedCache<T> => {
  // A Map keeps insertion order, so the first key is always the least recently used one.
  const values = new Map<string, T>();
  let total = 0;

  /**
   * Looks a value up, and makes it the most recently used one.
   * @param key - The key it was stored under.
   * @returns The value, or undefined when it is not there.
   */
  const get = (key: string): T | undefined => {
    const value = values.get(key);
    if (value !== undefined) {
      values.delete(key);
      values.set(key, value);
    }
    return value;
  };

  /**
   * Stores a value and drops the least recently used ones until everything fits.
   * @param key - The key to store it under.
   * @param value - The value.
   */
  const set = (key: string, value: T): void => {
    const size = sizeOf(value);
    if (size > maxSize) {
      return;
    }
    const previous = values.get(key);
    if (previous !== undefined) {
      total -= sizeOf(previous);
      values.delete(key);
    }
    values.set(key, value);
    total += size;
    for (const [oldest, oldValue] of values) {
      if (total <= maxSize) {
        break;
      }
      values.delete(oldest);
      total -= sizeOf(oldValue);
    }
  };

  return { get, set };
};

/** Runs a slow call once for a key, however many callers ask for it at the same moment. */
export type Flights<T> = {
  /**
   * Runs the call, or joins the run that is already under way for the key. A failed run is
   * forgotten, so the next caller tries again.
   * @param key - What is being fetched.
   * @param start - Starts the call.
   * @returns What the call resolves to.
   */
  run: (key: string, start: () => Promise<T>) => Promise<T>;
};

/**
 * Creates a set of in-flight calls.
 * @returns The set.
 * @example
 * const flights = createFlights<string>();
 * const text = await flights.run(sha, () => fetchText(sha));
 */
export const createFlights = <T>(): Flights<T> => {
  const pending = new Map<string, Promise<T>>();

  /**
   * Runs the call, or joins the run already under way for the key.
   * @param key - What is being fetched.
   * @param start - Starts the call.
   * @returns What the call resolves to.
   */
  const run = (key: string, start: () => Promise<T>): Promise<T> => {
    const running = pending.get(key);
    if (running) {
      return running;
    }
    const request = start().finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
  };

  return { run };
};
