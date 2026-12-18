import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Calendar as CalendarIcon,
  Download,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Upload,
  Users,
  X,
} from "lucide-react";
import { CalendarView } from "./components/CalendarView.tsx";
import { ContactsView } from "./components/ContactsView.tsx";
import { DashboardView } from "./components/DashboardView.tsx";
import { EventFormModal } from "./components/EventFormModal.tsx";
import { TemplatesView } from "./components/TemplatesView.tsx";
import { WishStudioDrawer } from "./components/WishStudioDrawer.tsx";
import type {
  CelebrationEvent,
  EnrichedEvent,
  EventType,
  Person,
  Relationship,
  TrackerStore,
  WishTemplate,
} from "./types/tracker.ts";
import { enrichEvent } from "./utils/dateUtils.ts";
import {
  exportTrackerJson,
  loadThemePreference,
  loadTrackerData,
  parseImportedTrackerJson,
  resetToSampleData,
  saveThemePreference,
  saveTrackerData,
} from "./utils/storage.ts";

type ActiveTab = "dashboard" | "calendar" | "contacts" | "templates";

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [store, setStore] = useState<TrackerStore>(() => loadTrackerData());
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [theme, setTheme] = useState<"light" | "dark">(() => loadThemePreference());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals & Drawers
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventItem, setEditingEventItem] = useState<EnrichedEvent | null>(null);
  const [prefillPersonId, setPrefillPersonId] = useState<string | undefined>(undefined);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);

  const [wishTargetItem, setWishTargetItem] = useState<EnrichedEvent | null>(null);
  const [wishStudioOpen, setWishStudioOpen] = useState(false);

  // Import/Export status feedback
  const [statusNotice, setStatusNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Browser notifications permission
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
    return Notification.permission;
  });

  // Persist store changes
  useEffect(() => {
    saveTrackerData(store);
  }, [store]);

  // Sync theme with <html> class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveThemePreference(theme);
  }, [theme]);

  // Enrich & sort all events chronologically by next occurrence
  const enrichedEvents = useMemo(() => {
    const peopleMap = new Map(store.people.map((p) => [p.id, p]));
    const now = new Date();
    const list: EnrichedEvent[] = [];

    for (const evt of store.events) {
      const person = peopleMap.get(evt.personId);
      if (!person) continue;
      list.push(enrichEvent(evt, person, now));
    }

    return list.sort((a, b) => {
      if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
      return a.person.fullName.localeCompare(b.person.fullName);
    });
  }, [store.events, store.people]);

  // Keep wishTargetItem fresh if store updates while studio is open
  const currentWishTarget = useMemo(() => {
    if (!wishTargetItem) return null;
    return enrichedEvents.find((e) => e.event.id === wishTargetItem.event.id) ?? wishTargetItem;
  }, [enrichedEvents, wishTargetItem]);

  // Send browser notification once per day when granted for due reminders
  useEffect(() => {
    if (notificationPermission !== "granted") return;
    const dueTodayOrSoon = enrichedEvents.filter(
      (item) => item.isDueReminder && !item.isWishSentThisYear
    );
    if (dueTodayOrSoon.length === 0) return;

    const todayKey = `bat_notified_${new Date().toISOString().slice(0, 10)}`;
    try {
      if (sessionStorage.getItem(todayKey)) return;
      sessionStorage.setItem(todayKey, "1");
      const first = dueTodayOrSoon[0];
      const title =
        dueTodayOrSoon.length === 1
          ? `${first.person.fullName} — ${first.displayEventType} (${first.countdownLabel})`
          : `${dueTodayOrSoon.length} upcoming celebrations need your attention`;
      const body =
        dueTodayOrSoon.length === 1
          ? first.milestoneLabel
            ? `${first.milestoneLabel} · Open Wish Studio to send a personal note.`
            : "Open Birthday & Anniversary Tracker to send a wish."
          : dueTodayOrSoon
              .slice(0, 3)
              .map((d) => `${d.person.fullName} (${d.countdownLabel})`)
              .join(", ");
      new Notification(title, { body });
    } catch {
      // Ignore notification errors in restricted contexts
    }
  }, [notificationPermission, enrichedEvents]);

  const showNotice = (type: "ok" | "err", text: string) => {
    setStatusNotice({ type, text });
    setTimeout(() => {
      setStatusNotice((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const handleRequestNotifications = async () => {
    if (!("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === "granted") {
        showNotice("ok", "Browser reminder alerts enabled.");
      }
    } catch {
      // ignore
    }
  };

  const handleToggleWishSent = (eventId: string, year: number) => {
    setStore((prev) => ({
      ...prev,
      events: prev.events.map((evt) => {
        if (evt.id !== eventId) return evt;
        const years = evt.wishSentYears ?? [];
        const nextYears = years.includes(year)
          ? years.filter((y) => y !== year)
          : [...years, year];
        return { ...evt, wishSentYears: nextYears };
      }),
    }));
  };

  const handleMarkWishSent = (eventId: string, year: number) => {
    setStore((prev) => ({
      ...prev,
      events: prev.events.map((evt) => {
        if (evt.id !== eventId) return evt;
        const years = evt.wishSentYears ?? [];
        if (years.includes(year)) return evt;
        return { ...evt, wishSentYears: [...years, year] };
      }),
    }));
  };

  const openAddEventModal = (dateStr?: string, personId?: string) => {
    setEditingEventItem(null);
    setPrefillDate(dateStr);
    setPrefillPersonId(personId);
    setEventModalOpen(true);
  };

  const openEditEventModal = (item: EnrichedEvent) => {
    setEditingEventItem(item);
    setPrefillDate(undefined);
    setPrefillPersonId(undefined);
    setEventModalOpen(true);
  };

  const handleSaveEventForm = (payload: {
    eventId?: string;
    personMode: "existing" | "new";
    existingPersonId: string;
    newPerson: Omit<Person, "id">;
    updateExistingPersonNotes?: {
      id: string;
      fullName: string;
      relationship: Relationship;
      hobbiesOrNotes: string;
    };
    eventType: EventType;
    customLabel?: string;
    eventDate: string;
    hasKnownYear: boolean;
    reminderDaysBefore: number[];
  }) => {
    setStore((prev) => {
      let people = [...prev.people];
      let targetPersonId = payload.existingPersonId;

      if (payload.personMode === "new") {
        targetPersonId = createId("person");
        people.push({ id: targetPersonId, ...payload.newPerson });
      } else if (payload.updateExistingPersonNotes) {
        const upd = payload.updateExistingPersonNotes;
        people = people.map((p) =>
          p.id === upd.id
            ? {
                ...p,
                fullName: upd.fullName,
                relationship: upd.relationship,
                hobbiesOrNotes: upd.hobbiesOrNotes,
              }
            : p
        );
      }

      let events = [...prev.events];
      if (payload.eventId) {
        events = events.map((evt) =>
          evt.id === payload.eventId
            ? {
                ...evt,
                personId: targetPersonId,
                eventType: payload.eventType,
                customLabel: payload.customLabel,
                eventDate: payload.eventDate,
                hasKnownYear: payload.hasKnownYear,
                reminderDaysBefore: payload.reminderDaysBefore,
              }
            : evt
        );
      } else {
        const newEvent: CelebrationEvent = {
          id: createId("evt"),
          personId: targetPersonId,
          eventType: payload.eventType,
          customLabel: payload.customLabel,
          eventDate: payload.eventDate,
          hasKnownYear: payload.hasKnownYear,
          reminderDaysBefore: payload.reminderDaysBefore,
          wishSentYears: [],
        };
        events.push(newEvent);
      }

      return { ...prev, people, events };
    });
    showNotice("ok", payload.eventId ? "Celebration updated." : "Celebration logged.");
  };

  const handleDeleteEvent = (eventId: string) => {
    setStore((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== eventId),
    }));
    showNotice("ok", "Event removed.");
  };

  const handleSavePerson = (personData: Omit<Person, "id">, existingId?: string) => {
    setStore((prev) => {
      if (existingId) {
        return {
          ...prev,
          people: prev.people.map((p) => (p.id === existingId ? { ...p, ...personData } : p)),
        };
      }
      return {
        ...prev,
        people: [...prev.people, { id: createId("person"), ...personData }],
      };
    });
    showNotice("ok", existingId ? "Contact updated." : "Contact added.");
  };

  const handleDeletePerson = (personId: string) => {
    setStore((prev) => ({
      ...prev,
      people: prev.people.filter((p) => p.id !== personId),
      events: prev.events.filter((e) => e.personId !== personId),
    }));
    showNotice("ok", "Contact and associated events removed.");
  };

  const handleSaveTemplate = (tplData: Omit<WishTemplate, "id">, existingId?: string) => {
    setStore((prev) => {
      if (existingId) {
        return {
          ...prev,
          templates: prev.templates.map((t) => (t.id === existingId ? { ...t, ...tplData } : t)),
        };
      }
      return {
        ...prev,
        templates: [{ id: createId("tpl"), ...tplData }, ...prev.templates],
      };
    });
    showNotice("ok", existingId ? "Template updated." : "Saved to Wish Templates.");
  };

  const handleDeleteTemplate = (templateId: string) => {
    setStore((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== templateId),
    }));
    showNotice("ok", "Template deleted.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const imported = parseImportedTrackerJson(text);
      setStore(imported);
      showNotice(
        "ok",
        `Imported ${imported.people.length} contacts and ${imported.events.length} events.`
      );
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Failed to import JSON.");
    }
  };

  const handleResetSamples = () => {
    const fresh = resetToSampleData();
    setStore(fresh);
    showNotice("ok", "Restored the 6 starter celebrations.");
  };

  const openWishStudio = (item: EnrichedEvent) => {
    setWishTargetItem(item);
    setWishStudioOpen(true);
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "calendar", label: "Calendar", icon: CalendarIcon },
    { id: "contacts", label: "All Contacts", icon: Users },
    { id: "templates", label: "Saved Templates", icon: Bookmark },
  ];

  const pageHeading: Record<ActiveTab, { title: string; subtitle: string }> = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Upcoming birthdays, anniversaries, and active reminders",
    },
    calendar: {
      title: "Calendar",
      subtitle: "Monthly celebration view with milestone details",
    },
    contacts: {
      title: "All Contacts",
      subtitle: "Manage people, relationships, and personal notes for wishes",
    },
    templates: {
      title: "Saved Templates",
      subtitle: "Reusable wish templates for instant offline messaging",
    },
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-slate-950 text-zinc-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-16 px-6 flex items-center border-b border-zinc-200 dark:border-slate-800">
          <span className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-slate-50 whitespace-nowrap">
            Celebrate &amp; Track
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                    : "text-zinc-600 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800/70 hover:text-zinc-900 dark:hover:text-slate-100"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Theme + JSON Backup */}
        <div className="p-4 border-t border-zinc-200 dark:border-slate-800 space-y-2.5">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <span>{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
            {theme === "dark" ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => exportTrackerJson(store)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetSamples}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Sample Entries
          </button>
        </div>
      </aside>

      {/* Hidden File Input for JSON Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className="hidden"
        aria-label="Import JSON backup"
      />

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-zinc-200 dark:border-slate-800 h-full flex flex-col z-10">
            <div className="h-14 px-5 flex items-center justify-between border-b border-zinc-200 dark:border-slate-800">
              <span className="font-display text-sm font-bold text-zinc-900 dark:text-slate-50">
                Celebrate &amp; Track
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-zinc-500 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                        : "text-zinc-600 dark:text-slate-400"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-zinc-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200"
              >
                <span>{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
                {theme === "dark" ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => exportTrackerJson(store)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="h-16 px-4 sm:px-8 border-b border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-slate-50 truncate">
                {pageHeading[activeTab].title}
              </h1>
              <p className="hidden sm:block text-xs text-zinc-500 dark:text-slate-400 truncate">
                {pageHeading[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label="Toggle light or dark theme"
              className="lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => openAddEventModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </button>
          </div>
        </header>

        {/* Subtle Status Notice Toast */}
        {statusNotice && (
          <div className="px-4 sm:px-8 pt-4 max-w-6xl w-full mx-auto">
            <div
              role="status"
              className={`px-4 py-2.5 text-xs font-medium rounded-lg border ${
                statusNotice.type === "err"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900"
                  : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
              }`}
            >
              {statusNotice.text}
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === "dashboard" && (
            <DashboardView
              enrichedEvents={enrichedEvents}
              totalContacts={store.people.length}
              notificationPermission={notificationPermission}
              onRequestNotifications={handleRequestNotifications}
              onToggleWishSent={handleToggleWishSent}
              onOpenWishStudio={openWishStudio}
              onAddEvent={(dateStr) => openAddEventModal(dateStr)}
              onEditEvent={openEditEventModal}
              onDeleteEvent={handleDeleteEvent}
            />
          )}

          {activeTab === "calendar" && (
            <CalendarView
              enrichedEvents={enrichedEvents}
              onOpenWishStudio={openWishStudio}
              onToggleWishSent={handleToggleWishSent}
              onEditEvent={openEditEventModal}
              onAddEvent={(dateStr) => openAddEventModal(dateStr)}
            />
          )}

          {activeTab === "contacts" && (
            <ContactsView
              people={store.people}
              enrichedEvents={enrichedEvents}
              onSavePerson={handleSavePerson}
              onDeletePerson={handleDeletePerson}
              onAddEventForPerson={(personId) => openAddEventModal(undefined, personId)}
              onOpenWishStudio={openWishStudio}
            />
          )}

          {activeTab === "templates" && (
            <TemplatesView
              templates={store.templates}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Event Modal Drawer */}
      <EventFormModal
        isOpen={eventModalOpen}
        people={store.people}
        editingItem={editingEventItem}
        prefillPersonId={prefillPersonId}
        prefillDate={prefillDate}
        onClose={() => setEventModalOpen(false)}
        onSave={handleSaveEventForm}
      />

      {/* Gemini Wish Studio Drawer */}
      <WishStudioDrawer
        isOpen={wishStudioOpen}
        targetItem={currentWishTarget}
        templates={store.templates}
        onClose={() => setWishStudioOpen(false)}
        onSaveTemplate={(tpl) => handleSaveTemplate(tpl)}
        onMarkWishSent={handleMarkWishSent}
      />
    </div>
  );
}
