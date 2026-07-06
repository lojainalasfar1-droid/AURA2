"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, CalendarX2 } from "lucide-react";
import PageShell from "@/components/PageShell";
import TaskCard from "@/components/TaskCard";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { addDays, toISODate } from "@/lib/nlp";
import { formatDateHuman } from "@/lib/utils";

export default function CalendarPage() {
  const { t, lang } = useI18n();
  const items = useAuraStore((s) => s.items);
  const [cursor, setCursor] = useState(new Date());
  const [direction, setDirection] = useState(0);
  const iso = toISODate(cursor);
  const todayIso = toISODate(new Date());

  const dayItems = useMemo(() => items.filter((i) => i.dueDate === iso), [items, iso]);
  const timed = dayItems.filter((i) => i.dueTime).sort((a, b) => (a.dueTime! < b.dueTime! ? -1 : 1));
  const untimed = dayItems.filter((i) => !i.dueTime);

  const weekStrip = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(cursor, i - 3));
  }, [cursor]);

  function go(delta: number) {
    setDirection(delta);
    setCursor((c) => addDays(c, delta));
  }

  function jumpTo(date: Date) {
    setDirection(toISODate(date) > iso ? 1 : toISODate(date) < iso ? -1 : 0);
    setCursor(date);
  }

  return (
    <PageShell title={t("cal_title")} subtitle={t("cal_subtitle")}>
      <div className="card p-4 flex items-center justify-between mb-4">
        <button onClick={() => go(-1)} aria-label={t("cal_prev")} className="icon-btn">
          <ChevronLeft size={18} className="rtl:-scale-x-100" />
        </button>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={iso}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center"
          >
            <span className="font-semibold">{formatDateHuman(iso, lang, cursor)}</span>
            {iso !== todayIso && (
              <button
                onClick={() => jumpTo(new Date())}
                className="text-xs text-aura-600 dark:text-aura-300 hover:underline"
              >
                {t("cal_today")}
              </button>
            )}
          </motion.div>
        </AnimatePresence>
        <button onClick={() => go(1)} aria-label={t("cal_next")} className="icon-btn">
          <ChevronRight size={18} className="rtl:-scale-x-100" />
        </button>
      </div>

      <div className="flex justify-between gap-1.5 mb-6">
        {weekStrip.map((d) => {
          const dIso = toISODate(d);
          const active = dIso === iso;
          const hasItems = items.some((i) => i.dueDate === dIso && !i.done);
          return (
            <button
              key={dIso}
              onClick={() => jumpTo(d)}
              className={`relative flex-1 flex flex-col items-center gap-1 rounded-2xl py-2.5 transition-all duration-300 active:scale-90 ${
                active ? "text-white" : "hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="calendar-day-pill"
                  className="absolute inset-0 rounded-2xl bg-aura-500"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative text-[10px] uppercase opacity-70">
                {d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { weekday: "short" })}
              </span>
              <span className="relative text-sm font-semibold">{d.getDate()}</span>
              <span
                className={`relative h-1 w-1 rounded-full ${
                  hasItems ? (active ? "bg-white" : "bg-aura-400") : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={iso}
          custom={direction}
          initial={{ opacity: 0, x: direction >= 0 ? 24 : -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction >= 0 ? -24 : 24 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          {dayItems.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 opacity-60">
              <CalendarX2 size={32} className="opacity-50" />
              <p>{t("cal_no_items")}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {timed.length > 0 && (
                <div className="relative flex flex-col gap-3">
                  <div className="absolute top-2 bottom-2 w-px bg-aura-500/15" style={{ insetInlineStart: "27px" }} />
                  {timed.map((item) => (
                    <div key={item.id} className="flex items-stretch gap-3">
                      <div className="relative w-14 shrink-0 text-sm font-medium opacity-60 pt-4 text-center">
                        <span
                          className="absolute top-5 h-2 w-2 rounded-full bg-aura-500"
                          style={{ insetInlineStart: "25px" }}
                        />
                        {item.dueTime}
                      </div>
                      <div className="flex-1">
                        <TaskCard item={item} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {untimed.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wide opacity-50 mb-2">{t("cal_unscheduled")}</p>
                  <div className="flex flex-col gap-3">
                    {untimed.map((item) => (
                      <TaskCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </PageShell>
  );
}
