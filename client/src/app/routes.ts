import type { QueryClient } from "@tanstack/react-query";
import { redirect, type RouteObject } from "react-router";
import { RequireVerificationState } from "@/features/auth/components/require-verification-state";
import { SHOWS_PREVIEWS } from "@/features/settings/previews";
import { tasksQuery } from "@/features/tasks/api";
import { SessionExpiredError } from "@/lib/api-client";
import { page } from "./lazy-page";
import { LoadingScreen } from "./loading-screen";
import { RootLayout } from "./root-layout";
import { RouteError } from "./route-error";

/**
 * There is no "who am I" endpoint, so being allowed to read the tasks is what
 * proves the user is signed in.
 */
const sessionLoader = (queryClient: QueryClient) => async () => {
  try {
    await queryClient.ensureQueryData(tasksQuery);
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
            path: "/",
            loader: sessionLoader(queryClient),
            // Filters live in the URL and don't affect what is fetched.
            shouldRevalidate: ({ currentUrl, nextUrl }) =>
              currentUrl.pathname !== nextUrl.pathname,
            lazy: page(() => import("@/features/tasks/tasks-page")),
          },
          {
            loader: sessionLoader(queryClient),
            lazy: page(() => import("@/features/settings/settings-layout")),
            children: [
              {
                path: "/settings",
                lazy: page(() => import("@/features/settings/settings-page")),
              },
              ...(SHOWS_PREVIEWS
                ? [
                    {
                      path: "/settings/past-tasks",
                      lazy: page(
                        () => import("@/features/settings/past-tasks-page")
                      ),
                    },
                  ]
                : []),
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
