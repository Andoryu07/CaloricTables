import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { Box, Dialog, Drawer, IconButton, Stack, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import type { ReactNode } from "react";
import { texts } from "../translations/cs";
import { useBackHandler } from "./backHandler";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}

export function BottomSheet({ open, onClose, title, children, actions }: BottomSheetProps) {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up("md"));
  useBackHandler(open, onClose);
  const content = (
    <>
      <Stack direction="row" sx={{ alignItems: "center", pl: 2.5, pr: 1, pt: 1, flexShrink: 0 }}>
        <Typography variant="h6" component="h2" sx={{ flex: 1, minWidth: 0 }}>
          {title}
        </Typography>
        <IconButton aria-label={texts.common.close} onClick={onClose}>
          <CloseRoundedIcon />
        </IconButton>
      </Stack>
      <Box sx={{ px: 2.5, pb: 2, overflowY: "auto" }}>{children}</Box>
      {actions && (
        <Box sx={{ px: 2.5, py: 1.5, borderTop: 1, borderColor: "divider", flexShrink: 0 }}>{actions}</Box>
      )}
    </>
  );
  if (isWide) {
    return (
      <Dialog open={open} onClose={onClose} fullWidth>
        {content}
      </Dialog>
    );
  }
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      sx={{ zIndex: "modal" }}
      slotProps={{
        paper: {
          role: "dialog",
          sx: {
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            maxHeight: "92dvh",
            pb: "var(--safe-area-bottom)",
          },
        },
      }}
    >
      <Box
        sx={{ width: 40, height: 5, borderRadius: 3, bgcolor: "divider", mx: "auto", mt: 1, flexShrink: 0 }}
      />
      {content}
    </Drawer>
  );
}
