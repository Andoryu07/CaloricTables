import {
  Alert,
  Box,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import {
  activityLevels,
  ageOf,
  aims,
  bodyMassIndex,
  canPlanWeightLoss,
  type ActivityLevel,
  type Aim,
  type Sex,
} from "../logic/goals";
import { formatNumber } from "../logic/format";
import { texts } from "../translations/cs";
import { paces, profileOf, type BodyValues } from "./bodyValues";
import { NumberField } from "./NumberField";

interface SectionProps {
  values: BodyValues;
  onChange: (changes: Partial<BodyValues>) => void;
}

export function BodyFields({ values, onChange }: SectionProps) {
  const profile = profileOf(values);
  const isFilled = values.birthYear.length === 4 && values.height !== "" && values.weight !== "";
  return (
    <>
      <TextField
        label={texts.profile.name}
        value={values.name}
        onChange={(event) => onChange({ name: event.target.value })}
        helperText={texts.common.optional}
        slotProps={{ htmlInput: { maxLength: 40, autoComplete: "given-name" } }}
      />
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={values.sex}
        onChange={(_, sex: Sex | null) => sex && onChange({ sex })}
        aria-label={texts.profile.sex}
        color="primary"
        sx={{ mt: 1 }}
      >
        <ToggleButton value="female">{texts.profile.female}</ToggleButton>
        <ToggleButton value="male">{texts.profile.male}</ToggleButton>
      </ToggleButtonGroup>
      <NumberField
        label={texts.profile.birthYear}
        value={values.birthYear}
        onChange={(birthYear) => onChange({ birthYear: birthYear.slice(0, 4) })}
        isInteger
        required
      />
      <Stack direction="row" spacing={1}>
        <NumberField
          label={texts.profile.height}
          value={values.height}
          onChange={(height) => onChange({ height })}
          required
        />
        <NumberField
          label={texts.profile.weight}
          value={values.weight}
          onChange={(weight) => onChange({ weight })}
          required
        />
      </Stack>
      {isFilled && !profile && <Alert severity="warning">{texts.profile.invalidBody}</Alert>}
      {profile && ageOf(profile) >= 18 && (
        <Typography variant="body2" color="textSecondary">
          {texts.profile.bodyMassIndex(formatNumber(bodyMassIndex(profile.weightKg, profile.heightCm), 1))}
        </Typography>
      )}
    </>
  );
}

export function ActivityFields({ values, onChange }: SectionProps) {
  const chosen = activityLevels.find((level) => level.key === values.activity);
  return (
    <TextField
      select
      label={texts.profile.activity}
      value={values.activity}
      onChange={(event) => onChange({ activity: event.target.value as ActivityLevel })}
      helperText={chosen?.description}
      slotProps={{ select: { renderValue: () => chosen?.title } }}
    >
      {activityLevels.map((level) => (
        <MenuItem key={level.key} value={level.key}>
          <Box>
            {level.title}
            <Typography
              variant="caption"
              color="textSecondary"
              sx={{ display: "block", whiteSpace: "normal" }}
            >
              {level.description}
            </Typography>
          </Box>
        </MenuItem>
      ))}
    </TextField>
  );
}

export function AimFields({ values, onChange }: SectionProps) {
  const profile = profileOf(values);
  const isLossBlocked = values.aim === "lose" && profile !== null && !canPlanWeightLoss(profile);
  return (
    <>
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={values.aim}
        onChange={(_, aim: Aim | null) => aim && onChange({ aim })}
        aria-label={texts.profile.aim}
        color="primary"
        sx={{ mt: 2 }}
      >
        {aims.map((aim) => (
          <ToggleButton
            key={aim.key}
            value={aim.key}
            sx={{ flexDirection: "column", lineHeight: 1.3, textTransform: "none" }}
          >
            <span aria-hidden="true">{aim.icon}</span>
            {aim.title}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {isLossBlocked && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {texts.profile.noLoss}
        </Alert>
      )}
      {values.aim !== "maintain" && !isLossBlocked && (
        <Stack direction="row" spacing={1}>
          <TextField
            select
            label={texts.profile.pace}
            value={paces[values.aim].includes(values.weeklyChange) ? values.weeklyChange : 0.5}
            onChange={(event) => onChange({ weeklyChange: Number(event.target.value) })}
          >
            {paces[values.aim].map((pace) => (
              <MenuItem key={pace} value={pace}>
                {texts.profile.paceValue(formatNumber(pace, 2))}
              </MenuItem>
            ))}
          </TextField>
          <NumberField
            label={texts.profile.targetWeight}
            value={values.targetWeight}
            onChange={(targetWeight) => onChange({ targetWeight })}
          />
        </Stack>
      )}
    </>
  );
}
