import { useId, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Info,
  RotateCcw,
  Users,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import BlurReveal from "@/components/kit/BlurReveal";
import { useSiteForm } from "@/components/kit/submitForm";
import {
  EARLIEST_DATE_KEY,
  HOURLY_RATE,
  MAX_DURATION_HOURS,
  MAX_GUESTS,
  SINGLE_HOUR_RATE,
  STANDARD_MIN_HOURS,
  STUDIO_CALENDLY_URL,
  STUDIO_CLOSE_HOUR,
  STUDIO_EMAIL,
  STUDIO_SERVICES,
  STUDIO_SITE_URL,
  STUDIO_TIMEZONE,
  buildBookingReviewUrl,
  buildCalendlyEmbedUrl,
  buildClientPendingEmail,
  buildOwnerNotificationEmail,
  calculateSessionPrice,
  createBookingRef,
  formatDateLong,
  formatHour,
  formatMonthYear,
  getAllStartHours,
  getAvailableStartHours,
  getDaysInMonth,
  getDurationOptions,
  getInitialBookingDate,
  getLocalApprovedBookings,
  getMonthStartWeekday,
  getNyTimeZoneAbbr,
  getStartHourStatus,
  isDateSelectable,
  parseDateKey,
  saveLocalBookingRecord,
  toDateKey,
  validateBooking,
  type BookingRecord,
  type BookingValidationErrors,
} from "@/utils/booking";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const DURATION_OPTIONS = getDurationOptions();
const START_HOURS = getAllStartHours();

export type ContactInlineFieldProps = {
  title?: string;
  namePlaceholder?: string;
  emailPlaceholder?: string;
  buttonText?: string;
  successText?: string;
  errorText?: string;
  sendingText?: string;
  sendErrorText?: string;
  onSubmit?: (data: { name: string; email: string }) => void;
  ariaLabel?: string;
  className?: string;
};

interface SubmittedSnapshot {
  ref: string;
  name: string;
  email: string;
  service: string;
  dateLabel: string;
  timeRange: string;
  tzAbbr: string;
  duration: number;
  guests: number;
  total: number;
  notes: string;
}

function BookingFormInner({
  namePlaceholder,
  emailPlaceholder,
  buttonText,
  successText,
  errorText,
  sendingText,
  sendErrorText,
  onSubmit,
  onReset,
}: {
  namePlaceholder: string;
  emailPlaceholder: string;
  buttonText: string;
  successText: string;
  errorText: string;
  sendingText: string;
  sendErrorText: string;
  onSubmit?: (data: { name: string; email: string }) => void;
  onReset: () => void;
}) {
  const uid = useId();
  const [nowMs] = useState(() => Date.now());
  const initialDate = useMemo(() => getInitialBookingDate(nowMs), [nowMs]);
  const initialParts = parseDateKey(initialDate) ?? { year: 2027, month: 1, day: 1 };
  const approvedBookings = useMemo(() => getLocalApprovedBookings(), []);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [dateKey, setDateKey] = useState(initialDate);
  const [requestRef, setRequestRef] = useState(() => createBookingRef(initialDate));
  const [duration, setDuration] = useState<number>(STANDARD_MIN_HOURS);
  const [startHour, setStartHour] = useState<number | null>(() => {
    const available = getAvailableStartHours(
      initialDate,
      STANDARD_MIN_HOURS,
      nowMs,
      approvedBookings,
    );
    return available[0] ?? null;
  });
  const [guests, setGuests] = useState<number>(1);
  const [serviceId, setServiceId] = useState<string>(STUDIO_SERVICES[0].id);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<BookingValidationErrors>({});
  const [adjustmentNote, setAdjustmentNote] = useState("");
  const [submitted, setSubmitted] = useState<SubmittedSnapshot | null>(null);

  const selectedService =
    STUDIO_SERVICES.find((s) => s.id === serviceId) ?? STUDIO_SERVICES[0];

  const tzAbbr = useMemo(
    () => getNyTimeZoneAbbr(dateKey, startHour ?? 12),
    [dateKey, startHour],
  );

  const totalPrice = useMemo(() => calculateSessionPrice(duration), [duration]);
  const endHour = startHour !== null ? startHour + duration : null;
  const timeRangeLabel =
    startHour !== null && endHour !== null
      ? `${formatHour(startHour)} – ${formatHour(endHour)}`
      : "Select start time";
  const dateLongLabel = useMemo(() => formatDateLong(dateKey), [dateKey]);

  const earliestParts = parseDateKey(EARLIEST_DATE_KEY)!;
  const canPrevMonth =
    viewYear > earliestParts.year ||
    (viewYear === earliestParts.year && viewMonth > earliestParts.month);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const leadingBlanks = getMonthStartWeekday(viewYear, viewMonth);
  const calendarCells = useMemo(() => {
    const cells: Array<{ key: string; day: number | null; dateKey?: string; selectable?: boolean }> = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ key: `blank-${viewYear}-${viewMonth}-${i}`, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dk = toDateKey(viewYear, viewMonth, d);
      cells.push({
        key: dk,
        day: d,
        dateKey: dk,
        selectable: isDateSelectable(dk, nowMs, approvedBookings),
      });
    }
    return cells;
  }, [approvedBookings, daysInMonth, leadingBlanks, nowMs, viewMonth, viewYear]);

  const draftRecord: BookingRecord | null =
    startHour !== null
      ? {
          ref: requestRef,
          status: "pending",
          name: name.trim() || "Client",
          email: email.trim(),
          service: selectedService.label,
          dateKey,
          startHour,
          duration,
          guests,
          total: totalPrice,
          notes: notes.trim(),
          createdAt: "",
        }
      : null;

  const form = useSiteForm((fields) => {
    if (draftRecord) {
      saveLocalBookingRecord({
        ...draftRecord,
        name: (fields.name ?? draftRecord.name).trim(),
        email: (fields.email ?? draftRecord.email).trim(),
        notes: (fields.notes ?? draftRecord.notes).trim(),
        createdAt: new Date().toISOString(),
      });
    }
    onSubmit?.({ name: (fields.name ?? "").trim(), email: (fields.email ?? "").trim() });
  });

  const handlePrevMonth = () => {
    if (!canPrevMonth) return;
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (nextDateKey: string) => {
    setDateKey(nextDateKey);
    setRequestRef(createBookingRef(nextDateKey));
    setAdjustmentNote("");
    setErrors((prev) => ({ ...prev, dateKey: undefined, startHour: undefined }));

    if (
      startHour === null ||
      !getStartHourStatus(nextDateKey, startHour, duration, nowMs, approvedBookings).available
    ) {
      const available = getAvailableStartHours(nextDateKey, duration, nowMs, approvedBookings);
      if (available.length > 0) {
        setStartHour(available[0]);
        if (startHour !== null) {
          setAdjustmentNote(
            `Start time updated to ${formatHour(available[0])} for ${formatDateLong(nextDateKey)}.`,
          );
        }
      } else {
        setStartHour(null);
      }
    }
  };

  const handleSelectDuration = (nextDuration: number) => {
    setDuration(nextDuration);
    setAdjustmentNote("");
    setErrors((prev) => ({ ...prev, duration: undefined, startHour: undefined }));

    if (
      startHour !== null &&
      !getStartHourStatus(dateKey, startHour, nextDuration, nowMs, approvedBookings).available
    ) {
      const available = getAvailableStartHours(dateKey, nextDuration, nowMs, approvedBookings);
      if (available.length > 0) {
        // Choose the latest valid start time that doesn't exceed midnight
        const fallback =
          available.filter((h) => h <= startHour).pop() ?? available[0];
        setStartHour(fallback);
        setAdjustmentNote(
          `Start time moved to ${formatHour(fallback)} so your ${nextDuration}-hour session ends by ${formatHour(fallback + nextDuration)}.`,
        );
      } else {
        setStartHour(null);
        setAdjustmentNote(
          `No ${nextDuration}-hour slots remain on this date. Pick an earlier day or shorter duration.`,
        );
      }
    }
  };

  const handleSelectStartHour = (hour: number) => {
    setStartHour(hour);
    setAdjustmentNote("");
    setErrors((prev) => ({ ...prev, startHour: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const validation = validateBooking(
      {
        name,
        email,
        dateKey,
        startHour,
        duration,
        guests,
        service: selectedService.label,
        notes,
      },
      Date.now(),
      approvedBookings,
    );

    if (Object.keys(validation).length > 0) {
      event.preventDefault();
      setErrors(validation);
      return;
    }

    setErrors({});
    setSubmitted({
      ref: requestRef,
      name: name.trim(),
      email: email.trim(),
      service: selectedService.label,
      dateLabel: dateLongLabel,
      timeRange: timeRangeLabel,
      tzAbbr,
      duration,
      guests,
      total: totalPrice,
      notes: notes.trim(),
    });
    form.onSubmit(event);
  };

  const firstErrorMessage =
    errors.dateKey ?? errors.duration ?? errors.startHour ?? errors.guests ?? errors.name ?? errors.email ?? "";

  const approveUrl = draftRecord ? buildBookingReviewUrl(draftRecord, "approve") : "";
  const denyUrl = draftRecord ? buildBookingReviewUrl(draftRecord, "deny") : "";
  const clientPendingEmail = draftRecord ? buildClientPendingEmail(draftRecord) : null;
  const ownerNotification = draftRecord ? buildOwnerNotificationEmail(draftRecord) : null;

  const emailSubject =
    ownerNotification?.subject ??
    `[Action Required] Booking Request ${requestRef} — ${name.trim() || "New Client"} · ${dateLongLabel} (${timeRangeLabel})`;

  const bookingSummaryText = [
    `Request ID: ${requestRef}`,
    "Status: PENDING APPROVAL — Slot NOT filled yet",
    `Service: ${selectedService.label}`,
    `Date: ${dateLongLabel} (${dateKey})`,
    `Time: ${timeRangeLabel} ${tzAbbr} (${STUDIO_TIMEZONE})`,
    `Duration: ${duration} hour${duration === 1 ? "" : "s"} (max ${MAX_DURATION_HOURS} hrs)`,
    `Party size: ${guests} ${guests === 1 ? "person" : "people"} (max ${MAX_GUESTS})`,
    `Estimated total: $${totalPrice} (no online payment — collected separately)`,
    notes.trim() ? `Notes: ${notes.trim()}` : "",
    `Website: ${STUDIO_SITE_URL}`,
    `Studio email: ${STUDIO_EMAIL}`,
    "Automatic client email: Not connected yet — send Request Received email manually",
    approveUrl ? `Approve request: ${approveUrl}` : "",
    denyUrl ? `Deny request: ${denyUrl}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  if (form.sent && submitted) {
    return (
      <div className="mx-auto flex w-full max-w-[46rem] flex-col gap-6 border border-accent bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-6 lg:p-8">
        <div className="flex items-start gap-4 border-b border-border pb-6">
          <div className="flex size-10 shrink-0 items-center justify-center border border-accent bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-accent">
            <Clock className="size-5" strokeWidth={1.8} />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-accent">
                Request Received · Pending Approval
              </p>
              <span className="border border-border px-2 py-0.5 font-mono text-[length:var(--text-label)] uppercase text-muted-foreground tabular-nums">
                {submitted.ref}
              </span>
            </div>
            <h3 className="text-[length:var(--text-h3)] font-light">
              Thank you for booking with District 59 Studios
            </h3>
            <p className="text-[length:var(--text-small)] leading-[1.5] text-muted-foreground">
              {successText}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 text-[length:var(--text-small)] sm:grid-cols-2">
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Status
            </dt>
            <dd className="mt-1 font-mono uppercase text-accent">
              Pending — Slot Not Filled Yet
            </dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Reference ID
            </dt>
            <dd className="mt-1 font-mono tabular-nums">{submitted.ref}</dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Artist
            </dt>
            <dd className="mt-1">{submitted.name}</dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Email
            </dt>
            <dd className="mt-1 break-all">{submitted.email}</dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Service
            </dt>
            <dd className="mt-1">{submitted.service}</dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Date &amp; Time
            </dt>
            <dd className="mt-1 tabular-nums">
              {submitted.dateLabel} · {submitted.timeRange} {submitted.tzAbbr}
            </dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Duration &amp; Guests
            </dt>
            <dd className="mt-1 tabular-nums">
              {submitted.duration} hr{submitted.duration === 1 ? "" : "s"} · {submitted.guests}{" "}
              {submitted.guests === 1 ? "person" : "people"}
            </dd>
          </div>
          <div className="border-b border-border pb-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Estimated Total
            </dt>
            <dd className="mt-1 font-mono text-[length:var(--text-body-lg)] text-accent tabular-nums">
              ${submitted.total}
            </dd>
          </div>
          {submitted.notes && (
            <div className="border-b border-border pb-3 sm:col-span-2">
              <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
                Notes
              </dt>
              <dd className="mt-1 text-muted-foreground">{submitted.notes}</dd>
            </div>
          )}
        </dl>

        <div className="flex items-start gap-2.5 border border-border bg-[color-mix(in_srgb,var(--background)_60%,transparent)] p-3.5 text-[length:var(--text-small)] leading-[1.45] text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.6} />
          <p>
            Your booking request has been sent to{" "}
            <a href={`mailto:${STUDIO_EMAIL}`} className="break-all text-foreground underline underline-offset-4 hover:text-accent">
              {STUDIO_EMAIL}
            </a>
            . Automatic confirmation emails to clients are not yet connected, so no automated email
            was sent to <span className="break-all text-foreground">{submitted.email}</span>. Save
            your reference ID (<span className="font-mono text-foreground">{submitted.ref}</span>);
            the studio will review your request and follow up directly.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[length:var(--text-small)] text-muted-foreground">
            Payment is collected separately once your session is approved or upon arrival.
          </p>
          <button type="button" onClick={onReset} className="btn-secondary shrink-0">
            <RotateCcw className="size-4" strokeWidth={1.6} />
            <span>Book Another Session</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-8"
    >
      {form.honeypot}
      <input type="hidden" name="emailSubject" value={emailSubject} />
      <input type="hidden" name="requestRef" value={requestRef} />
      <input type="hidden" name="status" value="PENDING APPROVAL — Slot NOT filled yet" />
      <input type="hidden" name="service" value={selectedService.label} />
      <input type="hidden" name="date" value={dateKey} />
      <input
        type="hidden"
        name="startTime"
        value={startHour !== null ? `${formatHour(startHour)} ${tzAbbr}` : ""}
      />
      <input
        type="hidden"
        name="endTime"
        value={endHour !== null ? `${formatHour(endHour)} ${tzAbbr}` : ""}
      />
      <input type="hidden" name="duration" value={`${duration} hour${duration === 1 ? "" : "s"}`} />
      <input type="hidden" name="guests" value={`${guests} (max ${MAX_GUESTS})`} />
      <input type="hidden" name="estimatedTotal" value={`$${totalPrice}`} />
      <input type="hidden" name="timezone" value={STUDIO_TIMEZONE} />
      <input
        type="hidden"
        name="paymentMethod"
        value="No online payment — collected separately by owner"
      />
      <input type="hidden" name="approveUrl" value={approveUrl} />
      <input type="hidden" name="denyUrl" value={denyUrl} />
      <input type="hidden" name="website" value={STUDIO_SITE_URL} />
      <input type="hidden" name="studioEmail" value={STUDIO_EMAIL} />
      <input
        type="hidden"
        name="ownerNotificationBody"
        value={ownerNotification?.body ?? ""}
      />
      <input
        type="hidden"
        name="clientEmailDelivery"
        value="Manual — automatic client Request Received email is not connected yet"
      />
      <input
        type="hidden"
        name="clientPendingEmailDraftSubject"
        value={clientPendingEmail?.subject ?? ""}
      />
      <input
        type="hidden"
        name="clientPendingEmailDraftBody"
        value={clientPendingEmail?.body ?? ""}
      />
      <input type="hidden" name="bookingSummary" value={bookingSummaryText} />

      {/* Left Column: Booking Steps */}
      <div className="flex flex-col gap-8">
        {/* Step 01: Service */}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
            <span className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              [ 01 ] Select Service
            </span>
            <span className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              3-Day Stems
            </span>
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {STUDIO_SERVICES.map((service) => {
              const active = service.id === serviceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setServiceId(service.id)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 border p-4 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                    active
                      ? "border-accent bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-foreground"
                      : "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-foreground hover:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)]",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[length:var(--text-body)] font-medium">
                      {service.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center border",
                        active
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border",
                      )}
                    >
                      {active && <Check className="size-3" strokeWidth={2.5} />}
                    </span>
                  </div>
                  <span className="text-[length:var(--text-small)] text-muted-foreground">
                    {service.detail}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Step 02: Date */}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
            <span className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              <Calendar className="size-3.5" strokeWidth={1.6} />
              [ 02 ] Select Date
            </span>
            <span className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Mon–Sat · No Sun
            </span>
          </legend>

          <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label="Previous month"
                disabled={!canPrevMonth}
                onClick={handlePrevMonth}
                className="flex size-9 cursor-pointer items-center justify-center border border-border transition-colors duration-200 hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-foreground motion-reduce:transition-none"
              >
                <ChevronLeft className="size-4" strokeWidth={1.6} />
              </button>
              <p className="font-mono text-[length:var(--text-body)] uppercase tracking-[var(--label-tracking)]">
                {formatMonthYear(viewYear, viewMonth)}
              </p>
              <button
                type="button"
                aria-label="Next month"
                onClick={handleNextMonth}
                className="flex size-9 cursor-pointer items-center justify-center border border-border transition-colors duration-200 hover:bg-foreground hover:text-background motion-reduce:transition-none"
              >
                <ChevronRight className="size-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="mb-2 grid grid-cols-7 gap-1 text-center font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              {WEEKDAYS.map((day, idx) => (
                <div
                  key={day}
                  className={cn("py-1", idx === 0 && "opacity-45")}
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell) => {
                if (cell.day === null || !cell.dateKey) {
                  return <div key={cell.key} aria-hidden="true" className="h-10" />;
                }
                const selected = cell.dateKey === dateKey;
                const enabled = Boolean(cell.selectable);
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={selected}
                    aria-label={formatDateLong(cell.dateKey)}
                    onClick={() => handleSelectDate(cell.dateKey!)}
                    className={cn(
                      "flex h-10 cursor-pointer items-center justify-center border font-mono text-[length:var(--text-small)] tabular-nums transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent motion-reduce:transition-none",
                      selected
                        ? "border-accent bg-accent font-medium text-accent-foreground"
                        : enabled
                          ? "border-border bg-transparent text-foreground hover:border-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]"
                          : "cursor-not-allowed border-transparent text-muted-foreground opacity-30 line-through",
                    )}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-border pt-3 font-mono text-[length:var(--text-label)] text-muted-foreground">
              <Info className="size-3.5 shrink-0" strokeWidth={1.6} />
              <span>Booking opens Jan 1, 2027 at 3:00 PM EST. Closed Sundays.</span>
            </p>
          </div>
          {errors.dateKey && (
            <p role="alert" className="text-[length:var(--text-small)] text-destructive">
              {errors.dateKey}
            </p>
          )}
        </fieldset>

        {/* Step 03: Duration (1–8 Hours Max) */}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
            <span className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              <Clock className="size-3.5" strokeWidth={1.6} />
              [ 03 ] Duration
            </span>
            <span className="font-mono text-[length:var(--text-label)] uppercase text-accent">
              Max {MAX_DURATION_HOURS} Hours
            </span>
          </legend>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DURATION_OPTIONS.map((hrs) => {
              const active = duration === hrs;
              const price = calculateSessionPrice(hrs);
              const fitsSelectedDate =
                getAvailableStartHours(dateKey, hrs, nowMs, approvedBookings).length > 0;
              return (
                <button
                  key={`dur-${hrs}`}
                  type="button"
                  disabled={!fitsSelectedDate}
                  aria-pressed={active}
                  onClick={() => handleSelectDuration(hrs)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 border p-3 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                    active
                      ? "border-accent bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-foreground"
                      : fitsSelectedDate
                        ? "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-foreground hover:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)]"
                        : "cursor-not-allowed border-border text-muted-foreground opacity-35",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[length:var(--text-body)] tabular-nums">
                      {hrs} hr{hrs === 1 ? "" : "s"}
                    </span>
                    {hrs === STANDARD_MIN_HOURS && (
                      <span className="font-mono text-[0.625rem] uppercase tracking-[0.04em] text-accent">
                        Min
                      </span>
                    )}
                    {hrs === MAX_DURATION_HOURS && (
                      <span className="font-mono text-[0.625rem] uppercase tracking-[0.04em] text-accent">
                        Max
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[length:var(--text-small)] text-muted-foreground tabular-nums">
                    ${price}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[length:var(--text-small)] text-muted-foreground">
            Standard 2-hour minimum (${STANDARD_MIN_HOURS * HOURLY_RATE}). Single 1-hour session is $
            {SINGLE_HOUR_RATE}; sessions of 2–{MAX_DURATION_HOURS} hours are ${HOURLY_RATE}/hr.
          </p>
          {errors.duration && (
            <p role="alert" className="text-[length:var(--text-small)] text-destructive">
              {errors.duration}
            </p>
          )}
        </fieldset>

        {/* Step 04: Start Time */}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
            <span className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              [ 04 ] Start Time
            </span>
            <span className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              {STUDIO_TIMEZONE} ({tzAbbr})
            </span>
          </legend>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {START_HOURS.map((hour) => {
              const status = getStartHourStatus(
                dateKey,
                hour,
                duration,
                nowMs,
                approvedBookings,
              );
              const active = startHour === hour && status.available;
              return (
                <button
                  key={`hr-${hour}`}
                  type="button"
                  disabled={!status.available}
                  aria-pressed={active}
                  title={status.reason}
                  onClick={() => handleSelectStartHour(hour)}
                  className={cn(
                    "flex h-11 cursor-pointer items-center justify-center border font-mono text-[length:var(--text-small)] tabular-nums transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                    active
                      ? "border-accent bg-accent font-medium text-accent-foreground"
                      : status.available
                        ? "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-foreground hover:border-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]"
                        : "cursor-not-allowed border-border text-muted-foreground opacity-30 line-through",
                  )}
                >
                  {formatHour(hour)}
                </button>
              );
            })}
          </div>
          {adjustmentNote && (
            <p role="status" className="font-mono text-[length:var(--text-label)] text-accent">
              {adjustmentNote}
            </p>
          )}
          {errors.startHour && (
            <p role="alert" className="text-[length:var(--text-small)] text-destructive">
              {errors.startHour}
            </p>
          )}
          <p className="text-[length:var(--text-small)] text-muted-foreground">
            Sessions must finish by {formatHour(STUDIO_CLOSE_HOUR)} {tzAbbr}. Times adjust
            automatically for daylight saving time.
          </p>
        </fieldset>

        {/* Step 05: Guests */}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
            <span className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              <Users className="size-3.5" strokeWidth={1.6} />
              [ 05 ] Studio Capacity
            </span>
            <span className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Max {MAX_GUESTS} People
            </span>
          </legend>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { count: 1, title: "1 Person", subtitle: "Artist only" },
              { count: 2, title: "2 People", subtitle: "Artist + 1 guest (max)" },
            ].map((option) => {
              const active = guests === option.count;
              return (
                <button
                  key={`guests-${option.count}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setGuests(option.count);
                    setErrors((prev) => ({ ...prev, guests: undefined }));
                  }}
                  className={cn(
                    "flex cursor-pointer flex-col gap-0.5 border p-4 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                    active
                      ? "border-accent bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-foreground"
                      : "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-foreground hover:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)]",
                  )}
                >
                  <span className="text-[length:var(--text-body)] font-medium">{option.title}</span>
                  <span className="text-[length:var(--text-small)] text-muted-foreground">
                    {option.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.guests && (
            <p role="alert" className="text-[length:var(--text-small)] text-destructive">
              {errors.guests}
            </p>
          )}
        </fieldset>

        {/* Step 06: Contact Details & Notes */}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
            <span className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              [ 06 ] Your Details
            </span>
            <span className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Required
            </span>
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label
                htmlFor={`${uid}-name`}
                className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground"
              >
                Full Name *
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder={namePlaceholder}
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                className={cn(
                  "h-[3.25rem] w-full border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] px-4 text-[length:var(--text-body)] text-foreground placeholder:text-muted-foreground focus:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] focus:outline-none",
                  errors.name ? "border-destructive" : "border-border focus:border-accent",
                )}
              />
              {errors.name && (
                <p role="alert" className="text-[length:var(--text-small)] text-destructive">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor={`${uid}-email`}
                className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground"
              >
                Email Address *
              </label>
              <input
                id={`${uid}-email`}
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder={emailPlaceholder}
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                className={cn(
                  "h-[3.25rem] w-full border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] px-4 text-[length:var(--text-body)] text-foreground placeholder:text-muted-foreground focus:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] focus:outline-none",
                  errors.email ? "border-destructive" : "border-border focus:border-accent",
                )}
              />
              {errors.email && (
                <p role="alert" className="text-[length:var(--text-small)] text-destructive">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor={`${uid}-notes`}
              className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground"
            >
              Session Notes (Optional)
            </label>
            <textarea
              id={`${uid}-notes`}
              name="notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track count, beat BPM/key, vocal references, or anything PRODBYSLATT should know before your session."
              className="w-full resize-y border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 text-[length:var(--text-body)] leading-[1.45] text-foreground placeholder:text-muted-foreground focus:border-accent focus:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] focus:outline-none"
            />
          </div>
        </fieldset>
      </div>

      {/* Right Column: Live Summary Card */}
      <aside
        aria-label="Booking summary"
        className="flex flex-col gap-6 border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-5 sm:p-6 lg:sticky lg:top-24"
      >
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h3 className="text-[length:var(--text-h3)] font-light">Session Summary</h3>
          <span className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            [ {tzAbbr} ]
          </span>
        </div>

        <dl className="flex flex-col text-[length:var(--text-small)]">
          <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Service
            </dt>
            <dd className="text-right">{selectedService.label}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Date
            </dt>
            <dd className="text-right tabular-nums">{dateLongLabel || "—"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Time
            </dt>
            <dd className="text-right tabular-nums">
              {startHour !== null ? `${timeRangeLabel} ${tzAbbr}` : "Select slot"}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Duration
            </dt>
            <dd className="text-right tabular-nums">
              {duration} hour{duration === 1 ? "" : "s"} (max {MAX_DURATION_HOURS})
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Capacity
            </dt>
            <dd className="text-right tabular-nums">
              {guests} {guests === 1 ? "person" : "people"} / {MAX_GUESTS} max
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Rate
            </dt>
            <dd className="text-right text-muted-foreground tabular-nums">
              {duration === 1
                ? `1 hr flat rate ($${SINGLE_HOUR_RATE})`
                : `${duration} hrs × $${HOURLY_RATE}/hr`}
            </dd>
          </div>
        </dl>

        <div className="flex items-baseline justify-between gap-4 pt-1">
          <p className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
            Estimated Total
          </p>
          <p className="font-mono text-[length:var(--text-h2)] font-light leading-none tracking-[-0.03em] text-accent tabular-nums">
            ${totalPrice}
          </p>
        </div>

        <p className="flex items-start gap-2.5 border border-border bg-[color-mix(in_srgb,var(--background)_60%,transparent)] p-3.5 text-[length:var(--text-small)] leading-[1.45] text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.6} />
          <span>
            Requests start as pending approval — your slot is held only after studio approval.
            Submitting sends your request to{" "}
            <a href={`mailto:${STUDIO_EMAIL}`} className="break-all text-foreground underline underline-offset-4 hover:text-accent">
              {STUDIO_EMAIL}
            </a>{" "}
            to approve or deny; automatic client confirmation emails are not yet connected, so the
            studio will follow up directly. No online payment is charged here.
          </span>
        </p>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            disabled={form.sending}
            className="btn-primary min-h-[3.25rem] w-full justify-center disabled:cursor-wait disabled:opacity-60"
          >
            {form.sending
              ? sendingText
              : `${buttonText} · $${totalPrice}`}
          </button>

          {form.failed && (
            <div
              role="alert"
              className="flex flex-col gap-3 border border-destructive bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] p-3.5 text-[length:var(--text-small)]"
            >
              <p className="flex items-start gap-2 text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.7} />
                <span>{form.error || sendErrorText}</span>
              </p>
              <button
                type="submit"
                disabled={form.sending}
                className="btn-secondary min-h-[2.75rem] w-full justify-center"
              >
                <RotateCcw className="size-4" strokeWidth={1.6} />
                <span>Try Again</span>
              </button>
            </div>
          )}

          {firstErrorMessage && !form.failed && (
            <p role="status" className="text-[length:var(--text-small)] text-destructive">
              {firstErrorMessage || errorText}
            </p>
          )}
        </div>
      </aside>
    </form>
  );
}

type BookingMode = "calendly" | "request";

const ContactInlineField = ({
  title = "Book a Session",
  namePlaceholder = "Your Name",
  emailPlaceholder = "Your Email",
  buttonText = "Submit Request",
  successText = "Request received. We will contact you shortly regarding your studio session.",
  errorText = "Please check your booking details and try again.",
  sendingText = "Sending...",
  sendErrorText = "Submission failed. Please try again.",
  onSubmit,
  ariaLabel,
  className,
}: ContactInlineFieldProps) => {
  const [formKey, setFormKey] = useState(0);
  const [mode, setMode] = useState<BookingMode>("calendly");
  const tabId = useId();
  const calendlyEmbedUrl = useMemo(
    () =>
      buildCalendlyEmbedUrl(
        typeof window !== "undefined" ? window.location.hostname : undefined,
      ),
    [],
  );

  return (
    <section
      id="contact"
      data-drift="hero"
      aria-label={ariaLabel ?? title}
      className={cn("relative py-[var(--section-space)] text-foreground", className)}
    >
      <div className="mx-auto flex w-[var(--container)] flex-col gap-[clamp(1.5rem,3vw,3rem)] border border-border bg-[color-mix(in_srgb,var(--background)_85%,transparent)] p-[1.375rem] backdrop-blur-[14px] lg:p-8">
        <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3">
            <BlurReveal
              as="p"
              className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground"
            >
              District 59 Studios · PRODBYSLATT
            </BlurReveal>
            <BlurReveal
              as="h2"
              className="max-w-[14ch] text-balance text-[length:var(--text-h1)] font-light"
            >
              {title}
            </BlurReveal>
          </div>
          <BlurReveal
            delay={0.1}
            className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground"
          >
            <p>Mon–Sat · 11 AM–12 AM</p>
            <p>1–{MAX_DURATION_HOURS} Hrs Max</p>
            <p>Max {MAX_GUESTS} People</p>
            <p>America/New_York</p>
          </BlurReveal>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Booking options"
            className="grid w-full grid-cols-1 gap-2 sm:inline-grid sm:w-auto sm:grid-cols-2"
          >
            <button
              type="button"
              id={`${tabId}-tab-calendly`}
              role="tab"
              aria-selected={mode === "calendly"}
              aria-controls={`${tabId}-panel-calendly`}
              onClick={() => setMode("calendly")}
              className={cn(
                "inline-flex min-h-[2.875rem] cursor-pointer items-center justify-center gap-2 border px-4 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                mode === "calendly"
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-muted-foreground hover:border-foreground hover:text-foreground",
              )}
            >
              <Calendar className="size-3.5" strokeWidth={1.7} />
              <span>Book on Calendly</span>
            </button>
            <button
              type="button"
              id={`${tabId}-tab-request`}
              role="tab"
              aria-selected={mode === "request"}
              aria-controls={`${tabId}-panel-request`}
              onClick={() => setMode("request")}
              className={cn(
                "inline-flex min-h-[2.875rem] cursor-pointer items-center justify-center gap-2 border px-4 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                mode === "request"
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-muted-foreground hover:border-foreground hover:text-foreground",
              )}
            >
              <Clock className="size-3.5" strokeWidth={1.7} />
              <span>Session Request Form</span>
            </button>
          </div>

          <a
            href={STUDIO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-link self-start font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-accent sm:self-auto"
          >
            <span>Open Calendly</span>
            <ExternalLink className="size-3.5" strokeWidth={1.7} />
          </a>
        </div>

        {mode === "calendly" ? (
          <div
            id={`${tabId}-panel-calendly`}
            role="tabpanel"
            aria-labelledby={`${tabId}-tab-calendly`}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-4 border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.6} />
                <div className="flex flex-col gap-1 text-[length:var(--text-small)] leading-[1.45] text-muted-foreground">
                  <p className="text-foreground">
                    Schedule directly on Calendly for automated confirmation emails.
                  </p>
                  <p>
                    Need a full 1–{MAX_DURATION_HOURS} hour studio block with custom rate estimate?
                    Switch to the{" "}
                    <button
                      type="button"
                      onClick={() => setMode("request")}
                      className="cursor-pointer text-accent underline underline-offset-4 hover:text-foreground"
                    >
                      Session Request Form
                    </button>
                    .
                  </p>
                </div>
              </div>
              <a
                href={STUDIO_CALENDLY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary shrink-0 justify-center"
              >
                <span>Calendly Page</span>
                <ExternalLink className="size-4" strokeWidth={1.6} />
              </a>
            </div>

            <div className="overflow-hidden border border-border bg-background">
              <iframe
                title="District 59 Studios Calendly Scheduler"
                src={calendlyEmbedUrl}
                loading="lazy"
                className="h-[46rem] w-full border-0 bg-background md:h-[42rem]"
              />
            </div>
          </div>
        ) : (
          <div
            id={`${tabId}-panel-request`}
            role="tabpanel"
            aria-labelledby={`${tabId}-tab-request`}
          >
            <BookingFormInner
              key={formKey}
              namePlaceholder={namePlaceholder}
              emailPlaceholder={emailPlaceholder}
              buttonText={buttonText}
              successText={successText}
              errorText={errorText}
              sendingText={sendingText}
              sendErrorText={sendErrorText}
              onSubmit={onSubmit}
              onReset={() => setFormKey((k) => k + 1)}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export default ContactInlineField;
