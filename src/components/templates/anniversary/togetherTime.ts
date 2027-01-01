import { useEffect, useState } from 'react';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Local calendar dates differ by up to two days between the earliest and latest time zones, so a
 * date the creator chose as "today" can still be ahead for the reader. It counts as Day 1.
 */
const TIME_ZONE_SLACK_DAYS = 2;

/**
 * "2021-02-14" -> that day at local midnight; null for anything missing or invalid, or further in
 * the future than a time zone apart.
 */
export function parseTogetherSince(value: string | null | undefined, now: Date = new Date()): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return daysBetween(now, date) > TIME_ZONE_SLACK_DAYS ? null : date;
}

/** Whole calendar days from one date to another, ignoring clock changes. */
function daysBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / DAY_MS);
}

/** The latest anniversary of `since` on or before `now` (29 Feb falls on 28 Feb in other years). */
function lastAnniversary(since: Date, now: Date): { years: number; date: Date } {
  const at = (years: number) => {
    const year = since.getFullYear() + years;
    const lastDayOfMonth = new Date(year, since.getMonth() + 1, 0).getDate();
    return new Date(year, since.getMonth(), Math.min(since.getDate(), lastDayOfMonth));
  };
  let years = now.getFullYear() - since.getFullYear();
  if (at(years).getTime() > now.getTime()) years -= 1;
  return { years: Math.max(0, years), date: at(Math.max(0, years)) };
}

export interface TogetherSpan {
  /** Full years since the day they got together. */
  years: number;
  /** Days since the last anniversary. */
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Whole days since the day they got together. */
  totalDays: number;
  /** The day they got together is Day 1. */
  dayNumber: number;
  /** True on the anniversary itself (not on Day 1). */
  isAnniversaryToday: boolean;
}

/** How long two people have been together, on the clock of the person reading. */
export function getTogetherSpan(since: Date, now: Date = new Date()): TogetherSpan {
  const anniversary = lastAnniversary(since, now);
  const totalDays = Math.max(0, daysBetween(since, now));
  const days = Math.max(0, daysBetween(anniversary.date, now));
  return {
    years: anniversary.years,
    days,
    hours: now.getHours(),
    minutes: now.getMinutes(),
    seconds: now.getSeconds(),
    totalDays,
    dayNumber: totalDays + 1,
    isAnniversaryToday: anniversary.years > 0 && days === 0,
  };
}

/** The year of every anniversary so far, newest first, ending on the year they got together. */
export function getTogetherYears(since: Date, now: Date = new Date()): number[] {
  const { years } = lastAnniversary(since, now);
  return Array.from({ length: years + 1 }, (_, index) => since.getFullYear() + years - index);
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`;

export const twoDigits = (value: number) => String(value).padStart(2, '0');

/** "14 February 2021", in the reader's own date format. */
export function formatTogetherDate(date: Date): string {
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * The creator's milestone back out of the eyebrow: "CELEBRATING FIVE YEARS" -> "Five years".
 * What the counters show when no date was given; null when there's no milestone either.
 */
export function milestoneFromLabel(occasionLabel: string): string | null {
  const match = /^CELEBRATING\s+(.+)$/i.exec(occasionLabel.trim());
  if (!match) return null;
  const words = match[1].toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The time now, updated every second while `running`; the counters tick from it. */
export function useTogetherClock(running: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  return now;
}

/** True when the reader asked for less motion; checked once, like the other templates. */
export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
