import { Button, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { useRouteError } from "react-router";
import { texts } from "../translations/cs";

export function ErrorPage() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center", p: 4, pt: "25vh" }}>
      <Typography sx={{ fontSize: 56 }} aria-hidden="true">
        🍳
      </Typography>
      <Typography variant="h6" component="h1">
        {texts.common.somethingFailed}
      </Typography>
      <Button
        variant="contained"
        onClick={() => {
          window.location.hash = "#/";
          window.location.reload();
        }}
      >
        {texts.common.reload}
      </Button>
    </Stack>
  );
}
