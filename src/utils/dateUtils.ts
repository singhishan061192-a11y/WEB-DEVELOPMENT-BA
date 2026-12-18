import type { CelebrationEvent, EnrichedEvent, Person } from "../types/tracker.ts";

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function parseLocalDateParts(dateStr: string): { year: number; month: number; day: number } {
  const parts = dateStr.split("-").map((n) => Number.parseInt(n, 10));
  const year = Number.isFinite(parts[0]) ? parts[0] : 2000;
  const month = Number.isFinite(parts[1]) ? Math.min(12, Math.max(1, parts[1])) : 1;
  const day = Number.isFinite(parts[2]) ? Math.min(31, Math.max(1, parts[2])) : 1;
  return { year, month, day };
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getSafeOccurrenceDate(year: number, month: number, day: number): Date {
  if (month === 2 && day === 29 && !isLeapYear(year)) {
    return new Date(year, 1, 28);
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  return new Date(year, month - 1, Math.min(day, daysInMonth));
}

export function getOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function getNextOccurrence(
  eventDate: string,
  now = new Date()
): { nextOccurrence: Date; daysUntil: number; occurrenceYear: number; originalYear: number } {
  const today = startOfLocalDay(now);
  const { year: originalYear, month, day } = parseLocalDateParts(eventDate);

  let occurrenceYear = today.getFullYear();
  let candidate = getSafeOccurrenceDate(occurrenceYear, month, day);

  if (candidate.getTime() < today.getTime()) {
    occurrenceYear += 1;
    candidate = getSafeOccurrenceDate(occurrenceYear, month, day);
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysUntil = Math.round((candidate.getTime() - today.getTime()) / msPerDay);

  return {
    nextOccurrence: candidate,
    daysUntil,
    occurrenceYear,
    originalYear,
  };
}

export function formatCountdown(daysUntil: number): string {
  if (daysUntil === 0) return "Today!";
  if (daysUntil === 1) return "Tomorrow";
  return `In ${daysUntil} days`;
}

export function getMilestoneInfo(
  event: CelebrationEvent,
  occurrenceYear: number,
  originalYear: number
): { milestoneNumber: number | null; milestoneLabel: string | null } {
  if (event.hasKnownYear === false || originalYear < 1900) {
    return { milestoneNumber: null, milestoneLabel: null };
  }
  const diff = occurrenceYear - originalYear;
  if (diff <= 0) {
    return { milestoneNumber: null, milestoneLabel: null };
  }

  if (event.eventType === "Birthday") {
    return { milestoneNumber: diff, milestoneLabel: `Turning ${diff}` };
  }
  if (event.eventType === "Anniversary") {
    return { milestoneNumber: diff, milestoneLabel: `${getOrdinal(diff)} Anniversary` };
  }
  const label = event.customLabel?.trim();
  return {
    milestoneNumber: diff,
    milestoneLabel: label ? `${getOrdinal(diff)} ${label}` : `${getOrdinal(diff)} Year`,
  };
}

export function enrichEvent(
  event: CelebrationEvent,
  person: Person,
  now = new Date()
): EnrichedEvent {
  const { nextOccurrence, daysUntil, occurrenceYear, originalYear } = getNextOccurrence(
    event.eventDate,
    now
  );
  const { milestoneNumber, milestoneLabel } = getMilestoneInfo(
    event,
    occurrenceYear,
    originalYear
  );

  const displayEventType =
    event.eventType === "Custom" && event.customLabel?.trim()
      ? event.customLabel.trim()
      : event.eventType;

  const reminderSet = event.reminderDaysBefore ?? [0];
  const isDueReminder =
    daysUntil === 0 || reminderSet.some((daysBefore) => daysBefore >= daysUntil);

  const isWishSentThisYear = Boolean(event.wishSentYears?.includes(occurrenceYear));

  return {
    event,
    person,
    nextOccurrence,
    occurrenceYear,
    daysUntil,
    countdownLabel: formatCountdown(daysUntil),
    milestoneNumber,
    milestoneLabel,
    displayEventType,
    isDueReminder,
    isWishSentThisYear,
  };
}

export function formatReadableDate(date: Date, includeYear = false): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

export function interpolateTemplate(
  templateText: string,
  vars: {
    name: string;
    milestone?: string | null;
    relationship?: string;
    eventType?: string;
    notes?: string;
  }
): string {
  let result = templateText;
  result = result.replace(/\{name\}/gi, vars.name);
  if (vars.milestone) {
    result = result.replace(/\{milestone\}/gi, vars.milestone);
  } else {
    result = result
      .replace(/\s*on\s*\{milestone\}/gi, "")
      .replace(/\s*for\s*\{milestone\}/gi, "")
      .replace(/\{milestone\}/gi, "your special day");
  }
  result = result.replace(/\{relationship\}/gi, vars.relationship ?? "");
  result = result.replace(/\{eventType\}/gi, vars.eventType ?? "celebration");
  result = result.replace(/\{notes\}/gi, vars.notes ?? "");
  return result.replace(/\s{2,}/g, " ").trim();
}
