import React, { useEffect, useMemo, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  MessageCircle,
  RefreshCw,
  Wand2,
  WifiOff,
  X,
} from "lucide-react";
import type {
  EnrichedEvent,
  EventType,
  WishLength,
  WishTemplate,
  WishTone,
} from "../types/tracker.ts";
import { interpolateTemplate } from "../utils/dateUtils.ts";

interface WishStudioDrawerProps {
  isOpen: boolean;
  targetItem: EnrichedEvent | null;
  templates: WishTemplate[];
  onClose: () => void;
  onSaveTemplate: (template: Omit<WishTemplate, "id">) => void;
  onMarkWishSent: (eventId: string, year: number) => void;
}

const TONES: WishTone[] = ["Heartfelt", "Funny", "Short & Casual", "Formal", "Poetic"];
const LENGTHS: WishLength[] = ["1–2 line text", "Medium message", "Long note"];
const LANGUAGES = ["English", "Hinglish", "Spanish", "French", "Hindi"];

export const WishStudioDrawer: React.FC<WishStudioDrawerProps> = ({
  isOpen,
  targetItem,
  templates,
  onClose,
  onSaveTemplate,
  onMarkWishSent,
}) => {
  const [studioMode, setStudioMode] = useState<"gemini" | "templates">("gemini");

  // Pre-filled editable context fields
  const [personName, setPersonName] = useState("");
  const [relationship, setRelationship] = useState("Friend");
  const [eventType, setEventType] = useState<EventType>("Birthday");
  const [customLabel, setCustomLabel] = useState("");
  const [milestoneText, setMilestoneText] = useState("");
  const [notes, setNotes] = useState("");

  // Generation controls
  const [tone, setTone] = useState<WishTone>("Heartfelt");
  const [length, setLength] = useState<WishLength>("Medium message");
  const [languageStyle, setLanguageStyle] = useState("English");
  const [includeEmojis, setIncludeEmojis] = useState(true);

  // Result state
  const [variations, setVariations] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isOpen || !targetItem) return;
    setPersonName(targetItem.person.fullName);
    setRelationship(targetItem.person.relationship);
    setEventType(targetItem.event.eventType);
    setCustomLabel(targetItem.event.customLabel ?? "");
    setMilestoneText(targetItem.milestoneLabel ?? "");
    setNotes(targetItem.person.hobbiesOrNotes ?? "");
    setVariations([]);
    setError(null);
    setCopiedKey(null);
    setSavedKeys(new Set());
    setStudioMode("gemini");
  }, [isOpen, targetItem]);

  const matchingTemplates = useMemo(() => {
    const rendered = templates.map((tpl) => ({
      template: tpl,
      renderedText: interpolateTemplate(tpl.templateText, {
        name: personName || "Friend",
        milestone: milestoneText || null,
        relationship,
        eventType: eventType === "Custom" && customLabel ? customLabel : eventType,
        notes,
      }),
    }));
    // Sort matching eventType first
    return rendered.sort((a, b) => {
      const aMatch = a.template.eventType === eventType ? 0 : a.template.eventType === "Any" ? 1 : 2;
      const bMatch = b.template.eventType === eventType ? 0 : b.template.eventType === "Any" ? 1 : 2;
      return aMatch - bMatch;
    });
  }, [templates, personName, milestoneText, relationship, eventType, customLabel, notes]);

  if (!isOpen || !targetItem) return null;

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    setSavedKeys(new Set());

    try {
      const res = await fetch("/api/wishes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personName: personName.trim() || targetItem.person.fullName,
          relationship,
          eventType,
          customLabel,
          milestoneText: milestoneText.trim(),
          hobbiesOrNotes: notes.trim(),
          tone,
          length,
          languageStyle,
          includeEmojis,
        }),
      });

      const data = (await res.json()) as { variations?: string[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Unable to generate wishes right now.");
      }

      if (!Array.isArray(data.variations) || data.variations.length === 0) {
        throw new Error("No wish variations were returned.");
      }

      setVariations(data.variations);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error while generating wishes.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      // Fallback copy via temporary textarea
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleSaveAsTemplate = (text: string, key: string) => {
    let templated = text;
    if (personName.trim()) {
      const escapedName = personName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      templated = templated.replace(new RegExp(escapedName, "gi"), "{name}");
    }
    if (milestoneText.trim()) {
      const escapedMilestone = milestoneText.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      templated = templated.replace(new RegExp(escapedMilestone, "gi"), "{milestone}");
    }

    onSaveTemplate({
      title: `${tone} ${eventType} (${personName.split(" ")[0] || "Custom"})`,
      eventType,
      tone,
      templateText: templated,
    });
    setSavedKeys((prev) => new Set(prev).add(key));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-studio-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border-l border-zinc-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 id="wish-studio-title" className="text-base font-semibold text-zinc-900 dark:text-slate-50">
              Wish Studio
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Crafting message for {targetItem.person.fullName} · {targetItem.displayEventType}
              {targetItem.milestoneLabel ? ` · ${targetItem.milestoneLabel}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!targetItem.isWishSentThisYear && (
              <button
                type="button"
                onClick={() => onMarkWishSent(targetItem.event.id, targetItem.occurrenceYear)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Mark Sent
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Wish Studio"
              className="p-1.5 rounded-lg text-zinc-500 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Studio Mode Switch */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-lg bg-zinc-100 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setStudioMode("gemini")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studioMode === "gemini"
                    ? "bg-white dark:bg-slate-900 text-zinc-900 dark:text-slate-50 shadow-xs"
                    : "text-zinc-600 dark:text-slate-400"
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                AI Generator (Gemini)
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("templates")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studioMode === "templates"
                    ? "bg-white dark:bg-slate-900 text-zinc-900 dark:text-slate-50 shadow-xs"
                    : "text-zinc-600 dark:text-slate-400"
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                Offline Templates ({templates.length})
              </button>
            </div>
          </div>

          {/* Pre-filled Recipient Context */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                Recipient Name
              </label>
              <input
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                Relationship
              </label>
              <input
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                Milestone (optional)
              </label>
              <input
                type="text"
                value={milestoneText}
                onChange={(e) => setMilestoneText(e.target.value)}
                placeholder="e.g., Turning 30"
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
              Personal Notes &amp; Hobbies
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add hobbies, inside jokes, or favorite things to weave into the wish..."
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          {studioMode === "gemini" ? (
            <div className="space-y-5">
              {/* Tone Controls */}
              <div>
                <span className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1.5">
                  Tone
                </span>
                <div className="flex flex-wrap gap-2">
                  {TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        tone === t
                          ? "bg-zinc-900 dark:bg-slate-100 text-white dark:text-slate-900 border-zinc-900 dark:border-slate-100"
                          : "bg-white dark:bg-slate-950 text-zinc-700 dark:text-slate-300 border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Length + Language + Emojis */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                    Length
                  </label>
                  <select
                    value={length}
                    onChange={(e) => setLength(e.target.value as WishLength)}
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  >
                    {LENGTHS.map((len) => (
                      <option key={len} value={len}>
                        {len}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">
                    Language / Style
                  </label>
                  <select
                    value={languageStyle}
                    onChange={(e) => setLanguageStyle(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-zinc-200 dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 px-3 py-1.5 border border-zinc-200 dark:border-slate-700 rounded-lg bg-zinc-50 dark:bg-slate-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEmojis}
                    onChange={(e) => setIncludeEmojis(e.target.checked)}
                    className="rounded border-zinc-300 dark:border-slate-600 text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-xs font-medium text-zinc-700 dark:text-slate-200">
                    Include emojis
                  </span>
                </label>
              </div>

              {/* Generate CTA */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white transition-colors cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Crafting 3 Variations...
                    </>
                  ) : variations.length > 0 ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      Regenerate 3 Wishes
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      Generate 3 Variations
                    </>
                  )}
                </button>
              </div>

              {/* Error State with Offline Fallback */}
              {error && (
                <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 space-y-2">
                  <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
                  <button
                    type="button"
                    onClick={() => setStudioMode("templates")}
                    className="text-xs font-semibold text-red-800 dark:text-red-200 underline cursor-pointer"
                  >
                    Switch to Offline Saved Templates
                  </button>
                </div>
              )}

              {/* Loading Skeletons */}
              {isLoading && (
                <div className="space-y-3" aria-busy="true">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-950 animate-pulse space-y-2"
                    >
                      <div className="h-3 bg-zinc-200 dark:bg-slate-800 rounded w-1/4" />
                      <div className="h-3 bg-zinc-200 dark:bg-slate-800 rounded w-full" />
                      <div className="h-3 bg-zinc-200 dark:bg-slate-800 rounded w-5/6" />
                    </div>
                  ))}
                </div>
              )}

              {/* 3 Generated Variations */}
              {!isLoading && variations.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
                    Generated Variations
                  </h3>
                  {variations.map((text, index) => {
                    const key = `gen-${index}`;
                    const isCopied = copiedKey === key;
                    const isSaved = savedKeys.has(key);
                    const whatsappHref = `https://wa.me/?text=${encodeURIComponent(text)}`;

                    return (
                      <div
                        key={key}
                        className="p-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-slate-400">
                          <span className="font-medium tabular-nums">Option {index + 1}</span>
                          <span>
                            {tone} · {languageStyle}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-zinc-900 dark:text-slate-100 whitespace-pre-wrap">
                          {text}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(text, key)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>

                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 whitespace-nowrap shrink-0"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Share via WhatsApp
                          </a>

                          <button
                            type="button"
                            disabled={isSaved}
                            onClick={() => handleSaveAsTemplate(text, key)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                          >
                            {isSaved ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                Saved Template
                              </>
                            ) : (
                              <>
                                <BookmarkPlus className="w-3.5 h-3.5" />
                                Save as Template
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
          ) : (
            /* Offline Templates Tab */
            <div className="space-y-3">
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Ready-to-send messages filled from your Saved Templates (works completely offline).
              </p>

              {matchingTemplates.length === 0 ? (
                <div className="p-6 text-center border border-zinc-200 dark:border-slate-800 rounded-xl text-xs text-zinc-500 dark:text-slate-400">
                  No saved templates yet. Save any generated wish or create one in Saved Templates.
                </div>
              ) : (
                matchingTemplates.map(({ template, renderedText }) => {
                  const key = `tpl-${template.id}`;
                  const isCopied = copiedKey === key;
                  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(renderedText)}`;

                  return (
                    <div
                      key={template.id}
                      className="p-4 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-zinc-800 dark:text-slate-200">
                          {template.title}
                        </span>
                        <span className="text-zinc-500 dark:text-slate-400">
                          {template.eventType} · {template.tone}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-zinc-900 dark:text-slate-100">
                        {renderedText}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(renderedText, key)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </>
                          )}
                        </button>

                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Share via WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
