"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, PlusCircle, ListTodo, Bell, Users, StickyNote, History } from "lucide-react";
import PageShell from "@/components/PageShell";
import VoiceButton from "@/components/VoiceButton";
import AuraCompanion from "@/components/AuraCompanion";
import TypingText from "@/components/TypingText";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { parseBrainDumpText, generateBrainDumpExplanation } from "@/lib/nlp";
import type { AuraItem } from "@/lib/types";
import { formatDateHuman, formatTimeHuman } from "@/lib/utils";
import { speak, voiceStyleParams } from "@/lib/speech";

type Draft = Omit<AuraItem, "id" | "createdAt">;

const priorityColors: Record<string, string> = {
  high: "bg-red-500/15 text-red-500 dark:text-red-400",
  medium: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  low: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
};

const priorityBorder: Record<string, string> = {
  high: "border-s-red-400/70",
  medium: "border-s-amber-400/70",
  low: "border-s-emerald-400/70",
};

const kindIcons: Record<string, React.ElementType> = {
  task: ListTodo,
  reminder: Bell,
  event: Users,
  note: StickyNote,
};

const listContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const listItem = {
  hidden: { opacity: 0, y: 18, scale: 0.85 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: [0.34, 1.56, 0.64, 1] },
  },
};

export default function BrainDumpPage() {
  const { t, lang } = useI18n();
  const dumps = useAuraStore((s) => s.dumps);
  const addItemsFromDump = useAuraStore((s) => s.addItemsFromDump);
  const aura = useAuraStore((s) => s.aura);

  const [text, setText] = useState("");
  const [rawSubmitted, setRawSubmitted] = useState("");
  const [preview, setPreview] = useState<Draft[] | null>(null);
  const [processing, setProcessing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [explaining, setExplaining] = useState(false);
  const [explanationDone, setExplanationDone] = useState(false);

  function analyze(input?: string) {
    const value = (input ?? text).trim();
    if (!value) return;
    setProcessing(true);
    setConfirmed(false);
    setPreview(null);
    setExplanationDone(false);
    setTimeout(() => {
      const parsed = parseBrainDumpText(value);
      setPreview(parsed);
      setRawSubmitted(value);
      setProcessing(false);

      const line = generateBrainDumpExplanation(parsed, lang);
      setExplanation(line);
      if (aura.voiceEnabled) {
        setExplaining(true);
        speak(line, { lang, ...voiceStyleParams(aura.voiceStyle), onEnd: () => setExplaining(false) });
      }
    }, 700);
  }

  function confirmAdd() {
    if (!preview) return;
    addItemsFromDump(rawSubmitted, preview);
    setConfirmed(true);
    if (aura.voiceEnabled) {
      speak(lang === "ar" ? "تمت إضافة كل شيء إلى مخططك." : "All set. I've added everything to your plan.", {
        lang,
        ...voiceStyleParams(aura.voiceStyle),
      });
    }
    setPreview(null);
    setText("");
    setTimeout(() => setConfirmed(false), 3000);
  }

  return (
    <PageShell title={t("dump_title")} subtitle={t("dump_subtitle")}>
      <div className={`card p-5 flex flex-col gap-4 transition-shadow duration-300 ${focused ? "shadow-glow-sm" : ""}`}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={t("dump_placeholder")}
          rows={6}
          className="w-full resize-none rounded-2xl px-4 py-3.5 bg-black/5 dark:bg-white/5 outline-none placeholder:opacity-50 transition-colors duration-300"
        />
        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.96 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => analyze()}
            className="btn-primary"
            disabled={processing}
          >
            <Sparkles size={18} className={processing ? "animate-spin" : ""} />
            {processing ? t("dump_processing") : t("dump_process")}
          </motion.button>
          <VoiceButton
            onResult={(res) => {
              setText(res);
              analyze(res);
            }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {processing && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="card p-6 mt-6 flex items-center gap-4 relative overflow-hidden"
          >
            <div className="absolute inset-0 opacity-[0.04] animate-shimmer bg-[linear-gradient(90deg,transparent,currentColor,transparent)] bg-[length:200%_100%]" />
            <AuraCompanion size={60} />
            <div className="flex flex-col gap-2 relative">
              <span className="shimmer-text font-medium">{t("dump_processing")}</span>
              <div className="flex items-end gap-1.5">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="rounded-full bg-aura-400"
                    style={{ width: 5 + i * 2, height: 5 + i * 2 }}
                    animate={{ y: [0, -5, 0], opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!processing && preview && (
          <motion.div
            key="explanation"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="card p-5 mt-6 flex items-start gap-4"
          >
            <AuraCompanion size={52} speaking={explaining} interactive={false} />
            <p className="text-sm leading-relaxed pt-2 min-h-[1.25em]">
              <TypingText text={explanation} speed={14} onDone={() => setExplanationDone(true)} />
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!processing && preview && explanationDone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-6"
          >
            <h2 className="font-semibold mb-3">{t("dump_results_title")}</h2>
            {preview.length === 0 ? (
              <p className="opacity-60">{t("dump_no_results")}</p>
            ) : (
              <motion.div
                variants={listContainer}
                initial="hidden"
                animate="show"
                className="flex flex-col gap-3"
              >
                {preview.map((pItem, idx) => {
                  const Icon = kindIcons[pItem.kind] ?? ListTodo;
                  return (
                    <motion.div
                      key={idx}
                      variants={listItem}
                      className={`card card-hover p-4 flex flex-col gap-1.5 border-s-2 ${priorityBorder[pItem.priority]}`}
                    >
                      <div className="flex items-center gap-2">
                        <motion.span
                          className="relative flex items-center justify-center h-6 w-6 rounded-full shrink-0"
                          initial={{ boxShadow: `0 0 0 0px ${aura.color}55` }}
                          animate={{ boxShadow: `0 0 0 6px ${aura.color}00` }}
                          transition={{ duration: 0.7, delay: idx * 0.08 + 0.15, ease: "easeOut" }}
                        >
                          <Icon size={14} className="opacity-70 shrink-0" />
                        </motion.span>
                        <p className="font-medium">{pItem.title}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className={`chip ${priorityColors[pItem.priority]}`}>
                          {t(`priority_${pItem.priority}` as any)}
                        </span>
                        <span className="chip bg-aura-500/10 text-aura-600 dark:text-aura-300">
                          {t(`kind_${pItem.kind}` as any)}
                        </span>
                        {pItem.dueDate && (
                          <span className="chip bg-black/5 dark:bg-white/10">
                            {formatDateHuman(pItem.dueDate, lang)}{" "}
                            {pItem.dueTime ? formatTimeHuman(pItem.dueTime, lang) : ""}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
                <motion.button
                  variants={listItem}
                  whileTap={{ scale: 0.96 }}
                  whileHover={{ scale: 1.02 }}
                  onClick={confirmAdd}
                  className="btn-primary self-start mt-2"
                >
                  <PlusCircle size={18} />
                  {t("dump_confirm")}
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmed && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="mt-4 chip bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            {t("dump_added")}
          </motion.div>
        )}
      </AnimatePresence>

      {dumps.length > 0 && (
        <div className="mt-10">
          <h2 className="font-semibold mb-3 opacity-70 flex items-center gap-2 text-sm">
            <History size={15} />
            {t("dump_history")}
          </h2>
          <div className="flex flex-col gap-2">
            {dumps.slice(0, 5).map((d) => (
              <div key={d.id} className="card card-hover p-4 text-sm opacity-70 truncate">
                {d.text}
              </div>
            ))}
          </div>
        </div>
      )}
    </PageShell>
  );
}
