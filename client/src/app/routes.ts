import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";
import { redirect, type RouteObject } from "react-router";
import { RequireVerificationState } from "@/features/auth/components/require-verification-state";
import { tasksQuery } from "@/features/tasks/api";
import { SessionExpiredError } from "@/lib/api-client";
import { LoadingScreen } from "./loading-screen";
import { RootLayout } from "./root-layout";
import { RouteError } from "./route-error";

/** Adapts a module with a default-exported component to a lazy route. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

/**
 * There is no "who am I" endpoint, so being allowed to read the tasks is what
 * proves the user is signed in.
 */
const tasksLoader = (queryClient: QueryClient) => async () => {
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
        path: "/",
        loader: tasksLoader(queryClient),
        // Filters live in the URL and don't affect what is fetched.
        shouldRevalidate: ({ currentUrl, nextUrl }) =>
          currentUrl.pathname !== nextUrl.pathname,
        ErrorBoundary: RouteError,
        lazy: page(() => import("@/features/tasks/tasks-page")),
      },
      {
        lazy: page(() => import("@/features/auth/components/split-layout")),
        children: [
          {
            path: "/login",
            lazy: page(() => import("@/features/auth/pages/login")),
          },
          {
            path: "/register",
            lazy: page(() => import("@/features/auth/pages/register")),
          },
        ],
      },
      {
        lazy: page(() => import("@/features/auth/components/card-layout")),
        children: [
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
];
