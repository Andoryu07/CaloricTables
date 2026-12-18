import { Alert, Button, Snackbar } from "@mui/material";
import { useCallback, useState, type ReactNode } from "react";
import { texts } from "../translations/cs";
import { MessageContext, type Message } from "./MessageContext";

export function MessageProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<(Message & { id: number }) | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const show = useCallback((next: Message | string) => {
    setMessage((previous) => ({
      ...(typeof next === "string" ? { text: next } : next),
      id: (previous?.id ?? 0) + 1,
    }));
    setIsOpen(true);
  }, []);
  const close = () => setIsOpen(false);
  return (
    <MessageContext value={show}>
      {children}
      <Snackbar
        key={message?.id}
        open={isOpen}
        autoHideDuration={message?.onUndo ? 5000 : 2500}
        onClose={(_, reason) => reason !== "clickaway" && close()}
        sx={{ bottom: "calc(var(--bottom-navigation-height) + var(--safe-area-bottom) + 12px) !important" }}
      >
        <Alert
          severity={message?.isError ? "error" : "success"}
          variant="filled"
          sx={{ width: "100%", borderRadius: 1, alignItems: "center" }}
          action={
            message?.onUndo && (
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  message.onUndo?.();
                  close();
                }}
              >
                {texts.common.undo}
              </Button>
            )
          }
        >
          {message?.text}
        </Alert>
      </Snackbar>
    </MessageContext>
  );
}
