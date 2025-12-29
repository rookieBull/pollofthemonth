import React from 'react';
import CurrentPoll from '../components/CurrentPoll';
import PollHistory from '../components/PollHistory';

export default function Home() {
  return (
    <div className="min-h-screen bg-dark-bg">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            Poll of the Month
          </h1>
          <p className="text-xl text-dark-text-muted">
            Vote on the latest financial news trends
          </p>
        </header>

        {/* Current Poll Section */}
        <section className="mb-16">
          <CurrentPoll />
        </section>

        {/* Divider */}
        <div className="border-t border-dark-border mb-12"></div>

        {/* History Section */}
        <section>
          <PollHistory />
        </section>

        {/* Footer */}
        <footer className="mt-16 text-center text-dark-text-muted text-sm">
          <p>© 2025 pollofthemonth.com. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
