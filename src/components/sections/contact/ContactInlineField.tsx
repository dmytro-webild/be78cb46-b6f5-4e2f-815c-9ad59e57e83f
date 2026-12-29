import { useMemo } from "react";
import { Calendar, ExternalLink } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import BlurReveal from "@/components/kit/BlurReveal";
import {
  HOURLY_RATE,
  MAX_DURATION_HOURS,
  MAX_GUESTS,
  SINGLE_HOUR_RATE,
  STANDARD_MIN_HOURS,
  STUDIO_CALENDLY_URL,
  STUDIO_EMAIL,
  buildCalendlyEmbedUrl,
} from "@/utils/booking";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export type ContactInlineFieldProps = {
  title?: string;
  description?: string;
  buttonText?: string;
  ariaLabel?: string;
  className?: string;
};

const ContactInlineField = ({
  title = "Book a Session",
  description = "Select a date and time below to schedule directly through Calendly. Confirmation emails are sent automatically to your inbox.",
  buttonText = "Open on Calendly",
  ariaLabel,
  className,
}: ContactInlineFieldProps) => {
  const calendlyEmbedUrl = useMemo(
    () =>
      buildCalendlyEmbedUrl(
        typeof window !== "undefined" ? window.location.hostname : undefined,
      ),
    [],
  );

  return (
    <section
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

        <div className="flex flex-col gap-4 border border-border bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.6} />
            <p className="max-w-[44rem] text-[length:var(--text-small)] leading-[1.5] text-muted-foreground">
              {description}
            </p>
          </div>
          <a
            href={STUDIO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full shrink-0 justify-center sm:w-auto"
          >
            <span>{buttonText}</span>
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

        <dl className="grid grid-cols-1 gap-6 border-t border-border pt-6 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <dt className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              [ 01 ] Session Rates
            </dt>
            <dd className="text-[length:var(--text-small)] leading-[1.5] text-foreground tabular-nums">
              1 hr ${SINGLE_HOUR_RATE} · {STANDARD_MIN_HOURS} hrs ${STANDARD_MIN_HOURS * HOURLY_RATE} · 3–{MAX_DURATION_HOURS} hrs ${HOURLY_RATE}/hr
            </dd>
          </div>
          <div className="flex flex-col gap-1.5">
            <dt className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              [ 02 ] Studio Policy
            </dt>
            <dd className="text-[length:var(--text-small)] leading-[1.5] text-foreground">
              Max {MAX_GUESTS} people · 3-day stems · Payment collected separately
            </dd>
          </div>
          <div className="flex flex-col gap-1.5">
            <dt className="font-mono text-[length:var(--text-label)] uppercase tracking-[var(--label-tracking)] text-muted-foreground">
              [ 03 ] Questions
            </dt>
            <dd className="text-[length:var(--text-small)] leading-[1.5]">
              <a
                href={`mailto:${STUDIO_EMAIL}`}
                className="break-all text-foreground underline underline-offset-4 transition-colors duration-200 hover:text-accent"
              >
                {STUDIO_EMAIL}
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
};

export default ContactInlineField;
