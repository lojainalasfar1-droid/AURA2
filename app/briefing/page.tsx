"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Volume2, Target, Lightbulb } from "lucide-react";
import PageShell from "@/components/PageShell";
import AuraCompanion from "@/components/AuraCompanion";
import StressMeter from "@/components/StressMeter";
import TaskCard from "@/components/TaskCard";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { computeStressScore, computeEnergyScore, generateContextualSuggestion, toISODate } from "@/lib/nlp";
import { greetingForNow } from "@/lib/utils";
import { speak, voiceStyleParams } from "@/lib/speech";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

export default function BriefingPage() {
  const { t, lang } = useI18n();
  const items = useAuraStore((s) => s.items);
  const aura = useAuraStore((s) => s.aura);
  const settings = useAuraStore((s) => s.settings);
  const [speaking, setSpeaking] = useState(false);

  const today = toISODate(new Date());
  const todayItems = items.filter((i) => !i.done && i.dueDate === today);
  const stress = useMemo(() => computeStressScore(items), [items]);
  const energy = useMemo(() => computeEnergyScore(new Date(), items), [items]);
  const topPriority = [...todayItems].sort((a, b) => (a.priority === "high" ? -1 : 1))[0];
  const tip = useMemo(
    () => generateContextualSuggestion(items, stress, energy, lang),
    [items, stress, energy, lang]
  );
  const greeting = t(`presence_greeting_${greetingForNow()}` as any);

  function readAloud() {
    const parts =
      lang === "ar"
        ? [
            `${greeting}${settings.userName ? "، " + settings.userName : ""}.`,
            `لديك ${todayItems.length} ${t("brief_count")} اليوم.`,
            topPriority ? `الأولوية القصوى هي ${topPriority.title}.` : "",
            tip,
          ]
        : [
            `${greeting}${settings.userName ? ", " + settings.userName : ""}.`,
            `You have ${todayItems.length} ${t("brief_count")} today.`,
            topPriority ? `Your top priority is ${topPriority.title}.` : "",
            tip,
          ];
    setSpeaking(true);
    speak(parts.filter(Boolean).join(" "), { lang, ...voiceStyleParams(aura.voiceStyle) });
    setTimeout(() => setSpeaking(false), 4000);
  }

  return (
    <PageShell
      title={t("brief_title")}
      subtitle={t("brief_subtitle")}
      actions={
        <motion.button whileTap={{ scale: 0.96 }} whileHover={{ scale: 1.02 }} onClick={readAloud} className="btn-primary">
          <Volume2 size={17} /> {t("brief_speak")}
        </motion.button>
      }
    >
      <motion.div variants={container} initial="hidden" animate="show" className="grid md:grid-cols-[auto_1fr] gap-6 items-start">
        <motion.div variants={item} className="card card-hover p-6 flex flex-col items-center gap-3">
          <AuraCompanion size={140} speaking={speaking} />
          <p className="font-medium text-center">
            {greeting}
            {settings.userName ? `, ${settings.userName}` : ""}
          </p>
          <p className="text-sm opacity-60 text-center">{t("brief_greeting")}</p>
        </motion.div>

        <div className="flex flex-col gap-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <motion.div variants={item} className="card card-hover p-5 flex flex-col items-center gap-1">
              <span className="text-3xl font-semibold tabular-nums">{todayItems.length}</span>
              <span className="text-xs opacity-60 text-center">{t("brief_count")}</span>
            </motion.div>
            <motion.div variants={item} className="card card-hover p-5 flex flex-col items-center">
              <StressMeter score={stress} size={80} />
            </motion.div>
            <motion.div variants={item} className="card card-hover p-5 flex flex-col items-center justify-center gap-1 text-center">
              <Target size={20} className="text-aura-500" />
              <span className="text-xs opacity-60">{t("brief_focus")}</span>
              <span className="text-sm font-medium truncate max-w-full">
                {topPriority ? topPriority.title : "—"}
              </span>
            </motion.div>
          </div>

          <motion.div variants={item} className="card card-hover p-5 flex items-start gap-3">
            <motion.span
              animate={{ rotate: [0, -8, 8, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.5 }}
            >
              <Lightbulb size={20} className="text-amber-500 shrink-0 mt-0.5" />
            </motion.span>
            <div>
              <p className="text-xs uppercase tracking-wide opacity-50 mb-1">{t("brief_tip")}</p>
              <p className="text-sm">{tip}</p>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {todayItems.length > 0 && (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="mt-8 flex flex-col gap-3"
        >
          {todayItems
            .sort((a, b) => (a.dueTime ?? "99:99").localeCompare(b.dueTime ?? "99:99"))
            .map((taskItem) => (
              <motion.div key={taskItem.id} variants={item}>
                <TaskCard item={taskItem} />
              </motion.div>
            ))}
        </motion.div>
      )}
    </PageShell>
  );
}
