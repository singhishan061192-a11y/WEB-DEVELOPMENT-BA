import React, { useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2, UserPlus, Wand2 } from "lucide-react";
import type { EnrichedEvent, Person, Relationship } from "../types/tracker.ts";
import { formatReadableDate } from "../utils/dateUtils.ts";

interface ContactsViewProps {
  people: Person[];
  enrichedEvents: EnrichedEvent[];
  onSavePerson: (person: Omit<Person, "id">, existingId?: string) => void;
  onDeletePerson: (personId: string) => void;
  onAddEventForPerson: (personId: string) => void;
  onOpenWishStudio: (item: EnrichedEvent) => void;
}

const RELATIONSHIPS: Relationship[] = ["Family", "Friend", "Partner", "Colleague", "Other"];

export const ContactsView: React.FC<ContactsViewProps> = ({
  people,
  enrichedEvents,
  onSavePerson,
  onDeletePerson,
  onAddEventForPerson,
  onOpenWishStudio,
}) => {
  const [search, setSearch] = useState("");
  const [relationshipFilter, setRelationshipFilter] = useState<Relationship | "All">("All");
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState<Relationship>("Friend");
  const [hobbiesOrNotes, setHobbiesOrNotes] = useState("");
  const [formError, setFormError] = useState("");

  const eventsByPerson = useMemo(() => {
    const map = new Map<string, EnrichedEvent[]>();
    for (const item of enrichedEvents) {
      const list = map.get(item.person.id) ?? [];
      list.push(item);
      map.set(item.person.id, list);
    }
    return map;
  }, [enrichedEvents]);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people
      .filter((p) => {
        if (relationshipFilter !== "All" && p.relationship !== relationshipFilter) return false;
        if (q) {
          const hay = `${p.fullName} ${p.relationship} ${p.hobbiesOrNotes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [people, search, relationshipFilter]);

  const openCreate = () => {
    setEditingPerson(null);
    setFullName("");
    setRelationship("Friend");
    setHobbiesOrNotes("");
    setFormError("");
    setIsCreating(true);
  };

  const openEdit = (person: Person) => {
    setIsCreating(false);
    setEditingPerson(person);
    setFullName(person.fullName);
    setRelationship(person.relationship);
    setHobbiesOrNotes(person.hobbiesOrNotes);
    setFormError("");
  };

  const closeForm = () => {
    setIsCreating(false);
    setEditingPerson(null);
    setFormError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setFormError("Please enter a contact name.");
      return;
    }
    onSavePerson(
      {
        fullName: fullName.trim(),
        relationship,
        hobbiesOrNotes: hobbiesOrNotes.trim(),
      },
      editingPerson?.id
    );
    closeForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts or interests..."
              aria-label="Search contacts"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <select
            aria-label="Filter contacts by relationship"
            value={relationshipFilter}
            onChange={(e) => setRelationshipFilter(e.target.value as Relationship | "All")}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
          >
            <option value="All">All Relationships</option>
            {RELATIONSHIPS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-zinc-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add Contact
        </button>
      </div>

      {/* Inline Add / Edit Contact Panel */}
      {(isCreating || editingPerson) && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
              {editingPerson ? `Edit ${editingPerson.fullName}` : "New Contact"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-xs text-zinc-500 dark:text-slate-400 hover:text-zinc-900 dark:hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{formError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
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
              <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
                Relationship
              </label>
              <select
                value={relationship}
                onChange={(e) => setRelationship(e.target.value as Relationship)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
              Hobbies, Interests &amp; Personal Notes
            </label>
            <textarea
              rows={2}
              value={hobbiesOrNotes}
              onChange={(e) => setHobbiesOrNotes(e.target.value)}
              placeholder="Used to personalize Gemini wishes (e.g., loves jazz, gardening, espresso)..."
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              {editingPerson ? "Save Contact" : "Create Contact"}
            </button>
          </div>
        </form>
      )}

      {/* Contacts List */}
      {filteredPeople.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-zinc-800 dark:text-slate-200">
            No contacts found
          </p>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Add people you care about along with their interests for tailored wish suggestions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPeople.map((person) => {
            const personEvents = eventsByPerson.get(person.id) ?? [];
            const isConfirming = confirmDeleteId === person.id;

            return (
              <div
                key={person.id}
                className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
                        {person.fullName}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">
                        {person.relationship} · {personEvents.length}{" "}
                        {personEvents.length === 1 ? "tracked date" : "tracked dates"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(person)}
                        aria-label={`Edit ${person.fullName}`}
                        className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePerson(person.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(person.id)}
                          aria-label={`Delete ${person.fullName}`}
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {person.hobbiesOrNotes && (
                    <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed">
                      {person.hobbiesOrNotes}
                    </p>
                  )}

                  {personEvents.length > 0 && (
                    <div className="pt-2 border-t border-zinc-100 dark:border-slate-800 space-y-2">
                      {personEvents.map((evt) => (
                        <div
                          key={evt.event.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 truncate text-zinc-700 dark:text-slate-300">
                            <span className="font-medium">{evt.displayEventType}</span>
                            {evt.milestoneLabel ? ` (${evt.milestoneLabel})` : ""} ·{" "}
                            <span className="tabular-nums">
                              {formatReadableDate(evt.nextOccurrence)}
                            </span>{" "}
                            ·{" "}
                            <span className="text-zinc-500 dark:text-slate-400 tabular-nums">
                              {evt.countdownLabel}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenWishStudio(evt)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Wand2 className="w-3 h-3" />
                            Wish
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onAddEventForPerson(person.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Event for {person.fullName.split(" ")[0]}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
