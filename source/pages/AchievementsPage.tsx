import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { Box, Card, CardContent, IconButton, Stack, Typography } from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useAchievementStatistics } from "../components/achievementStatistics";
import { Meter } from "../components/Meter";
import { PageLoading } from "../components/PageLoading";
import { achievementGroups, achievements } from "../data/achievements";
import { database } from "../database/database";
import { useHistory, useToday } from "../database/hooks";
import { addDays, dateText, mondayOf, monthNames, parseDate, type DateText } from "../logic/dates";
import { formatNumber } from "../logic/format";
import type { DayResult } from "../logic/history";
import type { Streak } from "../logic/streaks";
import { texts } from "../translations/cs";

export function AchievementsPage() {
  const currentDay = useToday();
  const history = useHistory();
  const statistics = useAchievementStatistics();
  const unlocked = useLiveQuery(() => database.achievements.toArray());
  if (!history || !statistics || !unlocked) {
    return <PageLoading />;
  }
  const unlockedIds = new Set(unlocked.map((item) => item.id));
  return (
    <>
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
        <StreakCard icon="🔥" title={texts.achievements.foodStreak} streak={history.streaks.food} />
        <StreakCard icon="💧" title={texts.achievements.waterStreak} streak={history.streaks.water} />
      </Box>
      {history.streaks.food.isWaitingForToday && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {texts.achievements.waiting}
        </Typography>
      )}
      <MonthCalendar currentDay={currentDay} results={history.results} />
      <Stack direction="row" sx={{ mt: 3, justifyContent: "space-between", alignItems: "baseline" }}>
        <Typography variant="h6" component="h2">
          {texts.navigation.achievements}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {texts.achievements.unlockedCount(
            achievements.filter((achievement) => unlockedIds.has(achievement.id)).length,
            achievements.length,
          )}
        </Typography>
      </Stack>
      {achievementGroups.map((group) => (
        <Box key={group.title}>
          <p className="listSectionTitle">{group.title}</p>
          <Box
            sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 1.5 }}
          >
            {group.achievements.map((achievement) => {
              const isUnlocked = unlockedIds.has(achievement.id);
              const progress = Math.min(statistics[achievement.statistic], achievement.target);
              return (
                <Card
                  key={achievement.id}
                  sx={isUnlocked ? { borderColor: "primary.main", borderWidth: 2 } : { borderWidth: 2 }}
                >
                  <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 }, textAlign: "center" }}>
                    <Typography
                      aria-hidden="true"
                      sx={{
                        fontSize: 34,
                        lineHeight: 1.3,
                        filter: isUnlocked ? "none" : "grayscale(1)",
                        opacity: isUnlocked ? 1 : 0.45,
                      }}
                    >
                      {achievement.icon}
                    </Typography>
                    <Typography sx={{ fontWeight: 650, lineHeight: 1.25 }}>{achievement.title}</Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", minHeight: 40, lineHeight: 1.35, mt: 0.25 }}
                    >
                      {achievement.description}
                    </Typography>
                    {isUnlocked ? (
                      <Typography variant="caption" color="primary" sx={{ fontWeight: 700 }}>
                        ✓ Splněno
                      </Typography>
                    ) : (
                      <>
                        <Meter
                          share={progress / achievement.target}
                          color="var(--color-energy)"
                          height={6}
                          label={achievement.title}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {formatNumber(progress)} / {formatNumber(achievement.target)}
                        </Typography>
                      </>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </Box>
        </Box>
      ))}
    </>
  );
}

function StreakCard({ icon, title, streak }: { icon: string; title: string; streak: Streak }) {
  return (
    <Card>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
          <Typography
            aria-hidden="true"
            sx={{ fontSize: 26, filter: streak.current > 0 ? "none" : "grayscale(1)" }}
          >
            {icon}
          </Typography>
          <Typography variant="h5" component="p">
            {texts.common.days(streak.current)}
          </Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {texts.achievements.longest(streak.longest)}
        </Typography>
      </CardContent>
    </Card>
  );
}

const weekdays = ["po", "út", "st", "čt", "pá", "so", "ne"];

interface MonthCalendarProps {
  currentDay: DateText;
  results: Map<DateText, DayResult>;
}

function MonthCalendar({ currentDay, results }: MonthCalendarProps) {
  const [monthOffset, setMonthOffset] = useState(0);
  const current = parseDate(currentDay);
  const firstDay = new Date(current.getFullYear(), current.getMonth() + monthOffset, 1);
  const month = firstDay.getMonth();
  const start = mondayOf(dateText(firstDay));
  const lastDay = dateText(new Date(firstDay.getFullYear(), month + 1, 0));
  const days: DateText[] = [];
  for (let day = start; day <= lastDay || days.length % 7 !== 0; day = addDays(day, 1)) {
    days.push(day);
  }
  const monthName = monthNames[month];
  return (
    <Card sx={{ mt: 2 }}>
      <CardContent sx={{ "&:last-child": { pb: 2 } }}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mt: -1 }}>
          <IconButton
            aria-label={texts.achievements.previousMonth}
            onClick={() => setMonthOffset(monthOffset - 1)}
          >
            <ChevronLeftRoundedIcon />
          </IconButton>
          <Typography sx={{ fontWeight: 650 }}>
            {monthName.charAt(0).toUpperCase()}
            {monthName.slice(1)} {firstDay.getFullYear()}
          </Typography>
          <IconButton
            aria-label={texts.achievements.nextMonth}
            disabled={monthOffset === 0}
            onClick={() => setMonthOffset(monthOffset + 1)}
          >
            <ChevronRightRoundedIcon />
          </IconButton>
        </Stack>
        <Box
          sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: 0.5, justifyItems: "center" }}
        >
          {weekdays.map((weekday) => (
            <Typography key={weekday} variant="caption" color="text.secondary">
              {weekday}
            </Typography>
          ))}
          {days.map((day) => {
            const date = parseDate(day);
            const result = results.get(day);
            const isLogged = result?.hasFood ?? false;
            const isInMonth = date.getMonth() === month;
            return (
              <Box
                key={day}
                aria-label={
                  isInMonth
                    ? [
                        `${date.getDate()}.`,
                        isLogged ? texts.achievements.logged : "",
                        result?.isEnergyGoalMet ? texts.achievements.inGoal : "",
                      ].join(" ")
                    : undefined
                }
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  visibility: isInMonth ? "visible" : "hidden",
                  fontSize: 14,
                  lineHeight: 1.1,
                  fontWeight: day === currentDay ? 800 : 500,
                  color: isLogged ? "primary.contrastText" : "text.primary",
                  bgcolor: isLogged ? "primary.main" : "transparent",
                  border: day === currentDay ? 2 : 0,
                  borderColor: "secondary.main",
                }}
              >
                {date.getDate()}
                {result?.isEnergyGoalMet && (
                  <Box sx={{ width: 5, height: 5, borderRadius: 3, bgcolor: "currentColor" }} />
                )}
              </Box>
            );
          })}
        </Box>
        <Stack direction="row" spacing={2} sx={{ mt: 1.5, justifyContent: "center" }}>
          <Legend label={texts.achievements.logged} />
          <Legend label={texts.achievements.inGoal} hasDot />
        </Stack>
      </CardContent>
    </Card>
  );
}

function Legend({ label, hasDot = false }: { label: string; hasDot?: boolean }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
      <Box
        sx={{
          width: 16,
          height: 16,
          borderRadius: "50%",
          bgcolor: "primary.main",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {hasDot && <Box sx={{ width: 5, height: 5, borderRadius: 3, bgcolor: "primary.contrastText" }} />}
      </Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
}
