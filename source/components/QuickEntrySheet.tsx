import { Box, Button, TextField, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { parseNumber } from "../logic/format";
import { nutrientByKey, type NutrientKey, type Nutrients } from "../logic/nutrients";
import { texts } from "../translations/cs";
import { BottomSheet } from "./BottomSheet";
import { NumberField } from "./NumberField";

const optionalKeys: NutrientKey[] = ["proteins", "carbohydrates", "fat", "sugars", "fiber", "salt"];

interface QuickEntrySheetProps {
  onSave: (name: string, nutrients: Nutrients) => void;
  onClose: () => void;
}

export function QuickEntrySheet({ onSave, onClose }: QuickEntrySheetProps) {
  const [name, setName] = useState("");
  const [values, setValues] = useState<Partial<Record<NutrientKey, string>>>({});
  const energy = parseNumber(values.energy ?? "");
  const isValid =
    energy !== null &&
    energy > 0 &&
    energy <= 10_000 &&
    optionalKeys.every((key) => !values[key] || parseNumber(values[key]) !== null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isValid) {
      return;
    }
    const nutrients: Nutrients = {};
    for (const key of ["energy" as const, ...optionalKeys]) {
      const value = parseNumber(values[key] ?? "");
      if (value !== null) {
        nutrients[key] = value;
      }
    }
    onSave(name.trim() || texts.quick.defaultName, nutrients);
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={texts.quick.title}
      actions={
        <Button
          type="submit"
          form="quickEntryForm"
          variant="contained"
          size="large"
          fullWidth
          disabled={!isValid}
        >
          {texts.food.addToDiary}
        </Button>
      }
    >
      <Typography color="text.secondary">{texts.quick.hint}</Typography>
      <form id="quickEntryForm" onSubmit={submit}>
        <TextField
          label={texts.quick.name}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={texts.quick.defaultName}
          slotProps={{ htmlInput: { maxLength: 80 } }}
        />
        <NumberField
          label={texts.quick.energy}
          value={values.energy ?? ""}
          onChange={(energy) => setValues({ ...values, energy })}
          required
        />
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 1 }}>
          {optionalKeys.map((key) => (
            <NumberField
              key={key}
              label={nutrientByKey[key].name.replace("z toho ", "")}
              unit="g"
              value={values[key] ?? ""}
              onChange={(value) => setValues({ ...values, [key]: value })}
              margin="dense"
            />
          ))}
        </Box>
      </form>
    </BottomSheet>
  );
}
