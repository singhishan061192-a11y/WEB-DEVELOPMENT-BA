import React, { useMemo, useState } from "react";
import {
  Bookmark,
  Cake,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Heart,
  Plus,
  Wand2,
} from "lucide-react";
import type { EnrichedEvent, EventType } from "../types/tracker.ts";
import { formatIsoDate, parseLocalDateParts } from "../utils/dateUtils.ts";

interface CalendarViewProps {
  enrichedEvents: EnrichedEvent[];
  onOpenWishStudio: (item: EnrichedEvent) => void;
  onToggleWishSent: (eventId: string, year: number) => void;
  onEditEvent: (item: EnrichedEvent) => void;
  onAddEvent: (prefillDate?: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getCalendarMarkerStyle(eventType: EventType): string {
  if (eventType === "Birthday") {
    return "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60";
  }
  if (eventType === "Anniversary") {
    return "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60";
  }
  return "bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/60";
}

function SmallTypeIcon({ eventType }: { eventType: EventType }) {
  if (eventType === "Birthday") return <Cake className="w-3 h-3 shrink-0" />;
  if (eventType === "Anniversary") return <Heart className="w-3 h-3 shrink-0" />;
  return <Bookmark className="w-3 h-3 shrink-0" />;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  enrichedEvents,
  onOpenWishStudio,
  onToggleWishSent,
  onEditEvent,
  onAddEvent,
}) => {
  const today = new Date();
  const [cursorMonth, setCursorMonth] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDay, setSelectedDay] = useState<number | null>(today.getDate());

  const viewYear = cursorMonth.getFullYear();
  const viewMonth = cursorMonth.getMonth(); // 0-indexed

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

  // Map events to days within the currently displayed month/year
  const eventsByDay = useMemo(() => {
    const map = new Map<number, EnrichedEvent[]>();
    const isLeap = (viewYear % 4 === 0 && viewYear % 100 !== 0) || viewYear % 400 === 0;

    for (const item of enrichedEvents) {
      const { month, day } = parseLocalDateParts(item.event.eventDate);
      if (month - 1 === viewMonth) {
        const effectiveDay = month === 2 && day === 29 && !isLeap ? 28 : Math.min(day, daysInMonth);
        const list = map.get(effectiveDay) ?? [];
        list.push(item);
        map.set(effectiveDay, list);
      }
    }
    return map;
  }, [enrichedEvents, viewYear, viewMonth, daysInMonth]);

  const monthEventsList = useMemo(() => {
    const all: { day: number; item: EnrichedEvent }[] = [];
    Array.from(eventsByDay.entries())
      .sort((a, b) => a[0] - b[0])
      .forEach(([day, list]) => {
        list.forEach((item) => all.push({ day, item }));
      });
    return all;
  }, [eventsByDay]);

  const selectedDayEvents = selectedDay ? eventsByDay.get(selectedDay) ?? [] : [];

  const prevMonth = () => {
    setCursorMonth(new Date(viewYear, viewMonth - 1, 1));
    setSelectedDay(null);
  };

  const nextMonth = () => {
    setCursorMonth(new Date(viewYear, viewMonth + 1, 1));
    setSelectedDay(null);
  };

  const goToday = () => {
    const now = new Date();
    setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDay(now.getDate());
  };

  const monthLabel = cursorMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const cells: Array<{ day: number | null }> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });
  while (cells.length % 7 !== 0) cells.push({ day: null });

  const selectedDateIso =
    selectedDay !== null ? formatIsoDate(new Date(viewYear, viewMonth, selectedDay)) : undefined;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Calendar Grid */}
      <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {/* Calendar Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-slate-50">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                <Cake className="w-3 h-3" /> Birthday
              </span>
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <Heart className="w-3 h-3" /> Anniversary
              </span>
              <span className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 font-medium">
                <Bookmark className="w-3 h-3" /> Custom
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Day of Week Labels */}
        <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-900/50">
          {WEEKDAYS.map((dayName) => (
            <div
              key={dayName}
              className="py-2 text-center text-xs font-medium text-zinc-500 dark:text-slate-400"
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Calendar Cells */}
        <div className="grid grid-cols-7 divide-x divide-y divide-zinc-200/80 dark:divide-slate-800">
          {cells.map((cell, index) => {
            if (cell.day === null) {
              return (
                <div
                  key={`empty-${index}`}
                  className="min-h-[78px] sm:min-h-[96px] bg-zinc-50/40 dark:bg-slate-950/30"
                />
              );
            }

            const dayNumber = cell.day;
            const dayEvents = eventsByDay.get(dayNumber) ?? [];
            const isToday =
              today.getFullYear() === viewYear &&
              today.getMonth() === viewMonth &&
              today.getDate() === dayNumber;
            const isSelected = selectedDay === dayNumber;

            return (
              <div
                key={dayNumber}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDay(dayNumber)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedDay(dayNumber);
                  }
                }}
                className={`min-h-[78px] sm:min-h-[96px] p-1.5 sm:p-2 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-500 ${
                  isSelected
                    ? "bg-rose-50/60 dark:bg-rose-950/20"
                    : "hover:bg-zinc-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 text-xs font-mono tabular-nums rounded-md ${
                      isToday
                        ? "bg-rose-600 text-white font-semibold"
                        : isSelected
                          ? "font-semibold text-rose-700 dark:text-rose-300"
                          : "text-zinc-700 dark:text-slate-300"
                    }`}
                  >
                    {dayNumber}
                  </span>
                </div>

                <div className="mt-1 space-y-1">
                  {dayEvents.slice(0, 2).map((evt) => (
                    <div
                      key={evt.event.id}
                      className={`px-1.5 py-0.5 text-[11px] font-medium rounded border truncate flex items-center gap-1 ${getCalendarMarkerStyle(
                        evt.event.eventType
                      )}`}
                      title={`${evt.person.fullName} (${evt.displayEventType})`}
                    >
                      <SmallTypeIcon eventType={evt.event.eventType} />
                      <span className="truncate">{evt.person.fullName.split(" ")[0]}</span>
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <p className="text-[10px] font-medium text-zinc-500 dark:text-slate-400 px-1 tabular-nums">
                      +{dayEvents.length - 2} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day / Month Agenda Sidebar */}
      <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
              {selectedDay !== null
                ? new Date(viewYear, viewMonth, selectedDay).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                  })
                : `${monthLabel} Events`}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              {selectedDay !== null
                ? `${selectedDayEvents.length} ${
                    selectedDayEvents.length === 1 ? "celebration" : "celebrations"
                  } on this date`
                : `${monthEventsList.length} ${
                    monthEventsList.length === 1 ? "celebration" : "celebrations"
                  } this month`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAddEvent(selectedDateIso)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Date
          </button>
        </div>

        <div className="divide-y divide-zinc-200 dark:divide-slate-800">
          {selectedDay !== null ? (
            selectedDayEvents.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  No celebrations logged on this date.
                </p>
                {monthEventsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Show all {monthEventsList.length} events in {cursorMonth.toLocaleDateString("en-US", { month: "short" })}
                  </button>
                )}
              </div>
            ) : (
              selectedDayEvents.map((item) => (
                <div key={item.event.id} className="py-3.5 first:pt-1 last:pb-0 space-y-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
                        {item.person.fullName}
                      </p>
                      <span className="text-xs font-medium text-zinc-500 dark:text-slate-400 tabular-nums">
                        {item.countdownLabel}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">
                      {item.displayEventType}
                      {item.milestoneLabel ? ` · ${item.milestoneLabel}` : ""} ·{" "}
                      {item.person.relationship}
                    </p>
                    {item.person.hobbiesOrNotes && (
                      <p className="text-xs text-zinc-600 dark:text-slate-400 mt-1.5">
                        {item.person.hobbiesOrNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
                      onClick={() => onToggleWishSent(item.event.id, item.occurrenceYear)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        item.isWishSentThisYear
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                          : "border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {item.isWishSentThisYear ? "Sent" : "Mark Sent"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditEvent(item)}
                      aria-label={`Edit ${item.person.fullName}`}
                      className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )
          ) : monthEventsList.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500 dark:text-slate-400">
              No celebrations tracked in this month.
            </p>
          ) : (
            monthEventsList.map(({ day, item }) => (
              <div key={item.event.id} className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className="text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <p className="text-sm font-medium text-zinc-900 dark:text-slate-100 group-hover:text-rose-600 dark:group-hover:text-rose-400 truncate">
                    {item.person.fullName}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                    {cursorMonth.toLocaleDateString("en-US", { month: "short" })} {day} ·{" "}
                    {item.displayEventType}
                    {item.milestoneLabel ? ` · ${item.milestoneLabel}` : ""}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWishStudio(item)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Wish
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
