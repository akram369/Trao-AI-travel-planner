'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/utils/api';
import { Compass, Plus, Calendar, Landmark, Trash2, ArrowRight, Loader, LogOut, Plane, Sun, Moon } from 'lucide-react';

interface TripSummary {
  _id: string;
  destination: string;
  numberOfDays: number;
  budgetType: 'Low' | 'Medium' | 'High';
  interests: string[];
  createdAt: string;
}

export default function DashboardPage() {
  const { user, loading, logout, token } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [fetchingTrips, setFetchingTrips] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Authenticate user check
  useEffect(() => {
    if (!loading && !token) {
      router.push('/login');
    }
  }, [loading, token, router]);

  // Fetch user's trips from backend API
  useEffect(() => {
    const loadTrips = async () => {
      if (!token) return;
      try {
        const data = await api.get('/trips');
        setTrips(data);
      } catch (error) {
        console.error('Error fetching trips:', error);
      } finally {
        setFetchingTrips(false);
      }
    };
    loadTrips();
  }, [token]);

  const handleDeleteTrip = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card click
    e.preventDefault();

    if (!confirm('Are you sure you want to delete this trip itinerary? This action cannot be undone.')) {
      return;
    }

    setDeletingId(id);
    try {
      await api.delete(`/trips/${id}`);
      setTrips((prev) => prev.filter((t) => t._id !== id));
    } catch (error) {
      console.error('Failed to delete trip:', error);
      alert('Failed to delete trip. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading || (!user && token)) {
    return (
      <div className="flex-1 flex justify-center items-center min-h-screen bg-slate-950">
        <Loader className="h-10 w-10 text-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background text-foreground transition-colors duration-300 min-h-screen">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-900 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 group">
          <Compass className="h-6 w-6 text-indigo-500 group-hover:rotate-12 transition-transform duration-300" />
          <span className="font-bold text-xl bg-gradient-to-r from-slate-900 to-indigo-600 dark:from-white dark:to-indigo-300 bg-clip-text text-transparent">
            Trao
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-medium text-slate-100">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/30 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition cursor-pointer mr-1"
            title="Toggle Theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            onClick={logout}
            className="p-2 rounded-lg border border-slate-205 dark:border-slate-900 bg-slate-100 dark:bg-slate-900/30 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition cursor-pointer"
            title="Log Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 animate-fade-in">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-slate-100 tracking-tight">
              Welcome back, {user?.name.split(' ')[0]}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
              Explore your planned trips or start a new travel journey.
            </p>
          </div>
          <Link
            href="/trips/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition shadow-lg shadow-indigo-600/20 cursor-pointer text-sm"
          >
            <Plus className="h-4 w-4" />
            Plan New Trip
          </Link>
        </div>

        {/* Trips Grid */}
        {fetchingTrips ? (
          <div className="flex justify-center items-center py-20">
            <Loader className="h-8 w-8 text-indigo-500 animate-spin" />
          </div>
        ) : trips.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-900 rounded-2xl py-20 px-6 bg-slate-100/50 dark:bg-slate-900/10">
            <div className="h-14 w-14 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 mb-4">
              <Plane className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-slate-100 text-lg mb-2">No itineraries planned yet</h3>
            <p className="text-slate-650 dark:text-slate-400 text-sm max-w-sm mb-6">
              Create your first AI-generated itinerary! Customize interests, budget tiers, and track expenditures seamlessly.
            </p>
            <Link
              href="/trips/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition cursor-pointer"
            >
              Start Planning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          /* Trips Cards */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip) => (
              <Link
                key={trip._id}
                href={`/trips/${trip._id}`}
                className="group relative flex flex-col justify-between p-6 rounded-2xl border border-slate-200 dark:border-slate-900 bg-white dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-800/80 hover:shadow-md hover:-translate-y-1 transition-all duration-300"
              >
                {/* Delete Button */}
                <button
                  onClick={(e) => handleDeleteTrip(trip._id, e)}
                  disabled={deletingId === trip._id}
                  className="absolute top-4 right-4 p-2 rounded-lg bg-slate-100 dark:bg-slate-900/80 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all z-20 cursor-pointer border border-slate-200 dark:border-slate-800/50"
                  title="Delete trip"
                >
                  {deletingId === trip._id ? (
                    <Loader className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>

                {/* Card Body */}
                <div>
                  <div className="inline-flex items-center gap-1 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-3">
                    <Compass className="h-3.5 w-3.5 animate-pulse" />
                    {trip.budgetType} Budget
                  </div>

                  <h3 className="font-bold text-slate-100 text-xl group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mb-2 truncate">
                    {trip.destination}
                  </h3>

                  {/* Trip Details */}
                  <div className="flex flex-col gap-2 mt-4 text-sm text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                      <span>{trip.numberOfDays} Days duration</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Landmark className="h-4 w-4 text-slate-500" />
                      <span className="truncate max-w-[200px]">
                        {trip.interests.length > 0 ? trip.interests.join(', ') : 'General sightseeing'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-900/80 flex items-center justify-between text-sm">
                  <span className="text-slate-500">
                    Planned on {new Date(trip.createdAt).toLocaleDateString()}
                  </span>
                  <span className="text-indigo-400 font-semibold inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    View Plan
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
