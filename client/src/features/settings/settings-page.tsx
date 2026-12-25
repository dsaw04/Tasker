import { AccountSection } from "./components/account-section";
import { AppearanceSection } from "./components/appearance-section";
import { CalendarSection } from "./components/calendar-section";
import { NotificationsSection } from "./components/notifications-section";
import { ProfileSection } from "./components/profile-section";
import { SettingsHeading } from "./components/settings-heading";
import { TasksSection } from "./components/tasks-section";
import { SHOWS_PREVIEWS } from "./previews";

export default function SettingsPage() {
  return (
    <>
      <SettingsHeading
        title="Settings"
        backTo="/"
        backLabel="Back to tasks"
        // The sidebar has this link too.
        backClassName="lg:hidden"
      />
      {SHOWS_PREVIEWS && <ProfileSection />}
      <AppearanceSection />
      <TasksSection />
      {SHOWS_PREVIEWS && <NotificationsSection />}
      {SHOWS_PREVIEWS && <CalendarSection />}
      <AccountSection />
    </>
  );
}
