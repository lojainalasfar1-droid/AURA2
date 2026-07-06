"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, CircleDashed, Sparkles } from "lucide-react";
import PageShell from "@/components/PageShell";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { addDays, computeStressScore, toISODate } from "@/lib/nlp";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

export default function ReviewPage() {
  const { t, lang } = useI18n();
  const items = useAuraStore((s) => s.items);

  const completed = items.filter((i) => i.done);
  const pending = items.filter((i) => !i.done);

  const last7 = useMemo(() => {
    const days: { date: string; label: string; score: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = addDays(now, -i);
      const iso = toISODate(d);
      const dayItems = items.filter((it) => it.dueDate === iso);
      const score = dayItems.length ? computeStressScore(dayItems, d) : 5;
      days.push({
        date: iso,
        label: d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { weekday: "short" }),
        score,
      });
    }
    return days;
  }, [items, lang]);

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const i of items) {
      for (const tag of i.tags) counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [items]);

  const completionRate = items.length ? Math.round((completed.length / items.length) * 100) : 0;

  const summary = useMemo(() => {
    if (lang === "ar") {
      if (items.length === 0) return "لا توجد بيانات كافية بعد. جرب إضافة بعض المهام هذا الأسبوع.";
      if (completionRate >= 70) return `أداء رائع! أنجزت ${completionRate}% من مهامك هذا الأسبوع. استمر بنفس الوتيرة.`;
      if (completionRate >= 40) return `أنجزت ${completionRate}% من مهامك. حاول تقسيم المهام الكبيرة إلى خطوات أصغر.`;
      return `أنجزت ${completionRate}% فقط. قد يكون حجم مهامك كبيرًا — فكر بتفويض أو تأجيل بعضها.`;
    }
    if (items.length === 0) return "Not enough data yet — try adding a few tasks this week.";
    if (completionRate >= 70) return `Great momentum! You completed ${completionRate}% of your tasks this week. Keep the pace.`;
    if (completionRate >= 40) return `You completed ${completionRate}% of your tasks. Try breaking big items into smaller steps.`;
    return `Only ${completionRate}% completed. Your load may be too high — consider deferring or delegating some tasks.`;
  }, [completionRate, items.length, lang]);

  const maxScore = Math.max(10, ...last7.map((d) => d.score));

  return (
    <PageShell title={t("review_title")} subtitle={t("review_subtitle")}>
      <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <motion.div variants={item} className="card card-hover p-5 flex flex-col items-center gap-1">
            <CheckCircle2 size={20} className="text-emerald-500 mb-1" />
            <span className="text-3xl font-semibold text-emerald-500 tabular-nums">{completed.length}</span>
            <span className="text-xs opacity-60">{t("review_completed")}</span>
          </motion.div>
          <motion.div variants={item} className="card card-hover p-5 flex flex-col items-center gap-1">
            <CircleDashed size={20} className="text-amber-500 mb-1" />
            <span className="text-3xl font-semibold text-amber-500 tabular-nums">{pending.length}</span>
            <span className="text-xs opacity-60">{t("review_pending")}</span>
          </motion.div>
        </div>

        <motion.div variants={item} className="card card-hover p-5">
          <p className="text-xs uppercase tracking-wide opacity-50 mb-4">{t("review_stress_trend")}</p>
          <div className="flex items-end justify-between gap-2 h-36">
            {last7.map((d, idx) => (
              <div key={d.date} className="flex flex-col items-center gap-2 flex-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(6, (d.score / maxScore) * 100)}%` }}
                  transition={{ duration: 0.6, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full max-w-[28px] rounded-full bg-gradient-to-t from-aura-500 to-aura-300"
                />
                <span className="text-[10px] opacity-50">{d.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {tagCounts.length > 0 && (
          <motion.div variants={item} className="card card-hover p-5">
            <p className="text-xs uppercase tracking-wide opacity-50 mb-4">{t("review_top_tags")}</p>
            <div className="flex flex-col gap-3">
              {tagCounts.map(([tag, count], idx) => (
                <div key={tag} className="flex items-center gap-3">
                  <span className="text-sm w-20 shrink-0">#{tag}</span>
                  <div className="flex-1 h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(count / tagCounts[0][1]) * 100}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-aura-500"
                    />
                  </div>
                  <span className="text-xs opacity-50 w-6 text-end">{count}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div variants={item} className="card card-hover p-5 flex items-start gap-3">
          <Sparkles size={18} className="text-aura-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs uppercase tracking-wide opacity-50 mb-2">{t("review_summary")}</p>
            <p className="text-sm leading-relaxed">{summary}</p>
          </div>
        </motion.div>
      </motion.div>
    </PageShell>
  );
}
