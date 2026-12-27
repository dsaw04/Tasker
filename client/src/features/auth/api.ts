import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { getErrorStatus } from "@/lib/api-error";
import type { EmailInput, LoginInput, RegisterInput } from "./schemas";
import { VERIFICATION_STATE } from "./verification-state";

/** OAuth is a full page redirect: the server sets the cookies and sends us back. */
export const getOAuthUrl = (provider: "google" | "github") =>
  `${import.meta.env.VITE_API_BASE_URL}/users/${provider}`;

/** Opens the task page for a new session, without the last user's cached data. */
const useEnterApp = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async () => {
    queryClient.removeQueries();
    await navigate("/");
  };
};

export const useLogin = () => {
  const enterApp = useEnterApp();

  return useMutation({
    mutationFn: (input: LoginInput) => apiClient.post("/users/login", input),
    // The login page answers an unverified account with a link, not a message.
    meta: { suppressErrorToast: true },
    onSuccess: enterApp,
  });
};

export const useGuestLogin = () => {
  const enterApp = useEnterApp();

  return useMutation({
    mutationFn: () => apiClient.post("/users/guest", {}),
    onSuccess: async () => {
      await enterApp();
      toast.success("Logged in as a guest!");
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () => {
      try {
        await apiClient.delete("/users/logout");
      } catch (error) {
        // 400 means the server no longer knows this session: already logged out.
        if (getErrorStatus(error) !== 400) throw error;
      }
    },
    onSuccess: async () => {
      await navigate("/login");
      queryClient.removeQueries();
    },
  });
};

export const useRegister = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (input: RegisterInput) =>
      apiClient.post("/users/register", input),
    onSuccess: () => navigate("/verify", { state: VERIFICATION_STATE }),
  });
};

export const useVerifyEmail = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (code: string) => apiClient.post("/users/verify", { code }),
    onSuccess: () => {
      toast.success("Email verified successfully");
      return navigate("/login");
    },
  });
};

export const useResendVerification = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (input: EmailInput) => apiClient.post("/users/resend", input),
    onSuccess: () => {
      toast.success("Verification code sent.");
      return navigate("/verify", { state: VERIFICATION_STATE });
    },
  });
};

export const useForgotPassword = () =>
  useMutation({
    mutationFn: (input: EmailInput) =>
      apiClient.post("/users/forgot-password", input),
    onSuccess: () => {
      toast.success("Password reset email sent successfully.");
    },
  });

export const useResetPassword = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (input: { token: string; password: string }) =>
      apiClient.put("/users/reset-password", input),
    onSuccess: () => {
      toast.success("Password reset successful! You can now log in.");
      return navigate("/login");
    },
  });
};
