"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Instagram,
  Facebook,
  Youtube,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { organizationInfo } from "@/data/organization";

function ContactFormInner() {
  const searchParams = useSearchParams();
  const intent = searchParams?.get("intent");
  const artistParam = searchParams?.get("artist");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (intent === "join") {
      setFormData((prev) => ({
        ...prev,
        subject: "Joining Spectrum Art Association Community",
      }));
    } else if (intent === "participate") {
      setFormData((prev) => ({
        ...prev,
        subject: "Participation in Upcoming Events",
      }));
    } else if (intent === "artist_inquiry" && artistParam) {
      setFormData((prev) => ({
        ...prev,
        subject: `Artwork Inquiry regarding ${artistParam}`,
      }));
    }
  }, [intent, artistParam]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) {
      errs.name = "Please enter your name.";
    }
    if (!formData.email.trim()) {
      errs.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = "Please enter a valid email address.";
    }
    if (!formData.message.trim()) {
      errs.message = "Please enter a message.";
    }
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    }, 600);
  };

  if (isSuccess) {
    return (
      <div className="py-12 text-center space-y-4 animate-fadeIn">
        <div className="w-14 h-14 rounded-full bg-green-50 border border-green-200 text-green-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-2xl font-heading font-semibold text-charcoal">
          Thank You for Reaching Out
        </h3>
        <p className="text-sm sm:text-base text-charcoal-muted max-w-md mx-auto leading-relaxed">
          Your message has been received by Spectrum Art Association. We will respond shortly.
        </p>
        <button
          type="button"
          onClick={() => setIsSuccess(false)}
          className="mt-2 px-6 py-2.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <span className="text-[11px] uppercase font-semibold tracking-[0.2em] text-primary">
          Send a Message
        </span>
        <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-charcoal mt-1">
          Get in Touch
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="contact-name"
            className="text-xs font-semibold text-charcoal"
          >
            Full Name <span className="text-primary">*</span>
          </label>
          <input
            id="contact-name"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Your full name"
            className={`w-full px-4 py-3 rounded-xl bg-secondary border text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:bg-white transition-colors ${
              errors.name
                ? "border-red-500"
                : "border-accent focus:border-primary"
            }`}
          />
          {errors.name && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{errors.name}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="contact-email"
            className="text-xs font-semibold text-charcoal"
          >
            Email Address <span className="text-primary">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            placeholder="you@example.com"
            className={`w-full px-4 py-3 rounded-xl bg-secondary border text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:bg-white transition-colors ${
              errors.email
                ? "border-red-500"
                : "border-accent focus:border-primary"
            }`}
          />
          {errors.email && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="contact-phone"
            className="text-xs font-semibold text-charcoal"
          >
            Phone Number
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={formData.phone}
            onChange={(e) =>
              setFormData({ ...formData, phone: e.target.value })
            }
            placeholder="Your phone number"
            className="w-full px-4 py-3 rounded-xl bg-secondary border border-accent text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:bg-white focus:border-primary transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="contact-subject"
            className="text-xs font-semibold text-charcoal"
          >
            Subject
          </label>
          <input
            id="contact-subject"
            type="text"
            value={formData.subject}
            onChange={(e) =>
              setFormData({ ...formData, subject: e.target.value })
            }
            placeholder="How can we help?"
            className="w-full px-4 py-3 rounded-xl bg-secondary border border-accent text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:bg-white focus:border-primary transition-colors"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="contact-message"
          className="text-xs font-semibold text-charcoal"
        >
          Message <span className="text-primary">*</span>
        </label>
        <textarea
          id="contact-message"
          rows={5}
          value={formData.message}
          onChange={(e) =>
            setFormData({ ...formData, message: e.target.value })
          }
          placeholder="Write your message here..."
          className={`w-full px-4 py-3 rounded-xl bg-secondary border text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:bg-white transition-colors resize-none ${
            errors.message
              ? "border-red-500"
              : "border-accent focus:border-primary"
          }`}
        />
        {errors.message && (
          <p className="text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errors.message}</span>
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60"
      >
        <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
}

export default function ContactPage() {
  return (
    <div className="bg-white min-h-screen">
      <PageHeader
        breadcrumbs={[{ label: "Contact" }]}
        eyebrow="Connect"
        title="Contact Us"
        description="Reach out for membership inquiries, exhibition collaborations, workshops, or general questions."
      />

      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            {/* Contact Details */}
            <div className="lg:col-span-5 space-y-5">
              <div className="p-6 rounded-2xl bg-secondary border border-accent space-y-5">
                <div>
                  <h2 className="text-2xl font-heading font-semibold text-charcoal">
                    {organizationInfo.name}
                  </h2>
                  <p className="text-sm text-charcoal-muted mt-1 leading-relaxed">
                    Registration No. {organizationInfo.registrationNumber}
                  </p>
                </div>

                <div className="space-y-4 pt-2 border-t border-accent">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-primary shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                        Address
                      </p>
                      <p className="text-sm text-charcoal mt-0.5">
                        {organizationInfo.contact.addressPlaceholder}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-primary shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                        Email
                      </p>
                      <a
                        href={`mailto:${organizationInfo.contact.emailPlaceholder}`}
                        className="text-sm text-primary hover:underline mt-0.5 inline-block"
                      >
                        {organizationInfo.contact.emailPlaceholder}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-primary shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                        Contact
                      </p>
                      <div className="text-sm text-charcoal mt-0.5 space-y-0.5">
                        {organizationInfo.contact.phones.map((num) => (
                          <a
                            key={num}
                            href={`tel:+977${num.replace(/[^0-9]/g, "")}`}
                            className="block hover:text-primary transition-colors"
                          >
                            {num}
                          </a>
                        ))}
                      </div>
                      <p className="text-xs text-charcoal-muted mt-1">
                        {organizationInfo.contact.hoursPlaceholder}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-accent flex items-center gap-3">
                  <a
                    href={organizationInfo.contact.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-9 h-9 rounded-full bg-white border border-accent flex items-center justify-center text-charcoal-muted hover:text-primary hover:border-primary transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                  <a
                    href={organizationInfo.contact.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="w-9 h-9 rounded-full bg-white border border-accent flex items-center justify-center text-charcoal-muted hover:text-primary hover:border-primary transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                  <a
                    href={organizationInfo.contact.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="w-9 h-9 rounded-full bg-white border border-accent flex items-center justify-center text-charcoal-muted hover:text-primary hover:border-primary transition-colors"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-8 lg:p-10 rounded-2xl bg-white border border-accent">
                <Suspense
                  fallback={
                    <div className="py-10 text-center text-sm text-charcoal-muted">
                      Loading form...
                    </div>
                  }
                >
                  <ContactFormInner />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
