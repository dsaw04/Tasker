import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { toast } from "sonner";
import { createQueryClient } from "./app/query-client";
import { createRoutes } from "./app/routes";
import "./styles/index.css";

const queryClient = createQueryClient(async () => {
  toast.error("Your session has expired. Please log in again.", {
    id: "session-expired",
  });
  await router.navigate("/login", { replace: true });
  queryClient.removeQueries();
});
const router = createBrowserRouter(createRoutes(queryClient));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>
);
