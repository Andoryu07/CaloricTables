import { Box } from "@mui/material";
import type { ReactNode } from "react";

interface ProgressRingProps {
  /** 0 to 1 is one lap; anything above draws a second, darker lap. */
  share: number;
  size?: number;
  thickness?: number;
  color?: string;
  overColor?: string;
  label: string;
  children?: ReactNode;
}

export function ProgressRing({
  share,
  size = 168,
  thickness = 14,
  color = "var(--color-energy)",
  overColor = "var(--mui-palette-secondary-main)",
  label,
  children,
}: ProgressRingProps) {
  const radius = (size - thickness) / 2;
  const length = 2 * Math.PI * radius;
  const first = Math.min(Math.max(share, 0), 1);
  const second = Math.min(Math.max(share - 1, 0), 1);
  const circle = {
    cx: size / 2,
    cy: size / 2,
    r: radius,
    fill: "none",
    strokeWidth: thickness,
    strokeLinecap: "round" as const,
  };
  return (
    <Box
      sx={{ position: "relative", width: size, height: size, flexShrink: 0 }}
      role="img"
      aria-label={label}
    >
      <svg
        width={size}
        height={size}
        style={{ transform: "rotate(-90deg)", display: "block" }}
        aria-hidden="true"
      >
        <circle {...circle} stroke={color} strokeOpacity={0.16} />
        {first > 0.004 && (
          <circle
            {...circle}
            className="ringProgress"
            stroke={color}
            strokeDasharray={length}
            strokeDashoffset={length * (1 - first)}
          />
        )}
        {second > 0.004 && (
          <circle
            {...circle}
            className="ringProgress"
            stroke={overColor}
            strokeDasharray={length}
            strokeDashoffset={length * (1 - second)}
          />
        )}
      </svg>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
