// Dates are stored as UTC midnight (from <input type="date">), so always format in
// UTC — otherwise servers west of UTC would display the previous day.
export function formatDate(date: Date, month: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month,
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
