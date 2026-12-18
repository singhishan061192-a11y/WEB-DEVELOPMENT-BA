export type Relationship = "Family" | "Friend" | "Partner" | "Colleague" | "Other";

export type EventType = "Birthday" | "Anniversary" | "Custom";

export type WishTone = "Heartfelt" | "Funny" | "Short & Casual" | "Formal" | "Poetic";

export type WishLength = "1–2 line text" | "Medium message" | "Long note";

export interface Person {
  id: string;
  fullName: string;
  relationship: Relationship;
  hobbiesOrNotes: string;
}

export interface CelebrationEvent {
  id: string;
  personId: string;
  eventType: EventType;
  customLabel?: string;
  eventDate: string; // YYYY-MM-DD
  hasKnownYear?: boolean; // defaults to true when original year is meaningful
  reminderDaysBefore: number[]; // e.g. [0, 1, 7]
  wishSentYears?: number[]; // years in which wish was marked sent
}

export interface WishTemplate {
  id: string;
  title: string;
  eventType: EventType | "Any";
  tone: WishTone;
  templateText: string;
}

export interface TrackerStore {
  people: Person[];
  events: CelebrationEvent[];
  templates: WishTemplate[];
}

export interface EnrichedEvent {
  event: CelebrationEvent;
  person: Person;
  nextOccurrence: Date;
  occurrenceYear: number;
  daysUntil: number;
  countdownLabel: string;
  milestoneNumber: number | null;
  milestoneLabel: string | null;
  displayEventType: string;
  isDueReminder: boolean;
  isWishSentThisYear: boolean;
}
