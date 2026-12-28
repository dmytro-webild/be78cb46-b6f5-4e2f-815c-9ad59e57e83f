export const STUDIO_TIMEZONE = "America/New_York";
export const STUDIO_OPEN_HOUR = 11; // 11:00 AM
export const STUDIO_CLOSE_HOUR = 24; // 12:00 AM midnight
export const MIN_DURATION_HOURS = 1;
export const STANDARD_MIN_HOURS = 2;
export const MAX_DURATION_HOURS = 8;
export const MAX_GUESTS = 2;
export const SINGLE_HOUR_RATE = 25;
export const HOURLY_RATE = 20;

// Earliest bookable slot: January 1, 2027 at 3:00 PM America/New_York
export const EARLIEST_DATE_KEY = "2027-01-01";
export const EARLIEST_DATE_HOUR = 15;

export const STUDIO_SERVICES = [
  { id: "recording", label: "Professional Recording", detail: "Vocal & instrument session with engineer" },
  { id: "mixing-mastering", label: "Mixing & Mastering", detail: "Balanced mix & final master" },
  { id: "recording-mixing", label: "Recording + Mixing", detail: "Full tracking and mixdown session" },
  { id: "stems", label: "Stems Turnaround", detail: "Dedicated stem export (3-day delivery)" },
] as const;

export type ServiceId = (typeof STUDIO_SERVICES)[number]["id"];

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface NyDateTimeParts extends DateParts {
  hour: number; // 0-23
  minute: number; // 0-59
}

export interface BookingInput {
  name: string;
  email: string;
  dateKey: string; // YYYY-MM-DD
  startHour: number | null; // 11-23
  duration: number; // 1-8
  guests: number; // 1-2
  service: string;
  notes: string;
}

export interface BookingValidationErrors {
  name?: string;
  email?: string;
  dateKey?: string;
  startHour?: string;
  duration?: string;
  guests?: string;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function getDayOfWeek(dateKey: string): number {
  const parts = parseDateKey(dateKey);
  if (!parts) return -1;
  // Noon UTC avoids any timezone boundary shift for calendar day-of-week
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)).getUTCDay();
}

export function isSunday(dateKey: string): boolean {
  return getDayOfWeek(dateKey) === 0;
}

export function getNyPartsFromUtc(date: Date): NyDateTimeParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: STUDIO_TIMEZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const map: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
  };
}

/**
 * Convert a wall-clock date/hour in America/New_York to a UTC epoch timestamp.
 * Two-pass offset adjustment ensures exactness across EST/EDT transitions.
 */
export function nyWallTimeToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute = 0,
): number {
  const baseUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let guess = baseUtc;
  for (let i = 0; i < 2; i++) {
    const actual = getNyPartsFromUtc(new Date(guess));
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      0,
      0,
    );
    const diff = baseUtc - actualAsUtc;
    guess += diff;
    if (diff === 0) break;
  }
  return guess;
}

export function getNyTimeZoneAbbr(dateKey: string, hour = 12): string {
  const parts = parseDateKey(dateKey);
  if (!parts) return "ET";
  const ms = nyWallTimeToUtcMs(parts.year, parts.month, parts.day, hour, 0);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: STUDIO_TIMEZONE,
    timeZoneName: "short",
  });
  const tz = formatter.formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName");
  return tz?.value ?? "ET";
}

export function getEarliestSlotUtcMs(): number {
  const parts = parseDateKey(EARLIEST_DATE_KEY)!;
  return nyWallTimeToUtcMs(parts.year, parts.month, parts.day, EARLIEST_DATE_HOUR, 0);
}

export function calculateSessionPrice(duration: number): number {
  if (!Number.isInteger(duration) || duration < MIN_DURATION_HOURS || duration > MAX_DURATION_HOURS) {
    return 0;
  }
  if (duration === 1) return SINGLE_HOUR_RATE;
  return duration * HOURLY_RATE;
}

export function formatHour(hour: number): string {
  const normalized = hour % 24;
  if (normalized === 0) return "12:00 AM";
  if (normalized === 12) return "12:00 PM";
  if (normalized < 12) return `${normalized}:00 AM`;
  return `${normalized - 12}:00 PM`;
}

export function formatDateLong(dateKey: string): string {
  const parts = parseDateKey(dateKey);
  if (!parts) return "";
  const ms = nyWallTimeToUtcMs(parts.year, parts.month, parts.day, 12, 0);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: STUDIO_TIMEZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

export function formatMonthYear(year: number, month: number): string {
  const ms = Date.UTC(year, month - 1, 15, 12);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(ms));
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getMonthStartWeekday(year: number, month: number): number {
  return new Date(Date.UTC(year, month - 1, 1, 12)).getUTCDay();
}

export function getStartHourStatus(
  dateKey: string,
  startHour: number,
  duration: number,
  nowMs = Date.now(),
): { available: boolean; reason?: string } {
  const parts = parseDateKey(dateKey);
  if (!parts) return { available: false, reason: "Select a valid date" };
  if (isSunday(dateKey)) return { available: false, reason: "Closed on Sundays" };
  if (startHour < STUDIO_OPEN_HOUR || startHour >= STUDIO_CLOSE_HOUR) {
    return { available: false, reason: "Outside studio hours" };
  }

  const slotMs = nyWallTimeToUtcMs(parts.year, parts.month, parts.day, startHour, 0);
  if (slotMs < getEarliestSlotUtcMs()) {
    return { available: false, reason: "Booking opens Jan 1, 2027 at 3:00 PM EST" };
  }
  if (slotMs <= nowMs) {
    return { available: false, reason: "This time has passed" };
  }
  if (startHour + duration > STUDIO_CLOSE_HOUR) {
    const remaining = STUDIO_CLOSE_HOUR - startHour;
    return {
      available: false,
      reason: `Only ${remaining} hr${remaining === 1 ? "" : "s"} left before 12:00 AM`,
    };
  }
  return { available: true };
}

export function getAvailableStartHours(
  dateKey: string,
  duration: number,
  nowMs = Date.now(),
): number[] {
  const hours: number[] = [];
  for (let h = STUDIO_OPEN_HOUR; h < STUDIO_CLOSE_HOUR; h++) {
    if (getStartHourStatus(dateKey, h, duration, nowMs).available) {
      hours.push(h);
    }
  }
  return hours;
}

export function isDateSelectable(dateKey: string, nowMs = Date.now()): boolean {
  const parts = parseDateKey(dateKey);
  if (!parts) return false;
  if (dateKey < EARLIEST_DATE_KEY) return false;
  if (isSunday(dateKey)) return false;
  return getAvailableStartHours(dateKey, MIN_DURATION_HOURS, nowMs).length > 0;
}

export function getInitialBookingDate(nowMs = Date.now()): string {
  const nyToday = getNyPartsFromUtc(new Date(nowMs));
  const todayKey = toDateKey(nyToday.year, nyToday.month, nyToday.day);
  let cursor = todayKey > EARLIEST_DATE_KEY ? todayKey : EARLIEST_DATE_KEY;
  for (let i = 0; i < 60; i++) {
    if (isDateSelectable(cursor, nowMs)) return cursor;
    const p = parseDateKey(cursor)!;
    const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1, 12));
    cursor = toDateKey(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
  }
  return EARLIEST_DATE_KEY;
}

export function getAllStartHours(): number[] {
  const hours: number[] = [];
  for (let h = STUDIO_OPEN_HOUR; h < STUDIO_CLOSE_HOUR; h++) {
    hours.push(h);
  }
  return hours;
}

export function getDurationOptions(): number[] {
  const options: number[] = [];
  for (let d = MIN_DURATION_HOURS; d <= MAX_DURATION_HOURS; d++) {
    options.push(d);
  }
  return options;
}

export function validateBooking(input: BookingInput, nowMs = Date.now()): BookingValidationErrors {
  const errors: BookingValidationErrors = {};

  if (!input.name.trim()) {
    errors.name = "Please enter your name.";
  }

  const email = input.email.trim();
  if (!/.+@.+\..+/.test(email)) {
    errors.email = "Please provide a valid email address so we can reply.";
  }

  if (!parseDateKey(input.dateKey)) {
    errors.dateKey = "Please select a booking date.";
  } else if (input.dateKey < EARLIEST_DATE_KEY) {
    errors.dateKey = "Booking opens January 1, 2027 at 3:00 PM EST.";
  } else if (isSunday(input.dateKey)) {
    errors.dateKey = "District 59 Studios is closed on Sundays.";
  }

  if (
    !Number.isInteger(input.duration) ||
    input.duration < MIN_DURATION_HOURS ||
    input.duration > MAX_DURATION_HOURS
  ) {
    errors.duration = `Please select a duration between ${MIN_DURATION_HOURS} and ${MAX_DURATION_HOURS} hours.`;
  }

  if (input.startHour === null) {
    errors.startHour = "Please choose an available start time.";
  } else if (!errors.dateKey && !errors.duration) {
    const status = getStartHourStatus(input.dateKey, input.startHour, input.duration, nowMs);
    if (!status.available) {
      errors.startHour = status.reason ?? "Selected time slot is unavailable.";
    }
  }

  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > MAX_GUESTS) {
    errors.guests = `Studio capacity is ${MAX_GUESTS} people maximum (artist + 1 guest).`;
  }

  return errors;
}
