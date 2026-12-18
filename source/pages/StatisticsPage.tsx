import AddRoundedIcon from "@mui/icons-material/AddRounded";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState, type FormEvent } from "react";
import { BottomSheet } from "../components/BottomSheet";
import { BarChart, LineChart, SegmentedBar, type ChartPoint } from "../components/charts";
import { FoodAvatar } from "../components/FoodAvatar";
import { Meter } from "../components/Meter";
import { NumberField } from "../components/NumberField";
import { PageLoading } from "../components/PageLoading";
import { SectionHeader } from "../components/SectionHeader";
import { database } from "../database/database";
import { useHistory, useSettings, useToday } from "../database/hooks";
import { saveWeight } from "../database/operations";
import {
  addDays,
  dayDifference,
  dayTitle,
  daysEnding,
  isDateText,
  mondayOf,
  parseDate,
  shortDate,
  weekdayShort,
  type DateText,
} from "../logic/dates";
import { entryNutrients } from "../logic/diary";
import { formatNumber, formatNutrient, formatWater, numberToInput, parseNumber } from "../logic/format";
import type { DayResult } from "../logic/history";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";

const ranges = [
  { days: 7, label: texts.statistics.week },
  { days: 30, label: texts.statistics.month },
  { days: 90, label: texts.statistics.quarter },
];

function average(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** One bar a day; the longest range shows weekly averages. */
function pointsFor(
  dates: DateText[],
  results: Map<DateText, DayResult>,
  valueOf: (day: DayResult) => number | null,
): ChartPoint[] {
  const value = (date: DateText) => {
    const day = results.get(date);
    return day ? valueOf(day) : null;
  };
  if (dates.length <= 30) {
    return dates.map((date) => ({
      key: date,
      label: dates.length <= 7 ? weekdayShort[parseDate(date).getDay()] : shortDate(date),
      title: dayTitle(date),
      value: value(date),
    }));
  }
  const weeks = new Map<DateText, number[]>();
  for (const date of dates) {
    const monday = mondayOf(date);
    const values = weeks.get(monday) ?? [];
    const dayValue = value(date);
    if (dayValue !== null) {
      values.push(dayValue);
    }
    weeks.set(monday, values);
  }
  return [...weeks].map(([monday, values]) => ({
    key: monday,
    label: shortDate(monday),
    title: `${texts.statistics.average} ${shortDate(monday)} – ${shortDate(addDays(monday, 6))}`,
    value: values.length > 0 ? average(values) : null,
  }));
}

export function StatisticsPage() {
  const currentDay = useToday();
  const history = useHistory();
  const [rangeDays, setRangeDays] = useState(7);
  const dates = useMemo(() => daysEnding(currentDay, rangeDays), [currentDay, rangeDays]);
  const first = dates[0];
  const entries = useLiveQuery(
    () => database.entries.where("date").between(first, currentDay, true, true).toArray(),
    [first, currentDay],
  );
  if (!history || !entries) {
    return <PageLoading />;
  }

  const { results } = history;
  const days = dates.map((date) => results.get(date)).filter((day): day is DayResult => day !== undefined);
  const foodDays = days.filter((day) => day.hasFood);
  const goals = results.get(currentDay)?.goals ?? days.at(-1)?.goals;
  const averageOf = (key: "energy" | "proteins" | "carbohydrates" | "fat") =>
    average(foodDays.map((day) => day.nutrients[key] ?? 0));

  const byFood = new Map<string, { name: string; icon: string; energy: number }>();
  for (const entry of entries) {
    const key = entry.foodId ?? entry.name;
    const item = byFood.get(key) ?? { name: entry.name, icon: entry.icon, energy: 0 };
    item.energy += entryNutrients(entry).energy ?? 0;
    byFood.set(key, item);
  }
  const totalEnergy = [...byFood.values()].reduce((sum, item) => sum + item.energy, 0);
  const topFoods = [...byFood.values()].sort((a, b) => b.energy - a.energy).slice(0, 5);

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        {ranges.map((range) => (
          <Chip
            key={range.days}
            label={range.label}
            color={range.days === rangeDays ? "primary" : "default"}
            aria-pressed={range.days === rangeDays}
            onClick={() => setRangeDays(range.days)}
          />
        ))}
      </Stack>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
        <Tile label={texts.statistics.average} value={formatNutrient("energy", averageOf("energy"))} />
        <Tile label={texts.statistics.loggedDays} value={`${foodDays.length} / ${rangeDays}`} />
        <Tile
          label={texts.statistics.inGoal}
          value={String(foodDays.filter((day) => day.isEnergyGoalMet).length)}
        />
      </Box>

      <SectionHeader title={texts.statistics.energy} />
      <Card>
        <CardContent sx={{ "&:last-child": { pb: 1 } }}>
          {foodDays.length === 0 || !goals ? (
            <Typography color="text.secondary">{texts.statistics.noData}</Typography>
          ) : (
            <BarChart
              key={rangeDays}
              name={`${texts.statistics.energy} (kcal)`}
              points={pointsFor(dates, results, (day) => (day.hasFood ? (day.nutrients.energy ?? 0) : null))}
              color="var(--color-energy)"
              goal={goals.energy}
              goalLabel={texts.statistics.goalLine(formatNutrient("energy", goals.energy))}
              format={(value) => formatNutrient("energy", value)}
            />
          )}
        </CardContent>
      </Card>

      {foodDays.length > 0 && (
        <>
          <SectionHeader title={texts.statistics.macronutrients} />
          <Card>
            <CardContent>
              <SegmentedBar
                label={texts.statistics.macronutrients}
                segments={[
                  {
                    name: "Bílkoviny",
                    value: averageOf("proteins") * 4,
                    color: "var(--color-proteins)",
                    detail: `${formatNumber(averageOf("proteins"))} g`,
                  },
                  {
                    name: "Sacharidy",
                    value: averageOf("carbohydrates") * 4,
                    color: "var(--color-carbohydrates)",
                    detail: `${formatNumber(averageOf("carbohydrates"))} g`,
                  },
                  {
                    name: "Tuky",
                    value: averageOf("fat") * 9,
                    color: "var(--color-fat)",
                    detail: `${formatNumber(averageOf("fat"))} g`,
                  },
                ]}
              />
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                {texts.statistics.averageNote}
              </Typography>
            </CardContent>
          </Card>

          <SectionHeader title={texts.statistics.topFoods} />
          <Card>
            <List disablePadding>
              {topFoods.map((food, index) => (
                <ListItem key={food.name} divider={index < topFoods.length - 1}>
                  <ListItemAvatar>
                    <FoodAvatar icon={food.icon} />
                  </ListItemAvatar>
                  <ListItemText
                    primary={food.name}
                    secondary={
                      <Box component="span" sx={{ display: "block", mt: 0.75 }}>
                        <Meter
                          share={food.energy / Math.max(topFoods[0].energy, 1)}
                          color="var(--color-energy)"
                          height={6}
                        />
                      </Box>
                    }
                    slotProps={{ secondary: { component: "div" } }}
                  />
                  <Typography sx={{ pl: 2, fontWeight: 650, flexShrink: 0 }}>
                    {formatNumber((food.energy / Math.max(totalEnergy, 1)) * 100)} %
                  </Typography>
                </ListItem>
              ))}
            </List>
          </Card>
        </>
      )}

      <SectionHeader title={texts.statistics.water} />
      <Card>
        <CardContent sx={{ "&:last-child": { pb: 1 } }}>
          {goals && days.some((day) => day.drunkWater > 0) ? (
            <BarChart
              key={rangeDays}
              name={`${texts.statistics.water} (l)`}
              points={pointsFor(dates, results, (day) => (day.drunkWater > 0 ? day.drunkWater / 1000 : null))}
              color="var(--color-water)"
              goal={goals.water / 1000}
              goalLabel={texts.statistics.goalLine(formatWater(goals.water))}
              format={(value) => `${formatNumber(value, 2)} l`}
            />
          ) : (
            <Typography color="text.secondary">{texts.statistics.noData}</Typography>
          )}
        </CardContent>
      </Card>

      <WeightSection currentDay={currentDay} rangeDays={rangeDays} />
    </>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.25 }}>
          {label}
        </Typography>
        <Typography sx={{ fontWeight: 700, fontSize: 18 }} noWrap>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

function WeightSection({ currentDay, rangeDays }: { currentDay: DateText; rangeDays: number }) {
  const settings = useSettings();
  const weights = useLiveQuery(() => database.weights.orderBy("date").toArray());
  const [isAdding, setIsAdding] = useState(false);
  const first = addDays(currentDay, 1 - rangeDays);
  const shown = (weights ?? []).filter((weight) => weight.date >= first && weight.date <= currentDay);
  const change = shown.length > 1 ? shown.at(-1)!.weightKg - shown[0].weightKg : null;
  const target = settings?.profile?.targetWeightKg;
  return (
    <>
      <SectionHeader title={texts.statistics.weight} />
      <Card>
        <CardContent>
          {shown.length === 0 ? (
            <Typography color="text.secondary">{texts.statistics.weightEmpty}</Typography>
          ) : (
            <>
              <Stack direction="row" spacing={1} sx={{ alignItems: "baseline" }}>
                <Typography variant="h5">{formatNumber(shown.at(-1)!.weightKg, 1)} kg</Typography>
                {change !== null && (
                  <Typography variant="body2" color="text.secondary">
                    {texts.statistics.change(`${change > 0 ? "+" : ""}${formatNumber(change, 1)}`)}
                  </Typography>
                )}
              </Stack>
              <LineChart
                key={rangeDays}
                name={texts.statistics.weightKg}
                points={shown.map((weight) => ({
                  key: weight.date,
                  label: shortDate(weight.date),
                  title: dayTitle(weight.date),
                  value: weight.weightKg,
                  position: dayDifference(first, weight.date) / Math.max(rangeDays - 1, 1),
                }))}
                color="var(--color-energy)"
                target={
                  target
                    ? { value: target, label: texts.statistics.goalLine(`${formatNumber(target, 1)} kg`) }
                    : null
                }
                format={(value) => `${formatNumber(value, 1)} kg`}
              />
            </>
          )}
          <Button
            variant="outlined"
            fullWidth
            startIcon={<AddRoundedIcon />}
            onClick={() => setIsAdding(true)}
            sx={{ mt: 1.5 }}
          >
            {texts.statistics.addWeight}
          </Button>
        </CardContent>
      </Card>
      {isAdding && (
        <WeightSheet
          currentDay={currentDay}
          lastWeight={weights?.at(-1)?.weightKg ?? settings?.profile?.weightKg}
          onClose={() => setIsAdding(false)}
        />
      )}
    </>
  );
}

interface WeightSheetProps {
  currentDay: DateText;
  lastWeight?: number;
  onClose: () => void;
}

function WeightSheet({ currentDay, lastWeight, onClose }: WeightSheetProps) {
  const [date, setDate] = useState(currentDay);
  const [text, setText] = useState(numberToInput(lastWeight));
  const stored = useLiveQuery(() => database.weights.get(date), [date]);
  const weight = parseNumber(text) ?? 0;
  const isValid = weight >= 20 && weight <= 400 && date <= currentDay;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (isValid) {
      vibrate("medium");
      void saveWeight(date, weight);
      onClose();
    }
  }

  return (
    <BottomSheet open onClose={onClose} title={texts.statistics.addWeight}>
      <form onSubmit={submit}>
        <NumberField
          label={texts.statistics.weightKg}
          value={text}
          onChange={setText}
          autoFocus
          onFocus={(event) => event.target.select()}
        />
        <TextField
          type="date"
          label={texts.statistics.date}
          value={date}
          onChange={(event) => isDateText(event.target.value) && setDate(event.target.value)}
          slotProps={{ htmlInput: { max: currentDay }, inputLabel: { shrink: true } }}
        />
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          {stored && (
            <Button
              color="error"
              size="large"
              onClick={() => {
                void database.weights.delete(date);
                onClose();
              }}
            >
              {texts.statistics.deleteWeight}
            </Button>
          )}
          <Button type="submit" variant="contained" size="large" disabled={!isValid} sx={{ flex: 1 }}>
            {texts.common.save}
          </Button>
        </Stack>
      </form>
    </BottomSheet>
  );
}
