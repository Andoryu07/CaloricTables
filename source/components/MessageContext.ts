import { createContext, useContext } from "react";

export interface Message {
  text: string;
  onUndo?: () => void;
  isError?: boolean;
}

export const MessageContext = createContext<(message: Message | string) => void>(() => undefined);

export function useMessage() {
  return useContext(MessageContext);
}
