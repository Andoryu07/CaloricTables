import { useEffect, useRef } from "react";

const handlers: (() => void)[] = [];

/** While active, the Android back button calls the function instead of leaving the page. */
export function useBackHandler(isActive: boolean, onBack: () => void) {
  const callback = useRef(onBack);
  useEffect(() => {
    callback.current = onBack;
  });
  useEffect(() => {
    if (!isActive) {
      return;
    }
    const handler = () => callback.current();
    handlers.push(handler);
    return () => {
      handlers.splice(handlers.indexOf(handler), 1);
    };
  }, [isActive]);
}

/** Returns false when nothing is open and the page itself should go back. */
export function handleBack(): boolean {
  const handler = handlers.at(-1);
  handler?.();
  return handler !== undefined;
}
