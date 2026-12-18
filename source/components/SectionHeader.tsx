import { Button, Stack, Typography } from "@mui/material";
import { texts } from "../translations/cs";

interface SectionHeaderProps {
  title: string;
  onShowAll?: () => void;
  actionLabel?: string;
}

export function SectionHeader({ title, onShowAll, actionLabel = texts.common.showAll }: SectionHeaderProps) {
  return (
    <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mt: 3, mb: 1 }}>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      {onShowAll && (
        <Button size="small" onClick={onShowAll}>
          {actionLabel}
        </Button>
      )}
    </Stack>
  );
}
