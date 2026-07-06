"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wand2, CheckCircle2, ClipboardList, ArrowRight } from "lucide-react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import TaskCard from "@/components/TaskCard";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import type { Priority } from "@/lib/types";

type Filter = "all" | Priority;

export default function PlannerPage() {
  const { t } = useI18n();
  const items = useAuraStore((s) => s.items);
  const autoScheduleAll = useAuraStore((s) => s.autoScheduleAll);
  const [filter, setFilter] = useState<Filter>("all");
  const [scheduled, setScheduled] = useState(false);

  const open = useMemo(() => items.filter((i) => !i.done), [items]);

  const filtered = useMemo(() => {
    const sorted = [...open].sort((a, b) => {
      const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
      return order[a.priority] - order[b.priority];
    });
    if (filter === "all") return sorted;
    return sorted.filter((i) => i.priority === filter);
  }, [open, filter]);

  const done = items.filter((i) => i.done);

  const counts = useMemo(
    () => ({
      all: open.length,
      high: open.filter((i) => i.priority === "high").length,
      medium: open.filter((i) => i.priority === "medium").length,
      low: open.filter((i) => i.priority === "low").length,
    }),
    [open]
  );

  function handleSchedule() {
    autoScheduleAll();
    setScheduled(true);
    setTimeout(() => setScheduled(false), 2500);
  }

  const filters: Filter[] = ["all", "high", "medium", "low"];

  return (
    <PageShell
      title={t("planner_title")}
      subtitle={t("planner_subtitle")}
      actions={
        <motion.button whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.02 }} onClick={handleSchedule} className="btn-primary">
          <Wand2 size={17} />
          {t("planner_suggest")}
        </motion.button>
      }
    >
      <AnimatePresence>
        {scheduled && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="mb-4 chip bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 size={13} />
            {t("avatar_saved")}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-2 mb-6 flex-wrap">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`relative chip px-4 py-2 text-sm transition-all duration-300 active:scale-90 ${
              filter === f ? "text-white" : "bg-black/5 dark:bg-white/5 opacity-70 hover:opacity-100"
            }`}
          >
            {filter === f && (
              <motion.span
                layoutId="planner-filter-pill"
                className="absolute inset-0 rounded-full bg-aura-500"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative">{t(`planner_${f}` as any)}</span>
            <span className="relative opacity-70 text-[10px]">{counts[f]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <ClipboardList size={32} className="opacity-50" />
          <p className="opacity-60">{t("planner_empty")}</p>
          <Link href="/brain-dump" className="btn-secondary text-sm mt-1">
            {t("presence_quick_dump")}
            <ArrowRight size={14} className="rtl:-scale-x-100" />
          </Link>
        </div>
      ) : (
        <motion.div layout className="flex flex-col gap-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => (
              <TaskCard key={item.id} item={item} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {done.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xs font-semibold mb-3 opacity-50 uppercase tracking-wide">
            {t("review_completed")}
          </h2>
          <motion.div layout className="flex flex-col gap-3">
            <AnimatePresence mode="popLayout">
              {done.map((item) => (
                <TaskCard key={item.id} item={item} />
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </PageShell>
  );
}
