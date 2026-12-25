import { motion, MotionConfig } from "motion/react";
import { Outlet, useLocation } from "react-router";
import { TaskerLogo } from "@/components/tasker-logo";
import { BrandPanel } from "./brand-panel";

/** Brand panel on the left, form on the right. Used by every auth page. */
export default function AuthLayout() {
  const { pathname } = useLocation();

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-svh flex-col md:flex-row">
        <BrandPanel />
        <header className="px-6 pt-6 md:hidden">
          <TaskerLogo variant="auth" />
        </header>
        <main className="flex min-w-0 flex-1 flex-col px-6 pt-12 pb-6 md:items-center md:justify-center md:p-10">
          {/* The panel stays in place while only the form changes. */}
          <motion.div
            key={pathname}
            className="w-full md:max-w-100"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
