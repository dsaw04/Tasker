import type { QueryClient } from "@tanstack/react-query";
import { redirect, type RouteObject } from "react-router";
import { RequireVerificationState } from "@/features/auth/components/require-verification-state";
import { connectionQuery } from "@/features/calendar/api";
import { accountQuery } from "@/features/settings/api";
import { pastTasksQuery } from "@/features/settings/past-tasks";
import { tasksQuery } from "@/features/tasks/api";
import { SessionExpiredError } from "@/lib/api-client";
import { page } from "./lazy-page";
import { LoadingScreen } from "./loading-screen";
import { RootLayout } from "./root-layout";
import { RouteError } from "./route-error";

/**
 * Loads what a page can't do without. Being allowed to read it is also what
 * proves that the user is signed in.
 */
const sessionLoader = (load: () => Promise<unknown>) => async () => {
  try {
    await load();
    return null;
  } catch (error) {
    if (error instanceof SessionExpiredError) return redirect("/login");
    throw error;
  }
};

export const createRoutes = (queryClient: QueryClient): RouteObject[] => [
  {
    Component: RootLayout,
    HydrateFallback: LoadingScreen,
    ErrorBoundary: RouteError,
    children: [
      {
        // Around the pages, as a page that fails to load can't show its own.
        ErrorBoundary: RouteError,
        children: [
          {
            lazy: page(() => import("./signed-in-layout")),
            children: [
              {
                path: "/",
                loader: sessionLoader(() =>
                  queryClient.ensureQueryData(tasksQuery)
                ),
                // Filters live in the URL and don't affect what is fetched.
                shouldRevalidate: ({ currentUrl, nextUrl }) =>
                  currentUrl.pathname !== nextUrl.pathname,
                lazy: page(() => import("@/features/tasks/tasks-page")),
              },
              {
                loader: sessionLoader(() =>
                  Promise.all([
                    queryClient.ensureQueryData(tasksQuery),
                    queryClient.ensureQueryData(accountQuery),
                  ])
                ),
                lazy: page(() => import("@/features/settings/settings-layout")),
                children: [
                  {
                    path: "/settings",
                    // Never fails: the other settings work without it.
                    loader: async () => {
                      await queryClient.prefetchQuery(connectionQuery);
                      return null;
                    },
                    // Loaded once, as the query itself keeps it up to date.
                    shouldRevalidate: () => false,
                    lazy: page(
                      () => import("@/features/settings/settings-page")
                    ),
                  },
                  {
                    path: "/settings/past-tasks",
                    loader: sessionLoader(() =>
                      queryClient.ensureQueryData(pastTasksQuery)
                    ),
                    lazy: page(
                      () => import("@/features/settings/past-tasks-page")
                    ),
                  },
                ],
              },
            ],
          },
          {
            lazy: page(() => import("@/features/auth/components/auth-layout")),
            children: [
              {
                path: "/login",
                lazy: page(() => import("@/features/auth/pages/login")),
              },
              {
                path: "/register",
                lazy: page(() => import("@/features/auth/pages/register")),
              },
              {
                path: "/forgot-password",
                lazy: page(() => import("@/features/auth/pages/forgot-password")),
              },
              {
                path: "/reset-password",
                lazy: page(() => import("@/features/auth/pages/reset-password")),
              },
              {
                Component: RequireVerificationState,
                children: [
                  {
                    path: "/verify",
                    lazy: page(() => import("@/features/auth/pages/verify-email")),
                  },
                  {
                    path: "/resend-verification",
                    lazy: page(
                      () => import("@/features/auth/pages/resend-verification")
                    ),
                  },
                ],
              },
            ],
          },
          { path: "*", lazy: page(() => import("./not-found")) },
        ],
      },
    ],
  },
];
