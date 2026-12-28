import HeroDrift from "@/components/sections/hero/HeroDrift";
import StatementStarPassage from "@/components/sections/statement/StatementStarPassage";
import ServicesTiltCards from "@/components/sections/features/ServicesTiltCards";
import LiquidGlassCarousel from "@/components/library/osmo/sliders/LiquidGlassCarousel";
import PricingGlassTiers from "@/components/sections/pricing/PricingGlassTiers";
import TestimonialPaperCarousel from "@/components/sections/testimonial/TestimonialPaperCarousel";
import FaqPaperAccordion from "@/components/sections/faq/FaqPaperAccordion";
import ContactInlineField from "@/components/sections/contact/ContactInlineField";
import ParticleDriftStage from "@/components/kit/ParticleDriftStage";
import NameWipeLoader from "@/components/showcase/NameWipeLoader";
import { STUDIO_LOGO_URL } from "@/components/BrandLogo";

export default function HomePage() {
  return (
    <>
      <ParticleDriftStage
        variant="wave"
      />

      <NameWipeLoader name="District 59 Studios" />

      <div id="home" data-webild-section="HeroDrift" data-webild-section-id="HeroDrift-1" data-section="home">
        <HeroDrift
          logoSrc={STUDIO_LOGO_URL}
          logoAlt="District 59 Studios"
          title="PRODBYSLATT Studio Sessions"
          description="Premium recording, mixing, and mastering in our professional studio. Stems turnaround in 3 days. Available Mon-Sat."
          tags={[
            "District 59 Studios",
            "3-Day Turnaround",
            "Vocal & Mixing"
          ]}
          primaryButton={{
            text: "Book Now",
            href: "#contact"
          }}
          introDelay={2.2}
        />
      </div>

      <div id="stars" data-webild-section="StatementStarPassage" data-webild-section-id="StatementStarPassage-1" data-section="stars">
        <StatementStarPassage
          label="District 59"
          title="Elevating your sound to professional quality levels in New York."
        />
      </div>

      <div id="services" data-webild-section="ServicesTiltCards" data-webild-section-id="ServicesTiltCards-1" data-section="services">
        <ServicesTiltCards
          tag="Our Services"
          title="Professional Audio Solutions"
          items={[
            {
              title: "Professional Recording",
              description: "High-fidelity vocal and instrument recording in an optimized environment.",
              imageSrc: "https://img.b2bpic.net/free-photo/side-view-man-singing-studio_23-2150232083.jpg",
              imageAlt: "Side view man singing in studio",
              href: "#pricing"
            },
            {
              title: "Mixing & Mastering",
              description: "Polished audio balanced for modern music industry standards.",
              imageSrc: "https://img.b2bpic.net/free-photo/digital-mixer-recording-studio-with-computer-recording-sounds-music-concept-creativity-show-business_169016-2284.jpg",
              imageAlt: "Digital mixer in a recording Studio, with a computer for recording sounds and music. concept of creativity and show business.",
              href: "#pricing"
            },
            {
              title: "Stems Turnaround",
              description: "Rapid turnaround for stems in 3 days or less.",
              imageSrc: "https://img.b2bpic.net/free-photo/empty-soundproof-control-room-professional-recording-studio_482257-83540.jpg",
              imageAlt: "Empty soundproof control room in professional recording studio",
              href: "#contact"
            }
          ]}
          linkText="Book Session"
        />
      </div>

      <div id="gallery" data-webild-section="LiquidGlassCarousel" data-webild-section-id="LiquidGlassCarousel-1" data-section="gallery">
        <LiquidGlassCarousel
          tag="Inside the Studio"
          heading="District 59 Sessions"
          items={[
            {
              image: "https://img.b2bpic.net/free-photo/side-view-man-singing-studio_23-2150232083.jpg",
              title: "Professional Recording",
              subtitle: "Vocal & Instrument Tracking",
              alt: "Side view man singing in studio",
              href: "#pricing"
            },
            {
              image: "https://img.b2bpic.net/free-photo/digital-mixer-recording-studio-with-computer-recording-sounds-music-concept-creativity-show-business_169016-2284.jpg",
              title: "Mixing & Mastering",
              subtitle: "Industry-Standard Balance",
              alt: "Digital mixer in a recording studio",
              href: "#pricing"
            },
            {
              image: "https://img.b2bpic.net/free-photo/empty-soundproof-control-room-professional-recording-studio_482257-83540.jpg",
              title: "Stems Turnaround",
              subtitle: "3-Day Delivery Window",
              alt: "Empty soundproof control room in professional recording studio",
              href: "#contact"
            },
            {
              image: "https://img.b2bpic.net/free-photo/pretty-woman-singing-recording-trendy-songs-studio_7502-7235.jpg",
              title: "Vocal Booth",
              subtitle: "District 59 Sessions",
              alt: "Woman singing and recording songs in studio",
              href: "#contact"
            },
            {
              image: "https://img.b2bpic.net/free-photo/radio-host-gesturing-while-recording-podcast-radio-studio-african-man-rehearses-recording-studio_1157-47174.jpg",
              title: "Artist Tracking",
              subtitle: "Engineered by PRODBYSLATT",
              alt: "Artist rehearsing in recording studio",
              href: "#contact"
            },
            {
              image: "https://img.b2bpic.net/free-photo/medium-shot-smiley-woman-playing-guitar_23-2149200003.jpg",
              title: "Instrument Sessions",
              subtitle: "Live Guitar & Vocals",
              alt: "Woman playing guitar in session",
              href: "#pricing"
            },
            {
              image: "https://img.b2bpic.net/free-photo/music-engineer-twisting-pre-knobs-mixing-console-home-studio_482257-115472.jpg",
              title: "Control Room",
              subtitle: "Preamp & Console Chain",
              alt: "Music engineer adjusting preamp knobs on mixing console",
              href: "#contact"
            }
          ]}
        />
      </div>

      <div id="pricing" data-webild-section="PricingGlassTiers" data-webild-section-id="PricingGlassTiers-1" data-section="pricing">
        <PricingGlassTiers
          tag="Pricing"
          title="Studio Time Rates"
          items={[
            {
              title: "1 Hour Session",
              price: "$25",
              period: "per session",
              description: "Single hour recording or mixing session with engineer included.",
              features: [
                "Full studio access",
                "Engineer included",
                "High quality output"
              ],
              button: {
                text: "Book Session",
                href: "#contact"
              }
            },
            {
              title: "2 Hour Session",
              price: "$40",
              period: "per session",
              description: "Standard two-hour recording block for maximum value.",
              features: [
                "Two-hour minimum rate",
                "Engineer included",
                "Professional mastering"
              ],
              button: {
                text: "Book Session",
                href: "#contact"
              }
            },
            {
              title: "Extended Block",
              price: "$20/hr",
              period: "3–8 hours max",
              description: "Discounted hourly rate for sessions from 3 up to 8 hours maximum.",
              features: [
                "Up to 8 hours maximum",
                "Project priority",
                "Custom stems export"
              ],
              button: {
                text: "Book Session",
                href: "#contact"
              }
            }
          ]}
        />
      </div>

      <div id="testimonial" data-webild-section="TestimonialPaperCarousel" data-webild-section-id="TestimonialPaperCarousel-1" data-section="testimonial">
        <TestimonialPaperCarousel
          tag="Client Feedback"
          title="Voices of District 59"
          items={[
            {
              quote: "The sound quality is unmatched, I love working here.",
              name: "Jordan P.",
              role: "Singer-Songwriter",
              imageSrc: "https://img.b2bpic.net/free-photo/pretty-woman-singing-recording-trendy-songs-studio_7502-7235.jpg",
              imageAlt: "Pretty woman singing and recording trendy songs in studio"
            },
            {
              quote: "PRODBYSLATT really understands the vibe I need.",
              name: "Marcus R.",
              role: "Rapper",
              imageSrc: "https://img.b2bpic.net/free-photo/radio-host-gesturing-while-recording-podcast-radio-studio-african-man-rehearses-recording-studio_1157-47174.jpg",
              imageAlt: "Radio host gesturing while recording podcast in radio studio. African man rehearses in a recording studio."
            },
            {
              quote: "Turnaround time for stems was faster than expected.",
              name: "Elise T.",
              role: "Artist",
              imageSrc: "https://img.b2bpic.net/free-photo/medium-shot-smiley-woman-playing-guitar_23-2149200003.jpg",
              imageAlt: "Medium shot smiley woman playing the guitar"
            },
            {
              quote: "Professional environment, every time.",
              name: "David W.",
              role: "Producer",
              imageSrc: "https://img.b2bpic.net/free-photo/music-engineer-twisting-pre-knobs-mixing-console-home-studio_482257-115472.jpg",
              imageAlt: "Music engineer twisting pre amp knobs on mixing console in home studio"
            }
          ]}
        />
      </div>

      <div id="faq" data-webild-section="FaqPaperAccordion" data-webild-section-id="FaqPaperAccordion-1" data-section="faq">
        <FaqPaperAccordion
          title="Frequently Asked Questions"
          items={[
            {
              title: "What are your hours?",
              description: "We are open Monday through Saturday, from 11 AM to 12 AM. We are closed on Sundays."
            },
            {
              title: "What is the max capacity?",
              description: "We accommodate a maximum of 2 people total in the studio (artist + one guest)."
            },
            {
              title: "What are the minimum and maximum bookings?",
              description: "We require a standard 2-hour minimum ($40), with a 1-hour single-session option ($25). Sessions can be booked up to 8 hours maximum ($20/hr for 2–8 hours)."
            },
            {
              title: "How can I pay?",
              description: "We currently do not accept online payments; owners collect payment separately upon booking or arrival."
            },
            {
              title: "What is the turnaround for stems?",
              description: "Stems turnaround is 3 days following your recording session with PRODBYSLATT."
            }
          ]}
        />
      </div>

      <div id="contact" data-webild-section="ContactInlineField" data-webild-section-id="ContactInlineField-1" data-section="contact">
        <ContactInlineField
          title="Book a Session"
          namePlaceholder="Your Name"
          emailPlaceholder="Your Email"
          buttonText="Submit Request"
          successText="Thank you for booking with District 59 Studios. Your request has been received and is pending approval — your time slot is not finalized until confirmed."
          errorText="Please provide a valid email address so we can reply."
          sendingText="Sending..."
          sendErrorText="Submission failed. Please try again."
        />
      </div>
    </>
  );
}
