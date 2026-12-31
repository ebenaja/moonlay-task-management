import axios from "axios";
import { toast } from "sonner";

const SUCCESS_DURATION = 3_500;
const ERROR_DURATION = 5_500;
const INFO_DURATION = 4_000;

/**
 * Centralized notification helpers.
 * Keep all success/error toast timing consistent across the application.
 */
export const notify = {
  success(title: string, description?: string) {
    toast.success(title, {
      description,
      duration: SUCCESS_DURATION,
    });
  },

  error(title: string, description?: string) {
    toast.error(title, {
      description,
      duration: ERROR_DURATION,
    });
  },

  info(title: string, description?: string) {
    toast.info(title, {
      description,
      duration: INFO_DURATION,
    });
  },

  warning(title: string, description?: string) {
    toast.warning(title, {
      description,
      duration: ERROR_DURATION,
    });
  },
};

interface ApiErrorPayload {
  detail?: unknown;
  message?: unknown;
}

/**
 * Normalize API/network errors into readable messages.
 * FastAPI string details are preserved when available.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) {
    return fallback;
  }

  if (!error.response) {
    return "Server unavailable. Check your connection.";
  }

  const { status, data } = error.response;

  if (typeof data?.detail === "string" && data.detail.trim()) {
    return data.detail.trim();
  }

  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message.trim();
  }

  if (status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (status === 404) {
    return "The requested resource could not be found.";
  }

  if (status === 409) {
    return "This operation conflicts with the current data.";
  }

  if (status === 422) {
    return "Please check the submitted information.";
  }

  if (status >= 500) {
    return "A server error occurred. Please try again.";
  }

  return fallback;
}
