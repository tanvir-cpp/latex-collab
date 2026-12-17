import { useCallback, useState } from "react";
import { errorMessage } from "./api";

export function useAction() {
  const [error, setError] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);

  const run = useCallback(async (action: () => Promise<void>) => {
    setError(undefined);
    setIsRunning(true);
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setIsRunning(false);
    }
  }, []);

  return { error, isRunning, run };
}
