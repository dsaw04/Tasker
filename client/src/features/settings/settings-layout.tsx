import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { SidebarContent } from "@/components/sidebar-content";
import { SettingsNav } from "./components/settings-nav";

export default function SettingsLayout() {
  // The router leaves scrolling to us: to the linked section, or to the top.
  const { pathname, hash, key } = useLocation();
  useLayoutEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, key]);

  return (
    <>
      <SidebarContent>
        <SettingsNav />
      </SidebarContent>
      <main className="w-full min-w-0 flex-1 px-5 pt-6 pb-12 max-lg:border-t md:px-10 md:pt-12 md:pb-18 lg:pt-18 lg:pb-20 xl:px-18">
        <div className="flex flex-col gap-10 md:gap-12 lg:gap-14">
          <Outlet />
        </div>
      </main>
    </>
  );
}
