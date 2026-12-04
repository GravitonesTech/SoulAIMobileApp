/** How a chat's approach is named in the app. "default" (or none) is just a chat with Soul. */
export const isDefaultApproach = (type?: string | null) => !type || type.toLowerCase() === "default";

/** Subtitle in lists: "Chat with Soul", or e.g. "Cbt Therapy" for a chosen approach. */
export function therapyLabel(type?: string | null) {
  if (isDefaultApproach(type)) return "Chat with Soul";
  return (
    type!
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") + " Therapy"
  );
}

/** Name on the chat's approach chip: "Default", or the approach name. */
export function approachName(type?: string | null, name?: string | null) {
  if (isDefaultApproach(type)) return "Default";
  return name || therapyLabel(type);
}
