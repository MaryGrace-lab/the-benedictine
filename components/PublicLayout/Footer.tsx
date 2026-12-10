// ──────────────────────────────────────────────
// Public Footer — Server Component
// ──────────────────────────────────────────────

import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, User, GraduationCap, MapPin, Phone, Mail } from "lucide-react";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/admission", label: "Admission" },
  { href: "/contact", label: "Contact" },
  { href: "/FAQ", label: "FAQ" },
  { href: "/news", label: "News" },
  { href: "/gallery", label: "Gallery" },
];

const portalOptions = [
  { name: "Admin Portal", href: "/admin-portal/login", icon: ShieldCheck, color: "text-brand-gold" },
  { name: "Teacher Portal", href: "/teacher-portal/login", icon: User, color: "text-brand-gold" },
  { name: "Student Portal", href: "/student-portal/login", icon: GraduationCap, color: "text-brand-gold" },
];

export default function Footer() {
  return (
    <footer className="bg-hero text-hero-foreground/70 border-t border-white/5 pt-12 pb-8">
      <div className="content-container">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 mb-10">
          {/* Brand & Mission */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <Image
                src="/logo.jpg"
                alt="Logo"
                width={32}
                height={32}
                className="bg-card p-0.5 rounded shadow-sm"
              />
              <span className="font-bold text-lg text-hero-foreground tracking-tight">
                The Benedictine Academy
              </span>
            </div>
            <p className="text-[13px] leading-relaxed opacity-70 max-w-sm">
              Empowering the next generation with values-based education, technical proficiency,
              and moral leadership in an ever-evolving world.
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h4 className="text-hero-foreground font-bold text-[11px] uppercase tracking-widest mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-[13px]">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-brand-gold transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Login Portals */}
          <div className="lg:col-span-2">
            <h4 className="text-hero-foreground font-bold text-[11px] uppercase tracking-widest mb-4">
              Login Portals
            </h4>
            <ul className="space-y-2 text-[13px]">
              {portalOptions.map((portal) => (
                <li key={portal.name}>
                  <Link
                    href={portal.href}
                    className="flex items-center gap-2 hover:text-brand-gold transition-colors"
                  >
                    <portal.icon className={`w-4 h-4 ${portal.color}`} />
                    {portal.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Hours */}
          <div className="lg:col-span-4 grid grid-cols-1 gap-6">
            <div>
              <h4 className="text-hero-foreground font-bold text-[11px] uppercase tracking-widest mb-4">
                Contact Details
              </h4>
              <ul className="space-y-2.5 text-[13px]">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" aria-hidden="true" />
                  <span>37, Old Mechanic Road, Off Siluko Road, Benin City, Edo State, Nigeria.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-brand-gold shrink-0" aria-hidden="true" />
                  <a href="tel:+2347059443788" className="hover:text-hero-foreground transition-colors">
                    +234 705 944 3788
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-brand-gold shrink-0" aria-hidden="true" />
                  <a
                    href="mailto:thebenedictineacademy@gmail.com"
                    className="hover:text-hero-foreground transition-colors text-[12px]"
                  >
                    thebenedictineacademy@gmail.com
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-hero-foreground font-bold text-[11px] uppercase tracking-widest mb-3">
                School Hours
              </h4>
              <div className="max-w-60 space-y-1.5 text-[12px]">
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span className="opacity-60">Mon — Thu</span>
                  <span className="text-hero-foreground">07:30 - 16:00</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span className="opacity-60">Friday</span>
                  <span className="text-hero-foreground">07:30 - 14:00</span>
                </div>
                <div className="flex justify-between text-brand-gold font-bold italic pt-0.5">
                  <span>Weekend</span>
                  <span>Closed</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-[11px]">
          <p className="opacity-40">
            &copy; {new Date().getFullYear()} The Benedictine Academy. All rights reserved.
          </p>
          <div className="flex items-center gap-6 opacity-40">
            <p>
              Built by{" "}
              <a
                href="https://wa.me/2348109421176"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-gold hover:text-brand-gold transition-colors font-medium"
              >
                Mary Umoize
              </a>
            </p>
            <span className="text-hero-foreground/40">|</span>
            <a
              href="https://wa.me/2348109421176"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-hero-foreground transition-colors"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+234 810 942 1176</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}