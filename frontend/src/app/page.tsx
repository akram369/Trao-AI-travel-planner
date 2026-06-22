'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/context/ThemeContext';
import { Compass, Calendar, Wallet, CheckSquare, Sparkles, MapPin, ArrowRight, Sun, Moon } from 'lucide-react';

export default function LandingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      setIsLoggedIn(!!token);
    }
  }, []);

  return (
    <div className="flex-1 flex flex-col min-h-screen relative overflow-hidden bg-background text-foreground transition-colors duration-300">
      {/* Decorative Radial Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-violet-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Compass className="h-6 w-6 text-indigo-500 animate-spin-slow" />
          <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-slate-900 via-indigo-600 to-indigo-800 dark:from-white dark:via-indigo-200 dark:to-indigo-400 bg-clip-text text-transparent">
            Trao
          </span>
        </div>
        <nav className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-100 transition cursor-pointer"
            title="Toggle Theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-600/20"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-slate-400 hover:text-slate-100 transition">
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-600/20"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-6 py-16 md:py-24 flex flex-col items-center justify-center text-center relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-indigo-500/20 bg-indigo-950/20 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-6">
          <Sparkles className="h-3 w-3" />
          AI-Powered Travel Planner
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-100 mb-6 max-w-3xl leading-[1.15]">
          Your next adventure,{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-500 bg-clip-text text-transparent">
            planned in seconds.
          </span>
        </h1>

        <p className="text-lg text-slate-400 max-w-2xl mb-10 leading-relaxed">
          Specify your destination, budget, and interests. Our advanced AI agent generates a day-by-day itinerary, suggests premium hotels, estimates budgets, and manages checklists.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-20 justify-center w-full max-w-md">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="flex items-center justify-center gap-2 w-full px-6 py-3.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition shadow-xl shadow-indigo-600/20"
            >
              Access Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="flex items-center justify-center gap-2 w-full px-6 py-3.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition shadow-xl shadow-indigo-600/20"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="w-full px-6 py-3.5 font-semibold text-slate-300 hover:text-slate-100 bg-slate-900/50 hover:bg-slate-900 border border-slate-800 rounded-xl transition"
              >
                Log In
              </Link>
            </>
          )}
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 w-full text-left">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl border border-slate-900 bg-slate-900/30 backdrop-blur-sm hover:border-slate-800/80 transition-all group">
            <div className="h-10 w-10 rounded-lg bg-indigo-950/80 border border-indigo-900/50 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
              <Calendar className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-100 text-lg mb-2">Smart Itineraries</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Day-by-day structured activities matching your target dates, pace preference, and customized interests.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl border border-slate-900 bg-slate-900/30 backdrop-blur-sm hover:border-slate-800/80 transition-all group">
            <div className="h-10 w-10 rounded-lg bg-violet-950/80 border border-violet-900/50 flex items-center justify-center text-violet-400 mb-4 group-hover:scale-110 transition-transform">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-100 text-lg mb-2">Curated Hotels</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              AI recommendations for hotel accommodation based on ratings and your budget constraints.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl border border-slate-900 bg-slate-900/30 backdrop-blur-sm hover:border-slate-800/80 transition-all group">
            <div className="h-10 w-10 rounded-lg bg-emerald-950/80 border border-emerald-900/50 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <Wallet className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-100 text-lg mb-2">Budgeting & Expenses</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Estimate flights, hotels, food, and activities. Log and track actual expenditure with visual analytics.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-6 rounded-2xl border border-slate-900 bg-slate-900/30 backdrop-blur-sm hover:border-slate-800/80 transition-all group">
            <div className="h-10 w-10 rounded-lg bg-rose-950/80 border border-rose-900/50 flex items-center justify-center text-rose-400 mb-4 group-hover:scale-110 transition-transform">
              <CheckSquare className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-100 text-lg mb-2">Smart Packing</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Instantly compile packing lists matching local climate profiles, duration, and personal activity tags.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900/80 bg-slate-950 py-8 px-6 text-center text-sm text-slate-500">
        <p>&copy; {new Date().getFullYear()} Trao (AI Travel Planner). Crafted for the Engineering Assessment.</p>
      </footer>
    </div>
  );
}
