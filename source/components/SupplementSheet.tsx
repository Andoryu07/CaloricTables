import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useState, type FormEvent } from "react";
import { supplementTemplates, type SupplementTemplate } from "../data/supplementTemplates";
import { database, newId, type Supplement } from "../database/database";
import { numberToInput, parseNumber } from "../logic/format";
import { nutrientByKey, nutrientDefinitions, type NutrientKey, type Nutrients } from "../logic/nutrients";
import { updateReminders } from "../native/reminders";
import { texts } from "../translations/cs";
import { BottomSheet } from "./BottomSheet";
import { NumberField } from "./NumberField";
import { TimeField } from "./TimeField";

const icons = ["💊", "☀️", "🍊", "🧲", "🐟", "🛡️", "🩸", "🦴", "💪", "✨", "🦠", "⚡", "🔴", "🌿"];
const maximumTimes = 6;

interface SupplementSheetProps {
  original: Supplement | null;
  onClose: () => void;
  onDelete: () => void;
}

export function SupplementSheet({ original, onClose, onDelete }: SupplementSheetProps) {
  const [name, setName] = useState(original?.name ?? "");
  const [icon, setIcon] = useState(original?.icon ?? icons[0]);
  const [dose, setDose] = useState(original?.dose ?? "");
  const [times, setTimes] = useState(original?.times ?? ["08:00"]);
  const [isActive, setIsActive] = useState(original?.isActive ?? true);
  const [values, setValues] = useState<[NutrientKey, string][]>(() => inputsOf(original?.nutrients ?? {}));
  const isValid =
    name.trim() !== "" &&
    times.length > 0 &&
    values.every(([, value]) => value === "" || parseNumber(value) !== null);

  function applyTemplate(template: SupplementTemplate) {
    setName(template.name);
    setIcon(template.icon);
    setDose(template.dose);
    setValues(inputsOf(template.nutrients));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!isValid) {
      return;
    }
    const nutrients: Nutrients = {};
    for (const [key, text] of values) {
      const value = parseNumber(text);
      if (value) {
        nutrients[key] = value;
      }
    }
    await database.supplements.put({
      id: original?.id ?? newId(),
      name: name.trim(),
      icon,
      dose: dose.trim(),
      times: [...new Set(times)].sort(),
      nutrients,
      isActive,
      createdAt: original?.createdAt ?? Date.now(),
    });
    void updateReminders();
    onClose();
  }

  const remainingNutrients = nutrientDefinitions.filter(
    (definition) => definition.key !== "water" && !values.some(([key]) => key === definition.key),
  );

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={original ? texts.supplements.editTitle : texts.supplements.newTitle}
      actions={
        <Stack direction="row" spacing={1}>
          {original && (
            <Button color="error" size="large" onClick={onDelete}>
              {texts.common.delete}
            </Button>
          )}
          <Button
            type="submit"
            form="supplementForm"
            variant="contained"
            size="large"
            disabled={!isValid}
            sx={{ flex: 1 }}
          >
            {texts.common.save}
          </Button>
        </Stack>
      }
    >
      {!original && (
        <>
          <p className="listSectionTitle">{texts.supplements.templates}</p>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            {supplementTemplates.map((template) => (
              <Chip
                key={template.name}
                label={`${template.icon} ${template.name}`}
                color={name === template.name ? "primary" : "default"}
                onClick={() => applyTemplate(template)}
              />
            ))}
          </Stack>
        </>
      )}
      <form id="supplementForm" onSubmit={(event) => void save(event)}>
        <TextField
          label={texts.supplements.name}
          value={name}
          onChange={(event) => setName(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 60 } }}
          required
        />
        <div className="horizontalChips" style={{ margin: 0, padding: "2px 0" }}>
          {icons.map((option) => (
            <Chip
              key={option}
              label={option}
              color={icon === option ? "primary" : "default"}
              onClick={() => setIcon(option)}
              aria-pressed={icon === option}
            />
          ))}
        </div>
        <TextField
          label={texts.supplements.dose}
          value={dose}
          onChange={(event) => setDose(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 60 } }}
        />
        <p className="listSectionTitle">{texts.supplements.times}</p>
        {times.map((time, index) => (
          <Stack key={index} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <TimeField
              label={texts.reminders.time}
              value={time}
              onChange={(value) => setTimes(times.map((old, position) => (position === index ? value : old)))}
            />
            {times.length > 1 && (
              <IconButton
                aria-label={texts.supplements.removeTime(time)}
                onClick={() => setTimes(times.filter((_, position) => position !== index))}
              >
                <CloseRoundedIcon />
              </IconButton>
            )}
          </Stack>
        ))}
        {times.length < maximumTimes && (
          <Button startIcon={<AddRoundedIcon />} onClick={() => setTimes([...times, "20:00"])}>
            {texts.supplements.addTime}
          </Button>
        )}
        <p className="listSectionTitle">{texts.supplements.nutrients}</p>
        <Typography variant="body2" color="text.secondary">
          {texts.supplements.nutrientsHint}
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 1 }}>
          {values.map(([key, value]) => (
            <NumberField
              key={key}
              label={nutrientByKey[key].name}
              unit={nutrientByKey[key].unit}
              value={value}
              onChange={(text) => setValues(values.map((item) => (item[0] === key ? [key, text] : item)))}
              margin="dense"
            />
          ))}
        </Box>
        <Autocomplete
          key={values.length}
          options={remainingNutrients}
          getOptionLabel={(option) => option.name}
          value={null}
          onChange={(_, option) => option && setValues([...values, [option.key, ""]])}
          renderInput={(parameters) => (
            <TextField {...parameters} label={texts.supplements.addNutrient} margin="dense" />
          )}
        />
        <FormControlLabel
          control={<Switch checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />}
          label={texts.supplements.active}
          sx={{ mt: 1 }}
        />
      </form>
      <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
        {texts.supplements.disclaimer}
      </Alert>
    </BottomSheet>
  );
}

function inputsOf(nutrients: Nutrients): [NutrientKey, string][] {
  return (Object.entries(nutrients) as [NutrientKey, number][]).map(([key, value]) => [
    key,
    numberToInput(value),
  ]);
}
