import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistance } from "date-fns";
import { TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  connectionQuery,
  useConnectCalendar,
  useDisconnectCalendar,
  useSetSyncing,
} from "@/features/calendar/api";
import { tasksQuery } from "@/features/tasks/api";
import { useNow } from "@/features/tasks/use-now";
import { cn } from "@/lib/utils";
import { useAccount } from "../api";
import { CalendarChoices } from "./calendar-choices";
import { SettingsButton } from "./settings-button";
import { SettingsDialog } from "./settings-dialog";
import { SettingRow, SettingsSection, SettingText } from "./settings-section";

interface ConnectionProps {
  label: string;
  description: string;
  isWarning?: boolean;
  children?: ReactNode;
}

function Connection({
  label,
  description,
  isWarning,
  children,
}: ConnectionProps) {
  return (
    <div
      className={cn(
        "flex min-h-19 flex-wrap items-center gap-x-3.5 gap-y-3 py-3.5",
        isWarning
          ? "rounded-xl bg-to-do px-4 text-to-do-foreground [&_span]:text-to-do-foreground"
          : "border-t"
      )}
    >
      {isWarning ? (
        <TriangleAlert className="size-5.5 flex-none" strokeWidth={1.75} />
      ) : (
        <img
          src="/assets/google-color.svg"
          alt=""
          className="size-5.5 flex-none"
        />
      )}
      <SettingText
        label={label}
        description={description}
        className="flex-[1_1_170px]"
      />
      {children}
    </div>
  );
}

const RESULTS = ["connected", "denied", "failed"] as const;

/** How connecting went, once Google has sent the user back to this page. */
const useConnectResult = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const result = RESULTS.find((result) => result === params.get("calendar"));

  useEffect(() => {
    if (result !== "connected" && result !== "failed") return;
    // With an ID, as StrictMode runs this twice.
    if (result === "connected") {
      toast.success("Google Calendar connected", { id: "calendar-result" });
    } else {
      toast.error("Google Calendar couldn't be connected. Please try again.", {
        id: "calendar-result",
      });
    }
    // Or reloading the page would say it again.
    void navigate("/settings#google-calendar", { replace: true });
  }, [result, navigate]);

  return result;
};

const getSyncLabel = (
  isSyncing: boolean,
  lastSyncedAt: string | null,
  now: number
) => {
  if (!isSyncing) return "Sync is turned off";
  if (!lastSyncedAt) return "Syncing for the first time";
  const syncedAt = new Date(lastSyncedAt).getTime();
  // The clocks of the server and this device can differ.
  const distance = formatDistance(Math.min(syncedAt, now), now, {
    addSuffix: true,
  });
  return `Last synced ${distance}`;
};

export function CalendarSection() {
  const { role } = useAccount();
  const { data: connection, isError, refetch } = useQuery(connectionQuery);
  const result = useConnectResult();
  const now = useNow(30_000);
  const connect = useConnectCalendar();
  const setSyncing = useSetSyncing();
  const disconnect = useDisconnectCalendar();
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  // The tasks were loaded before the first sync added the ones from Google.
  const queryClient = useQueryClient();
  const isFirstSync =
    connection?.state === "on" &&
    connection.isSyncing &&
    !connection.lastSyncedAt;
  useEffect(() => {
    if (!isFirstSync) return;
    return () => {
      void queryClient.invalidateQueries({
        queryKey: tasksQuery.queryKey,
        refetchType: "none",
      });
    };
  }, [isFirstSync, queryClient]);

  // Going back from Google's page can show this one just as it was left.
  const { reset } = connect;
  useEffect(() => {
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) reset();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [reset]);

  const connectButton = (label: string) => (
    <SettingsButton onClick={() => connect.mutate()}>{label}</SettingsButton>
  );
  const disconnectRow = (
    <SettingRow
      label="Disconnect"
      description="Stop syncing with this Google account."
    >
      <SettingsButton
        tone="outline"
        disabled={disconnect.isPending}
        onClick={() => setIsDisconnecting(true)}
      >
        Disconnect
      </SettingsButton>
    </SettingRow>
  );

  const getContent = (): { key: string; content: ReactNode } => {
    // Stays until the browser has left for Google.
    if (connect.isPending || connect.isSuccess) {
      return {
        key: "busy",
        content: (
          <Connection
            label="Connecting"
            description="Finish signing in with Google."
          >
            <SettingsButton disabled>
              <Spinner className="size-4.5" />
              Connecting
            </SettingsButton>
          </Connection>
        ),
      };
    }
    if (!connection) {
      return {
        key: "unknown",
        content: isError ? (
          <Connection
            label="Can't load your connection"
            description="Something went wrong. Please try again."
          >
            <SettingsButton tone="outline" onClick={() => void refetch()}>
              Try again
            </SettingsButton>
          </Connection>
        ) : (
          <Connection label="Google Calendar" description="Loading" />
        ),
      };
    }
    if (connection.state === "on") {
      const { email, isSyncing, lastSyncedAt, calendars } = connection;
      return {
        key: "on",
        content: (
          <>
            <Connection
              label={email}
              description={getSyncLabel(isSyncing, lastSyncedAt, now)}
            >
              <Switch
                aria-label="Sync with Google Calendar"
                checked={isSyncing}
                onCheckedChange={(isSyncing) => setSyncing.mutate(isSyncing)}
              />
            </Connection>
            {isSyncing && calendars.length > 0 && (
              <CalendarChoices calendars={calendars} />
            )}
            {disconnectRow}
          </>
        ),
      };
    }
    if (connection.state === "expired") {
      return {
        key: "expired",
        content: (
          <>
            <Connection
              isWarning
              label="Connection expired"
              description="Changes in Google Calendar no longer reach Tasker."
            >
              {connectButton("Reconnect")}
            </Connection>
            <div className="*:border-t-0">{disconnectRow}</div>
          </>
        ),
      };
    }
    if (role === "guest") {
      return {
        key: "guest",
        content: (
          <Connection
            label="Not available for guests"
            description="Create an account to connect Google Calendar."
          />
        ),
      };
    }
    return result === "denied"
      ? {
          key: "denied",
          content: (
            <Connection
              label="Tasker needs calendar access"
              description="Try again and allow access when Google asks."
            >
              {connectButton("Try again")}
            </Connection>
          ),
        }
      : {
          key: "off",
          content: (
            <Connection
              label="Not connected"
              description="Connect to turn your Google events into tasks."
            >
              {connectButton("Connect")}
            </Connection>
          ),
        };
  };
  const { key, content } = getContent();

  return (
    <SettingsSection
      id="google-calendar"
      description="Events from your Google Calendar become tasks, due when the event ends. Change an event in Google and its task follows. Replying to an invite is the only thing Tasker changes in Google."
    >
      <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {content}
      </motion.div>
      <SettingsDialog
        isOpen={isDisconnecting}
        onOpenChange={setIsDisconnecting}
        title="Disconnect Google Calendar?"
        description="Tasks that came from Google Calendar leave your list. Nothing changes in Google."
        confirmLabel="Disconnect"
        onConfirm={() => disconnect.mutate()}
      />
    </SettingsSection>
  );
}
