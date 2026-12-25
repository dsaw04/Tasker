import { Outlet } from "react-router";
import { AnimatedBackground } from "@/components/animated-background";

/** Branded panel on the left, form on the right. Used by login and register. */
export default function SplitLayout() {
  return (
    <div className="grid min-h-svh md:grid-cols-2">
      <div className="relative hidden overflow-hidden md:block">
        <div className="absolute inset-0">
          <AnimatedBackground />
        </div>
        <div className="relative p-10 text-white">
          <img
            src="/assets/tasker-logo.svg"
            alt="Tasker"
            className="-ml-3 size-16"
            draggable="false"
          />
          <p className="mt-6 text-4xl font-extrabold tracking-tight text-balance">
            Sort out your life
          </p>
        </div>
        <img
          src="/assets/tasker-duck.svg"
          alt=""
          className="pointer-events-none absolute bottom-0 left-0 max-h-[65%] w-4/5 object-contain object-bottom-left"
          draggable="false"
        />
      </div>
      <main className="flex flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
        <img
          src="/assets/tasker-logo-black.svg"
          alt="Tasker"
          className="size-16 md:hidden dark:hidden"
          draggable="false"
        />
        <img
          src="/assets/tasker-logo.svg"
          alt="Tasker"
          className="hidden size-16 max-md:dark:block"
          draggable="false"
        />
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
