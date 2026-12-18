import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import SoupKitchenRoundedIcon from "@mui/icons-material/SoupKitchenRounded";
import {
  Box,
  Button,
  Card,
  CardContent,
  Fab,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ActivityCard } from "../components/ActivityCard";
import { FoodAmountSheet } from "../components/FoodAmountSheet";
import { FoodAvatar } from "../components/FoodAvatar";
import { useMessage } from "../components/MessageContext";
import { Meter } from "../components/Meter";
import { PageLoading } from "../components/PageLoading";
import { ProgressRing } from "../components/ProgressRing";
import { SectionHeader } from "../components/SectionHeader";
import { SupplementChecklist, usePlannedDoses } from "../components/SupplementChecklist";
import { SwipeableRow } from "../components/SwipeableRow";
import { WaterCard } from "../components/WaterCard";
import { mealEmoji, mealForHour, mealNames } from "../data/categories";
import { database, meals, type DiaryEntry, type Meal, type Portion } from "../database/database";
import { useDay, useToday, type Day } from "../database/hooks";
import { copyMeal, findFood, yesterdayOf } from "../database/operations";
import { addDays, dayTitle, isDateText, type DateText } from "../logic/dates";
import { entryNutrients } from "../logic/diary";
import { formatNumber, formatNutrient } from "../logic/format";
import { sumNutrients } from "../logic/nutrients";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";

export function TodayPage() {
  const navigate = useNavigate();
  const currentDay = useToday();
  const [parameters, setParameters] = useSearchParams();
  const requested = parameters.get("date");
  const date = isDateText(requested) ? requested : currentDay;
  const day = useDay(date);
  const doses = usePlannedDoses(date);

  function showDay(next: DateText) {
    setParameters(next === currentDay ? {} : { date: next }, { replace: true });
  }

  const addPath = (meal: Meal) => `/add?date=${date}&meal=${meal}`;

  return (
    <>
      <DaySwitcher date={date} onChange={showDay} />
      {!day ? (
        <PageLoading />
      ) : (
        <>
          <EnergyCard day={day} onShowNutrients={() => navigate(`/nutrients?date=${date}`)} />
          <WaterCard date={date} day={day} />
          {doses && doses.length > 0 && (
            <>
              <SectionHeader
                title={`${texts.navigation.supplements} · ${texts.supplements.doneOf(
                  doses.filter((dose) => dose.isDone).length,
                  doses.length,
                )}`}
                onShowAll={() => navigate("/supplements")}
              />
              <Card>
                <SupplementChecklist date={date} doses={doses} />
              </Card>
            </>
          )}
          <Box sx={{ mt: 3 }}>
            {meals
              .filter(
                (meal) =>
                  day.settings.preferences.visibleMeals.includes(meal) ||
                  day.entries.some((entry) => entry.meal === meal),
              )
              .map((meal) => (
                <MealCard
                  key={meal}
                  meal={meal}
                  date={date}
                  entries={day.entries.filter((entry) => entry.meal === meal)}
                  onAdd={() => navigate(addPath(meal))}
                />
              ))}
          </Box>
          <ActivityCard date={date} day={day} />
        </>
      )}
      <Fab
        color="primary"
        aria-label={texts.today.addFood}
        onClick={() => navigate(addPath(mealForHour(new Date().getHours())))}
        sx={{
          position: "fixed",
          right: { xs: 16, md: 32 },
          bottom: { xs: "calc(var(--bottom-navigation-height) + var(--safe-area-bottom) + 16px)", md: 32 },
        }}
      >
        <AddRoundedIcon />
      </Fab>
    </>
  );
}

function DaySwitcher({ date, onChange }: { date: DateText; onChange: (date: DateText) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
      <IconButton aria-label={texts.today.previousDay} onClick={() => onChange(addDays(date, -1))}>
        <ChevronLeftRoundedIcon />
      </IconButton>
      <Box sx={{ position: "relative" }}>
        <Button
          color="inherit"
          onClick={() => inputRef.current?.showPicker()}
          aria-label={`${dayTitle(date)}, ${texts.today.pickDay}`}
        >
          <Typography variant="h6" component="span">
            {dayTitle(date)}
          </Typography>
        </Button>
        <input
          ref={inputRef}
          type="date"
          value={date}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => isDateText(event.target.value) && onChange(event.target.value)}
          style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none", width: "100%" }}
        />
      </Box>
      <IconButton aria-label={texts.today.nextDay} onClick={() => onChange(addDays(date, 1))}>
        <ChevronRightRoundedIcon />
      </IconButton>
    </Stack>
  );
}

const macronutrients = [
  { key: "proteins", color: "var(--color-proteins)", name: "Bílkoviny" },
  { key: "carbohydrates", color: "var(--color-carbohydrates)", name: "Sacharidy" },
  { key: "fat", color: "var(--color-fat)", name: "Tuky" },
] as const;

const smallNutrients = [
  { key: "fiber", name: "Vláknina" },
  { key: "sugars", name: "Cukry" },
  { key: "salt", name: "Sůl" },
] as const;

function EnergyCard({ day, onShowNutrients }: { day: Day; onShowNutrients: () => void }) {
  const { nutrients, energyGoal, burnedEnergy } = day.summary;
  const eaten = Math.round(nutrients.energy ?? 0);
  const remaining = Math.round(energyGoal) - eaten;
  return (
    <Card>
      <CardContent sx={{ "&:last-child": { pb: 1 } }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "space-around" }}>
          <ProgressRing
            share={energyGoal > 0 ? eaten / energyGoal : 0}
            label={`${texts.today.eaten} ${formatNumber(eaten)} z ${formatNumber(energyGoal)} kcal`}
          >
            <Typography sx={{ fontSize: 34, fontWeight: 750, lineHeight: 1.1 }}>
              {formatNumber(Math.abs(remaining))}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {remaining >= 0 ? texts.today.remaining : texts.today.over}
            </Typography>
          </ProgressRing>
          <Stack spacing={1.25}>
            <Figure label={texts.today.eaten} value={formatNutrient("energy", eaten)} />
            <Figure label={texts.today.burned} value={formatNutrient("energy", burnedEnergy)} />
            <Figure label={texts.today.goal} value={formatNutrient("energy", day.goals.energy)} />
          </Stack>
        </Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 2, mt: 2.5 }}>
          {macronutrients.map(({ key, color, name }) => (
            <Box key={key} sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 650, mb: 0.5 }} noWrap>
                {name}
              </Typography>
              <Meter share={(nutrients[key] ?? 0) / Math.max(day.goals[key], 1)} color={color} label={name} />
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block", mt: 0.5 }}>
                {formatNumber(nutrients[key] ?? 0)} / {formatNumber(day.goals[key])} g
              </Typography>
            </Box>
          ))}
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 2,
            mt: 1.5,
            pt: 1.5,
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          {smallNutrients.map(({ key, name }) => (
            <Box key={key} sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">
                {name}
              </Typography>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {formatNutrient(key, nutrients[key] ?? 0, false)} / {formatNumber(day.goals[key])} g
              </Typography>
            </Box>
          ))}
        </Box>
        <Button fullWidth onClick={onShowNutrients} sx={{ mt: 1 }}>
          {texts.today.allNutrients}
        </Button>
      </CardContent>
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2, display: "block" }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 650, lineHeight: 1.3 }}>{value}</Typography>
    </Box>
  );
}

interface MealCardProps {
  meal: Meal;
  date: DateText;
  entries: DiaryEntry[];
  onAdd: () => void;
}

function MealCard({ meal, date, entries, onAdd }: MealCardProps) {
  const navigate = useNavigate();
  const showMessage = useMessage();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [edited, setEdited] = useState<{ entry: DiaryEntry; portions: Portion[] } | null>(null);
  const total = sumNutrients(entries.map(entryNutrients));

  function remove(entry: DiaryEntry) {
    void database.entries.delete(entry.id);
    showMessage({
      text: texts.today.deleted(entry.name),
      onUndo: () => void database.entries.put(entry),
    });
  }

  async function edit(entry: DiaryEntry) {
    const food = entry.foodId ? await findFood(entry.foodId) : undefined;
    setEdited({ entry, portions: food?.portions ?? [] });
  }

  async function copyFromYesterday() {
    setMenuAnchor(null);
    const count = await copyMeal(yesterdayOf(date), date, meal);
    showMessage(count > 0 ? texts.today.copied(count) : texts.today.nothingYesterday);
  }

  async function saveAsRecipe() {
    setMenuAnchor(null);
    const ingredients = entries
      .filter((entry) => entry.unit !== "serving")
      .map((entry) => ({
        amount: entry.amount,
        food: {
          id: entry.foodId ?? entry.id,
          name: entry.name,
          ...(entry.brand ? { brand: entry.brand } : {}),
          category: entry.category,
          icon: entry.icon,
          unit: entry.unit as "g" | "ml",
          portions: [],
          nutrients: entry.nutrients,
          source: "custom" as const,
        },
      }));
    navigate("/recipes/new", { state: { ingredients } });
  }

  return (
    <Card sx={{ mb: 1.5 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", pl: 2, pr: 0.5, py: 1 }}>
        <Typography sx={{ fontSize: 24 }} aria-hidden="true">
          {mealEmoji[meal]}
        </Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h3" sx={{ fontWeight: 650 }} noWrap>
            {mealNames[meal]}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {entries.length === 0
              ? texts.today.emptyMeal
              : `${formatNutrient("energy", total.energy ?? 0)} · B ${formatNumber(total.proteins ?? 0)} · S ${formatNumber(
                  total.carbohydrates ?? 0,
                )} · T ${formatNumber(total.fat ?? 0)}`}
          </Typography>
        </Box>
        <Stack direction="row">
          <IconButton
            aria-label={texts.today.mealMenu(mealNames[meal])}
            onClick={(event) => setMenuAnchor(event.currentTarget)}
          >
            <MoreVertRoundedIcon />
          </IconButton>
          <IconButton color="primary" aria-label={texts.today.addTo(mealNames[meal])} onClick={onAdd}>
            <AddRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>
      <Menu anchorEl={menuAnchor} open={menuAnchor !== null} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={() => void copyFromYesterday()}>
          <ListItemIcon>
            <ContentCopyRoundedIcon fontSize="small" />
          </ListItemIcon>
          {texts.today.copyYesterday}
        </MenuItem>
        <MenuItem
          disabled={entries.every((entry) => entry.unit === "serving")}
          onClick={() => void saveAsRecipe()}
        >
          <ListItemIcon>
            <SoupKitchenRoundedIcon fontSize="small" />
          </ListItemIcon>
          {texts.today.saveAsRecipe}
        </MenuItem>
      </Menu>
      {entries.length > 0 && (
        <List disablePadding sx={{ borderTop: 1, borderColor: "divider" }}>
          {entries.map((entry, index) => (
            <SwipeableRow key={entry.id} onDelete={() => remove(entry)}>
              <ListItemButton divider={index < entries.length - 1} onClick={() => void edit(entry)}>
                <ListItemAvatar>
                  <FoodAvatar icon={entry.icon} />
                </ListItemAvatar>
                <ListItemText
                  primary={entry.name}
                  secondary={[
                    entry.brand,
                    entry.unit === "serving"
                      ? entry.amount === 1
                        ? null
                        : `${formatNumber(entry.amount, 2)}×`
                      : `${formatNumber(entry.amount, 1)} ${entry.unit}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                />
                <Typography sx={{ fontWeight: 650, pl: 1, flexShrink: 0 }}>
                  {formatNutrient("energy", entryNutrients(entry).energy ?? 0)}
                </Typography>
              </ListItemButton>
            </SwipeableRow>
          ))}
        </List>
      )}
      {edited && (
        <FoodAmountSheet
          subject={{ ...edited.entry, portions: edited.portions }}
          initialAmount={edited.entry.amount}
          meal={edited.entry.meal}
          confirmLabel={texts.common.save}
          onClose={() => setEdited(null)}
          onDelete={() => {
            remove(edited.entry);
            setEdited(null);
          }}
          onConfirm={(amount, newMeal) => {
            vibrate();
            void database.entries.update(edited.entry.id, { amount, meal: newMeal });
            setEdited(null);
          }}
        />
      )}
    </Card>
  );
}
