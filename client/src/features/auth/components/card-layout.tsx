import { Outlet } from "react-router";
import { AnimatedBackground } from "@/components/animated-background";

/** A single card over the animated background, for the one-step auth pages. */
export default function CardLayout() {
  return (
    <div className="relative min-h-svh bg-gray-100 dark:bg-background">
      <div className="absolute inset-0 hidden md:block">
        <AnimatedBackground />
      </div>
      <main className="relative flex min-h-svh items-center justify-center p-6">
        <Outlet />
      </main>
    </div>
  );
}
