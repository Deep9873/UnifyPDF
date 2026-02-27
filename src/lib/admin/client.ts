export function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const cookies = document.cookie.split(";").map((x) => x.trim());
  const tokenCookie = cookies.find((c) => c.startsWith("csrf_token="));
  if (!tokenCookie) return "";
  return decodeURIComponent(tokenCookie.split("=")[1] || "");
}

export function adminJsonHeaders(): HeadersInit {
  const token = getCsrfToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { "x-csrf-token": token } : {}),
  };
}

