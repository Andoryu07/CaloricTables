import { Box } from "@mui/material";

interface MeterProps {
  share: number;
  color: string;
  height?: number;
  label?: string;
}

export function Meter({ share, color, height = 8, label }: MeterProps) {
  const percent = Math.min(Math.max(share, 0), 1) * 100;
  return (
    <Box
      role={label ? "meter" : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(share * 100) : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      sx={{ position: "relative", height, borderRadius: height, overflow: "hidden" }}
    >
      <Box sx={{ position: "absolute", inset: 0, bgcolor: color, opacity: 0.18 }} />
      <Box
        sx={{
          position: "absolute",
          inset: "0 auto 0 0",
          width: `${percent}%`,
          bgcolor: color,
          borderRadius: height,
          transition: "width 0.4s ease-out",
        }}
      />
    </Box>
  );
}
