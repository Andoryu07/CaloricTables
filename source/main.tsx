import { CssBaseline, ThemeProvider } from "@mui/material";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { MessageProvider } from "./components/MessageProvider";
import "./styles.css";
import { theme } from "./theme";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      <MessageProvider>
        <App />
      </MessageProvider>
    </ThemeProvider>
  </StrictMode>,
);
