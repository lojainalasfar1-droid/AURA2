"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BellRing, Volume2, Sparkles } from "lucide-react";
import PageShell from "@/components/PageShell";
import TaskCard from "@/components/TaskCard";
import AuraCompanion from "@/components/AuraCompanion";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { formatDateHuman, formatTimeHuman } from "@/lib/utils";
import { speak, voiceStyleParams } from "@/lib/speech";

function itemDateTime(dueDate: string | null, dueTime: string | null): number {
  if (!dueDate) return Infinity;
  const [y, m, d] = dueDate.split("-").map(Number);
  const [h, min] = (dueTime ?? "09:00").split(":").map(Number);
  return new Date(y, m - 1, d, h, min).getTime();
}

const listContainer = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const listItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};

export default function RemindersPage() {
  const { t, lang } = useI18n();
  const items = useAuraStore((s) => s.items);
  const aura = useAuraStore((s) => s.aura);
  const firedRef = useRef<Set<string>>(new Set());
  const [testSpeaking, setTestSpeaking] = useState(false);

  const reminders = useMemo(
    () => items.filter((i) => i.kind === "reminder" && !i.done),
    [items]
  );

  const now = Date.now();
  const upcoming = reminders
    .filter((r) => itemDateTime(r.dueDate, r.dueTime) >= now)
    .sort((a, b) => itemDateTime(a.dueDate, a.dueTime) - itemDateTime(b.dueDate, b.dueTime));
  const overdue = reminders
    .filter((r) => itemDateTime(r.dueDate, r.dueTime) < now)
    .sort((a, b) => itemDateTime(b.dueDate, b.dueTime) - itemDateTime(a.dueDate, a.dueTime));

  const nextUp = upcoming[0];

  useEffect(() => {
    const interval = setInterval(() => {
      const t0 = Date.now();
      for (const r of reminders) {
        const dt = itemDateTime(r.dueDate, r.dueTime);
        if (dt <= t0 && dt > t0 - 60000 && !firedRef.current.has(r.id)) {
          firedRef.current.add(r.id);
          if (aura.voiceEnabled) {
            speak(lang === "ar" ? `تذكير: ${r.title}` : `Reminder: ${r.title}`, {
              lang,
              ...voiceStyleParams(aura.voiceStyle),
            });
          }
        }
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [reminders, aura.voiceEnabled, aura.voiceStyle, lang]);

  function testVoice() {
    const target = upcoming[0] ?? reminders[0];
    const msg = target
      ? lang === "ar"
        ? `تذكير: ${target.title}`
        : `Reminder: ${target.title}`
      : lang === "ar"
      ? "لا توجد تذكيرات بعد"
      : "You have no reminders yet";
    setTestSpeaking(true);
    speak(msg, { lang, ...voiceStyleParams(aura.voiceStyle) });
    setTimeout(() => setTestSpeaking(false), 2200);
  }

  return (
    <PageShell
      title={t("rem_title")}
      subtitle={t("rem_subtitle")}
      actions={
        <motion.button whileTap={{ scale: 0.96 }} onClick={testVoice} className="btn-secondary text-sm">
          <Volume2 size={16} /> {t("rem_test")}
        </motion.button>
      }
    >
      {reminders.length === 0 ? (
        <div className="flex flex-col items-center py-16 opacity-60 gap-3">
          <motion.div
            animate={{ rotate: [0, -12, 12, -8, 8, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2 }}
          >
            <BellRing size={32} />
          </motion.div>
          <p>{t("rem_empty")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {nextUp && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-5 flex items-center gap-4 border border-aura-400/20 bg-aura-500/[0.05]"
            >
              <AuraCompanion size={64} speaking={testSpeaking} />
              <div className="flex-1 min-w-0">
                <p className="text-xs uppercase tracking-wide text-aura-500 flex items-center gap-1 mb-1">
                  <Sparkles size={11} /> {t("rem_upcoming")}
                </p>
                <p className="font-medium truncate">{nextUp.title}</p>
                <p className="text-xs opacity-60">
                  {formatDateHuman(nextUp.dueDate, lang)} {nextUp.dueTime ? formatTimeHuman(nextUp.dueTime, lang) : ""}
                </p>
              </div>
            </motion.div>
          )}

          {overdue.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wide text-red-500 mb-2">{t("rem_overdue")}</p>
              <motion.div variants={listContainer} initial="hidden" animate="show" className="flex flex-col gap-3">
                {overdue.map((r) => (
                  <motion.div key={r.id} variants={listItem}>
                    <TaskCard item={r} />
                  </motion.div>
                ))}
              </motion.div>
            </div>
          )}
          {upcoming.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wide opacity-50 mb-2">{t("rem_upcoming")}</p>
              <motion.div variants={listContainer} initial="hidden" animate="show" className="flex flex-col gap-3">
                {upcoming.map((r) => (
                  <motion.div key={r.id} variants={listItem}>
                    <TaskCard item={r} />
                  </motion.div>
                ))}
              </motion.div>
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}
