import { TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  getMockCalendarState,
  MOCK_USER,
  showMockToast,
  type CalendarState,
} from "../mock-data";
import { SettingsButton } from "./settings-button";
import { SettingsDialog } from "./settings-dialog";
import { SettingRow, SettingsSection, SettingText } from "./settings-section";

const CONNECT_DELAY_MS = 1600;

const LEFTOVER_OPTIONS = [
  {
    value: "keep",
    label: "Keep the Tasker calendar",
    description: "Its events stay in Google but stop updating.",
  },
  {
    value: "remove",
    label: "Remove the Tasker calendar",
    description: "The calendar and all its events are deleted from Google.",
  },
];

interface ConnectionProps {
  label: string;
  description: string;
  isWarning?: boolean;
  children: ReactNode;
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

function DisconnectDialog({
  isOpen,
  onOpenChange,
  onDisconnect,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onDisconnect: () => void;
}) {
  const [leftover, setLeftover] = useState("keep");

  return (
    <SettingsDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Disconnect Google Calendar?"
      description="Your Google events will no longer show up in Tasker."
      confirmLabel="Disconnect"
      onConfirm={onDisconnect}
    >
      <RadioGroup
        aria-label="What to do with the Tasker calendar"
        value={leftover}
        onValueChange={setLeftover}
      >
        {LEFTOVER_OPTIONS.map(({ value, label, description }) => (
          <label
            key={value}
            className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-border-strong p-3.5 transition-colors has-data-checked:border-primary"
          >
            <RadioGroupItem value={value} className="mt-0.75" />
            <SettingText label={label} description={description} />
          </label>
        ))}
      </RadioGroup>
    </SettingsDialog>
  );
}

export function CalendarSection() {
  const [params] = useSearchParams();
  const [state, setState] = useState<CalendarState>(() =>
    getMockCalendarState(params)
  );
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  // Stands in for signing in with Google.
  useEffect(() => {
    if (!isConnecting) return;
    const timer = setTimeout(() => {
      setIsConnecting(false);
      setIsSyncing(true);
      setState("on");
    }, CONNECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isConnecting]);

  const connect = () => {
    setState("busy");
    setIsConnecting(true);
  };

  const content: Record<CalendarState, ReactNode> = {
    off: (
      <Connection
        label="Not connected"
        description="Connect to keep Tasker and Google Calendar in sync."
      >
        <SettingsButton onClick={connect}>Connect</SettingsButton>
      </Connection>
    ),
    busy: (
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
    on: (
      <>
        <Connection
          label={MOCK_USER.email}
          description={
            isSyncing ? "Last synced 2 min ago" : "Sync is turned off"
          }
        >
          <Switch
            aria-label="Sync with Google Calendar"
            checked={isSyncing}
            onCheckedChange={setIsSyncing}
          />
        </Connection>
        <SettingRow
          label="Disconnect"
          description="Stop syncing with this Google account."
        >
          <SettingsButton
            tone="outline"
            onClick={() => setIsDisconnecting(true)}
          >
            Disconnect
          </SettingsButton>
        </SettingRow>
      </>
    ),
    denied: (
      <Connection
        label="Tasker needs calendar access"
        description="Try again and allow access when Google asks."
      >
        <SettingsButton onClick={connect}>Try again</SettingsButton>
      </Connection>
    ),
    expired: (
      <Connection
        isWarning
        label="Connection expired"
        description="Tasker and Google Calendar aren't syncing."
      >
        <SettingsButton onClick={connect}>Reconnect</SettingsButton>
      </Connection>
    ),
  };

  return (
    <SettingsSection
      id="google-calendar"
      description="Your Google events show up in Tasker, and your tasks show up in Google. Change something in one and it updates in the other. In Google, tasks last 30 minutes and completed ones are marked ✓."
    >
      <motion.div
        key={state}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {content[state]}
      </motion.div>
      <DisconnectDialog
        isOpen={isDisconnecting}
        onOpenChange={setIsDisconnecting}
        onDisconnect={() => {
          setState("off");
          showMockToast("Disconnected Google Calendar");
        }}
      />
    </SettingsSection>
  );
}
