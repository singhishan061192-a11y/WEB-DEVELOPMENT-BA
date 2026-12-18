import React, { useMemo, useState } from "react";
import { Check, Copy, Edit3, Plus, Search, Trash2 } from "lucide-react";
import type { EventType, WishTemplate, WishTone } from "../types/tracker.ts";
import { interpolateTemplate } from "../utils/dateUtils.ts";

interface TemplatesViewProps {
  templates: WishTemplate[];
  onSaveTemplate: (template: Omit<WishTemplate, "id">, existingId?: string) => void;
  onDeleteTemplate: (templateId: string) => void;
}

const EVENT_TYPES: Array<EventType | "Any"> = ["Any", "Birthday", "Anniversary", "Custom"];
const TONES: WishTone[] = ["Heartfelt", "Funny", "Short & Casual", "Formal", "Poetic"];

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  onSaveTemplate,
  onDeleteTemplate,
}) => {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<EventType | "Any" | "All">("All");
  const [isCreating, setIsCreating] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WishTemplate | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState<EventType | "Any">("Birthday");
  const [tone, setTone] = useState<WishTone>("Heartfelt");
  const [templateText, setTemplateText] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (filterType !== "All" && tpl.eventType !== filterType) return false;
      if (q) {
        const hay = `${tpl.title} ${tpl.tone} ${tpl.templateText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [templates, search, filterType]);

  const openCreate = () => {
    setEditingTemplate(null);
    setTitle("");
    setEventType("Birthday");
    setTone("Heartfelt");
    setTemplateText(
      "Happy Birthday, {name}! Wishing you every joy as you celebrate {milestone}."
    );
    setError("");
    setIsCreating(true);
  };

  const openEdit = (tpl: WishTemplate) => {
    setIsCreating(false);
    setEditingTemplate(tpl);
    setTitle(tpl.title);
    setEventType(tpl.eventType);
    setTone(tpl.tone);
    setTemplateText(tpl.templateText);
    setError("");
  };

  const closeForm = () => {
    setIsCreating(false);
    setEditingTemplate(null);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please give this template a title.");
      return;
    }
    if (!templateText.trim()) {
      setError("Please enter template message text.");
      return;
    }
    onSaveTemplate(
      {
        title: title.trim(),
        eventType,
        tone,
        templateText: templateText.trim(),
      },
      editingTemplate?.id
    );
    closeForm();
  };

  const handleCopyPreview = async (tpl: WishTemplate) => {
    const sample = interpolateTemplate(tpl.templateText, {
      name: "Alex",
      milestone: tpl.eventType === "Anniversary" ? "5th Anniversary" : "Turning 30",
      relationship: "Friend",
      eventType: tpl.eventType === "Any" ? "Celebration" : tpl.eventType,
    });
    try {
      await navigator.clipboard.writeText(sample);
      setCopiedId(tpl.id);
      setTimeout(() => setCopiedId((cur) => (cur === tpl.id ? null : cur)), 2000);
    } catch {
      // ignore
    }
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
              placeholder="Search saved templates..."
              aria-label="Search saved templates"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <select
            aria-label="Filter templates by event type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as EventType | "Any" | "All")}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
          >
            <option value="All">All Event Types</option>
            {EVENT_TYPES.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-zinc-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Template
        </button>
      </div>

      {/* Placeholder Reference */}
      <p className="text-xs text-zinc-500 dark:text-slate-400">
        Supported placeholders:{" "}
        <code className="font-mono text-zinc-800 dark:text-slate-200">{"{name}"}</code>,{" "}
        <code className="font-mono text-zinc-800 dark:text-slate-200">{"{milestone}"}</code>,{" "}
        <code className="font-mono text-zinc-800 dark:text-slate-200">{"{relationship}"}</code>,{" "}
        <code className="font-mono text-zinc-800 dark:text-slate-200">{"{eventType}"}</code>.
        Available offline inside Wish Studio.
      </p>

      {/* Add / Edit Template Form */}
      {(isCreating || editingTemplate) && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
              {editingTemplate ? "Edit Template" : "Create Reusable Template"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-xs text-zinc-500 dark:text-slate-400 hover:text-zinc-900 dark:hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
                Template Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Warm Milestone Birthday"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
                Event Type
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType | "Any")}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
                Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as WishTone)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
              Message Text
            </label>
            <textarea
              rows={3}
              value={templateText}
              onChange={(e) => setTemplateText(e.target.value)}
              placeholder="Write your template using {name} and {milestone}..."
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              {editingTemplate ? "Save Changes" : "Save Template"}
            </button>
          </div>
        </form>
      )}

      {/* Templates Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-zinc-800 dark:text-slate-200">
            No saved templates match your filters
          </p>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Create a reusable template or save any AI-generated wish directly from Wish Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((tpl) => {
            const isCopied = copiedId === tpl.id;
            const isConfirming = confirmDeleteId === tpl.id;

            return (
              <div
                key={tpl.id}
                className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-slate-50">
                        {tpl.title}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">
                        {tpl.eventType} · {tpl.tone}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(tpl)}
                        aria-label={`Edit ${tpl.title}`}
                        className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTemplate(tpl.id);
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
                          onClick={() => setConfirmDeleteId(tpl.id)}
                          aria-label={`Delete ${tpl.title}`}
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-zinc-700 dark:text-slate-300 leading-relaxed">
                    {tpl.templateText}
                  </p>
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-slate-800 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopyPreview(tpl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Copied Sample
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Sample
                      </>
                    )}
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
