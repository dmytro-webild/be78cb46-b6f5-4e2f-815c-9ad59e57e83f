import { Outlet } from "react-router-dom";
import NavbarDrift from "@/components/navbars/NavbarDrift";
import FooterDrift from "@/components/sections/footer/FooterDrift";
import { STUDIO_LOGO_URL } from "@/components/BrandLogo";
import { STUDIO_CALENDLY_URL } from "@/utils/booking";

export default function Layout() {
  return (
    <div className="relative isolate min-h-svh flex flex-col bg-background text-foreground" data-button="default" data-card="filled" data-pattern="none">
      <header data-webild-section="Header">
        <NavbarDrift
          brand="District 59 Studios"
          logoSrc={STUDIO_LOGO_URL}
          navItems={[
            {
              name: "Home",
              href: "#home"
            },
            {
              name: "Services",
              href: "#services"
            },
            {
              name: "Studio",
              href: "#gallery"
            },
            {
              name: "Rates",
              href: "#pricing"
            },
            {
              name: "About",
              href: "#stars"
            }
          ]}
          primaryButton={{
            text: "Book Session",
            href: "#contact"
          }}
        />
      </header>
      <main className="flex-grow" data-button="default" data-card="filled" data-pattern="none">
        <Outlet />
      </main>
      <footer data-webild-section="Footer" data-section="footer">
        <FooterDrift
          brand="District 59 Studios"
          logoSrc={STUDIO_LOGO_URL}
          note="Professional recording studio in New York engineered by PRODBYSLATT. Quality vocal recording, mixing, and mastering sessions."
          columns={[
            {
              title: "Navigation",
              links: [
                {
                  text: "Home",
                  href: "#home"
                },
                {
                  text: "About PRODBYSLATT",
                  href: "#stars"
                },
                {
                  text: "Services",
                  href: "#services"
                },
                {
                  text: "Studio Gallery",
                  href: "#gallery"
                },
                {
                  text: "Pricing",
                  href: "#pricing"
                }
              ]
            },
            {
              title: "Services",
              links: [
                {
                  text: "Vocal Recording",
                  href: "#services"
                },
                {
                  text: "Audio Mixing",
                  href: "#services"
                },
                {
                  text: "Mastering",
                  href: "#services"
                },
                {
                  text: "Stems Turnaround",
                  href: "#services"
                }
              ]
            },
            {
              title: "Studio & Booking",
              links: [
                {
                  text: "Client Reviews",
                  href: "#testimonial"
                },
                {
                  text: "FAQs",
                  href: "#faq"
                },
                {
                  text: "Book Session",
                  href: "#contact"
                },
                {
                  text: "Schedule on Calendly",
                  href: STUDIO_CALENDLY_URL
                }
              ]
            }
          ]}
          copyright="© 2026 District 59 Studios. All rights reserved."
        />
      </footer>
    </div>
  );
}
