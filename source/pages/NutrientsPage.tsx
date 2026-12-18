import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import { useSearchParams } from "react-router";
import { Meter } from "../components/Meter";
import { PageLoading } from "../components/PageLoading";
import { useDay, type Day } from "../database/hooks";
import { dayTitle, isDateText, today } from "../logic/dates";
import { formatNumber, formatNutrient } from "../logic/format";
import {
  nutrientDefinitions,
  nutrientGroups,
  type NutrientDefinition,
  type NutrientKey,
} from "../logic/nutrients";
import { texts } from "../translations/cs";

const reliableCoverage = 0.8;

const colors: Partial<Record<NutrientKey, string>> = {
  proteins: "var(--color-proteins)",
  carbohydrates: "var(--color-carbohydrates)",
  fat: "var(--color-fat)",
};

export function NutrientsPage() {
  const [parameters] = useSearchParams();
  const requested = parameters.get("date");
  const date = isDateText(requested) ? requested : today();
  const day = useDay(date);
  if (!day) {
    return <PageLoading />;
  }
  return (
    <>
      <Typography variant="h5" component="h2">
        {dayTitle(date)}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {day.entries.length === 0 && day.supplementRecords.length === 0
          ? texts.nutrients.empty
          : texts.nutrients.intro}
      </Typography>
      {nutrientGroups.map((group) => (
        <Box key={group.key}>
          <p className="listSectionTitle">{group.title}</p>
          <Card>
            <CardContent sx={{ py: 1, "&:last-child": { pb: 1 } }}>
              {nutrientDefinitions
                .filter((definition) => definition.group === group.key)
                .map((definition) => (
                  <NutrientRow key={definition.key} definition={definition} day={day} />
                ))}
            </CardContent>
          </Card>
        </Box>
      ))}
    </>
  );
}

function goalOf(key: NutrientKey, day: Day): number | undefined {
  if (key === "energy") {
    return day.summary.energyGoal;
  }
  const goals = day.goals as Partial<Record<NutrientKey, number>>;
  return key === "water" ? undefined : goals[key];
}

function NutrientRow({ definition, day }: { definition: NutrientDefinition; day: Day }) {
  const { key, name, reference, kind, indent } = definition;
  const value = day.summary.nutrients[key];
  const target = goalOf(key, day) ?? reference;
  const coverage = day.summary.coverage[key] ?? 0;
  const isIncomplete = day.entries.length > 0 && coverage < reliableCoverage;
  const isOver = kind === "maximum" && target !== undefined && (value ?? 0) > target;
  return (
    <Box sx={{ py: 0.9, pl: indent ? 2 : 0 }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, alignItems: "baseline" }}>
        <Typography variant="body2" sx={{ fontWeight: indent ? 400 : 600 }}>
          {name}
        </Typography>
        <Typography variant="body2" sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
          {value === undefined ? (
            <Box component="span" sx={{ color: "text.secondary" }}>
              {day.entries.length > 0 ? texts.nutrients.noData : formatNutrient(key, 0)}
            </Box>
          ) : (
            <strong>{formatNutrient(key, value)}</strong>
          )}
          {target !== undefined && (
            <Box component="span" sx={{ color: "text.secondary" }}>
              {` / ${kind === "maximum" ? `${texts.nutrients.max} ` : ""}${formatNutrient(key, target, false)}`}
              {value !== undefined && ` · ${formatNumber((value / Math.max(target, 0.001)) * 100)} %`}
            </Box>
          )}
        </Typography>
      </Stack>
      {target !== undefined && (
        <Box sx={{ mt: 0.5 }}>
          <Meter
            share={(value ?? 0) / Math.max(target, 0.001)}
            color={isOver ? "var(--mui-palette-warning-main)" : (colors[key] ?? "var(--color-energy)")}
            height={6}
            label={name}
          />
        </Box>
      )}
      {(isOver || (isIncomplete && value !== undefined)) && (
        <Typography variant="caption" color="text.secondary">
          {[
            isOver ? `⚠️ ${texts.nutrients.overLimit}` : null,
            isIncomplete && value !== undefined
              ? texts.nutrients.incomplete(Math.round(coverage * 100))
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Typography>
      )}
    </Box>
  );
}
