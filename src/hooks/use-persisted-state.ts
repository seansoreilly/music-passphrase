import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { readStoredJSON } from "@/lib/storage";

/** useState that is hydrated from, and written back to, localStorage as JSON. */
export function usePersistedState<T>(
  key: string,
  defaultValue: T
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => readStoredJSON(key, defaultValue));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage unavailable (private mode, quota): keep working in memory.
    }
  }, [key, value]);

  return [value, setValue];
}
