import { Box, Stack, Typography } from "@mui/material";
import { formatNutrient } from "../logic/format";
import { nutrientDefinitions, nutrientGroups, type Nutrients } from "../logic/nutrients";
import { texts } from "../translations/cs";

/** Plain list of nutrients; unknown values are hidden except the ones printed on every label. */
export function NutrientTable({ nutrients }: { nutrients: Nutrients }) {
  return (
    <>
      {nutrientGroups.map((group) => {
        const rows = nutrientDefinitions.filter(
          (definition) =>
            definition.group === group.key &&
            (nutrients[definition.key] !== undefined ||
              group.key === "macronutrients" ||
              definition.key === "fat" ||
              definition.key === "saturatedFat"),
        );
        if (rows.length === 0) {
          return null;
        }
        return (
          <Box key={group.key}>
            <p className="listSectionTitle">{group.title}</p>
            {rows.map(({ key, name, indent }) => (
              <Stack
                key={key}
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  gap: 2,
                  py: 0.6,
                  pl: indent ? 2 : 0,
                  borderBottom: 1,
                  borderColor: "divider",
                }}
              >
                <Typography variant="body2" color={indent ? "text.secondary" : "text.primary"}>
                  {name}
                </Typography>
                <Typography
                  variant="body2"
                  color={nutrients[key] === undefined ? "text.secondary" : "text.primary"}
                  sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
                >
                  {nutrients[key] === undefined ? texts.food.unknown : formatNutrient(key, nutrients[key])}
                </Typography>
              </Stack>
            ))}
          </Box>
        );
      })}
    </>
  );
}
