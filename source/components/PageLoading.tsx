import { Box, CircularProgress } from "@mui/material";

export function PageLoading() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
      <CircularProgress />
    </Box>
  );
}
