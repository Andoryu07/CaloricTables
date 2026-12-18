import AddRoundedIcon from "@mui/icons-material/AddRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import QrCodeScannerRoundedIcon from "@mui/icons-material/QrCodeScannerRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { findProduct, searchProducts } from "../data/openFoodFacts";
import { database, type Food } from "../database/database";
import { listLocalFoods } from "../database/operations";
import { searchFoods } from "../logic/foodSearch";
import { formatNutrient } from "../logic/format";
import { texts } from "../translations/cs";
import { BarcodeScannerDialog } from "./BarcodeScannerDialog";
import { FoodAvatar } from "./FoodAvatar";
import { useMessage } from "./MessageContext";
import { BottomSheet } from "./BottomSheet";

type Tab = "recent" | "favourites" | "own";
type OnlineState = { query: string; foods: Food[]; hasFailed: boolean };

const onlineMinimumLength = 3;
const pageLength = 25;

interface FoodPickerProps {
  onPick: (food: Food, isScanned?: boolean) => void;
  onQuickEntry?: () => void;
  /** Recipes cannot contain themselves. */
  hiddenFoodId?: string;
  /** Inside a dialog the person must not be sent to another page. */
  canCreateFoods?: boolean;
}

export function FoodPicker({ onPick, onQuickEntry, hiddenFoodId, canCreateFoods = true }: FoodPickerProps) {
  const navigate = useNavigate();
  const showMessage = useMessage();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("recent");
  const [isScanning, setIsScanning] = useState(false);
  const [barcodeSearch, setBarcodeSearch] = useState<
    { state: "searching" } | { state: "notFound"; barcode: string; food: Food | null } | null
  >(null);
  const [shownCount, setShownCount] = useState(pageLength);
  const [online, setOnline] = useState<OnlineState | null>(null);
  const deferredQuery = useDeferredValue(query);

  const foods = useLiveQuery(listLocalFoods);
  const uses = useLiveQuery(() => database.foodUses.toArray());
  const useById = useMemo(() => new Map((uses ?? []).map((use) => [use.foodId, use])), [uses]);
  const visibleFoods = useMemo(
    () => (foods ?? []).filter((food) => food.id !== hiddenFoodId),
    [foods, hiddenFoodId],
  );

  const results = useMemo(
    () =>
      searchFoods(visibleFoods, deferredQuery, (food) => {
        const use = useById.get(food.id);
        return use ? Math.min(use.useCount, 10) * 0.3 + use.isFavourite * 2 : 0;
      }),
    [visibleFoods, deferredQuery, useById],
  );

  const trimmedQuery = query.trim();
  const canSearchOnline = trimmedQuery.length >= onlineMinimumLength;
  useEffect(() => {
    if (!canSearchOnline) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchProducts(trimmedQuery, controller.signal)
        .then((found) => setOnline({ query: trimmedQuery, foods: found, hasFailed: false }))
        .catch(() => {
          if (!controller.signal.aborted) {
            setOnline({ query: trimmedQuery, foods: [], hasFailed: true });
          }
        });
    }, 600);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery, canSearchOnline]);

  const isOnlineCurrent = online?.query === trimmedQuery;
  const localIds = new Set(results.map((food) => food.id));
  const onlineFoods = isOnlineCurrent ? online.foods.filter((food) => !localIds.has(food.id)) : [];

  const tabFoods = useMemo(() => {
    const byId = new Map(visibleFoods.map((food) => [food.id, food]));
    const used = (list: typeof uses) =>
      (list ?? []).map((use) => byId.get(use.foodId)).filter((food): food is Food => food !== undefined);
    if (tab === "own") {
      return visibleFoods.filter((food) => food.source === "custom" || food.source === "recipe");
    }
    if (tab === "favourites") {
      return used(uses?.filter((use) => use.isFavourite)).sort((first, second) =>
        first.name.localeCompare(second.name, "cs"),
      );
    }
    return used(
      uses
        ?.filter((use) => use.lastUsedAt > 0)
        .sort((first, second) => second.lastUsedAt - first.lastUsedAt)
        .slice(0, 40),
    );
  }, [tab, uses, visibleFoods]);

  async function barcodeDetected(barcode: string) {
    setIsScanning(false);
    const known = await database.foods.where("barcode").equals(barcode).first();
    if (known && known.nutrients.energy !== undefined) {
      onPick(known, true);
      return;
    }
    setBarcodeSearch({ state: "searching" });
    try {
      const food = await findProduct(barcode);
      if (food && food.nutrients.energy !== undefined) {
        setBarcodeSearch(null);
        onPick(food, true);
      } else {
        setBarcodeSearch({ state: "notFound", barcode, food });
      }
    } catch {
      setBarcodeSearch(null);
      showMessage({ text: texts.barcodes.failed, isError: true });
    }
  }

  const emptyTexts = {
    recent: texts.addFood.recentEmpty,
    favourites: texts.addFood.favouritesEmpty,
    own: texts.addFood.ownEmpty,
  };

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <TextField
          placeholder={texts.addFood.search}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setShownCount(pageLength);
          }}
          margin="none"
          slotProps={{
            htmlInput: { "aria-label": texts.addFood.search, enterKeyHint: "search", autoComplete: "off" },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <IconButton edge="end" aria-label={texts.addFood.clear} onClick={() => setQuery("")}>
                    <CloseRoundedIcon />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />
        <Button
          variant="contained"
          aria-label={texts.addFood.scan}
          onClick={() => setIsScanning(true)}
          sx={{ minWidth: 56, height: 56, p: 0 }}
        >
          <QrCodeScannerRoundedIcon />
        </Button>
      </Stack>

      {(onQuickEntry || canCreateFoods) && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          {onQuickEntry && (
            <Button
              variant="outlined"
              startIcon={<BoltRoundedIcon />}
              onClick={onQuickEntry}
              sx={{ flex: 1 }}
            >
              {texts.addFood.quick}
            </Button>
          )}
          {canCreateFoods && (
            <Button
              variant="outlined"
              startIcon={<AddRoundedIcon />}
              onClick={() => navigate("/foods/new")}
              sx={{ flex: 1 }}
            >
              {texts.addFood.newFood}
            </Button>
          )}
        </Stack>
      )}

      {trimmedQuery ? (
        <>
          <p className="listSectionTitle">{texts.addFood.local}</p>
          {results.length === 0 ? (
            <Typography color="text.secondary">{texts.addFood.nothing}</Typography>
          ) : (
            <FoodList foods={results.slice(0, shownCount)} uses={useById} onPick={onPick} />
          )}
          {results.length > shownCount && (
            <Button fullWidth onClick={() => setShownCount(shownCount + pageLength)} sx={{ mt: 1 }}>
              {texts.common.showMore}
            </Button>
          )}
          {canSearchOnline && (
            <>
              <p className="listSectionTitle">{texts.addFood.online}</p>
              {!isOnlineCurrent ? (
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 1 }}>
                  <CircularProgress size={20} />
                  <Typography color="text.secondary">{texts.addFood.onlineLoading}</Typography>
                </Stack>
              ) : online.hasFailed ? (
                <Typography color="text.secondary">{texts.addFood.onlineFailed}</Typography>
              ) : onlineFoods.length === 0 ? (
                <Typography color="text.secondary">{texts.addFood.onlineEmpty}</Typography>
              ) : (
                <FoodList foods={onlineFoods} uses={useById} onPick={onPick} />
              )}
            </>
          )}
        </>
      ) : (
        <>
          <Stack direction="row" spacing={1} sx={{ mt: 2, mb: 1.5 }}>
            {(["recent", "favourites", "own"] as const).map((key) => (
              <Chip
                key={key}
                label={texts.addFood[key]}
                color={tab === key ? "primary" : "default"}
                onClick={() => setTab(key)}
                aria-pressed={tab === key}
              />
            ))}
          </Stack>
          {uses && foods && tabFoods.length === 0 ? (
            <Typography color="text.secondary">{emptyTexts[tab]}</Typography>
          ) : (
            <FoodList foods={tabFoods} uses={useById} onPick={onPick} />
          )}
        </>
      )}

      {isScanning && (
        <BarcodeScannerDialog onDetected={barcodeDetected} onClose={() => setIsScanning(false)} />
      )}
      <BottomSheet
        open={barcodeSearch !== null}
        onClose={() => setBarcodeSearch(null)}
        title={barcodeSearch?.state === "notFound" ? texts.barcodes.notFoundTitle : texts.barcodes.title}
      >
        {barcodeSearch?.state === "searching" && (
          <Stack direction="row" spacing={2} sx={{ alignItems: "center", py: 3 }}>
            <CircularProgress size={28} />
            <Typography>{texts.barcodes.searching}</Typography>
          </Stack>
        )}
        {barcodeSearch?.state === "notFound" && (
          <>
            <Alert severity="info" sx={{ my: 1.5 }}>
              {barcodeSearch.food ? texts.barcodes.noEnergy : texts.barcodes.notFound}
            </Alert>
            {canCreateFoods && (
              <Button
                variant="contained"
                fullWidth
                size="large"
                onClick={() => {
                  const { barcode, food } = barcodeSearch;
                  setBarcodeSearch(null);
                  navigate("/foods/new", { state: { barcode, food } });
                }}
              >
                {texts.barcodes.addByLabel}
              </Button>
            )}
          </>
        )}
      </BottomSheet>
    </>
  );
}

interface FoodListProps {
  foods: Food[];
  uses?: Map<string, { isFavourite: 0 | 1 }>;
  onPick: (food: Food) => void;
}

export function FoodList({ foods, uses, onPick }: FoodListProps) {
  if (foods.length === 0) {
    return null;
  }
  return (
    <Card>
      <List disablePadding>
        {foods.map((food, index) => (
          <ListItemButton key={food.id} divider={index < foods.length - 1} onClick={() => onPick(food)}>
            <ListItemAvatar>
              <FoodAvatar icon={food.icon} />
            </ListItemAvatar>
            <ListItemText
              primary={food.name}
              secondary={
                <>
                  {food.brand ? `${food.brand} · ` : ""}
                  {macroLine(food)}
                </>
              }
            />
            {uses?.get(food.id)?.isFavourite === 1 && (
              <StarRoundedIcon fontSize="small" sx={{ color: "warning.main", mr: 0.5 }} />
            )}
            <Box sx={{ textAlign: "right", pl: 1, flexShrink: 0 }}>
              <Typography sx={{ fontWeight: 650 }}>
                {formatNutrient("energy", food.nutrients.energy ?? 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                100 {food.unit}
              </Typography>
            </Box>
          </ListItemButton>
        ))}
      </List>
    </Card>
  );
}

function macroLine(food: Food): string {
  const value = (key: "proteins" | "carbohydrates" | "fat") =>
    food.nutrients[key] === undefined ? "–" : formatNutrient(key, food.nutrients[key], false);
  return `B ${value("proteins")} · S ${value("carbohydrates")} · T ${value("fat")}`;
}
