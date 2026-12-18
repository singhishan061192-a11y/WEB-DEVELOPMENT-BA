import type { TrackerStore } from "../types/tracker.ts";
import { formatIsoDate, startOfLocalDay } from "../utils/dateUtils.ts";

function shiftedDateWithOriginYear(daysFromToday: number, yearsAgo: number, now: Date): string {
  const today = startOfLocalDay(now);
  const target = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysFromToday);
  const originYear = target.getFullYear() - yearsAgo;
  const month = target.getMonth();
  const day = target.getDate();
  const adjusted = new Date(originYear, month, day);
  return formatIsoDate(adjusted);
}

export function createInitialSeedData(now = new Date()): TrackerStore {
  return {
    people: [
      {
        id: "person-maya",
        fullName: "Maya Lin",
        relationship: "Friend",
        hobbiesOrNotes: "Loves pour-over coffee, indie vinyl records, and weekend trail running.",
      },
      {
        id: "person-priya-rohan",
        fullName: "Priya & Rohan Kapoor",
        relationship: "Family",
        hobbiesOrNotes: "Got married in Udaipur; love cooking homemade pasta and mountain road trips.",
      },
      {
        id: "person-elena",
        fullName: "Elena Alvarez",
        relationship: "Partner",
        hobbiesOrNotes: "Architectural photography, wheel-thrown ceramics, and dark roast espresso.",
      },
      {
        id: "person-marcus",
        fullName: "Marcus Vance",
        relationship: "Colleague",
        hobbiesOrNotes: "Design systems mentor, gravel cycling, and single-origin espresso.",
      },
      {
        id: "person-david-sarah",
        fullName: "David & Sarah Chen",
        relationship: "Family",
        hobbiesOrNotes: "Classical piano recitals, heirloom tomato gardening, and Sunday dim sum.",
      },
      {
        id: "person-liam",
        fullName: "Liam O'Connor",
        relationship: "Friend",
        hobbiesOrNotes: "Marathon training, classic sci-fi novels, and baking sourdough.",
      },
    ],
    events: [
      {
        id: "evt-maya-bday",
        personId: "person-maya",
        eventType: "Birthday",
        eventDate: shiftedDateWithOriginYear(0, 29, now),
        hasKnownYear: true,
        reminderDaysBefore: [0, 1, 7],
        wishSentYears: [],
      },
      {
        id: "evt-kapoor-anniv",
        personId: "person-priya-rohan",
        eventType: "Anniversary",
        eventDate: shiftedDateWithOriginYear(2, 5, now),
        hasKnownYear: true,
        reminderDaysBefore: [0, 3, 7],
        wishSentYears: [],
      },
      {
        id: "evt-elena-bday",
        personId: "person-elena",
        eventType: "Birthday",
        eventDate: shiftedDateWithOriginYear(7, 34, now),
        hasKnownYear: true,
        reminderDaysBefore: [0, 1, 7],
        wishSentYears: [],
      },
      {
        id: "evt-marcus-work",
        personId: "person-marcus",
        eventType: "Custom",
        customLabel: "Work Anniversary",
        eventDate: shiftedDateWithOriginYear(12, 3, now),
        hasKnownYear: true,
        reminderDaysBefore: [0, 3],
        wishSentYears: [],
      },
      {
        id: "evt-chen-anniv",
        personId: "person-david-sarah",
        eventType: "Anniversary",
        eventDate: shiftedDateWithOriginYear(23, 15, now),
        hasKnownYear: true,
        reminderDaysBefore: [0, 7],
        wishSentYears: [],
      },
      {
        id: "evt-liam-bday",
        personId: "person-liam",
        eventType: "Birthday",
        eventDate: shiftedDateWithOriginYear(38, 30, now),
        hasKnownYear: true,
        reminderDaysBefore: [0, 1, 7],
        wishSentYears: [],
      },
    ],
    templates: [
      {
        id: "tpl-bday-warm",
        title: "Warm Birthday Milestone",
        eventType: "Birthday",
        tone: "Heartfelt",
        templateText:
          "Happy Birthday, {name}! Wishing you the brightest year ahead as you celebrate {milestone}. Hope today brings great company, quiet joy, and plenty of reasons to smile.",
      },
      {
        id: "tpl-anniv-classic",
        title: "Milestone Anniversary Toast",
        eventType: "Anniversary",
        tone: "Heartfelt",
        templateText:
          "Happy {milestone}, {name}! Watching the life and laughter you share is genuinely inspiring. Here is to many more adventures and peaceful mornings together.",
      },
      {
        id: "tpl-bday-short",
        title: "Quick Casual Birthday Text",
        eventType: "Birthday",
        tone: "Short & Casual",
        templateText:
          "Happy Birthday {name}! Huge cheers on {milestone} — let's catch up and celebrate properly soon.",
      },
      {
        id: "tpl-custom-milestone",
        title: "Work & Personal Milestone",
        eventType: "Custom",
        tone: "Formal",
        templateText:
          "Congratulations, {name}, on reaching your {milestone}! Your dedication and steady kindness make a lasting difference every single day.",
      },
    ],
  };
}
