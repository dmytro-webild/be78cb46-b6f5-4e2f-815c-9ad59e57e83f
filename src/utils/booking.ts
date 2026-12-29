import { STUDIO_LOGO_URL } from "@/components/BrandLogo";

export const STUDIO_NAME = "District 59 Studios";
export const STUDIO_ENGINEER = "PRODBYSLATT";
export const STUDIO_DOMAIN = "district59studios.com";
export const STUDIO_EMAIL = "District59studios@gmail.com";
export const STUDIO_CALENDLY_URL = "https://calendly.com/district59studios/1-8-hour-studio-session";
export const STUDIO_SITE_URL = `https://${STUDIO_DOMAIN}`;
export const STUDIO_TIMEZONE = "America/New_York";

export function buildCalendlyEmbedUrl(hostname?: string): string {
  const embedDomain = (hostname || "").trim() || STUDIO_DOMAIN;
  const params = new URLSearchParams({
    embed_domain: embedDomain,
    embed_type: "Inline",
    hide_gdpr_banner: "1",
    background_color: "0a0a0a",
    text_color: "e0e0e0",
    primary_color: "c5a059",
  });
  return `${STUDIO_CALENDLY_URL}?${params.toString()}`;
}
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
  const base = origin ?? STUDIO_SITE_URL;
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

export interface EmailTemplate {
  subject: string;
  body: string;
  html: string;
}

interface EmailDetailRow {
  label: string;
  value: string;
  accent?: boolean;
}

interface EmailActionButton {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "danger";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderStudioEmailHtml({
  eyebrow,
  statusLabel,
  statusTone,
  headline,
  greeting,
  intro,
  rows,
  noteHeading,
  noteText,
  closing,
  buttons,
  preheader,
}: {
  eyebrow: string;
  statusLabel: string;
  statusTone: "gold" | "danger" | "neutral";
  headline: string;
  greeting: string;
  intro: string;
  rows: EmailDetailRow[];
  noteHeading?: string;
  noteText?: string;
  closing: string;
  buttons?: EmailActionButton[];
  preheader: string;
}): string {
  const statusStyles =
    statusTone === "danger"
      ? "color:#ff6b6b;border:1px solid #ff6b6b;background-color:#261212;"
      : statusTone === "gold"
        ? "color:#c5a059;border:1px solid #c5a059;background-color:#1c170d;"
        : "color:#e0e0e0;border:1px solid #2f2f2f;background-color:#181818;";

  const detailRowsHtml = rows
    .map(
      (row, index) => `
        <tr>
          <td class="email-detail-label" style="padding:12px 0;${index < rows.length - 1 ? "border-bottom:1px solid #262626;" : ""}font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#989898;width:38%;vertical-align:top;">
            ${escapeHtml(row.label)}
          </td>
          <td class="email-detail-value" style="padding:12px 0 12px 16px;${index < rows.length - 1 ? "border-bottom:1px solid #262626;" : ""}font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.45;color:${row.accent ? "#c5a059" : "#e0e0e0"};font-weight:${row.accent ? "600" : "400"};text-align:right;vertical-align:top;word-break:break-word;">
            ${escapeHtml(row.value)}
          </td>
        </tr>`,
    )
    .join("");

  const noteBlockHtml =
    noteHeading && noteText
      ? `
        <tr>
          <td class="email-pad" style="padding:0 32px 24px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#171717;border:1px solid #2f2f2f;border-left:2px solid #c5a059;">
              <tr>
                <td style="padding:16px 18px;">
                  <p style="margin:0 0 6px;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#c5a059;">
                    ${escapeHtml(noteHeading)}
                  </p>
                  <p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55;color:#d6d6d6;white-space:pre-line;">
                    ${escapeHtml(noteText)}
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>`
      : "";

  const buttonsHtml =
    buttons && buttons.length > 0
      ? `
        <tr>
          <td class="email-pad" style="padding:0 32px 28px;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
              <tr>
                ${buttons
                  .map((btn, idx) => {
                    const style =
                      btn.variant === "primary"
                        ? "background-color:#c5a059;color:#0a0a0a;border:1px solid #c5a059;"
                        : btn.variant === "danger"
                          ? "background-color:#261212;color:#ff6b6b;border:1px solid #ff6b6b;"
                          : "background-color:transparent;color:#e0e0e0;border:1px solid #4a4a4a;";
                    const widthAttr = buttons.length > 1 ? ` width="${Math.floor(100 / buttons.length)}%"` : "";
                    const cellClass = idx === 0 ? "email-btn-cell email-btn-cell-first" : "email-btn-cell";
                    return `<td${widthAttr} align="center" class="${cellClass}" style="${idx > 0 ? "padding-left:10px;" : ""}padding-top:4px;box-sizing:border-box;">
                      <a href="${escapeHtml(btn.href)}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;padding:13px 16px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;text-decoration:none;text-align:center;${style}">
                        ${escapeHtml(btn.label)}
                      </a>
                    </td>`;
                  })
                  .join("")}
              </tr>
            </table>
          </td>
        </tr>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(headline)}</title>
  <style>
    @media only screen and (max-width: 480px) {
      .email-outer { padding: 14px 8px !important; }
      .email-pad { padding-left: 16px !important; padding-right: 16px !important; }
      .email-header-pad { padding: 20px 16px 18px !important; }
      .email-footer-pad { padding: 16px !important; }
      .email-brand-logo { display: block !important; width: 64px !important; }
      .email-brand-cell { display: block !important; width: 100% !important; padding-left: 0 !important; padding-top: 10px !important; }
      .email-btn-cell { display: block !important; width: 100% !important; padding-left: 0 !important; padding-top: 10px !important; }
      .email-btn-cell-first { padding-top: 4px !important; }
      .email-headline { font-size: 20px !important; }
      .email-detail-label { width: 42% !important; font-size: 10px !important; }
      .email-detail-value { font-size: 13px !important; padding-left: 10px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#0a0a0a;color:#e0e0e0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-outer" style="background-color:#0a0a0a;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#121212;border:1px solid #2f2f2f;">
          <tr>
            <td class="email-header-pad" style="padding:28px 32px 24px;border-bottom:1px solid #262626;background-color:#0f0f0f;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="email-brand-logo" style="background-color:#ffffff;padding:6px 10px;width:64px;">
                          <img src="${escapeHtml(STUDIO_LOGO_URL)}" alt="${escapeHtml(STUDIO_NAME)}" width="64" style="display:block;width:64px;height:auto;border:0;" />
                        </td>
                        <td class="email-brand-cell" style="padding-left:14px;vertical-align:middle;">
                          <p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#e0e0e0;">
                            ${escapeHtml(STUDIO_NAME)}
                          </p>
                          <p style="margin:4px 0 0;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#989898;word-break:break-word;">
                            ${escapeHtml(STUDIO_ENGINEER)} · ${escapeHtml(STUDIO_DOMAIN)}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="email-pad" style="padding:28px 32px 20px;">
              <p style="margin:0 0 12px;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#989898;">
                ${escapeHtml(eyebrow)}
              </p>
              <span style="display:inline-block;padding:5px 10px;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;${statusStyles}">
                ${escapeHtml(statusLabel)}
              </span>
              <h1 class="email-headline" style="margin:18px 0 14px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:24px;font-weight:400;line-height:1.25;letter-spacing:-0.01em;color:#ffffff;">
                ${escapeHtml(headline)}
              </h1>
              <p style="margin:0 0 10px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#e0e0e0;">
                ${escapeHtml(greeting)}
              </p>
              <p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#c8c8c8;">
                ${escapeHtml(intro)}
              </p>
            </td>
          </tr>

          <tr>
            <td class="email-pad" style="padding:4px 32px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #2f2f2f;border-bottom:1px solid #2f2f2f;">
                ${detailRowsHtml}
              </table>
            </td>
          </tr>

          ${noteBlockHtml}

          ${buttonsHtml}

          <tr>
            <td class="email-pad" style="padding:0 32px 28px;">
              <p style="margin:0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#b0b0b0;">
                ${escapeHtml(closing)}
              </p>
            </td>
          </tr>

          <tr>
            <td class="email-footer-pad" style="padding:20px 32px;border-top:1px solid #262626;background-color:#0f0f0f;">
              <p style="margin:0 0 4px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;font-weight:500;color:#e0e0e0;">
                ${escapeHtml(STUDIO_NAME)} · Engineered by ${escapeHtml(STUDIO_ENGINEER)}
              </p>
              <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.06em;color:#989898;word-break:break-word;">
                Mon–Sat · 11:00 AM–12:00 AM ET · <a href="mailto:${escapeHtml(STUDIO_EMAIL)}" style="color:#c5a059;text-decoration:none;">${escapeHtml(STUDIO_EMAIL)}</a> · <a href="${escapeHtml(STUDIO_SITE_URL)}" target="_blank" rel="noopener noreferrer" style="color:#c5a059;text-decoration:none;">${escapeHtml(STUDIO_DOMAIN)}</a> · <a href="${escapeHtml(STUDIO_CALENDLY_URL)}" target="_blank" rel="noopener noreferrer" style="color:#c5a059;text-decoration:none;">Calendly</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildClientPendingEmail(record: BookingRecord): EmailTemplate {
  const { dateLabel, timeRange, tzAbbr } = formatBookingDateTime(record);
  const partyLabel = `${record.guests} ${record.guests === 1 ? "person" : "people"}`;
  const durationLabel = `${record.duration} hour${record.duration === 1 ? "" : "s"}`;

  const subject = `Booking Request Received — ${STUDIO_NAME} (${record.ref})`;
  const body = [
    `Hello ${record.name},`,
    "",
    `Thank you for booking with ${STUDIO_NAME}, your request is currently under review and you will receive a notification once it has been approved or declined.`,
    "Please note that your requested time slot is not finalized until your request has been approved.",
    "",
    "SESSION REQUEST SUMMARY",
    `Reference ID: ${record.ref}`,
    "Status: Under Review — Pending Approval",
    `Service: ${record.service}`,
    `Date: ${dateLabel}`,
    `Time: ${timeRange} ${tzAbbr}`,
    `Duration: ${durationLabel}`,
    `Party Size: ${partyLabel}`,
    `Estimated Total: $${record.total} (payment collected separately upon approval or arrival)`,
    ...(record.notes ? [`Session Notes: ${record.notes}`] : []),
    "",
    "WHAT HAPPENS NEXT",
    "Our studio team will review your requested time slot and send a notification once it has been approved or declined. Stems turnaround is 3 days following your session.",
    "",
    "Best regards,",
    STUDIO_NAME,
    `Engineered by ${STUDIO_ENGINEER}`,
    STUDIO_EMAIL,
    STUDIO_SITE_URL,
  ].join("\n");

  const rows: EmailDetailRow[] = [
    { label: "Reference ID", value: record.ref },
    { label: "Status", value: "Under Review", accent: true },
    { label: "Service", value: record.service },
    { label: "Date", value: dateLabel },
    { label: "Time", value: `${timeRange} ${tzAbbr}` },
    { label: "Duration", value: durationLabel },
    { label: "Party Size", value: partyLabel },
    { label: "Estimated Total", value: `$${record.total} (paid separately)`, accent: true },
  ];

  const html = renderStudioEmailHtml({
    eyebrow: "Booking Confirmation · Request Received",
    statusLabel: "Under Review — Pending Approval",
    statusTone: "gold",
    headline: "Your booking request is under review",
    greeting: `Hello ${record.name},`,
    intro: `Thank you for booking with ${STUDIO_NAME}, your request is currently under review and you will receive a notification once it has been approved or declined.`,
    rows,
    noteHeading: record.notes ? "Your Session Notes" : undefined,
    noteText: record.notes || undefined,
    closing:
      "Please note that your requested time slot is not finalized until your request has been approved. Payment is collected separately upon approval or arrival, and stems turnaround is 3 days following your session.",
    buttons: [
      { label: "Visit district59studios.com", href: STUDIO_SITE_URL, variant: "secondary" },
    ],
    preheader: `Thank you for booking with ${STUDIO_NAME}, your request is currently under review and you will receive a notification once it has been approved or declined.`,
  });

  return { subject, body, html };
}

export function buildOwnerNotificationEmail(
  record: BookingRecord,
  origin?: string,
): EmailTemplate {
  const { dateLabel, timeRange, tzAbbr } = formatBookingDateTime(record);
  const partyLabel = `${record.guests} ${record.guests === 1 ? "person" : "people"}`;
  const durationLabel = `${record.duration} hour${record.duration === 1 ? "" : "s"}`;
  const approveUrl = buildBookingReviewUrl(record, "approve", origin);
  const denyUrl = buildBookingReviewUrl(record, "deny", origin);

  const subject = `[Action Required] Booking Request ${record.ref} — ${record.name} · ${dateLabel} (${timeRange})`;
  const body = [
    `New booking request received on ${STUDIO_DOMAIN}.`,
    "Status: Pending Approval — This time slot is NOT filled yet.",
    "",
    "CLIENT DETAILS",
    `Name: ${record.name}`,
    `Email: ${record.email}`,
    `Party Size: ${partyLabel} (max ${MAX_GUESTS})`,
    "",
    "SESSION DETAILS",
    `Reference ID: ${record.ref}`,
    `Service: ${record.service}`,
    `Date: ${dateLabel} (${record.dateKey})`,
    `Time: ${timeRange} ${tzAbbr} (${STUDIO_TIMEZONE})`,
    `Duration: ${durationLabel} (max ${MAX_DURATION_HOURS} hrs)`,
    `Estimated Total: $${record.total} (no online payment — collected separately)`,
    ...(record.notes ? [`Session Notes: ${record.notes}`] : []),
    "",
    "ACTION REQUIRED — APPROVE OR DENY",
    `Approve Request: ${approveUrl}`,
    `Deny Request: ${denyUrl}`,
    "",
    `Selecting an option opens your ${STUDIO_NAME} review page to record the decision and send the Confirmed or Declined follow-up email to ${record.email}.`,
    STUDIO_SITE_URL,
  ].join("\n");

  const rows: EmailDetailRow[] = [
    { label: "Reference ID", value: record.ref },
    { label: "Client Name", value: record.name },
    { label: "Client Email", value: record.email },
    { label: "Service", value: record.service },
    { label: "Date", value: dateLabel },
    { label: "Time", value: `${timeRange} ${tzAbbr}` },
    { label: "Duration", value: durationLabel },
    { label: "Party Size", value: partyLabel },
    { label: "Estimated Total", value: `$${record.total} (paid separately)`, accent: true },
  ];

  const html = renderStudioEmailHtml({
    eyebrow: "Studio Owner Alert",
    statusLabel: "Action Required — Pending Approval",
    statusTone: "gold",
    headline: `New booking request from ${record.name}`,
    greeting: `${STUDIO_NAME} Team,`,
    intro: `A new studio session request was submitted on ${STUDIO_DOMAIN}. Review the details below and choose Approve or Deny — the slot remains open until approved.`,
    rows,
    noteHeading: record.notes ? "Client Session Notes" : undefined,
    noteText: record.notes || undefined,
    closing: `Choosing Approve or Deny opens the review page on ${STUDIO_DOMAIN} to record your decision and prepare the client's Confirmed or Declined follow-up email.`,
    buttons: [
      { label: "Approve Request", href: approveUrl, variant: "primary" },
      { label: "Deny Request", href: denyUrl, variant: "danger" },
    ],
    preheader: `New request ${record.ref} from ${record.name} for ${dateLabel} at ${timeRange}.`,
  });

  return { subject, body, html };
}

export function buildClientDecisionEmail(
  record: BookingRecord,
  decision: BookingDecision,
  ownerNote = "",
): EmailTemplate {
  const { dateLabel, timeRange, tzAbbr } = formatBookingDateTime(record);
  const approved = decision === "approve";
  const statusWord = approved ? "Confirmed" : "Declined";
  const partyLabel = `${record.guests} ${record.guests === 1 ? "person" : "people"}`;
  const durationLabel = `${record.duration} hour${record.duration === 1 ? "" : "s"}`;
  const trimmedNote = ownerNote.trim();

  const subject = approved
    ? `Booking Confirmed — ${STUDIO_NAME} (${record.ref})`
    : `Booking Update: Request Declined — ${STUDIO_NAME} (${record.ref})`;

  const body = [
    `Hello ${record.name},`,
    "",
    `Thank you for booking with ${STUDIO_NAME}, your request is now ${statusWord}.`,
    approved
      ? `Your studio session with ${STUDIO_ENGINEER} has been approved and your requested time slot is officially reserved.`
      : "Unfortunately, we are unable to accommodate your requested time slot at this time and have kept it open. We appreciate your interest and would be glad to host you on another available date.",
    "",
    "BOOKING DETAILS",
    `Reference ID: ${record.ref}`,
    `Status: ${statusWord}`,
    `Service: ${record.service}`,
    `Date: ${dateLabel}`,
    `Time: ${timeRange} ${tzAbbr}`,
    `Duration: ${durationLabel}`,
    `Party Size: ${partyLabel}`,
    `Estimated Total: $${record.total} (payment collected separately)`,
    ...(trimmedNote ? ["", "NOTE FROM THE STUDIO", trimmedNote] : []),
    "",
    approved
      ? "Please plan to arrive a few minutes before your scheduled start time. Payment is collected separately upon arrival or as arranged. Stems turnaround is 3 days following your session."
      : `If you would like to request a different date or time, please visit ${STUDIO_SITE_URL} to submit a new booking request.`,
    "",
    `Thank you for choosing ${STUDIO_NAME}.`,
    "",
    "Best regards,",
    STUDIO_NAME,
    `Engineered by ${STUDIO_ENGINEER}`,
    STUDIO_EMAIL,
    STUDIO_SITE_URL,
  ].join("\n");

  const rows: EmailDetailRow[] = [
    { label: "Reference ID", value: record.ref },
    { label: "Status", value: statusWord, accent: approved },
    { label: "Service", value: record.service },
    { label: "Date", value: dateLabel },
    { label: "Time", value: `${timeRange} ${tzAbbr}` },
    { label: "Duration", value: durationLabel },
    { label: "Party Size", value: partyLabel },
    { label: "Estimated Total", value: `$${record.total} (paid separately)`, accent: approved },
  ];

  const html = renderStudioEmailHtml({
    eyebrow: "Booking Status Update",
    statusLabel: approved ? "Booking Confirmed" : "Request Declined",
    statusTone: approved ? "gold" : "danger",
    headline: `Your booking request is now ${statusWord}`,
    greeting: `Hello ${record.name},`,
    intro: approved
      ? `Thank you for booking with ${STUDIO_NAME}, your request is now Confirmed. Your session with ${STUDIO_ENGINEER} is officially scheduled.`
      : `Thank you for booking with ${STUDIO_NAME}, your request is now Declined. Unfortunately, we are unable to accommodate the requested time slot and have kept it open.`,
    rows,
    noteHeading: trimmedNote ? "Note from the Studio" : undefined,
    noteText: trimmedNote || undefined,
    closing: approved
      ? "Please plan to arrive a few minutes before your scheduled start time. Payment is collected separately upon arrival or as arranged, and stems turnaround is 3 days following your session."
      : `We appreciate your interest in ${STUDIO_NAME}. Whenever you are ready, you can request a different date or time directly on our website.`,
    buttons: [
      {
        label: approved ? "Visit district59studios.com" : "Request Another Time",
        href: approved ? STUDIO_SITE_URL : `${STUDIO_SITE_URL}/#contact`,
        variant: approved ? "primary" : "secondary",
      },
    ],
    preheader: `Thank you for booking with ${STUDIO_NAME}, your request is now ${statusWord}.`,
  });

  return { subject, body, html };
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
