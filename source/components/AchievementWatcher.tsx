import { Button, Dialog, DialogActions, DialogContent, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { achievements, type Achievement } from "../data/achievements";
import { database } from "../database/database";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";
import { useAchievementStatistics } from "./achievementStatistics";
import { useBackHandler } from "./backHandler";
import { Celebration } from "./Celebration";

/** Unlocks achievements while the diary changes and celebrates the new ones. */
export function AchievementWatcher() {
  const statistics = useAchievementStatistics();
  const [waiting, setWaiting] = useState<Achievement[]>([]);
  const [celebrated, setCelebrated] = useState<string | null>(null);
  const shown = waiting[0];
  const close = () => setWaiting((list) => list.slice(1));
  useBackHandler(shown !== undefined, close);

  useEffect(() => {
    if (!statistics) {
      return;
    }
    const reached = achievements.filter(
      (achievement) => statistics[achievement.statistic] >= achievement.target,
    );
    void database
      .transaction("rw", database.achievements, async () => {
        const known = new Set(await database.achievements.toCollection().primaryKeys());
        const fresh = reached.filter((achievement) => !known.has(achievement.id));
        await database.achievements.bulkAdd(
          fresh.map((achievement) => ({ id: achievement.id, unlockedAt: Date.now() })),
        );
        return fresh;
      })
      .then((fresh) => {
        if (fresh.length > 0) {
          vibrate("success");
          setWaiting((list) => [...list, ...fresh]);
        }
      });
  }, [statistics]);

  return (
    <>
      <Dialog open={shown !== undefined} onClose={close} maxWidth="xs">
        {shown && (
          <DialogContent sx={{ textAlign: "center", pt: 4, px: 5 }}>
            <Typography key={shown.id} className="animatePop" sx={{ fontSize: 72, lineHeight: 1.2 }}>
              {shown.icon}
            </Typography>
            <Typography variant="overline" color="text.secondary">
              {texts.achievements.unlocked}
            </Typography>
            <Typography variant="h5" component="h2">
              {shown.title}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {shown.description}
            </Typography>
          </DialogContent>
        )}
        <DialogActions sx={{ justifyContent: "center", pb: 3 }}>
          <Button variant="contained" onClick={close}>
            Paráda!
          </Button>
        </DialogActions>
      </Dialog>
      {shown && celebrated !== shown.id && (
        <Celebration key={shown.id} onDone={() => setCelebrated(shown.id)} />
      )}
    </>
  );
}
