import { Avatar } from "@mui/material";

export function FoodAvatar({ icon, size = 40 }: { icon: string; size?: number }) {
  return (
    <Avatar
      alt=""
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.5,
        bgcolor: "action.hover",
        color: "text.primary",
      }}
    >
      {icon}
    </Avatar>
  );
}
