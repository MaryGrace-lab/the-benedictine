"use client";

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';

const ContactForm = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      message: formData.get('message'),
      honeypot: formData.get('honeypot'),
    };

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('Thanks for reaching out! We have received your message.', {
          duration: 5000,
        });
        (e.target as HTMLFormElement).reset();
      } else {
        let friendlyMessage = "Something went wrong. Please try again.";
        if (typeof result.error === 'object') {
          friendlyMessage = "Please ensure all fields are properly filled out.";
        } else if (response.status === 429) {
          friendlyMessage = "You've sent a few messages recently. Please wait a bit before sending another.";
        }
        toast.error(friendlyMessage);
      }
    } catch {
      toast.error("We're having trouble connecting. Please check your internet.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelClass = "text-[10px] md:text-xs font-bold uppercase tracking-widest text-foreground";
  const inputClass = "w-full px-4 h-12 md:h-14 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-gold/20 focus:border-brand-gold transition-all font-sans text-sm md:text-base";
  const errorClass = "text-destructive text-xs mt-1";

  return (
    <div className="bg-card p-6 md:p-12 rounded-2xl md:rounded-3xl shadow-xl shadow-slate-200/50 border border-border">
      <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">Send a Message</h2>
      <p className="text-muted-foreground mb-6 md:mb-8 text-sm font-sans">
        Fields marked with <span className="text-destructive font-bold" aria-hidden="true">*</span>
        <span className="sr-only"> (asterisk)</span> are compulsory.
      </p>
      
      <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6" noValidate>
        
        {/* Honeypot */}
        <input 
          type="text" 
          name="honeypot" 
          aria-hidden="true"
          style={{ display: 'none' }} 
          tabIndex={-1} 
          autoComplete="off" 
        />

        <div className="grid sm:grid-cols-2 gap-4 md:gap-6">
          <div className="space-y-1.5">
            <label htmlFor="user-name" className={labelClass}>
              Full Name <span className="text-destructive" aria-hidden="true">*</span>
              <span className="sr-only">(Required)</span>
            </label>
            <input 
              id="user-name" 
              required 
              name="name" 
              type="text" 
              placeholder="Your Name" 
              className={inputClass}
              aria-invalid={errors.name ? 'true' : 'false'}
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && <p id="name-error" className={errorClass} role="alert">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="user-email" className={labelClass}>
              Email Address <span className="text-destructive" aria-hidden="true">*</span>
              <span className="sr-only">(Required)</span>
            </label>
            <input 
              id="user-email" 
              required 
              name="email" 
              type="email" 
              placeholder="name@email.com" 
              className={inputClass}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && <p id="email-error" className={errorClass} role="alert">{errors.email}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="user-phone" className={labelClass}>
            Phone Number <span className="text-destructive" aria-hidden="true">*</span>
            <span className="sr-only">(Required)</span>
          </label>
          <input 
            id="user-phone" 
            required 
            name="phone" 
            type="tel" 
            placeholder="+234..." 
            className={inputClass}
            aria-invalid={errors.phone ? 'true' : 'false'}
            aria-describedby={errors.phone ? 'phone-error' : undefined}
          />
          {errors.phone && <p id="phone-error" className={errorClass} role="alert">{errors.phone}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="user-message" className={labelClass}>
            Message <span className="text-destructive" aria-hidden="true">*</span>
            <span className="sr-only">(Required)</span>
          </label>
          <textarea 
            id="user-message" 
            required 
            name="message" 
            placeholder="How can we help?" 
            rows={4} 
            className="w-full p-4 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-gold/20 focus:border-brand-gold transition-all resize-none font-sans text-sm md:text-base"
            aria-invalid={errors.message ? 'true' : 'false'}
            aria-describedby={errors.message ? 'message-error' : undefined}
          />
          {errors.message && <p id="message-error" className={errorClass} role="alert">{errors.message}</p>}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="group h-12 w-full gap-3 font-bold shadow-md md:h-14 md:text-base"
        >
          {isSubmitting ? 'Sending...' : 'Send Message'}
          <ArrowRight className={`w-4 h-4 md:w-5 md:h-5 transition-transform ${isSubmitting ? 'translate-x-10 opacity-0' : 'group-hover:translate-x-1'}`} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
};

export default ContactForm;