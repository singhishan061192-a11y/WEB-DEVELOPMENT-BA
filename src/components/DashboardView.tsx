import React, { useMemo, useState } from "react";
import {
  Bell,
  BellOff,
  Bookmark,
  Cake,
  Calendar as CalendarIcon,
  Check,
  Edit3,
  Heart,
  List,
  Plus,
  Search,
  Send,
  Trash2,
  Wand2,
} from "lucide-react";
import type { EnrichedEvent, EventType, Relationship } from "../types/tracker.ts";
import { formatReadableDate } from "../utils/dateUtils.ts";
import { CalendarView } from "./CalendarView.tsx";

interface DashboardViewProps {
  enrichedEvents: EnrichedEvent[];
  totalContacts: number;
  notificationPermission: NotificationPermission | "unsupported";
  onRequestNotifications: () => void;
  onToggleWishSent: (eventId: string, year: number) => void;
  onOpenWishStudio: (item: EnrichedEvent) => void;
  onAddEvent: (prefillDate?: string) => void;
  onEditEvent: (item: EnrichedEvent) => void;
  onDeleteEvent: (eventId: string) => void;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getEventAccentText(eventType: EventType): string {
  if (eventType === "Birthday") return "text-rose-600 dark:text-rose-400";
  if (eventType === "Anniversary") return "text-amber-600 dark:text-amber-400";
  return "text-teal-600 dark:text-teal-400";
}

function EventTypeIcon({ eventType }: { eventType: EventType }) {
  if (eventType === "Birthday") {
    return <Cake className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />;
  }
  if (eventType === "Anniversary") {
    return <Heart className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
  }
  return <Bookmark className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  enrichedEvents,
  totalContacts,
  notificationPermission,
  onRequestNotifications,
  onToggleWishSent,
  onOpenWishStudio,
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
}) => {
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<EventType | "All">("All");
  const [filterRelationship, setFilterRelationship] = useState<Relationship | "All">("All");
  const [filterMonth, setFilterMonth] = useState<string>("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todaysEvents = useMemo(
    () => enrichedEvents.filter((e) => e.daysUntil === 0),
    [enrichedEvents]
  );

  const upcoming7Days = useMemo(
    () => enrichedEvents.filter((e) => e.daysUntil >= 0 && e.daysUntil <= 7),
    [enrichedEvents]
  );

  const activeReminders = useMemo(
    () => enrichedEvents.filter((e) => e.isDueReminder),
    [enrichedEvents]
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedEvents.filter((item) => {
      if (filterType !== "All" && item.event.eventType !== filterType) return false;
      if (filterRelationship !== "All" && item.person.relationship !== filterRelationship) {
        return false;
      }
      if (filterMonth !== "All") {
        const monthIdx = Number.parseInt(filterMonth, 10);
        if (item.nextOccurrence.getMonth() !== monthIdx) return false;
      }
      if (q) {
        const hay = [
          item.person.fullName,
          item.person.hobbiesOrNotes,
          item.person.relationship,
          item.displayEventType,
          item.milestoneLabel ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedEvents, searchQuery, filterType, filterRelationship, filterMonth]);

  const nextUpcomingEvent = enrichedEvents[0];

  return (
    <div className="space-y-8">
      {/* Summary KPI Row */}
      <section aria-label="Summary metrics" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">
            Today&apos;s Celebrations
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-slate-50 tabular-nums">
            {todaysEvents.length}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-slate-400 truncate">
            {todaysEvents.length > 0
              ? todaysEvents.map((t) => t.person.fullName).join(", ")
              : "No celebrations scheduled today"}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">
            Upcoming in 7 Days
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-slate-50 tabular-nums">
            {upcoming7Days.length}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-slate-400 truncate">
            {nextUpcomingEvent
              ? `Next: ${nextUpcomingEvent.person.fullName} (${nextUpcomingEvent.countdownLabel})`
              : "Add an event to track countdowns"}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-slate-400">
            Total Tracked Events
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-slate-50 tabular-nums">
            {enrichedEvents.length}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
            Across {totalContacts} {totalContacts === 1 ? "contact" : "contacts"}
          </p>
        </div>
      </section>

      {/* Highlighted Smart Reminders */}
      <section aria-label="Smart reminders">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-slate-50">
              Active Reminders
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Celebrations happening today or inside your configured reminder window
            </p>
          </div>

          {notificationPermission !== "unsupported" && (
            <button
              type="button"
              onClick={onRequestNotifications}
              disabled={notificationPermission === "granted"}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                notificationPermission === "granted"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
                  : notificationPermission === "denied"
                    ? "bg-zinc-100 dark:bg-slate-800 text-zinc-500 dark:text-slate-400 border-zinc-200 dark:border-slate-700"
                    : "bg-white dark:bg-slate-900 text-zinc-700 dark:text-slate-200 border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
              }`}
            >
              {notificationPermission === "denied" ? (
                <BellOff className="w-3.5 h-3.5" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              {notificationPermission === "granted"
                ? "Browser Alerts On"
                : notificationPermission === "denied"
                  ? "Alerts Blocked in Browser"
                  : "Enable Browser Alerts"}
            </button>
          )}
        </div>

        {activeReminders.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl px-5 py-6 text-sm text-zinc-500 dark:text-slate-400">
            All caught up — no events are currently inside your reminder windows.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl divide-y divide-zinc-200 dark:divide-slate-800">
            {activeReminders.map((item) => {
              const isToday = item.daysUntil === 0;
              return (
                <div
                  key={item.event.id}
                  className={`p-4 sm:px-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${
                    isToday ? "bg-rose-50/50 dark:bg-rose-950/15" : ""
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <EventTypeIcon eventType={item.event.eventType} />
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50 truncate">
                        {item.person.fullName}
                      </h3>
                      <span
                        className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          isToday
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {item.countdownLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-600 dark:text-slate-400">
                      <span className={`font-medium ${getEventAccentText(item.event.eventType)}`}>
                        {item.displayEventType}
                      </span>
                      {item.milestoneLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-zinc-800 dark:text-slate-200">
                            {item.milestoneLabel}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatReadableDate(item.nextOccurrence)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.person.relationship}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleWishSent(item.event.id, item.occurrenceYear)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        item.isWishSentThisYear
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                          : "bg-white dark:bg-slate-900 text-zinc-700 dark:text-slate-300 border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {item.isWishSentThisYear ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {item.isWishSentThisYear ? "Wish Sent" : "Mark Wish Sent"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenWishStudio(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Generate Wish
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming List & Calendar Switcher + Filters */}
      <section aria-label="Celebration schedule" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-slate-50">
              Upcoming Celebrations
            </h2>

            {/* Segmented View Toggle */}
            <div
              role="group"
              aria-label="View mode"
              className="inline-flex items-center p-1 bg-zinc-100 dark:bg-slate-800/80 rounded-lg border border-zinc-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === "list"
                    ? "bg-white dark:bg-slate-900 text-zinc-900 dark:text-slate-50 shadow-xs"
                    : "text-zinc-600 dark:text-slate-400 hover:text-zinc-900 dark:hover:text-slate-200"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Upcoming List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("calendar")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === "calendar"
                    ? "bg-white dark:bg-slate-900 text-zinc-900 dark:text-slate-50 shadow-xs"
                    : "text-zinc-600 dark:text-slate-400 hover:text-zinc-900 dark:hover:text-slate-200"
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                Monthly Calendar
              </button>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or notes..."
                aria-label="Search celebrations"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>

            <select
              aria-label="Filter by event type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as EventType | "All")}
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            >
              <option value="All">All Types</option>
              <option value="Birthday">Birthdays</option>
              <option value="Anniversary">Anniversaries</option>
              <option value="Custom">Custom</option>
            </select>

            <select
              aria-label="Filter by relationship"
              value={filterRelationship}
              onChange={(e) => setFilterRelationship(e.target.value as Relationship | "All")}
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            >
              <option value="All">All Relationships</option>
              <option value="Family">Family</option>
              <option value="Friend">Friend</option>
              <option value="Partner">Partner</option>
              <option value="Colleague">Colleague</option>
              <option value="Other">Other</option>
            </select>

            {viewMode === "list" && (
              <select
                aria-label="Filter by month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                <option value="All">All Months</option>
                {MONTHS.map((m, idx) => (
                  <option key={m} value={String(idx)}>
                    {m}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {viewMode === "calendar" ? (
          <CalendarView
            enrichedEvents={filteredEvents}
            onOpenWishStudio={onOpenWishStudio}
            onToggleWishSent={onToggleWishSent}
            onEditEvent={onEditEvent}
            onAddEvent={onAddEvent}
          />
        ) : filteredEvents.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <p className="text-sm font-medium text-zinc-800 dark:text-slate-200">
              {enrichedEvents.length === 0
                ? "No celebrations tracked yet"
                : "No celebrations match your filters"}
            </p>
            <p className="text-xs text-zinc-500 dark:text-slate-400 max-w-md mx-auto">
              {enrichedEvents.length === 0
                ? "Log your first birthday, anniversary, or personal milestone to get countdowns and AI wish prompts."
                : "Try clearing the search bar or resetting the type, relationship, or month filter."}
            </p>
            {enrichedEvents.length === 0 ? (
              <button
                type="button"
                onClick={() => onAddEvent()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Log First Event
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setFilterType("All");
                  setFilterRelationship("All");
                  setFilterMonth("All");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl divide-y divide-zinc-200 dark:divide-slate-800">
            {filteredEvents.map((item) => {
              const isToday = item.daysUntil === 0;
              const isSoon = item.daysUntil > 0 && item.daysUntil <= 7;
              const isConfirmingDelete = confirmDeleteId === item.event.id;
              return (
                <div
                  key={item.event.id}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-zinc-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Date Column */}
                    <div className="w-16 shrink-0 pt-0.5">
                      <p className="text-xs font-mono font-medium text-zinc-900 dark:text-slate-100 tabular-nums">
                        {formatReadableDate(item.nextOccurrence)}
                      </p>
                      <p
                        className={`text-xs font-medium tabular-nums mt-0.5 ${
                          isToday
                            ? "text-rose-600 dark:text-rose-400 font-semibold"
                            : isSoon
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-zinc-500 dark:text-slate-400"
                        }`}
                      >
                        {item.countdownLabel}
                      </p>
                    </div>

                    {/* Person & Event Details */}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <EventTypeIcon eventType={item.event.eventType} />
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
                          {item.person.fullName}
                        </h3>
                        {item.isWishSentThisYear && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <Check className="w-3 h-3" />
                            Sent {item.occurrenceYear}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-slate-400">
                        <span className={`font-medium ${getEventAccentText(item.event.eventType)}`}>
                          {item.displayEventType}
                        </span>
                        {item.milestoneLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-zinc-700 dark:text-slate-200 tabular-nums">
                              {item.milestoneLabel}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{item.person.relationship}</span>
                        {item.event.reminderDaysBefore.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Reminds{" "}
                              {item.event.reminderDaysBefore
                                .slice()
                                .sort((a, b) => a - b)
                                .map((d) => (d === 0 ? "same day" : `${d}d`))
                                .join(", ")}
                            </span>
                          </>
                        )}
                      </div>

                      {item.person.hobbiesOrNotes && (
                        <p className="text-xs text-zinc-600 dark:text-slate-400 line-clamp-1">
                          {item.person.hobbiesOrNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => onToggleWishSent(item.event.id, item.occurrenceYear)}
                      aria-label={item.isWishSentThisYear ? "Unmark wish sent" : "Mark wish sent"}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        item.isWishSentThisYear
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                          : "bg-white dark:bg-slate-900 text-zinc-600 dark:text-slate-300 border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {item.isWishSentThisYear ? "Sent" : "Mark Sent"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenWishStudio(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Generate Wish
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditEvent(item)}
                      aria-label={`Edit ${item.person.fullName}'s ${item.displayEventType}`}
                      className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEvent(item.event.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.event.id)}
                        aria-label={`Delete ${item.person.fullName}'s ${item.displayEventType}`}
                        className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/60 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
