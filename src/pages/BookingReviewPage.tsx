import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Code,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  X,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import BrandLogo from "@/components/BrandLogo";
import BlurReveal from "@/components/kit/BlurReveal";
import ParticleDriftStage from "@/components/kit/ParticleDriftStage";
import { useSiteForm } from "@/components/kit/submitForm";
import {
  STUDIO_CALENDLY_URL,
  STUDIO_DOMAIN,
  STUDIO_EMAIL,
  STUDIO_SITE_URL,
  STUDIO_TIMEZONE,
  buildBookingReviewUrl,
  buildClientDecisionEmail,
  buildClientPendingEmail,
  buildMailtoHref,
  buildOwnerNotificationEmail,
  formatBookingDateTime,
  loadLocalBookingRecords,
  parseBookingFromSearchParams,
  saveLocalBookingRecord,
  type BookingDecision,
  type BookingRecord,
  type BookingStatus,
  type EmailTemplate,
} from "@/utils/booking";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

function statusBadgeMeta(status: BookingStatus): {
  label: string;
  classes: string;
} {
  if (status === "approved") {
    return {
      label: "Approved & Confirmed",
      classes: "border-accent bg-accent text-accent-foreground",
    };
  }
  if (status === "denied") {
    return {
      label: "Declined — Slot Open",
      classes:
        "border-destructive bg-[color-mix(in_srgb,var(--destructive)_16%,transparent)] text-destructive",
    };
  }
  return {
    label: "Pending Approval",
    classes:
      "border-accent bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-accent",
  };
}

type EmailTabId = "decision" | "received" | "owner";
type EmailViewMode = "preview" | "text" | "html";

function ReviewDetailPanel({
  initialRecord,
  initialDecision,
}: {
  initialRecord: BookingRecord;
  initialDecision?: BookingDecision;
}) {
  const existingRecord = useMemo(() => {
    const saved = loadLocalBookingRecords().find(
      (item) => item.ref === initialRecord.ref,
    );
    return saved ?? initialRecord;
  }, [initialRecord]);

  const [record, setRecord] = useState<BookingRecord>(existingRecord);
  const [decision, setDecision] = useState<BookingDecision>(
    initialDecision ??
      (existingRecord.status === "denied" ? "deny" : "approve"),
  );
  const [ownerNote, setOwnerNote] = useState(existingRecord.ownerNote ?? "");
  const [activeTab, setActiveTab] = useState<EmailTabId>("decision");
  const [viewMode, setViewMode] = useState<EmailViewMode>("preview");
  const [copied, setCopied] = useState(false);

  const { dateLabel, timeRange, tzAbbr } = useMemo(
    () => formatBookingDateTime(record),
    [record],
  );

  const nextStatus: BookingStatus =
    decision === "approve" ? "approved" : "denied";
  const decisionMatchesSaved =
    record.status !== "pending" && record.status === nextStatus;
  const noteMatchesSaved =
    ownerNote.trim() === (record.ownerNote ?? "").trim();
  const hasSavedCurrentDecision = decisionMatchesSaved && noteMatchesSaved;

  const clientEmail = useMemo(
    () => buildClientDecisionEmail(record, decision, ownerNote),
    [record, decision, ownerNote],
  );
  const receivedEmail = useMemo(
    () => buildClientPendingEmail(record),
    [record],
  );
  const ownerEmail = useMemo(
    () => buildOwnerNotificationEmail(record),
    [record],
  );

  const activeTemplate: EmailTemplate =
    activeTab === "decision"
      ? clientEmail
      : activeTab === "received"
        ? receivedEmail
        : ownerEmail;
  const isClientEmail = activeTab !== "owner";

  const form = useSiteForm(() => {
    const updated: BookingRecord = {
      ...record,
      status: nextStatus,
      ownerNote: ownerNote.trim(),
      decidedAt: new Date().toISOString(),
    };
    saveLocalBookingRecord(updated);
    setRecord(updated);
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    form.onSubmit(event);
  };

  const handleCopyEmail = async () => {
    const text =
      viewMode === "html"
        ? activeTemplate.html
        : `Subject: ${activeTemplate.subject}\n\n${activeTemplate.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const badge = statusBadgeMeta(record.status);
  const emailSubject = `[${decision === "approve" ? "CONFIRMED" : "DECLINED"}] Booking ${record.ref} — ${record.name} · ${dateLabel}`;

  return (
    <div className="flex flex-col gap-8">
      {/* Header row */}
      <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)]",
                badge.classes,
              )}
            >
              {record.status === "approved" && (
                <Check className="size-3.5" strokeWidth={2.2} />
              )}
              {record.status === "denied" && (
                <X className="size-3.5" strokeWidth={2.2} />
              )}
              {record.status === "pending" && (
                <Clock className="size-3.5" strokeWidth={1.8} />
              )}
              {badge.label}
            </span>
            <span className="border border-border px-2.5 py-1 font-mono text-[length:var(--text-label)] uppercase text-muted-foreground tabular-nums">
              {record.ref}
            </span>
          </div>
          <BlurReveal
            as="h1"
            className="text-balance text-[length:var(--text-h2)] font-light"
          >
            Booking Request Review
          </BlurReveal>
        </div>
        <p className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
          {STUDIO_TIMEZONE} ({tzAbbr})
        </p>
      </div>

      {/* Booking details grid */}
      <dl className="grid grid-cols-1 gap-4 text-[length:var(--text-small)] sm:grid-cols-2 lg:grid-cols-3">
        <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4">
          <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            Client
          </dt>
          <dd className="mt-1 text-[length:var(--text-body)]">{record.name}</dd>
        </div>
        <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4">
          <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            Email
          </dt>
          <dd className="mt-1 break-all text-[length:var(--text-body)]">
            {record.email}
          </dd>
        </div>
        <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4">
          <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            Service
          </dt>
          <dd className="mt-1 text-[length:var(--text-body)]">
            {record.service}
          </dd>
        </div>
        <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4">
          <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            Date &amp; Time
          </dt>
          <dd className="mt-1 text-[length:var(--text-body)] tabular-nums">
            {dateLabel} · {timeRange} {tzAbbr}
          </dd>
        </div>
        <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4">
          <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            Duration &amp; Capacity
          </dt>
          <dd className="mt-1 text-[length:var(--text-body)] tabular-nums">
            {record.duration} hr{record.duration === 1 ? "" : "s"} ·{" "}
            {record.guests} {record.guests === 1 ? "person" : "people"}
          </dd>
        </div>
        <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4">
          <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
            Estimated Total
          </dt>
          <dd className="mt-1 font-mono text-[length:var(--text-h3)] font-light text-accent tabular-nums">
            ${record.total}
          </dd>
        </div>
        {record.notes && (
          <div className="border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 sm:col-span-2 lg:col-span-3">
            <dt className="font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
              Client Session Notes
            </dt>
            <dd className="mt-1.5 leading-[1.5] text-muted-foreground">
              {record.notes}
            </dd>
          </div>
        )}
      </dl>

      {/* Owner Decision Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[1fr_1.2fr] lg:items-start lg:gap-8"
      >
        {form.honeypot}
        <input type="hidden" name="emailSubject" value={emailSubject} />
        <input type="hidden" name="requestRef" value={record.ref} />
        <input type="hidden" name="website" value={STUDIO_SITE_URL} />
        <input type="hidden" name="studioEmail" value={STUDIO_EMAIL} />
        <input
          type="hidden"
          name="decision"
          value={
            decision === "approve"
              ? "CONFIRMED — Slot approved"
              : "DECLINED — Slot kept open"
          }
        />
        <input type="hidden" name="clientName" value={record.name} />
        <input type="hidden" name="clientEmail" value={record.email} />
        <input type="hidden" name="service" value={record.service} />
        <input
          type="hidden"
          name="sessionDateTime"
          value={`${dateLabel} · ${timeRange} ${tzAbbr}`}
        />
        <input type="hidden" name="estimatedTotal" value={`$${record.total}`} />
        <input
          type="hidden"
          name="clientEmailDelivery"
          value="Manual — automatic client confirmation emails are not connected yet"
        />
        <input
          type="hidden"
          name="clientFollowUpDraftSubject"
          value={clientEmail.subject}
        />
        <input
          type="hidden"
          name="clientFollowUpDraftBody"
          value={clientEmail.body}
        />

        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={decision === "approve"}
              onClick={() => setDecision("approve")}
              className={cn(
                "flex cursor-pointer flex-col gap-1.5 border p-4 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                decision === "approve"
                  ? "border-accent bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-foreground"
                  : "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-foreground hover:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)]",
              )}
            >
              <span className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-accent">
                <Check className="size-4" strokeWidth={2} />
                Approve Request
              </span>
              <span className="text-[length:var(--text-small)] text-muted-foreground">
                Save approval in this browser and prepare the confirmation email.
              </span>
            </button>

            <button
              type="button"
              aria-pressed={decision === "deny"}
              onClick={() => setDecision("deny")}
              className={cn(
                "flex cursor-pointer flex-col gap-1.5 border p-4 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                decision === "deny"
                  ? "border-destructive bg-[color-mix(in_srgb,var(--destructive)_14%,transparent)] text-foreground"
                  : "border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] text-foreground hover:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)]",
              )}
            >
              <span className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-destructive">
                <X className="size-4" strokeWidth={2} />
                Deny Request
              </span>
              <span className="text-[length:var(--text-small)] text-muted-foreground">
                Keep the slot open and prepare a decline update email.
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="owner-decision-note"
              className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground"
            >
              Studio Note for Client (Optional)
            </label>
            <textarea
              id="owner-decision-note"
              name="ownerNote"
              rows={3}
              value={ownerNote}
              onChange={(e) => setOwnerNote(e.target.value)}
              placeholder={
                decision === "approve"
                  ? "Arrival instructions, deposit details, or anything to bring to the session."
                  : "Reason for declining or an alternate date/time you can offer."
              }
              className="w-full resize-y border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 text-[length:var(--text-body)] leading-[1.45] text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="submit"
              disabled={form.sending}
              className="btn-primary min-h-[3.25rem] w-full justify-center disabled:cursor-wait disabled:opacity-60"
            >
              {form.sending
                ? "Recording Decision..."
                : decision === "approve"
                  ? "Confirm Approval & Record"
                  : "Confirm Denial & Record"}
            </button>

            {form.sent && hasSavedCurrentDecision && (
              <p
                role="status"
                className="flex items-start gap-2 border border-accent bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] p-3.5 text-[length:var(--text-small)] leading-[1.45] text-foreground"
              >
                <Check className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2} />
                <span>
                  Decision recorded as{" "}
                  <strong className="font-medium uppercase">
                    {record.status}
                  </strong>
                  . Your studio confirmation record has been sent; automatic
                  client emails are not connected yet, so use the Email Client
                  button on the right to send the follow-up to {record.name}.
                  {record.status === "approved"
                    ? " This approval is stored only in this browser and will not block the slot for other visitors or devices until a shared booking database is connected."
                    : " This status is stored only in this browser until a shared booking database is connected."}
                </span>
              </p>
            )}

            {form.sent && !hasSavedCurrentDecision && (
              <p
                role="status"
                className="flex items-start gap-2 border border-border bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] p-3.5 text-[length:var(--text-small)] leading-[1.45] text-muted-foreground"
              >
                <Clock className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.8} />
                <span>
                  You have unsaved changes (currently saved as{" "}
                  <strong className="font-medium uppercase text-foreground">
                    {record.status}
                  </strong>
                  ). Click{" "}
                  <strong className="font-medium text-foreground">
                    {decision === "approve"
                      ? "Confirm Approval & Record"
                      : "Confirm Denial & Record"}
                  </strong>{" "}
                  to record this update.
                </span>
              </p>
            )}

            {form.failed && (
              <p
                role="alert"
                className="flex items-start gap-2 border border-destructive bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] p-3.5 text-[length:var(--text-small)] text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.7} />
                <span>{form.error}</span>
              </p>
            )}
          </div>
        </div>

        {/* Email Templates Preview */}
        <aside className="flex min-w-0 flex-col gap-4 border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Mail className="size-4 text-accent" strokeWidth={1.6} />
              <h2 className="font-sans text-[length:var(--text-label)] font-normal uppercase tracking-[var(--label-tracking)]">
                Email Templates · {STUDIO_DOMAIN}
              </h2>
            </div>
            <div className="inline-flex border border-border">
              {(
                [
                  { id: "preview", label: "Preview", Icon: Eye },
                  { id: "text", label: "Text", Icon: FileText },
                  { id: "html", label: "HTML", Icon: Code },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={viewMode === id}
                  onClick={() => setViewMode(id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-[0.7rem] uppercase tracking-[0.04em] transition-colors duration-200",
                    viewMode === id
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3" strokeWidth={1.7} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Booking email templates"
            className="grid grid-cols-1 gap-1.5 sm:grid-cols-3"
          >
            {(
              [
                {
                  id: "decision",
                  label:
                    decision === "approve"
                      ? "Confirmed"
                      : "Declined",
                },
                { id: "received", label: "Request Received" },
                { id: "owner", label: "Owner Alert" },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCopied(false);
                  }}
                  className={cn(
                    "cursor-pointer border px-2.5 py-2 text-center font-mono text-[0.72rem] uppercase tracking-[0.04em] transition-colors duration-200",
                    selected
                      ? "border-accent bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-foreground"
                      : "border-border text-muted-foreground hover:border-[color-mix(in_srgb,var(--foreground)_35%,transparent)] hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="text-[length:var(--text-small)] leading-[1.45] text-muted-foreground">
            {isClientEmail ? (
              <>
                Bookings made through{" "}
                <a
                  href={STUDIO_CALENDLY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-accent underline underline-offset-4 hover:text-foreground"
                >
                  <span>Calendly</span>
                  <ExternalLink className="size-3" strokeWidth={1.7} />
                </a>{" "}
                send confirmation emails automatically. For requests submitted through the
                website form, send this template directly with Email Client or copy the Text / HTML.
              </>
            ) : (
              "Preview of the notification sent to you on new bookings, including Approve and Deny action links to this review page."
            )}
          </p>

          <div className="grid grid-cols-1 gap-2 border-y border-border py-3 text-[length:var(--text-small)]">
            {isClientEmail && (
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="shrink-0 font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
                  From
                </span>
                <span className="break-all">{STUDIO_EMAIL}</span>
              </div>
            )}
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
              <span className="shrink-0 font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
                To
              </span>
              <span className="break-all">
                {isClientEmail ? record.email : STUDIO_EMAIL}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
              <span className="shrink-0 font-mono text-[length:var(--text-label)] uppercase text-muted-foreground">
                Subject
              </span>
              <span>{activeTemplate.subject}</span>
            </div>
          </div>

          {viewMode === "preview" && (
            <iframe
              title={`${activeTab} email preview`}
              sandbox=""
              srcDoc={activeTemplate.html}
              className="h-[29rem] w-full border border-border bg-[#0a0a0a]"
            />
          )}

          {viewMode === "text" && (
            <pre className="max-h-[29rem] overflow-y-auto whitespace-pre-wrap border border-border bg-[color-mix(in_srgb,var(--background)_70%,transparent)] p-3.5 font-sans text-[length:var(--text-small)] leading-[1.5] text-muted-foreground">
              {activeTemplate.body}
            </pre>
          )}

          {viewMode === "html" && (
            <pre className="max-h-[29rem] overflow-auto whitespace-pre border border-border bg-[color-mix(in_srgb,var(--background)_70%,transparent)] p-3.5 font-mono text-[0.75rem] leading-[1.45] text-muted-foreground">
              {activeTemplate.html}
            </pre>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            {isClientEmail && (
              <a
                href={buildMailtoHref(
                  record.email,
                  activeTemplate.subject,
                  activeTemplate.body,
                )}
                className="btn-primary flex-1 justify-center"
              >
                <Mail className="size-4" strokeWidth={1.6} />
                <span>Email Client</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyEmail}
              className={cn(
                "btn-secondary justify-center",
                !isClientEmail && "flex-1",
              )}
            >
              <Copy className="size-4" strokeWidth={1.6} />
              <span>
                {copied
                  ? "Copied"
                  : viewMode === "html"
                    ? "Copy HTML"
                    : "Copy Text"}
              </span>
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default function BookingReviewPage() {
  const [searchParams] = useSearchParams();
  const parsed = useMemo(
    () => parseBookingFromSearchParams(searchParams),
    [searchParams],
  );
  const localRecords = useMemo(() => loadLocalBookingRecords(), []);

  return (
    <>
      <ParticleDriftStage variant="wave" />
      <section className="relative min-h-[80svh] pb-[var(--section-space)] pt-28 lg:pt-32">
        <div className="mx-auto flex w-[var(--container)] flex-col gap-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground transition-colors duration-200 hover:text-foreground"
            >
              <ArrowLeft className="size-4" strokeWidth={1.6} />
              <span>Back to District 59</span>
            </Link>
            <BrandLogo className="h-[3rem] sm:h-[3.5rem]" alt="District 59 Studios" />
          </div>

          <div className="kit-card p-[1.375rem] lg:p-8">
            {parsed.record ? (
              <ReviewDetailPanel
                key={parsed.record.ref}
                initialRecord={parsed.record}
                initialDecision={parsed.decision}
              />
            ) : (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2 border-b border-border pb-6">
                  <p className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
                    Owner Review Queue
                  </p>
                  <h1 className="text-[length:var(--text-h2)] font-light">
                    Booking Requests
                  </h1>
                  <p className="max-w-[38rem] text-[length:var(--text-small)] leading-[1.5] text-muted-foreground">
                    New studio bookings and automatic confirmation emails are now handled directly
                    through Calendly. Prior emailed request links can still be opened here to
                    review or follow up.
                  </p>
                </div>

                {localRecords.length === 0 ? (
                  <div className="flex flex-col items-start gap-4 py-6">
                    <p className="text-[length:var(--text-body)] text-muted-foreground">
                      No previous booking requests are saved in this browser.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={STUDIO_CALENDLY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary"
                      >
                        <span>Open on Calendly</span>
                        <ExternalLink className="size-4" strokeWidth={1.6} />
                      </a>
                      <Link to="/#contact" className="btn-secondary">
                        Back to Booking Section
                      </Link>
                    </div>
                  </div>
                ) : (
                  <ul className="grid grid-cols-1 gap-3">
                    {localRecords.map((item) => {
                      const { dateLabel, timeRange, tzAbbr } =
                        formatBookingDateTime(item);
                      const badge = statusBadgeMeta(item.status);
                      const reviewHref = buildBookingReviewUrl(
                        item,
                        item.status === "denied" ? "deny" : "approve",
                        "",
                      );
                      return (
                        <li
                          key={item.ref}
                          className="flex flex-col gap-4 border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "border px-2 py-0.5 font-mono text-[length:var(--text-label)] uppercase",
                                  badge.classes,
                                )}
                              >
                                {badge.label}
                              </span>
                              <span className="font-mono text-[length:var(--text-label)] text-muted-foreground tabular-nums">
                                {item.ref}
                              </span>
                            </div>
                            <p className="text-[length:var(--text-body)]">
                              {item.name} · {item.service}
                            </p>
                            <p className="text-[length:var(--text-small)] text-muted-foreground tabular-nums">
                              {dateLabel} · {timeRange} {tzAbbr} · ${item.total}
                            </p>
                          </div>
                          <Link
                            to={reviewHref}
                            className="btn-secondary shrink-0 justify-center"
                          >
                            Review Request
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
