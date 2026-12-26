import { Outlet } from "react-router";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useTheme } from "@/features/theme/theme";

export function RootLayout() {
  const { theme } = useTheme();

  return (
    <TooltipProvider delayDuration={300}>
      <Outlet />
      <Toaster
        position="top-center"
        theme={theme}
        // Below the header, or it would cover the streak as that goes up.
        mobileOffset={{ top: 72 }}
      />
    </TooltipProvider>
  );
}
