import { TextField } from "@mui/material";

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  return (
    <TextField
      type="time"
      label={label}
      value={value}
      margin="dense"
      onChange={(event) => /^\d{2}:\d{2}$/.test(event.target.value) && onChange(event.target.value)}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );
}
