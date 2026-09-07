export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);
  });

  try {
    const res = await Promise.race([promise, timeoutPromise]);
    return res;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export const PROBE_TIMEOUT_MS = 500;

export async function withProbeTimeout<T>(promise: Promise<T>, errorMessage: string): Promise<T> {
  return withTimeout(promise, PROBE_TIMEOUT_MS, errorMessage);
}
