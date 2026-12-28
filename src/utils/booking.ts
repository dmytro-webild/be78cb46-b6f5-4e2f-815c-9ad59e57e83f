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

export type BookingStatus = "pending" | "approved" | "denied";
export type BookingDecision = "approve" | "deny";

export interface BookingRecord {
  ref: string;
  status: BookingStatus;
  name: string;
  email: string;
  service: string;
  dateKey: string;
  startHour: number;
  duration: number;
  guests: number;
  total: number;
  notes: string;
  ownerNote?: string;
  createdAt: string;
  decidedAt?: string;
}

const BOOKINGS_STORAGE_KEY = "district59_booking_requests_v1";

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

export function slotsOverlap(
  startA: number,
  durationA: number,
  startB: number,
  durationB: number,
): boolean {
  return startA < startB + durationB && startB < startA + durationA;
}

export function getStartHourStatus(
  dateKey: string,
  startHour: number,
  duration: number,
  nowMs = Date.now(),
  approvedBookings: BookingRecord[] = [],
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
  const conflictsWithApproved = approvedBookings.some(
    (b) =>
      b.status === "approved" &&
      b.dateKey === dateKey &&
      slotsOverlap(startHour, duration, b.startHour, b.duration),
  );
  if (conflictsWithApproved) {
    return { available: false, reason: "Slot already booked" };
  }
  return { available: true };
}

export function getAvailableStartHours(
  dateKey: string,
  duration: number,
  nowMs = Date.now(),
  approvedBookings: BookingRecord[] = [],
): number[] {
  const hours: number[] = [];
  for (let h = STUDIO_OPEN_HOUR; h < STUDIO_CLOSE_HOUR; h++) {
    if (getStartHourStatus(dateKey, h, duration, nowMs, approvedBookings).available) {
      hours.push(h);
    }
  }
  return hours;
}

export function isDateSelectable(
  dateKey: string,
  nowMs = Date.now(),
  approvedBookings: BookingRecord[] = [],
): boolean {
  const parts = parseDateKey(dateKey);
  if (!parts) return false;
  if (dateKey < EARLIEST_DATE_KEY) return false;
  if (isSunday(dateKey)) return false;
  return getAvailableStartHours(dateKey, MIN_DURATION_HOURS, nowMs, approvedBookings).length > 0;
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

export function validateBooking(
  input: BookingInput,
  nowMs = Date.now(),
  approvedBookings: BookingRecord[] = [],
): BookingValidationErrors {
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
    const status = getStartHourStatus(
      input.dateKey,
      input.startHour,
      input.duration,
      nowMs,
      approvedBookings,
    );
    if (!status.available) {
      errors.startHour = status.reason ?? "Selected time slot is unavailable.";
    }
  }

  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > MAX_GUESTS) {
    errors.guests = `Studio capacity is ${MAX_GUESTS} people maximum (artist + 1 guest).`;
  }

  return errors;
}

export function createBookingRef(dateKey: string): string {
  const compact = dateKey.replace(/-/g, "");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    for (const b of bytes) {
      suffix += chars[b % chars.length];
    }
  } else {
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `D59-${compact}-${suffix}`;
}

export function buildBookingReviewUrl(
  record: Pick<
    BookingRecord,
    "ref" | "name" | "email" | "service" | "dateKey" | "startHour" | "duration" | "guests" | "notes"
  >,
  decision?: BookingDecision,
  origin?: string,
): string {
  const params = new URLSearchParams();
  params.set("ref", record.ref);
  params.set("name", record.name);
  params.set("email", record.email);
  params.set("service", record.service);
  params.set("date", record.dateKey);
  params.set("start", String(record.startHour));
  params.set("duration", String(record.duration));
  params.set("guests", String(record.guests));
  if (record.notes.trim()) {
    params.set("notes", record.notes.trim());
  }
  if (decision) {
    params.set("decision", decision);
  }
  const base =
    origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/booking-review?${params.toString()}`;
}

export function parseBookingFromSearchParams(params: URLSearchParams): {
  record: BookingRecord | null;
  decision?: BookingDecision;
} {
  const ref = (params.get("ref") ?? "").trim();
  const name = (params.get("name") ?? "").trim();
  const email = (params.get("email") ?? "").trim();
  const service = (params.get("service") ?? STUDIO_SERVICES[0].label).trim();
  const dateKey = (params.get("date") ?? "").trim();
  const startHour = Number(params.get("start"));
  const duration = Number(params.get("duration"));
  const guests = Number(params.get("guests"));
  const notes = (params.get("notes") ?? "").trim();
  const rawDecision = params.get("decision");
  const decision: BookingDecision | undefined =
    rawDecision === "approve" || rawDecision === "deny" ? rawDecision : undefined;

  if (
    !ref ||
    !name ||
    !/.+@.+\..+/.test(email) ||
    !parseDateKey(dateKey) ||
    !Number.isInteger(startHour) ||
    startHour < STUDIO_OPEN_HOUR ||
    startHour >= STUDIO_CLOSE_HOUR ||
    !Number.isInteger(duration) ||
    duration < MIN_DURATION_HOURS ||
    duration > MAX_DURATION_HOURS ||
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > MAX_GUESTS
  ) {
    return { record: null, decision };
  }

  return {
    record: {
      ref,
      status: "pending",
      name,
      email,
      service,
      dateKey,
      startHour,
      duration,
      guests,
      total: calculateSessionPrice(duration),
      notes,
      createdAt: new Date().toISOString(),
    },
    decision,
  };
}

export function formatBookingDateTime(record: Pick<BookingRecord, "dateKey" | "startHour" | "duration">): {
  dateLabel: string;
  timeRange: string;
  tzAbbr: string;
} {
  const tzAbbr = getNyTimeZoneAbbr(record.dateKey, record.startHour);
  return {
    dateLabel: formatDateLong(record.dateKey),
    timeRange: `${formatHour(record.startHour)} – ${formatHour(record.startHour + record.duration)}`,
    tzAbbr,
  };
}

export function buildClientPendingEmail(record: BookingRecord): {
  subject: string;
  body: string;
} {
  const { dateLabel, timeRange, tzAbbr } = formatBookingDateTime(record);
  const subject = `Pending Approval: Your District 59 Studios Request (${record.ref})`;
  const body = [
    `Hi ${record.name},`,
    "",
    "Thanks for requesting a session with District 59 Studios / PRODBYSLATT.",
    "Your request is currently WAITING FOR APPROVAL. Your slot is not finalized or filled until approved.",
    "",
    `Reference: ${record.ref}`,
    "Status: Pending Approval",
    `Service: ${record.service}`,
    `Date: ${dateLabel}`,
    `Time: ${timeRange} ${tzAbbr}`,
    `Duration: ${record.duration} hour${record.duration === 1 ? "" : "s"}`,
    `Party size: ${record.guests} ${record.guests === 1 ? "person" : "people"}`,
    `Estimated total: $${record.total} (payment collected separately upon approval or arrival)`,
    ...(record.notes ? [`Notes: ${record.notes}`] : []),
    "",
    "We will send a follow-up confirmation email once your request is approved or declined.",
    "",
    "District 59 Studios · PRODBYSLATT",
  ].join("\n");

  return { subject, body };
}

export function buildClientDecisionEmail(
  record: BookingRecord,
  decision: BookingDecision,
  ownerNote = "",
): { subject: string; body: string } {
  const { dateLabel, timeRange, tzAbbr } = formatBookingDateTime(record);
  const approved = decision === "approve";
  const subject = approved
    ? `Confirmed: Your District 59 Studios Session (${record.ref})`
    : `Update on Your District 59 Studios Request (${record.ref})`;

  const lines = [
    `Hi ${record.name},`,
    "",
    approved
      ? "Great news — your studio session request has been APPROVED and your slot is now confirmed."
      : "Thank you for your interest in District 59 Studios / PRODBYSLATT. Unfortunately, we are unable to approve the requested time slot and have kept it open.",
    "",
    `Reference: ${record.ref}`,
    `Status: ${approved ? "APPROVED & CONFIRMED" : "DECLINED"}`,
    `Service: ${record.service}`,
    `Date: ${dateLabel}`,
    `Time: ${timeRange} ${tzAbbr}`,
    `Duration: ${record.duration} hour${record.duration === 1 ? "" : "s"}`,
    `Party size: ${record.guests} ${record.guests === 1 ? "person" : "people"}`,
    `Estimated total: $${record.total} (no online payment — collected separately)`,
    ...(ownerNote.trim() ? ["", `Note from studio: ${ownerNote.trim()}`] : []),
    "",
    approved
      ? "Please plan to arrive a few minutes before your start time. Stems turnaround is 3 days following your session."
      : "Feel free to submit another request on our site for a different date or time.",
    "",
    "District 59 Studios · PRODBYSLATT",
  ];

  return { subject, body: lines.join("\n") };
}

export function buildMailtoHref(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Local browser-only booking persistence.
 * Stored in the current browser's localStorage only — approving a booking here
 * will not block that time slot for other visitors or devices until connected
 * to a shared backend database.
 */
export function loadLocalBookingRecords(): BookingRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalBookingRecord(record: BookingRecord): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadLocalBookingRecords();
    const index = existing.findIndex((item) => item.ref === record.ref);
    if (index >= 0) {
      existing[index] = record;
    } else {
      existing.unshift(record);
    }
    window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(existing.slice(0, 50)));
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function getLocalApprovedBookings(): BookingRecord[] {
  return loadLocalBookingRecords().filter((item) => item.status === "approved");
}
