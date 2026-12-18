import { InputAdornment, TextField, type TextFieldProps } from "@mui/material";
import { parseNumber } from "../logic/format";
import { texts } from "../translations/cs";

type NumberFieldProps = Omit<TextFieldProps, "onChange" | "value" | "type"> & {
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  isInteger?: boolean;
};

/** Text input for numbers with a Czech decimal comma. */
export function NumberField({
  value,
  onChange,
  unit,
  isInteger,
  error,
  helperText,
  ...rest
}: NumberFieldProps) {
  const isInvalid = value.trim() !== "" && parseNumber(value) === null;
  return (
    <TextField
      {...rest}
      value={value}
      onChange={(event) =>
        onChange(event.target.value.replace(isInteger ? /\D/g : /[^\d.,]/g, "").slice(0, 8))
      }
      error={error || isInvalid}
      helperText={isInvalid ? texts.foodEditor.invalid : helperText}
      slotProps={{
        htmlInput: { inputMode: isInteger ? "numeric" : "decimal", autoComplete: "off" },
        input: unit ? { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> } : undefined,
      }}
    />
  );
}
