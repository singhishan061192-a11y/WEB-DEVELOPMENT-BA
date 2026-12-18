import { createInitialSeedData } from "../data/seedData.ts";
import type {
  CelebrationEvent,
  EventType,
  Person,
  Relationship,
  TrackerStore,
  WishTemplate,
  WishTone,
} from "../types/tracker.ts";

const STORAGE_KEY = "bat_tracker_store_v1";
const THEME_KEY = "bat_theme";

const VALID_RELATIONSHIPS: Relationship[] = ["Family", "Friend", "Partner", "Colleague", "Other"];
const VALID_EVENT_TYPES: EventType[] = ["Birthday", "Anniversary", "Custom"];
const VALID_TONES: WishTone[] = ["Heartfelt", "Funny", "Short & Casual", "Formal", "Poetic"];

export function loadTrackerData(): TrackerStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialSeedData();
      saveTrackerData(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<TrackerStore>;
    if (
      Array.isArray(parsed.people) &&
      Array.isArray(parsed.events) &&
      Array.isArray(parsed.templates)
    ) {
      return {
        people: parsed.people,
        events: parsed.events,
        templates: parsed.templates,
      };
    }
  } catch {
    // Fall back to clean seed if corrupted
  }
  const seeded = createInitialSeedData();
  saveTrackerData(seeded);
  return seeded;
}

export function saveTrackerData(store: TrackerStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error("Failed to save tracker state to localStorage:", err);
  }
}

export function resetToSampleData(): TrackerStore {
  const seeded = createInitialSeedData();
  saveTrackerData(seeded);
  return seeded;
}

export function loadThemePreference(): "light" | "dark" {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  } catch {
    // ignore
  }
  return "light";
}

export function saveThemePreference(theme: "light" | "dark"): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function exportTrackerJson(store: TrackerStore): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...store,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `birthday-anniversary-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedTrackerJson(rawText: string): TrackerStore {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid backup format.");
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.people) || !Array.isArray(obj.events)) {
    throw new Error("JSON must include 'people' and 'events' arrays.");
  }

  const people: Person[] = obj.people
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
    .map((p, idx) => ({
      id: typeof p.id === "string" && p.id.trim() ? p.id : `imported-person-${idx}`,
      fullName: typeof p.fullName === "string" && p.fullName.trim() ? p.fullName.trim() : "Unnamed Contact",
      relationship: VALID_RELATIONSHIPS.includes(p.relationship as Relationship)
        ? (p.relationship as Relationship)
        : "Other",
      hobbiesOrNotes: typeof p.hobbiesOrNotes === "string" ? p.hobbiesOrNotes : "",
    }));

  const personIds = new Set(people.map((p) => p.id));

  const events: CelebrationEvent[] = obj.events
    .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === "object"))
    .filter((e) => typeof e.personId === "string" && personIds.has(e.personId))
    .map((e, idx) => ({
      id: typeof e.id === "string" && e.id.trim() ? e.id : `imported-evt-${idx}`,
      personId: e.personId as string,
      eventType: VALID_EVENT_TYPES.includes(e.eventType as EventType)
        ? (e.eventType as EventType)
        : "Birthday",
      customLabel: typeof e.customLabel === "string" ? e.customLabel : undefined,
      eventDate:
        typeof e.eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.eventDate)
          ? e.eventDate
          : "2000-01-01",
      hasKnownYear: typeof e.hasKnownYear === "boolean" ? e.hasKnownYear : true,
      reminderDaysBefore: Array.isArray(e.reminderDaysBefore)
        ? e.reminderDaysBefore.filter((n): n is number => typeof n === "number" && n >= 0)
        : [0, 1, 7],
      wishSentYears: Array.isArray(e.wishSentYears)
        ? e.wishSentYears.filter((n): n is number => typeof n === "number")
        : [],
    }));

  const templates: WishTemplate[] = Array.isArray(obj.templates)
    ? obj.templates
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object"))
        .map((t, idx) => ({
          id: typeof t.id === "string" && t.id.trim() ? t.id : `imported-tpl-${idx}`,
          title: typeof t.title === "string" && t.title.trim() ? t.title : "Imported Template",
          eventType:
            t.eventType === "Any" || VALID_EVENT_TYPES.includes(t.eventType as EventType)
              ? (t.eventType as EventType | "Any")
              : "Any",
          tone: VALID_TONES.includes(t.tone as WishTone) ? (t.tone as WishTone) : "Heartfelt",
          templateText: typeof t.templateText === "string" ? t.templateText : "",
        }))
        .filter((t) => t.templateText.trim().length > 0)
    : [];

  return { people, events, templates };
}
