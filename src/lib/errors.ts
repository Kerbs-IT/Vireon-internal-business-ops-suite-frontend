import axios from "axios";

/** First validation error, else the server message, else a fallback. */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong.",
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    return (
      (data?.errors && Object.values<string[]>(data.errors)[0]?.[0]) ||
      data?.message ||
      fallback
    );
  }
  return fallback;
}