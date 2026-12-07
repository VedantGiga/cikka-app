/**
 * try / catch / finally as plain function calls.
 *
 * React Compiler cannot optimize a component that contains certain `try`
 * statements (e.g. `finally`, `throw` or conditional expressions inside a try).
 * When that happens it skips the WHOLE screen, so every keystroke re-renders
 * everything. Handlers that end with a try statement call these helpers instead;
 * the behaviour is identical:
 *   - body runs; its return value is returned
 *   - if body throws: onError(error) runs and its value is returned
 *     (without onError the error is re-thrown, like `try {} finally {}`)
 *   - onFinally always runs last, even when body/onError return or throw
 */
export function runTry<T>(
  body: () => T,
  onError?: ((error: any) => T) | null,
  onFinally?: (() => void) | null,
): T {
  try {
    return body();
  } catch (error) {
    if (!onError) throw error;
    return onError(error);
  } finally {
    if (onFinally) onFinally();
  }
}

export async function runTryAsync<T>(
  body: () => Promise<T> | T,
  onError?: ((error: any) => Promise<T> | T) | null,
  onFinally?: (() => Promise<void> | void) | null,
): Promise<T> {
  try {
    return await body();
  } catch (error) {
    if (!onError) throw error;
    return await onError(error);
  } finally {
    if (onFinally) await onFinally();
  }
}
