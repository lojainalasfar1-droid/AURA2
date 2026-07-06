"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Send, Sparkles, ArrowRight, Newspaper, Brain, CheckCircle2 } from "lucide-react";
import { useAuraStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import AuraCompanion from "@/components/AuraCompanion";
import ParticleField from "@/components/ParticleField";
import VoiceButton from "@/components/VoiceButton";
import StressMeter from "@/components/StressMeter";
import TypingText from "@/components/TypingText";
import {
  parseBrainDumpText,
  computeStressScore,
  computeEnergyScore,
  generateGreeting,
  toISODate,
} from "@/lib/nlp";
import { greetingForNow } from "@/lib/utils";
import { speak, voiceStyleParams } from "@/lib/speech";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
};

export default function PresencePage() {
  const { t, lang } = useI18n();
  const items = useAuraStore((s) => s.items);
  const aura = useAuraStore((s) => s.aura);
  const settings = useAuraStore((s) => s.settings);
  const addItemsFromDump = useAuraStore((s) => s.addItemsFromDump);
  const loadDemo = useAuraStore((s) => s.loadDemo);

  const [text, setText] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [justAdded, setJustAdded] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [companionGreeting, setCompanionGreeting] = useState("");

  useEffect(() => {
    if (useAuraStore.getState().items.length === 0) loadDemo();

    // compute the greeting after the demo-seed above so it reflects real state
    const state = useAuraStore.getState();
    const freshStress = computeStressScore(state.items);
    const freshEnergy = computeEnergyScore(new Date(), state.items);
    const line = generateGreeting(
      state.settings.userName,
      state.settings.language,
      state.items,
      freshStress,
      freshEnergy
    );
    setCompanionGreeting(line);

    if (state.aura.voiceEnabled) {
      setSpeaking(true);
      speak(line, {
        lang: state.settings.language,
        ...voiceStyleParams(state.aura.voiceStyle),
        onEnd: () => setSpeaking(false),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const greeting = t(`presence_greeting_${greetingForNow()}` as any);
  const today = toISODate(new Date());
  const openToday = items.filter((i) => !i.done && i.dueDate === today);
  const openAll = items.filter((i) => !i.done);
  const stress = useMemo(() => computeStressScore(items), [items]);
  const topPriority = openToday.sort((a, b) => (a.priority === "high" ? -1 : 1))[0] ?? openAll[0];

  function process(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    const parsed = parseBrainDumpText(trimmed);
    addItemsFromDump(trimmed, parsed);
    setJustAdded(parsed.length);
    setText("");

    if (aura.voiceEnabled) {
      setSpeaking(true);
      const confirmMsg =
        lang === "ar"
          ? `أضفت ${parsed.length} عنصر إلى يومك.`
          : `Got it. I added ${parsed.length} ${parsed.length === 1 ? "item" : "items"} to your day.`;
      speak(confirmMsg, { lang, ...voiceStyleParams(aura.voiceStyle) });
      setTimeout(() => setSpeaking(false), 2200);
    }
    setTimeout(() => setJustAdded(null), 4000);
  }

  return (
    <div className="relative">
      <div className="absolute inset-0 bg-mesh animate-drift pointer-events-none" aria-hidden="true" />
      <ParticleField count={24} />
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-14 flex flex-col items-center text-center"
      >
        <motion.span variants={item} className="chip bg-aura-500/10 text-aura-600 dark:text-aura-300 mb-6">
          <Sparkles size={12} /> {settings.userName ? `${greeting}, ${settings.userName}` : greeting}
        </motion.span>

        <motion.div variants={item} className="relative mb-8">
          {/* rotating halo ring */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-[-22px] rounded-full opacity-40 blur-md"
            style={{
              background: `conic-gradient(from 0deg, ${aura.color}, ${aura.secondaryColor}, transparent, ${aura.color})`,
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          />
          <AuraCompanion size={240} speaking={speaking} className="relative" />
        </motion.div>

        <motion.h1
          variants={item}
          className="text-4xl md:text-5xl font-semibold tracking-tight mb-2 bg-clip-text text-transparent"
          style={{
            backgroundImage: `linear-gradient(135deg, ${aura.color} 0%, ${aura.secondaryColor} 100%)`,
            filter: `drop-shadow(0 0 18px ${aura.color}33)`,
          }}
        >
          {aura.name}
        </motion.h1>
        <motion.p variants={item} className="opacity-70 mb-8 max-w-md min-h-[1.5em]">
          <TypingText text={companionGreeting || t("presence_prompt")} speed={16} />
        </motion.p>

        <motion.div variants={item} className="w-full max-w-xl flex flex-col gap-3">
          <div
            className={`flex items-center gap-2 rounded-full transition-shadow duration-300 ${
              focused ? "shadow-glow-sm" : ""
            }`}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && process(text)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={t("presence_type_placeholder")}
              className={`flex-1 card px-5 py-3.5 outline-none bg-transparent placeholder:opacity-50 transition-colors duration-300 ${
                focused ? "border-aura-400/50" : ""
              }`}
            />
            <motion.button
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.05 }}
              onClick={() => process(text)}
              className="btn-primary !px-4 !py-3.5"
              aria-label="send"
            >
              <Send size={18} />
            </motion.button>
          </div>
          <VoiceButton onResult={(res) => process(res)} />
        </motion.div>

        {justAdded !== null && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="mt-4 chip bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 size={13} />
            {t("dump_added")}
          </motion.div>
        )}

        <motion.div variants={item} className="w-full grid sm:grid-cols-2 gap-4 mt-12 text-start">
          <div className="card card-hover p-5 flex flex-col gap-3">
            <p className="text-sm font-medium opacity-70">{t("presence_today_snapshot")}</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-semibold tabular-nums">{openAll.length}</p>
                <p className="text-xs opacity-60">{t("presence_tasks_left")}</p>
              </div>
              <StressMeter score={stress} size={88} />
            </div>
            {topPriority ? (
              <p className="text-sm opacity-70 truncate">→ {topPriority.title}</p>
            ) : (
              <p className="text-sm opacity-50">{t("presence_no_tasks")}</p>
            )}
          </div>

          <div className="card p-3 flex flex-col justify-center gap-1">
            <Link
              href="/briefing"
              className="group flex items-center gap-3 rounded-2xl px-4 py-3.5 hover:bg-aura-500/[0.07] transition-colors duration-300"
            >
              <span className="h-9 w-9 rounded-xl bg-aura-500/10 text-aura-600 dark:text-aura-300 flex items-center justify-center shrink-0">
                <Newspaper size={16} />
              </span>
              <span className="font-medium text-sm flex-1">{t("presence_view_briefing")}</span>
              <ArrowRight
                size={16}
                className="opacity-40 group-hover:opacity-100 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:-scale-x-100 transition-all duration-300"
              />
            </Link>
            <Link
              href="/brain-dump"
              className="group flex items-center gap-3 rounded-2xl px-4 py-3.5 hover:bg-aura-500/[0.07] transition-colors duration-300"
            >
              <span className="h-9 w-9 rounded-xl bg-aura-500/10 text-aura-600 dark:text-aura-300 flex items-center justify-center shrink-0">
                <Brain size={16} />
              </span>
              <span className="font-medium text-sm flex-1">{t("presence_quick_dump")}</span>
              <ArrowRight
                size={16}
                className="opacity-40 group-hover:opacity-100 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:-scale-x-100 transition-all duration-300"
              />
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
