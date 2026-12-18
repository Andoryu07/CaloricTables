import { lazy, type ComponentType } from "react";
import { createHashRouter, Navigate, Outlet, RouterProvider } from "react-router";
import { ApplicationLayout } from "./components/ApplicationLayout";
import { NativeIntegration } from "./components/NativeIntegration";
import { PageLoading } from "./components/PageLoading";
import { useSettings } from "./database/hooks";
import { AddFoodPage } from "./pages/AddFoodPage";
import { ErrorPage } from "./pages/ErrorPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { TodayPage } from "./pages/TodayPage";

function lazyPage<Name extends string>(load: () => Promise<Record<Name, ComponentType>>, name: Name) {
  return lazy(() => load().then((module) => ({ default: module[name] })));
}

const profilePages = () => import("./pages/ProfilePages");
const FoodsPage = lazyPage(() => import("./pages/FoodsPage"), "FoodsPage");
const FoodEditorPage = lazyPage(() => import("./pages/FoodEditorPage"), "FoodEditorPage");
const RecipeEditorPage = lazyPage(() => import("./pages/RecipeEditorPage"), "RecipeEditorPage");
const SupplementsPage = lazyPage(() => import("./pages/SupplementsPage"), "SupplementsPage");
const StatisticsPage = lazyPage(() => import("./pages/StatisticsPage"), "StatisticsPage");
const AchievementsPage = lazyPage(() => import("./pages/AchievementsPage"), "AchievementsPage");
const NutrientsPage = lazyPage(() => import("./pages/NutrientsPage"), "NutrientsPage");
const ProfilePage = lazyPage(profilePages, "ProfilePage");
const BodySettingsPage = lazyPage(profilePages, "BodySettingsPage");
const RemindersPage = lazyPage(profilePages, "RemindersPage");
const AppearancePage = lazyPage(profilePages, "AppearancePage");
const DiarySettingsPage = lazyPage(profilePages, "DiarySettingsPage");
const DataPage = lazyPage(profilePages, "DataPage");
const AboutPage = lazyPage(profilePages, "AboutPage");

function Root() {
  const settings = useSettings();
  return (
    <>
      <NativeIntegration />
      {settings === undefined ? <PageLoading /> : settings.profile === null ? <OnboardingPage /> : <Outlet />}
    </>
  );
}

const router = createHashRouter([
  {
    element: <Root />,
    errorElement: <ErrorPage />,
    children: [
      {
        element: <ApplicationLayout />,
        errorElement: <ErrorPage />,
        children: [
          { path: "/", element: <TodayPage /> },
          { path: "/add", element: <AddFoodPage /> },
          { path: "/nutrients", element: <NutrientsPage /> },
          { path: "/foods", element: <FoodsPage /> },
          { path: "/foods/new", element: <FoodEditorPage /> },
          { path: "/foods/:foodId", element: <FoodEditorPage /> },
          { path: "/recipes/new", element: <RecipeEditorPage /> },
          { path: "/recipes/:recipeId", element: <RecipeEditorPage /> },
          { path: "/supplements", element: <SupplementsPage /> },
          { path: "/statistics", element: <StatisticsPage /> },
          { path: "/achievements", element: <AchievementsPage /> },
          { path: "/profile", element: <ProfilePage /> },
          { path: "/profile/body", element: <BodySettingsPage /> },
          { path: "/profile/reminders", element: <RemindersPage /> },
          { path: "/profile/appearance", element: <AppearancePage /> },
          { path: "/profile/diary", element: <DiarySettingsPage /> },
          { path: "/profile/data", element: <DataPage /> },
          { path: "/profile/about", element: <AboutPage /> },
          { path: "*", element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
