"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Download, RefreshCw, Trash2, User, Languages, SunMoon, Clock3, Check } from "lucide-react";
import PageShell from "@/components/PageShell";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import type { Language, ThemeMode } from "@/lib/types";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

function SectionLabel({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <label className="text-sm font-medium opacity-70 flex items-center gap-2 mb-3">
      <Icon size={15} className="text-aura-500" />
      {children}
    </label>
  );
}

export default function SettingsPage() {
  const { t } = useI18n();
  const settings = useAuraStore((s) => s.settings);
  const setSettings = useAuraStore((s) => s.setSettings);
  const loadDemo = useAuraStore((s) => s.loadDemo);
  const resetAll = useAuraStore((s) => s.resetAll);
  const items = useAuraStore((s) => s.items);
  const dumps = useAuraStore((s) => s.dumps);
  const aura = useAuraStore((s) => s.aura);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [exported, setExported] = useState(false);

  function exportData() {
    const data = JSON.stringify({ items, dumps, aura, settings }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aura-data.json";
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  }

  function handleDemo() {
    loadDemo();
    setDemoLoaded(true);
    setTimeout(() => setDemoLoaded(false), 2000);
  }

  function handleReset() {
    if (window.confirm(t("settings_reset_confirm"))) {
      resetAll();
    }
  }

  return (
    <PageShell title={t("settings_title")} subtitle={t("settings_subtitle")}>
      <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-6 max-w-2xl">
        <motion.div variants={item} className="card card-hover p-5">
          <SectionLabel icon={User}>{t("settings_name")}</SectionLabel>
          <input
            value={settings.userName}
            onChange={(e) => setSettings({ userName: e.target.value })}
            className="w-full rounded-2xl px-4 py-3 bg-black/5 dark:bg-white/5 outline-none focus:ring-2 focus:ring-aura-400 transition-shadow"
            maxLength={30}
          />
        </motion.div>

        <motion.div variants={item} className="card card-hover p-5">
          <SectionLabel icon={Languages}>{t("settings_language")}</SectionLabel>
          <div className="relative grid grid-cols-2 gap-3">
            {(["en", "ar"] as Language[]).map((l) => (
              <button
                key={l}
                onClick={() => setSettings({ language: l })}
                className={`relative rounded-2xl py-3 text-sm font-medium transition-all duration-300 active:scale-95 overflow-hidden ${
                  settings.language === l
                    ? "text-aura-600 dark:text-aura-300"
                    : "bg-black/5 dark:bg-white/5 opacity-70 hover:opacity-100"
                }`}
              >
                {settings.language === l && (
                  <motion.span
                    layoutId="settings-lang-pill"
                    className="absolute inset-0 rounded-2xl bg-aura-500/15 ring-2 ring-aura-400"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative">{l === "en" ? "English" : "العربية"}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div variants={item} className="card card-hover p-5">
          <SectionLabel icon={SunMoon}>{t("settings_theme")}</SectionLabel>
          <div className="relative grid grid-cols-2 gap-3">
            {(["light", "dark"] as ThemeMode[]).map((th) => (
              <button
                key={th}
                onClick={() => setSettings({ theme: th })}
                className={`relative rounded-2xl py-3 text-sm font-medium transition-all duration-300 active:scale-95 overflow-hidden ${
                  settings.theme === th
                    ? "text-aura-600 dark:text-aura-300"
                    : "bg-black/5 dark:bg-white/5 opacity-70 hover:opacity-100"
                }`}
              >
                {settings.theme === th && (
                  <motion.span
                    layoutId="settings-theme-pill"
                    className="absolute inset-0 rounded-2xl bg-aura-500/15 ring-2 ring-aura-400"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative">{t(`settings_theme_${th}` as any)}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div variants={item} className="card card-hover p-5">
          <SectionLabel icon={Clock3}>{t("settings_work_hours")}</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="time"
              value={settings.workStart}
              onChange={(e) => setSettings({ workStart: e.target.value })}
              className="rounded-2xl px-4 py-3 bg-black/5 dark:bg-white/5 outline-none focus:ring-2 focus:ring-aura-400 transition-shadow"
            />
            <input
              type="time"
              value={settings.workEnd}
              onChange={(e) => setSettings({ workEnd: e.target.value })}
              className="rounded-2xl px-4 py-3 bg-black/5 dark:bg-white/5 outline-none focus:ring-2 focus:ring-aura-400 transition-shadow"
            />
          </div>
        </motion.div>

        <motion.div variants={item} className="card p-5 flex flex-wrap gap-3">
          <motion.button whileTap={{ scale: 0.96 }} onClick={handleDemo} className="btn-secondary text-sm">
            {demoLoaded ? <Check size={15} className="text-emerald-500" /> : <RefreshCw size={15} />}
            {t("settings_load_demo")}
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} onClick={exportData} className="btn-secondary text-sm">
            {exported ? <Check size={15} className="text-emerald-500" /> : <Download size={15} />}
            {t("settings_export")}
          </motion.button>
        </motion.div>

        <motion.div
          variants={item}
          className="rounded-3xl p-5 border border-red-500/20 bg-red-500/[0.04] flex items-center justify-between gap-4 flex-wrap"
        >
          <div>
            <p className="text-sm font-medium text-red-500">{t("settings_reset")}</p>
            <p className="text-xs opacity-50 mt-0.5">{t("settings_reset_confirm")}</p>
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-colors shrink-0"
          >
            <Trash2 size={15} /> {t("settings_reset")}
          </motion.button>
        </motion.div>
      </motion.div>
    </PageShell>
  );
}
