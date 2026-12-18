import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import PaletteRoundedIcon from "@mui/icons-material/PaletteRounded";
import RestaurantMenuRoundedIcon from "@mui/icons-material/RestaurantMenuRounded";
import StorageRoundedIcon from "@mui/icons-material/StorageRounded";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Link,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ActivityFields, AimFields, BodyFields } from "../components/BodyForm";
import { bodyValuesOf, profileOf } from "../components/bodyValues";
import { ConfirmationDialog } from "../components/ConfirmationDialog";
import { useMessage } from "../components/MessageContext";
import { NumberField } from "../components/NumberField";
import { PageLoading } from "../components/PageLoading";
import { SectionHeader } from "../components/SectionHeader";
import { TimeField } from "../components/TimeField";
import { mealNames } from "../data/categories";
import { deleteAllData, exportBackup, parseBackup, restoreBackup } from "../database/backup";
import { meals, type Reminders, type Settings } from "../database/database";
import { useDay, useSettings, useToday } from "../database/hooks";
import { saveGoals, savePreferences, saveSettings } from "../database/operations";
import { formatNumber, formatNutrient, numberToInput, parseNumber } from "../logic/format";
import { suggestGoals, type Goals } from "../logic/goals";
import { isNewerVersion } from "../logic/version";
import { isNative, vibrate } from "../native/device";
import { askForNotifications, updateReminders } from "../native/reminders";
import { texts } from "../translations/cs";

export function ProfilePage() {
  const navigate = useNavigate();
  const settings = useSettings();
  const day = useDay(useToday());
  const name = settings?.profile?.name;
  const items = [
    {
      path: "body",
      icon: <FlagRoundedIcon />,
      label: texts.profile.body,
      description: texts.profile.bodyDescription,
    },
    {
      path: "reminders",
      icon: <NotificationsRoundedIcon />,
      label: texts.profile.reminders,
      description: texts.profile.remindersDescription,
    },
    {
      path: "diary",
      icon: <RestaurantMenuRoundedIcon />,
      label: texts.profile.diary,
      description: texts.profile.diaryDescription,
    },
    {
      path: "appearance",
      icon: <PaletteRoundedIcon />,
      label: texts.profile.appearance,
      description: texts.profile.appearanceDescription,
    },
    {
      path: "data",
      icon: <StorageRoundedIcon />,
      label: texts.profile.data,
      description: texts.profile.dataDescription,
    },
    {
      path: "about",
      icon: <InfoRoundedIcon />,
      label: texts.profile.about,
      description: texts.about.version(__APPLICATION_VERSION__),
    },
  ];
  return (
    <>
      <Card>
        <CardContent sx={{ display: "flex", alignItems: "center", gap: 2, "&:last-child": { pb: 2 } }}>
          <Avatar
            sx={{
              width: 56,
              height: 56,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              fontSize: 26,
            }}
          >
            {name ? name.charAt(0).toUpperCase() : "🙂"}
          </Avatar>
          <Box>
            <Typography variant="h6" component="h2">
              {name || texts.applicationName}
            </Typography>
            {day && (
              <Typography variant="body2" color="textSecondary">
                {texts.today.goal}: {formatNutrient("energy", day.goals.energy)}
              </Typography>
            )}
          </Box>
        </CardContent>
      </Card>
      <Card sx={{ mt: 2 }}>
        <List disablePadding>
          {items.map((item, index) => (
            <ListItemButton
              key={item.path}
              divider={index < items.length - 1}
              onClick={() => navigate(`/profile/${item.path}`)}
            >
              <ListItemIcon sx={{ minWidth: 44 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} secondary={item.description} />
              <ChevronRightRoundedIcon color="action" />
            </ListItemButton>
          ))}
        </List>
      </Card>
    </>
  );
}

export function BodySettingsPage() {
  const settings = useSettings();
  const date = useToday();
  const day = useDay(date);
  if (!settings || !day) {
    return <PageLoading />;
  }
  return <BodySettings settings={settings} goals={day.goals} date={date} />;
}

const goalFields: { key: keyof Goals; label: string; unit: string; maximum: number }[] = [
  { key: "energy", label: "Energie", unit: "kcal", maximum: 10_000 },
  { key: "water", label: "Voda", unit: "ml", maximum: 10_000 },
  { key: "proteins", label: "Bílkoviny", unit: "g", maximum: 1000 },
  { key: "carbohydrates", label: "Sacharidy", unit: "g", maximum: 2000 },
  { key: "fat", label: "Tuky", unit: "g", maximum: 1000 },
  { key: "fiber", label: "Vláknina", unit: "g", maximum: 200 },
  { key: "sugars", label: "Cukry nejvýš", unit: "g", maximum: 1000 },
  { key: "saturatedFat", label: "Nasycené nejvýš", unit: "g", maximum: 500 },
  { key: "salt", label: "Sůl nejvýš", unit: "g", maximum: 50 },
];

function goalInputs(goals: Goals): Record<keyof Goals, string> {
  return Object.fromEntries(goalFields.map(({ key }) => [key, numberToInput(goals[key])])) as Record<
    keyof Goals,
    string
  >;
}

function BodySettings({ settings, goals, date }: { settings: Settings; goals: Goals; date: string }) {
  const showMessage = useMessage();
  const [values, setValues] = useState(() =>
    bodyValuesOf(settings.profile && settings.profile.weightKg > 0 ? settings.profile : null),
  );
  const [goalTexts, setGoalTexts] = useState(() => goalInputs(goals));
  const profile = profileOf(values);
  const suggestion = profile ? suggestGoals(profile) : null;
  const change = (changes: Partial<typeof values>) => setValues((current) => ({ ...current, ...changes }));
  const typedGoals = Object.fromEntries(
    goalFields.map(({ key }) => [key, parseNumber(goalTexts[key]) ?? 0]),
  ) as unknown as Goals;
  const isGoalValid = (key: keyof Goals, maximum: number) =>
    typedGoals[key] > 0 && typedGoals[key] <= maximum;
  const areGoalsValid = goalFields.every(({ key, maximum }) => isGoalValid(key, maximum));

  async function save() {
    vibrate("medium");
    await saveGoals(typedGoals, date);
    if (profile) {
      await saveSettings({ profile });
    }
    showMessage(texts.profile.goalsSaved);
  }

  return (
    <>
      <BodyFields values={values} onChange={change} />
      <ActivityFields values={values} onChange={change} />
      <AimFields values={values} onChange={change} />
      {suggestion && (
        <Card sx={{ mt: 3, borderColor: "primary.main", borderWidth: 2 }}>
          <CardContent>
            <Typography variant="body2" color="textSecondary">
              {texts.profile.suggestion}
            </Typography>
            <Typography variant="h5" component="p">
              {formatNutrient("energy", suggestion.goals.energy)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              {suggestion.isLimitedByMinimum ? `${texts.profile.minimum} ` : ""}
              {texts.profile.maintenance(formatNumber(suggestion.maintenance))}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {texts.profile.estimate}
            </Typography>
            <Button
              variant="outlined"
              fullWidth
              sx={{ mt: 1.5 }}
              onClick={() => setGoalTexts(goalInputs(suggestion.goals))}
            >
              {texts.profile.useSuggestion}
            </Button>
          </CardContent>
        </Card>
      )}
      <SectionHeader title={texts.profile.goals} />
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 1 }}>
        {goalFields.map(({ key, label, unit, maximum }) => (
          <NumberField
            key={key}
            label={label}
            unit={unit}
            value={goalTexts[key]}
            onChange={(text) => setGoalTexts((current) => ({ ...current, [key]: text }))}
            error={!isGoalValid(key, maximum)}
            margin="dense"
          />
        ))}
      </Box>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
        {texts.profile.macroEnergy(
          formatNumber(typedGoals.proteins * 4 + typedGoals.carbohydrates * 4 + typedGoals.fat * 9),
        )}
      </Typography>
      <Button
        variant="contained"
        size="large"
        fullWidth
        disabled={!areGoalsValid}
        onClick={() => void save()}
        sx={{ mt: 2 }}
      >
        {texts.common.save}
      </Button>
    </>
  );
}

interface SwitchRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
  divider?: boolean;
}

function SwitchRow({ label, description, checked, onChange, children, divider }: SwitchRowProps) {
  return (
    <ListItem divider={divider} sx={{ flexDirection: "column", alignItems: "stretch" }}>
      <Stack direction="row" sx={{ alignItems: "center" }}>
        <ListItemText primary={label} secondary={description} />
        <Switch
          edge="end"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          slotProps={{ input: { "aria-label": label } }}
        />
      </Stack>
      {checked && children}
    </ListItem>
  );
}

export function RemindersPage() {
  const settings = useSettings();
  const [isDenied, setIsDenied] = useState(false);
  if (!settings) {
    return <PageLoading />;
  }
  const { reminders } = settings;

  async function change(changes: Partial<Reminders>) {
    const turnsOn = Object.values(changes).includes(true);
    if (turnsOn && !(await askForNotifications())) {
      setIsDenied(true);
      return;
    }
    setIsDenied(false);
    await saveSettings({ reminders: { ...reminders, ...changes } });
    void updateReminders();
  }

  return (
    <>
      {!isNative && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {texts.reminders.onlyPhone}
        </Alert>
      )}
      {isDenied && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {texts.reminders.denied}
        </Alert>
      )}
      <Card>
        <List disablePadding>
          <SwitchRow
            label={texts.reminders.meals}
            checked={reminders.isMealsEnabled}
            onChange={(isMealsEnabled) => void change({ isMealsEnabled })}
            divider
          >
            <Stack direction="row" spacing={1}>
              <TimeField
                label={texts.reminders.breakfast}
                value={reminders.breakfastTime}
                onChange={(breakfastTime) => void change({ breakfastTime })}
              />
              <TimeField
                label={texts.reminders.lunch}
                value={reminders.lunchTime}
                onChange={(lunchTime) => void change({ lunchTime })}
              />
              <TimeField
                label={texts.reminders.dinner}
                value={reminders.dinnerTime}
                onChange={(dinnerTime) => void change({ dinnerTime })}
              />
            </Stack>
          </SwitchRow>
          <SwitchRow
            label={texts.reminders.water}
            checked={reminders.isWaterEnabled}
            onChange={(isWaterEnabled) => void change({ isWaterEnabled })}
            divider
          >
            <Stack direction="row" spacing={1}>
              <TimeField
                label={texts.reminders.from}
                value={reminders.waterFrom}
                onChange={(waterFrom) => void change({ waterFrom })}
              />
              <TimeField
                label={texts.reminders.to}
                value={reminders.waterTo}
                onChange={(waterTo) => void change({ waterTo })}
              />
            </Stack>
            <TextField
              select
              label={texts.reminders.every}
              value={reminders.waterEveryHours}
              margin="dense"
              onChange={(event) => void change({ waterEveryHours: Number(event.target.value) })}
            >
              {[1, 2, 3, 4].map((hours) => (
                <MenuItem key={hours} value={hours}>
                  {texts.reminders.everyHours(hours)}
                </MenuItem>
              ))}
            </TextField>
          </SwitchRow>
          <SwitchRow
            label={texts.reminders.supplements}
            description={texts.reminders.supplementsHint}
            checked={reminders.isSupplementsEnabled}
            onChange={(isSupplementsEnabled) => void change({ isSupplementsEnabled })}
            divider
          />
          <SwitchRow
            label={texts.reminders.streak}
            description={texts.reminders.streakHint}
            checked={reminders.isStreakEnabled}
            onChange={(isStreakEnabled) => void change({ isStreakEnabled })}
          >
            <TimeField
              label={texts.reminders.time}
              value={reminders.streakTime}
              onChange={(streakTime) => void change({ streakTime })}
            />
          </SwitchRow>
        </List>
      </Card>
    </>
  );
}

export function AppearancePage() {
  const { mode, setMode } = useColorScheme();
  const settings = useSettings();
  if (!settings || !mode) {
    return <PageLoading />;
  }
  return (
    <>
      <ToggleButtonGroup
        exclusive
        fullWidth
        color="primary"
        value={mode}
        onChange={(_, value: "light" | "dark" | "system" | null) => value && setMode(value)}
        aria-label={texts.profile.appearance}
        sx={{ mb: 2 }}
      >
        <ToggleButton value="light">{texts.profile.light}</ToggleButton>
        <ToggleButton value="dark">{texts.profile.dark}</ToggleButton>
        <ToggleButton value="system">{texts.profile.system}</ToggleButton>
      </ToggleButtonGroup>
      <Card>
        <List disablePadding>
          <SwitchRow
            label={texts.profile.vibrations}
            checked={settings.preferences.isVibrationEnabled}
            onChange={(isVibrationEnabled) => void savePreferences({ isVibrationEnabled })}
          />
        </List>
      </Card>
    </>
  );
}

export function DiarySettingsPage() {
  const settings = useSettings();
  if (!settings) {
    return <PageLoading />;
  }
  return <DiarySettings settings={settings} />;
}

function isPortionValid(text: string): boolean {
  const portion = parseNumber(text) ?? 0;
  return portion >= 10 && portion <= 5000;
}

function DiarySettings({ settings }: { settings: Settings }) {
  const { preferences } = settings;
  const [portionTexts, setPortionTexts] = useState(() => preferences.waterPortions.map(String));

  function changePortion(index: number, text: string) {
    const next = portionTexts.map((old, position) => (position === index ? text : old));
    setPortionTexts(next);
    if (next.every(isPortionValid)) {
      void savePreferences({ waterPortions: next.map(Number) });
    }
  }

  return (
    <>
      <Card>
        <List disablePadding>
          <SwitchRow
            label={texts.profile.countActivity}
            description={texts.profile.countActivityHint}
            checked={preferences.countActivity}
            onChange={(countActivity) => void savePreferences({ countActivity })}
            divider
          />
          <SwitchRow
            label={texts.profile.countDrinks}
            description={texts.profile.countDrinksHint}
            checked={preferences.countDrinks}
            onChange={(countDrinks) => void savePreferences({ countDrinks })}
          />
        </List>
      </Card>
      <SectionHeader title={texts.profile.waterPortions} />
      <Stack direction="row" spacing={1}>
        {portionTexts.map((text, index) => (
          <NumberField
            key={index}
            value={text}
            onChange={(value) => changePortion(index, value)}
            unit="ml"
            isInteger
            margin="none"
            error={!isPortionValid(text)}
          />
        ))}
      </Stack>
      <SectionHeader title={texts.profile.visibleMeals} />
      <Card>
        <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
          <FormGroup>
            {meals.map((meal) => {
              const isVisible = preferences.visibleMeals.includes(meal);
              const changed = meals.filter((candidate) =>
                candidate === meal ? !isVisible : preferences.visibleMeals.includes(candidate),
              );
              return (
                <FormControlLabel
                  key={meal}
                  label={mealNames[meal]}
                  control={
                    <Checkbox
                      checked={isVisible}
                      disabled={changed.length === 0}
                      onChange={() => void savePreferences({ visibleMeals: changed })}
                    />
                  }
                />
              );
            })}
          </FormGroup>
        </CardContent>
      </Card>
    </>
  );
}

export function DataPage() {
  const showMessage = useMessage();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<ReturnType<typeof parseBackup> | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const failed = () => showMessage({ text: texts.common.somethingFailed, isError: true });

  async function readFile(file: File | undefined) {
    if (!file) {
      return;
    }
    try {
      setBackup(parseBackup(await file.text()));
      setIsRestoring(true);
    } catch {
      showMessage({ text: texts.data.invalid, isError: true });
    }
  }

  async function restore() {
    if (!backup) {
      return;
    }
    try {
      await restoreBackup(backup);
      void updateReminders();
      showMessage(texts.data.restored);
    } catch {
      failed();
    }
  }

  async function deleteAll() {
    try {
      await deleteAllData();
      void updateReminders();
      navigate("/", { replace: true });
    } catch {
      failed();
    }
  }

  return (
    <>
      <Card>
        <List disablePadding>
          <ListItemButton divider onClick={() => void exportBackup().catch(failed)}>
            <ListItemText primary={texts.data.export} secondary={texts.data.exportHint} />
          </ListItemButton>
          <ListItemButton divider onClick={() => fileInput.current?.click()}>
            <ListItemText primary={texts.data.import} secondary={texts.data.importHint} />
          </ListItemButton>
          <ListItemButton onClick={() => setIsDeleting(true)}>
            <ListItemText
              primary={texts.data.delete}
              secondary={texts.data.deleteHint}
              slotProps={{ primary: { color: "error" } }}
            />
          </ListItemButton>
        </List>
      </Card>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json,application/octet-stream,text/plain"
        hidden
        onChange={(event) => {
          void readFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
        {texts.data.privacy}
      </Typography>
      <ConfirmationDialog
        open={isRestoring}
        title={texts.data.importTitle}
        text={backup ? texts.data.importText(new Date(backup.createdAt).toLocaleDateString("cs-CZ")) : ""}
        confirmLabel={texts.data.restore}
        onClose={() => setIsRestoring(false)}
        onConfirm={() => void restore()}
      />
      <ConfirmationDialog
        open={isDeleting}
        title={texts.data.deleteTitle}
        text={texts.data.deleteText}
        onClose={() => setIsDeleting(false)}
        onConfirm={() => void deleteAll()}
      />
    </>
  );
}

const releasesPage = "https://github.com/Andoryu07/CaloricTables/releases/latest";
const latestReleaseUrl = "https://api.github.com/repos/Andoryu07/CaloricTables/releases/latest";

export function AboutPage() {
  const [check, setCheck] = useState<"idle" | "checking" | "upToDate" | "failed" | { version: string }>(
    "idle",
  );

  async function checkVersion() {
    setCheck("checking");
    try {
      const response = await fetch(latestReleaseUrl, { signal: AbortSignal.timeout(10_000) });
      if (response.status === 404) {
        setCheck("upToDate");
        return;
      }
      if (!response.ok) {
        throw new Error(`GitHub answered ${response.status}`);
      }
      const { tag_name: tag } = (await response.json()) as { tag_name: string };
      setCheck(
        isNewerVersion(tag, __APPLICATION_VERSION__) ? { version: tag.replace(/^v/, "") } : "upToDate",
      );
    } catch {
      setCheck("failed");
    }
  }

  return (
    <>
      <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", py: 2 }}>
        <img src="/icon.svg" alt="" width={88} height={88} />
        <Typography variant="h5" component="h2">
          {texts.applicationName}
        </Typography>
        <Typography color="textSecondary">{texts.about.version(__APPLICATION_VERSION__)}</Typography>
        {typeof check === "object" ? (
          <Alert
            severity="success"
            action={
              <Button color="inherit" href={releasesPage} target="_blank" rel="noopener">
                {texts.about.download}
              </Button>
            }
          >
            {texts.about.available(check.version)}
          </Alert>
        ) : (
          <Button variant="outlined" disabled={check === "checking"} onClick={() => void checkVersion()}>
            {texts.about.check}
          </Button>
        )}
        {check === "upToDate" && <Typography variant="body2">{texts.about.upToDate}</Typography>}
        {check === "failed" && (
          <Typography variant="body2" color="error">
            {texts.about.failed}
          </Typography>
        )}
      </Stack>
      <SectionHeader title={texts.about.sources} />
      <Card>
        <CardContent>
          <Typography variant="body2">{texts.about.builtIn}</Typography>
          <Typography variant="body2" sx={{ mt: 1.5 }}>
            {texts.about.openFoodFacts}{" "}
            <Link href="https://cz.openfoodfacts.org" target="_blank" rel="noopener">
              openfoodfacts.org
            </Link>
          </Typography>
        </CardContent>
      </Card>
      <Alert severity="info" variant="outlined" sx={{ mt: 2 }}>
        {texts.about.medical}
      </Alert>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
        {texts.data.privacy}
      </Typography>
    </>
  );
}
