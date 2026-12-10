import React from 'react';

export default function HeroSection() {
  return (
    <section className="bg-hero py-20 text-white">
      <div className="content-container">
        <h1 className="text-4xl md:text-6xl font-heading font-bold mb-4">
          Frequently Asked <span className="text-brand-gold">Questions</span>
        </h1>
        <p className="text-lg opacity-80 max-w-2xl">
          Find answers to common questions about The Benedictine Academy
        </p>
      </div>
    </section>
  );
}