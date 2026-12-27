import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { tasksQuery } from "@/features/tasks/api";
import { apiClient } from "@/lib/api-client";
import {
  fetchPastTasks,
  isExpired,
  pastTasksQuery,
  type PastTask,
  type Retention,
} from "./past-tasks";

export interface DailyEmailSettings {
  isEnabled: boolean;
  /** Time of day as `HH:mm`. */
  time: string;
  /** Null until one has been saved. The server uses UTC until then. */
  timeZone: string | null;
}

export interface Account {
  name: string;
  /** Null for guests, and for GitHub users who hide their address. */
  email: string | null;
  /** ISO 8601 timestamp. */
  memberSince: string;
  role: "user" | "admin" | "guest";
  hasPassword: boolean;
  providers: ("google" | "github")[];
  settings: { taskRetention: Retention; dailyEmail: DailyEmailSettings };
}

/** Guests have a made-up address, which is no use to anyone. */
const readAccount = ({ user }: { user: Account }): Account =>
  user.role === "guest" ? { ...user, email: null } : user;

export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: async ({ signal }) => {
    const response = await apiClient.get<{ user: Account }>("/users/me", {
      signal,
    });
    return readAccount(response.data);
  },
});

/** Only for the settings pages: their route loads the account first. */
export const useAccount = () => useSuspenseQuery(accountQuery).data;

export const useUpdateName = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) =>
      apiClient.patch<{ user: Account }>("/users/me", { name }),
    onSuccess: ({ data }) => {
      queryClient.setQueryData(accountQuery.queryKey, readAccount(data));
      toast.success("Name saved");
    },
  });
};

interface SettingsChange {
  taskRetention?: Retention;
  dailyEmail?: Partial<DailyEmailSettings>;
}

const SETTINGS_KEY = ["account", "settings"];

/** Shows a change right away, and takes it back if it can't be saved. */
export const useUpdateSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: SETTINGS_KEY,
    // One at a time, so that the last change is also the last to be saved.
    scope: { id: "settings" },
    mutationFn: (change: SettingsChange) =>
      apiClient.patch("/users/me/settings", change),
    onMutate: async ({ dailyEmail, ...change }) => {
      await queryClient.cancelQueries({ queryKey: accountQuery.queryKey });
      const previous = queryClient.getQueryData(accountQuery.queryKey);
      queryClient.setQueryData(
        accountQuery.queryKey,
        (account) =>
          account && {
            ...account,
            settings: {
              ...account.settings,
              ...change,
              dailyEmail: { ...account.settings.dailyEmail, ...dailyEmail },
            },
          }
      );
      return previous;
    },
    onError: (_error, _change, previous) => {
      queryClient.setQueryData(accountQuery.queryKey, previous);
    },
    onSettled: (_data, _error, { taskRetention }) => {
      if (taskRetention) {
        void queryClient.invalidateQueries({
          queryKey: pastTasksQuery.queryKey,
        });
      }
      // Otherwise the answer would undo a change that is still waiting.
      if (queryClient.isMutating({ mutationKey: SETTINGS_KEY }) === 1) {
        void queryClient.invalidateQueries({ queryKey: accountQuery.queryKey });
      }
    },
  });
};

/** How many past tasks would be deleted right away by keeping them shorter. */
export const useCountExpiredTasks = () =>
  useMutation({
    mutationFn: async (retention: Retention) => {
      const tasks = await fetchPastTasks();
      return tasks.filter((task) => isExpired(task, retention)).length;
    },
  });

export const useChangePassword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { currentPassword?: string; password: string }) =>
      apiClient.put("/users/me/password", input),
    onSuccess: (_data, { currentPassword }) => {
      toast.success(currentPassword ? "Password changed" : "Password set");
      return queryClient.invalidateQueries({ queryKey: accountQuery.queryKey });
    },
  });
};

export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => apiClient.delete("/users/me"),
    onSuccess: async () => {
      await navigate("/login");
      queryClient.removeQueries();
      toast.success("Account deleted");
    },
  });
};

/** Both ways out of the past tasks. The task leaves that list on success. */
const usePastTaskMutation = (
  { id }: PastTask,
  mutationFn: () => Promise<unknown>,
  successMessage: string
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.setQueryData(pastTasksQuery.queryKey, (tasks) =>
        tasks?.filter((task) => task.id !== id)
      );
      toast.success(successMessage);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: pastTasksQuery.queryKey });
    },
  });
};

export const useRestoreTask = (task: PastTask) => {
  const queryClient = useQueryClient();

  return usePastTaskMutation(
    task,
    async () => {
      await apiClient.post(`/past-tasks/${task.id}/restore`);
      // Not on screen here, but the task should be there when going back.
      void queryClient.invalidateQueries({
        queryKey: tasksQuery.queryKey,
        refetchType: "all",
      });
    },
    `Restored “${task.description}”`
  );
};

export const useDeletePastTask = (task: PastTask) =>
  usePastTaskMutation(
    task,
    () => apiClient.delete(`/past-tasks/${task.id}`),
    `Deleted “${task.description}”`
  );
