import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import MedicationRoundedIcon from "@mui/icons-material/MedicationRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import RestaurantRoundedIcon from "@mui/icons-material/RestaurantRounded";
import {
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  ButtonBase,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Toolbar,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Suspense, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useHistory, useSettings } from "../database/hooks";
import { texts } from "../translations/cs";
import { AchievementWatcher } from "./AchievementWatcher";
import { PageLoading } from "./PageLoading";

const navigationItems = [
  { path: "/", label: texts.navigation.today, icon: <RestaurantRoundedIcon /> },
  { path: "/foods", label: texts.navigation.foods, icon: <MenuBookRoundedIcon /> },
  { path: "/supplements", label: texts.navigation.supplements, icon: <MedicationRoundedIcon /> },
  { path: "/statistics", label: texts.navigation.statistics, icon: <InsightsRoundedIcon /> },
  { path: "/achievements", label: texts.navigation.achievements, icon: <EmojiEventsRoundedIcon /> },
];

const sideNavigationWidth = 232;

const innerTitles: [RegExp, string][] = [
  [/^\/add$/, texts.addFood.title],
  [/^\/nutrients$/, texts.nutrients.title],
  [/^\/foods\/new$/, texts.foodEditor.newTitle],
  [/^\/foods\/.+/, texts.foodEditor.editTitle],
  [/^\/recipes\/new$/, texts.recipe.newTitle],
  [/^\/recipes\/.+/, texts.recipe.editTitle],
  [/^\/profile\/body$/, texts.profile.body],
  [/^\/profile\/reminders$/, texts.profile.reminders],
  [/^\/profile\/appearance$/, texts.profile.appearance],
  [/^\/profile\/diary$/, texts.profile.diary],
  [/^\/profile\/data$/, texts.profile.data],
  [/^\/profile\/about$/, texts.profile.about],
  [/^\/profile$/, texts.profile.title],
];

export function ApplicationLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up("md"));
  const settings = useSettings();
  const history = useHistory();
  const activeItem = navigationItems.find((item) => item.path === location.pathname);
  const innerTitle = innerTitles.find(([pattern]) => pattern.test(location.pathname))?.[1];
  const streak = history?.streaks.food;
  const initial = settings?.profile?.name.trim().charAt(0).toUpperCase();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh" }}>
      {isWide && (
        <Drawer
          variant="permanent"
          sx={{
            width: sideNavigationWidth,
            flexShrink: 0,
            "& .MuiDrawer-paper": { width: sideNavigationWidth },
          }}
        >
          <Typography variant="h6" color="primary" sx={{ px: 2.5, py: 2.5 }}>
            {texts.applicationName}
          </Typography>
          <List sx={{ px: 1 }}>
            {navigationItems.map((item) => (
              <ListItemButton
                key={item.path}
                selected={item === activeItem}
                onClick={() => navigate(item.path)}
                sx={{ borderRadius: 3, mb: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
        </Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: "background.default",
            pt: "var(--safe-area-top)",
          }}
        >
          <Toolbar
            sx={{ maxWidth: "var(--page-maximum-width)", width: "100%", mx: "auto", px: { xs: 1, sm: 2 } }}
          >
            {innerTitle ? (
              <IconButton
                aria-label={texts.common.back}
                onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/"))}
                sx={{ mr: 0.5 }}
              >
                <ArrowBackRoundedIcon />
              </IconButton>
            ) : (
              <Box sx={{ width: 8 }} />
            )}
            <Typography variant="h6" component="h1" noWrap sx={{ flex: 1, minWidth: 0 }}>
              {innerTitle ?? (activeItem?.path === "/" ? texts.applicationName : activeItem?.label)}
            </Typography>
            {!innerTitle && (
              <>
                {streak && (
                  <ButtonBase
                    aria-label={texts.today.streak(streak.current)}
                    onClick={() => navigate("/achievements")}
                    sx={{
                      borderRadius: 5,
                      px: 1.25,
                      py: 0.5,
                      mr: 0.5,
                      bgcolor: "action.hover",
                      fontWeight: 700,
                      fontSize: 15,
                    }}
                  >
                    <Box
                      component="span"
                      aria-hidden="true"
                      sx={{
                        mr: 0.5,
                        filter: streak.current > 0 && !streak.isWaitingForToday ? "none" : "grayscale(1)",
                      }}
                    >
                      🔥
                    </Box>
                    {streak.current}
                  </ButtonBase>
                )}
                <IconButton aria-label={texts.profile.title} onClick={() => navigate("/profile")}>
                  <Avatar
                    sx={{
                      width: 34,
                      height: 34,
                      bgcolor: "primary.main",
                      color: "primary.contrastText",
                      fontSize: 16,
                    }}
                  >
                    {initial || <PersonRoundedIcon fontSize="small" />}
                  </Avatar>
                </IconButton>
              </>
            )}
          </Toolbar>
        </AppBar>
        <main className="page">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </Box>
      <AchievementWatcher />
      {!isWide && !innerTitle && (
        <Paper
          className="bottomNavigation"
          elevation={0}
          component="nav"
          aria-label={texts.navigation.navigation}
          sx={{ borderTop: 1, borderColor: "divider", borderRadius: 0 }}
        >
          <BottomNavigation
            showLabels
            value={activeItem?.path ?? false}
            onChange={(_, path: string) => navigate(path, { replace: location.pathname !== "/" })}
            sx={{ height: "var(--bottom-navigation-height)" }}
          >
            {navigationItems.map((item) => (
              <BottomNavigationAction
                key={item.path}
                value={item.path}
                label={item.label}
                icon={item.icon}
                sx={{
                  minWidth: 0,
                  px: 0.25,
                  "& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected": {
                    fontSize: "0.7rem",
                  },
                }}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
