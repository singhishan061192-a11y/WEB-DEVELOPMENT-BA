import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type {
  CelebrationEvent,
  EnrichedEvent,
  EventType,
  Person,
  Relationship,
} from "../types/tracker.ts";

interface EventFormModalProps {
  isOpen: boolean;
  people: Person[];
  editingItem: EnrichedEvent | null;
  prefillPersonId?: string;
  prefillDate?: string;
  onClose: () => void;
  onSave: (payload: {
    eventId?: string;
    personMode: "existing" | "new";
    existingPersonId: string;
    newPerson: Omit<Person, "id">;
    updateExistingPersonNotes?: { id: string; fullName: string; relationship: Relationship; hobbiesOrNotes: string };
    eventType: EventType;
    customLabel?: string;
    eventDate: string;
    hasKnownYear: boolean;
    reminderDaysBefore: number[];
  }) => void;
}

const RELATIONSHIPS: Relationship[] = ["Family", "Friend", "Partner", "Colleague", "Other"];
const EVENT_TYPES: EventType[] = ["Birthday", "Anniversary", "Custom"];
const REMINDER_PRESETS = [
  { label: "Same day", days: 0 },
  { label: "1 day before", days: 1 },
  { label: "3 days before", days: 3 },
  { label: "7 days before", days: 7 },
  { label: "14 days before", days: 14 },
  { label: "30 days before", days: 30 },
];

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  people,
  editingItem,
  prefillPersonId,
  prefillDate,
  onClose,
  onSave,
}) => {
  const [personMode, setPersonMode] = useState<"existing" | "new">("new");
  const [existingPersonId, setExistingPersonId] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState<Relationship>("Friend");
  const [hobbiesOrNotes, setHobbiesOrNotes] = useState("");

  const [eventType, setEventType] = useState<EventType>("Birthday");
  const [customLabel, setCustomLabel] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [hasKnownYear, setHasKnownYear] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number[]>([0, 1, 7]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editingItem) {
      setPersonMode("existing");
      setExistingPersonId(editingItem.person.id);
      setFullName(editingItem.person.fullName);
      setRelationship(editingItem.person.relationship);
      setHobbiesOrNotes(editingItem.person.hobbiesOrNotes);
      setEventType(editingItem.event.eventType);
      setCustomLabel(editingItem.event.customLabel ?? "");
      setEventDate(editingItem.event.eventDate);
      setHasKnownYear(editingItem.event.hasKnownYear !== false);
      setReminderDaysBefore(editingItem.event.reminderDaysBefore ?? [0, 1, 7]);
    } else {
      const hasPeople = people.length > 0;
      if (prefillPersonId && people.some((p) => p.id === prefillPersonId)) {
        const p = people.find((item) => item.id === prefillPersonId)!;
        setPersonMode("existing");
        setExistingPersonId(p.id);
        setFullName(p.fullName);
        setRelationship(p.relationship);
        setHobbiesOrNotes(p.hobbiesOrNotes);
      } else {
        setPersonMode(hasPeople ? "new" : "new");
        setExistingPersonId(people[0]?.id ?? "");
        setFullName("");
        setRelationship("Friend");
        setHobbiesOrNotes("");
      }
      setEventType("Birthday");
      setCustomLabel("");
      setEventDate(prefillDate ?? new Date().toISOString().slice(0, 10));
      setHasKnownYear(true);
      setReminderDaysBefore([0, 1, 7]);
    }
  }, [isOpen, editingItem, prefillPersonId, prefillDate, people]);

  useEffect(() => {
    if (personMode === "existing" && existingPersonId) {
      const match = people.find((p) => p.id === existingPersonId);
      if (match) {
        setFullName(match.fullName);
        setRelationship(match.relationship);
        setHobbiesOrNotes(match.hobbiesOrNotes);
      }
    }
  }, [personMode, existingPersonId, people]);

  if (!isOpen) return null;

  const toggleReminderDay = (days: number) => {
    setReminderDaysBefore((prev) =>
      prev.includes(days) ? prev.filter((d) => d !== days) : [...prev, days].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (personMode === "new" && !fullName.trim()) {
      setError("Please enter the person's name.");
      return;
    }
    if (personMode === "existing" && !existingPersonId) {
      setError("Please select a contact.");
      return;
    }
    if (!eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      setError("Please choose a valid date.");
      return;
    }
    if (eventType === "Custom" && !customLabel.trim()) {
      setError("Please provide a title for the custom event (e.g., Work Anniversary).");
      return;
    }

    onSave({
      eventId: editingItem?.event.id,
      personMode,
      existingPersonId,
      newPerson: {
        fullName: fullName.trim(),
        relationship,
        hobbiesOrNotes: hobbiesOrNotes.trim(),
      },
      updateExistingPersonNotes:
        personMode === "existing" && existingPersonId
          ? {
              id: existingPersonId,
              fullName: fullName.trim() || "Unnamed Contact",
              relationship,
              hobbiesOrNotes: hobbiesOrNotes.trim(),
            }
          : undefined,
      eventType,
      customLabel: eventType === "Custom" ? customLabel.trim() : undefined,
      eventDate,
      hasKnownYear,
      reminderDaysBefore,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-zinc-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <h2 id="event-modal-title" className="text-base font-semibold text-zinc-900 dark:text-slate-50">
            {editingItem ? "Edit Celebration" : "Log Celebration"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-lg text-zinc-500 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1">
          {error && (
            <div className="p-3 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
              {error}
            </div>
          )}

          {/* Person Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700 dark:text-slate-300">
                Person
              </span>
              {people.length > 0 && !editingItem && (
                <div className="inline-flex p-0.5 rounded-lg bg-zinc-100 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setPersonMode("new")}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      personMode === "new"
                        ? "bg-white dark:bg-slate-900 text-zinc-900 dark:text-slate-50 shadow-xs"
                        : "text-zinc-600 dark:text-slate-400"
                    }`}
                  >
                    New Person
                  </button>
                  <button
                    type="button"
                    onClick={() => setPersonMode("existing")}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      personMode === "existing"
                        ? "bg-white dark:bg-slate-900 text-zinc-900 dark:text-slate-50 shadow-xs"
                        : "text-zinc-600 dark:text-slate-400"
                    }`}
                  >
                    Existing Contact
                  </button>
                </div>
              )}
            </div>

            {personMode === "existing" && people.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                  Select Contact
                </label>
                <select
                  value={existingPersonId}
                  onChange={(e) => setExistingPersonId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                >
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.relationship})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Maya Lin"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                  Relationship
                </label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as Relationship)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                >
                  {RELATIONSHIPS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                Hobbies &amp; Personal Notes (optional)
              </label>
              <textarea
                rows={2}
                value={hobbiesOrNotes}
                onChange={(e) => setHobbiesOrNotes(e.target.value)}
                placeholder="Interests, shared memories, inside jokes for personalized AI wishes..."
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>
          </div>

          <hr className="border-zinc-200 dark:border-slate-800" />

          {/* Event Details */}
          <div className="space-y-4">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-slate-300">
              Celebration Details
            </span>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1.5">
                Event Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {EVENT_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEventType(t)}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      eventType === t
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-white dark:bg-slate-950 text-zinc-700 dark:text-slate-300 border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {eventType === "Custom" && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                  Custom Event Label
                </label>
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="e.g., Work Anniversary, Graduation Day"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400">
                Original Date (YYYY-MM-DD)
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
              <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-slate-400 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={hasKnownYear}
                  onChange={(e) => setHasKnownYear(e.target.checked)}
                  className="rounded border-zinc-300 dark:border-slate-600 text-rose-600 focus:ring-rose-500"
                />
                Calculate age / anniversary milestone from this year
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1.5">
                Reminder Windows
              </label>
              <div className="flex flex-wrap gap-2">
                {REMINDER_PRESETS.map((preset) => {
                  const active = reminderDaysBefore.includes(preset.days);
                  return (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => toggleReminderDay(preset.days)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-900 border-zinc-900 dark:border-slate-100"
                          : "bg-white dark:bg-slate-950 text-zinc-600 dark:text-slate-300 border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              {editingItem ? "Save Changes" : "Save Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
