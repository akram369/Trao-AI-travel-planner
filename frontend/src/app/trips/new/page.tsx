'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/utils/api';
import { Compass, Sparkles, AlertCircle, ArrowLeft, Loader, ChevronRight, Sun, Moon } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

const INTEREST_OPTIONS = [
  'Food',
  'Culture',
  'Adventure',
  'Shopping',
  'Nature',
  'Nightlife',
  'Art & Museums',
  'Relaxation',
];

const LOADING_PHASES = [
  'Analyzing destination highlights...',
  'Compiling day-by-day itinerary plans...',
  'Estimating flight and accommodation costs...',
  'Drafting suggested hotels list...',
  'Generating personalized packing checklist...',
  'Finalizing travel dashboard setup...',
];

export default function NewTripPage() {
  const { token, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const [origin, setOrigin] = useState('Delhi');
  const [destination, setDestination] = useState('');
  const [numberOfDays, setNumberOfDays] = useState('3');
  const [numberOfTravelers, setNumberOfTravelers] = useState('1');
  const [budgetType, setBudgetType] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const [generating, setGenerating] = useState(false);
  const [loadingPhaseIndex, setLoadingPhaseIndex] = useState(0);
  const [error, setError] = useState('');

  // Protect route
  useEffect(() => {
    if (!authLoading && !token) {
      router.push('/login');
    }
  }, [authLoading, token, router]);

  // Rotate loading text for AI generator feel
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (generating) {
      interval = setInterval(() => {
        setLoadingPhaseIndex((prev) => (prev + 1) % LOADING_PHASES.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [generating]);

  const handleInterestToggle = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim()) {
      setError('Please provide a starting location (origin)');
      return;
    }
    if (!destination.trim()) {
      setError('Please provide a destination');
      return;
    }
    const days = parseInt(numberOfDays, 10);
    if (isNaN(days) || days < 1 || days > 30) {
      setError('Trip duration must be between 1 and 30 days');
      return;
    }

    setError('');
    setGenerating(true);
    setLoadingPhaseIndex(0);

    try {
      const result = await api.post('/trips', {
        origin: origin.trim(),
        destination: destination.trim(),
        numberOfDays: days,
        numberOfTravelers: Number(numberOfTravelers) || 1,
        budgetType,
        interests: selectedInterests,
      });
      // Redirect to trip detail page
      router.push(`/trips/${result._id}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to generate itinerary. Please try again.');
      setGenerating(false);
    }
  };

  if (generating) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center min-h-screen bg-slate-950 px-6 text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse" />
          <div className="relative h-20 w-20 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-500">
            <Compass className="h-10 w-10 animate-spin" style={{ animationDuration: '4s' }} />
          </div>
          <Sparkles className="absolute -top-1 -right-1 h-5 w-5 text-indigo-400 animate-bounce" />
        </div>

        <h2 className="text-slate-100 font-bold text-2xl mb-3 tracking-tight">AI Travel Agent at Work</h2>
        <p className="text-indigo-400 font-semibold mb-2 h-6 transition-all duration-500">
          {LOADING_PHASES[loadingPhaseIndex]}
        </p>
        <p className="text-slate-500 text-sm max-w-sm">
          Please wait while our LLM agent synthesizes your budget, weather data, and compiles the day-by-day plan. This usually takes 5 to 15 seconds.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background text-foreground transition-colors duration-300 min-h-screen">
      {/* Header */}
      <header className="border-b border-slate-900 bg-slate-950/50 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="p-2 rounded-lg border border-slate-900 bg-slate-900/30 text-slate-400 hover:text-slate-100 transition cursor-pointer">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Compass className="h-6 w-6 text-indigo-500" />
            <span className="font-bold text-lg text-slate-100">Plan Itinerary</span>
          </div>
        </div>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-100 transition cursor-pointer"
          title="Toggle Theme"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </header>

      {/* Form Card */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-6 py-12 animate-fade-in">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Plan Your Journey</h1>
          <p className="text-slate-400 text-sm mt-1">
            Fill out the details below and watch our AI agent tailor a day-by-day plan.
          </p>
        </div>

        <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-8 backdrop-blur-md">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="flex items-start gap-2 bg-rose-950/20 border border-rose-900/30 rounded-xl p-4 text-rose-400 text-sm">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Origin Input */}
            <div className="space-y-2">
              <label htmlFor="origin" className="block text-sm font-medium text-slate-300">
                Where are you starting from? (Origin)
              </label>
              <input
                id="origin"
                type="text"
                required
                placeholder="e.g. Delhi, Mumbai, New York"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition text-sm"
              />
            </div>

            {/* Destination Input */}
            <div className="space-y-2">
              <label htmlFor="destination" className="block text-sm font-medium text-slate-300">
                Where do you want to go?
              </label>
              <input
                id="destination"
                type="text"
                required
                placeholder="e.g. Tokyo, Paris, Maui, Rome"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition text-sm"
              />
            </div>

            {/* Duration Input */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="days" className="block text-sm font-medium text-slate-300">
                  How many days?
                </label>
                <input
                  id="days"
                  type="number"
                  min="1"
                  max="30"
                  required
                  value={numberOfDays}
                  onChange={(e) => setNumberOfDays(e.target.value)}
                  className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition text-sm"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="travelers" className="block text-sm font-medium text-slate-300">
                  Number of Travelers?
                </label>
                <input
                  id="travelers"
                  type="number"
                  min="1"
                  max="20"
                  required
                  value={numberOfTravelers}
                  onChange={(e) => setNumberOfTravelers(e.target.value)}
                  className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition text-sm"
                />
              </div>
            </div>

            {/* Budget Selector */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">Budget Tier</label>
              <div className="grid grid-cols-3 gap-3">
                {(['Low', 'Medium', 'High'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setBudgetType(tier)}
                    className={`py-3 px-4 rounded-xl border text-sm font-semibold transition cursor-pointer text-center ${
                      budgetType === tier
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/15'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {tier === 'Low' ? 'Budget' : tier === 'Medium' ? 'Mid-Range' : 'Luxury'}
                  </button>
                ))}
              </div>
            </div>

            {/* Interests Checkboxes */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-300">Interests & Vibes</label>
              <div className="grid grid-cols-2 gap-2">
                {INTEREST_OPTIONS.map((interest) => {
                  const active = selectedInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => handleInterestToggle(interest)}
                      className={`flex items-center justify-between p-3 rounded-xl border text-sm transition text-left cursor-pointer ${
                        active
                          ? 'bg-slate-800/80 border-indigo-500/50 text-indigo-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <span>{interest}</span>
                      <span
                        className={`h-4 w-4 rounded-full border flex items-center justify-center text-[10px] font-bold ${
                          active ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700'
                        }`}
                      >
                        {active && '✓'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="flex items-center justify-center gap-2 w-full py-3.5 px-4 font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-950/10 hover:shadow-indigo-600/10 transition-all mt-8 cursor-pointer"
            >
              Generate Itinerary
              <ChevronRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
