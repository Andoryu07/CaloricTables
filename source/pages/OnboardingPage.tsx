import { Alert, Box, Button, MobileStepper, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { useBackHandler } from "../components/backHandler";
import { ActivityFields, AimFields, BodyFields } from "../components/BodyForm";
import { bodyValuesOf, profileOf, type BodyValues } from "../components/bodyValues";
import { saveGoals, saveSettings } from "../database/operations";
import { today } from "../logic/dates";
import { formatNumber, formatNutrient, formatWater } from "../logic/format";
import { defaultGoals, suggestGoals, type Profile } from "../logic/goals";
import { texts } from "../translations/cs";

// Zero body values mean that the person has not filled them in yet.
const emptyProfile: Profile = {
  name: "",
  sex: "female",
  birthYear: 0,
  heightCm: 0,
  weightKg: 0,
  targetWeightKg: null,
  activity: "light",
  aim: "maintain",
  weeklyChangeKg: 0.5,
};

const stepCount = 5;

export function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<BodyValues>(() => bodyValuesOf(null));
  const profile = profileOf(values);
  const suggestion = profile ? suggestGoals(profile) : null;
  const change = (changes: Partial<BodyValues>) => setValues((current) => ({ ...current, ...changes }));
  useBackHandler(step > 0, () => setStep(step - 1));

  async function finish() {
    if (profile && suggestion) {
      await saveGoals(suggestion.goals, today());
      await saveSettings({ profile });
    }
  }

  async function skip() {
    await saveGoals(defaultGoals, today());
    await saveSettings({ profile: emptyProfile });
  }

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        maxWidth: 480,
        mx: "auto",
        boxSizing: "border-box",
        px: 2.5,
        pt: "calc(24px + var(--safe-area-top))",
        pb: "calc(16px + var(--safe-area-bottom))",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box key={step} className="animateAppear" sx={{ flex: 1 }}>
        {step === 0 && (
          <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center", pt: "12vh" }}>
            <img src="/icon.svg" alt="" width={112} height={112} />
            <Typography variant="h4" component="h1" sx={{ fontWeight: 750 }}>
              {texts.onboarding.welcome}
            </Typography>
            <Typography color="text.secondary">{texts.onboarding.intro}</Typography>
          </Stack>
        )}
        {step === 1 && (
          <>
            <StepTitle icon="👋" title={texts.onboarding.aboutYou} />
            <BodyFields values={values} onChange={change} />
          </>
        )}
        {step === 2 && (
          <>
            <StepTitle icon="🏃" title={texts.onboarding.activity} />
            <ActivityFields values={values} onChange={change} />
          </>
        )}
        {step === 3 && (
          <>
            <StepTitle icon="🎯" title={texts.onboarding.aim} />
            <AimFields values={values} onChange={change} />
          </>
        )}
        {step === 4 && suggestion && (
          <>
            <StepTitle icon="🎉" title={texts.onboarding.result} />
            <Typography sx={{ fontSize: 48, fontWeight: 750, textAlign: "center", mt: 2 }}>
              {formatNumber(suggestion.goals.energy)}{" "}
              <Typography component="span" variant="h6" color="text.secondary">
                kcal
              </Typography>
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5, my: 2 }}>
              <Goal label="Bílkoviny" value={formatNutrient("proteins", suggestion.goals.proteins)} />
              <Goal
                label="Sacharidy"
                value={formatNutrient("carbohydrates", suggestion.goals.carbohydrates)}
              />
              <Goal label="Tuky" value={formatNutrient("fat", suggestion.goals.fat)} />
              <Goal label="Voda" value={formatWater(suggestion.goals.water)} />
            </Box>
            {suggestion.isLimitedByMinimum && (
              <Alert severity="info" sx={{ mb: 1.5 }}>
                {texts.profile.minimum}
              </Alert>
            )}
            <Typography variant="body2" color="text.secondary">
              {texts.profile.maintenance(formatNumber(suggestion.maintenance))} {texts.profile.estimate}
            </Typography>
          </>
        )}
      </Box>
      {step > 0 && (
        <MobileStepper
          variant="dots"
          steps={stepCount}
          position="static"
          activeStep={step}
          backButton={<Button onClick={() => setStep(step - 1)}>{texts.common.back}</Button>}
          nextButton={<Box sx={{ width: 64 }} />}
          sx={{ bgcolor: "transparent", px: 0 }}
        />
      )}
      <Button
        variant="contained"
        size="large"
        fullWidth
        disabled={step > 0 && !profile}
        onClick={() => (step === stepCount - 1 ? void finish() : setStep(step + 1))}
        sx={{ py: 1.5 }}
      >
        {step === 0
          ? texts.onboarding.start
          : step === stepCount - 1
            ? texts.onboarding.finish
            : texts.common.next}
      </Button>
      {step === 0 && (
        <Button fullWidth onClick={() => void skip()} sx={{ mt: 1 }}>
          {texts.onboarding.skip}
        </Button>
      )}
    </Box>
  );
}

function StepTitle({ icon, title }: { icon: string; title: string }) {
  return (
    <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", mb: 2, pt: 2 }}>
      <Typography sx={{ fontSize: 48, lineHeight: 1.2 }} aria-hidden="true">
        {icon}
      </Typography>
      <Typography variant="h5" component="h1">
        {title}
      </Typography>
    </Stack>
  );
}

function Goal({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: "background.paper", border: 1, borderColor: "divider" }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h6" component="p">
        {value}
      </Typography>
    </Box>
  );
}
