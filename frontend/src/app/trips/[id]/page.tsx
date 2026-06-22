'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/utils/api';
import {
  Compass,
  Calendar,
  Wallet,
  CheckSquare,
  Sparkles,
  MapPin,
  ArrowLeft,
  Loader,
  Plus,
  Trash2,
  Check,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Building,
  Star,
  RefreshCw,
  X,
  Sun,
  Moon,
  Printer,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

interface Activity {
  _id?: string;
  time: string;
  activity: string;
  description: string;
}

interface DayPlan {
  day: number;
  activities: Activity[];
}

interface EstimatedBudget {
  flights: number;
  accommodation: number;
  food: number;
  activities: number;
  total: number;
}

interface SuggestedHotel {
  _id?: string;
  name: string;
  description: string;
  priceRange: 'Budget Friendly' | 'Mid Range' | 'Luxury';
  rating: number;
}

interface PackingItem {
  _id: string;
  item: string;
  category: string;
  packed: boolean;
}

interface Expense {
  _id: string;
  category: 'Flights' | 'Accommodation' | 'Food' | 'Activities' | 'Other';
  amount: number;
  date: string;
  description: string;
}

interface TransportOption {
  _id?: string;
  mode: 'Flight' | 'Train' | 'Bus';
  provider: string;
  duration: string;
  totalFareINR: number;
  description: string;
}

interface TravelAdvisory {
  weatherProfile: string;
  culturalTips: string[];
  transitTips: string[];
  emergencyContacts: string[];
}

interface Trip {
  _id: string;
  origin?: string;
  destination: string;
  numberOfDays: number;
  numberOfTravelers: number;
  budgetType: 'Low' | 'Medium' | 'High';
  interests: string[];
  itinerary: DayPlan[];
  estimatedBudget: EstimatedBudget;
  suggestedHotels: SuggestedHotel[];
  packingList: PackingItem[];
  expenses: Expense[];
  transportOptions?: TransportOption[];
  advisory?: TravelAdvisory;
  notes: string;
}

export default function TripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const tripId = resolvedParams.id;

  const { token, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'itinerary' | 'hotels' | 'packing' | 'expenses'>('itinerary');
  const [loggingTransitId, setLoggingTransitId] = useState<string | null>(null);

  // Activity Editing Modals/Forms State
  const [activeAddDay, setActiveAddDay] = useState<number | null>(null);
  const [newActivity, setNewActivity] = useState({ time: 'Morning', activity: '', description: '' });

  // AI Day Regeneration State
  const [activeRegenDay, setActiveRegenDay] = useState<number | null>(null);
  const [regenInstruction, setRegenInstruction] = useState('');
  const [dayRegenerating, setDayRegenerating] = useState<number | null>(null);

  // Custom Packing State
  const [newPackingItem, setNewPackingItem] = useState({ item: '', category: 'Essentials' });
  const [addingPacking, setAddingPacking] = useState(false);

  // Custom Expense State
  const [newExpense, setNewExpense] = useState({
    category: 'Food' as Expense['category'],
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [addingExpense, setAddingExpense] = useState(false);

  // Currency Converter State
  const [showConverter, setShowConverter] = useState(false);
  const [foreignAmount, setForeignAmount] = useState('');
  const [foreignCurrency, setForeignCurrency] = useState('USD');
  const [convertedINR, setConvertedINR] = useState(0);

  const handleConvert = (amountStr: string, currency: string) => {
    const amt = Number(amountStr) || 0;
    const rates: Record<string, number> = {
      USD: 83.5,
      EUR: 90.2,
      GBP: 105.8,
    };
    const rate = rates[currency] || 83.5;
    setConvertedINR(Math.round(amt * rate));
  };

  // Travel Notepad State
  const [notepadText, setNotepadText] = useState('');
  const [savingNotepad, setSavingNotepad] = useState(false);

  // Expense Filter State
  const [expenseFilter, setExpenseFilter] = useState<'All' | 'Flights' | 'Accommodation' | 'Food' | 'Activities' | 'Other'>('All');

  // Simulated Weather Forecast Helper
  const getWeatherForecast = (dest: string) => {
    const hash = dest.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const baseTemp = (hash % 10) + 15; // 15 to 24°C
    const weatherTypes = ['Sunny ☀️', 'Partly Cloudy ⛅', 'Cloudy ☁️', 'Showers 🌦️', 'Rainy 🌧️'];
    const descs = ['Clear sky, warm', 'Scattered clouds, mild', 'Overcast, breezy', 'Brief light showers', 'Heavy rain showers'];
    return [
      { day: 'Today', temp: baseTemp, type: weatherTypes[hash % weatherTypes.length], desc: descs[hash % weatherTypes.length] },
      { day: 'Tomorrow', temp: baseTemp + (hash % 3) - 1, type: weatherTypes[(hash + 1) % weatherTypes.length], desc: descs[(hash + 1) % weatherTypes.length] },
      { day: 'Day After', temp: baseTemp + (hash % 5) - 2, type: weatherTypes[(hash + 2) % weatherTypes.length], desc: descs[(hash + 2) % weatherTypes.length] },
    ];
  };

  // Route Guard check
  useEffect(() => {
    if (!authLoading && !token) {
      router.push('/login');
    }
  }, [authLoading, token, router]);

  // Fetch full trip details
  useEffect(() => {
    const fetchTrip = async () => {
      if (!token || !tripId) return;
      try {
        const data = await api.get(`/trips/${tripId}`);
        setTrip(data);
        setNotepadText(data.notes || '');
      } catch (error) {
        console.error('Failed to load trip:', error);
        alert('Could not retrieve trip details or access was denied.');
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchTrip();
  }, [token, tripId, router]);

  if (loading || authLoading) {
    return (
      <div className="flex-1 flex justify-center items-center min-h-screen bg-slate-950">
        <Loader className="h-10 w-10 text-indigo-500 animate-spin" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center min-h-screen bg-slate-950 text-slate-400">
        <AlertCircle className="h-10 w-10 text-slate-500 mb-2" />
        <p>No trip found.</p>
        <Link href="/dashboard" className="mt-4 px-4 py-2 bg-indigo-600 rounded-lg text-white">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // --- ITINERARY MUTATIONS ---
  const handleRemoveActivity = async (day: number, activityIndex: number) => {
    try {
      const updatedTrip = await api.put(`/trips/${trip._id}/activity/remove`, { day, activityIndex });
      setTrip(updatedTrip);
    } catch (error) {
      console.error(error);
      alert('Failed to remove activity');
    }
  };

  const handleAddActivity = async (day: number) => {
    if (!newActivity.activity.trim() || !newActivity.description.trim()) {
      alert('Please fill out the activity title and description');
      return;
    }

    try {
      const updatedTrip = await api.put(`/trips/${trip._id}/activity/add`, {
        day,
        ...newActivity,
      });
      setTrip(updatedTrip);
      setActiveAddDay(null);
      setNewActivity({ time: 'Morning', activity: '', description: '' });
    } catch (error) {
      console.error(error);
      alert('Failed to add custom activity');
    }
  };

  const handleRegenerateDay = async (day: number) => {
    if (!regenInstruction.trim()) {
      alert('Please provide instructions for the AI');
      return;
    }

    setDayRegenerating(day);
    setActiveRegenDay(null);
    try {
      const updatedTrip = await api.put(`/trips/${trip._id}/regenerate-day`, {
        day,
        instruction: regenInstruction.trim(),
      });
      setTrip(updatedTrip);
      setRegenInstruction('');
    } catch (error) {
      console.error(error);
      alert('AI regeneration failed. Please try again.');
    } finally {
      setDayRegenerating(null);
    }
  };

  // --- PACKING MUTATIONS ---
  const handleTogglePacking = async (itemId: string) => {
    try {
      const updatedTrip = await api.put(`/trips/${trip._id}/packing/toggle`, { itemId });
      setTrip(updatedTrip);
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddPacking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPackingItem.item.trim()) return;

    setAddingPacking(true);
    try {
      const updatedTrip = await api.post(`/trips/${trip._id}/packing`, newPackingItem);
      setTrip(updatedTrip);
      setNewPackingItem({ item: '', category: 'Essentials' });
    } catch (error) {
      console.error(error);
      alert('Failed to add packing item');
    } finally {
      setAddingPacking(false);
    }
  };

  const handleDeletePacking = async (itemId: string) => {
    try {
      const updatedTrip = await api.delete(`/trips/${trip._id}/packing/${itemId}`);
      setTrip(updatedTrip);
    } catch (error) {
      console.error(error);
      alert('Failed to delete item');
    }
  };

  // --- EXPENSE MUTATIONS ---
  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.amount || !newExpense.description.trim()) {
      alert('Please enter an amount and description');
      return;
    }

    setAddingExpense(true);
    try {
      const updatedTrip = await api.post(`/trips/${trip._id}/expenses`, {
        ...newExpense,
        amount: Number(newExpense.amount),
      });
      setTrip(updatedTrip);
      setNewExpense({
        category: 'Food',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
      });
    } catch (error) {
      console.error(error);
      alert('Failed to log expense');
    } finally {
      setAddingExpense(false);
    }
  };

  const handleLogTransitExpense = async (option: TransportOption) => {
    if (loggingTransitId) return;
    setLoggingTransitId(option.mode);
    try {
      const category = option.mode === 'Flight' ? 'Flights' : 'Other';
      const updatedTrip = await api.post(`/trips/${trip._id}/expenses`, {
        category,
        amount: option.totalFareINR,
        description: `Selected Transit: ${option.provider} (${option.mode})`,
        date: new Date().toISOString().split('T')[0],
      });
      setTrip(updatedTrip);
      alert(`Logged transit fare of ₹${option.totalFareINR} to your expenses registry under "${category}"!`);
    } catch (error) {
      console.error('Failed to log transit expense:', error);
      alert('Failed to log transit expense');
    } finally {
      setLoggingTransitId(null);
    }
  };

  const handleSaveNotepad = async () => {
    setSavingNotepad(true);
    try {
      const updatedTrip = await api.put(`/trips/${trip._id}/notes`, { notes: notepadText });
      setTrip(updatedTrip);
      alert('Trip notes saved successfully!');
    } catch (error) {
      console.error('Failed to save trip notes:', error);
      alert('Failed to save trip notes');
    } finally {
      setSavingNotepad(false);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      const updatedTrip = await api.delete(`/trips/${trip._id}/expenses/${expenseId}`);
      setTrip(updatedTrip);
    } catch (error) {
      console.error(error);
      alert('Failed to delete expense');
    }
  };

  // --- EXPENSE METRICS CALCULATIONS ---
  const getExpensesByCategory = (category: string) => {
    return trip.expenses
      .filter((e) => e.category.toLowerCase() === category.toLowerCase())
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const totalActualExpense = trip.expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalEstBudget = trip.estimatedBudget.total;

  const budgetCategories = [
    { key: 'flights', label: 'Flights', est: trip.estimatedBudget.flights, act: getExpensesByCategory('Flights') },
    { key: 'accommodation', label: 'Accommodation', est: trip.estimatedBudget.accommodation, act: getExpensesByCategory('Accommodation') },
    { key: 'food', label: 'Food & Dining', est: trip.estimatedBudget.food, act: getExpensesByCategory('Food') },
    { key: 'activities', label: 'Activities', est: trip.estimatedBudget.activities, act: getExpensesByCategory('Activities') },
    { key: 'other', label: 'Other Expenses', est: 0, act: getExpensesByCategory('Other') }, // Other doesn't have an AI estimate initially
  ];

  return (
    <div className="flex-1 flex flex-col bg-background text-foreground transition-colors duration-300 min-h-screen">
      {/* Header */}
      <header className="border-b border-slate-900 bg-slate-950/50 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg border border-slate-900 bg-slate-900/30 text-slate-400 hover:text-slate-100 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
              {trip.destination}
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-900/30 text-indigo-400 font-semibold border border-indigo-500/10">
                {trip.budgetType}
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {trip.numberOfDays} Days • {trip.numberOfTravelers} {trip.numberOfTravelers === 1 ? 'Traveler' : 'Travelers'} • {trip.interests.slice(0, 3).join(', ') || 'Exploration'}
            </p>
          </div>
        </div>

        {/* Custom Tab Selectors */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="p-2 rounded-lg border border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-100 transition cursor-pointer no-print"
            title="Print / Save PDF"
          >
            <Printer className="h-4 w-4" />
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-100 transition cursor-pointer no-print"
            title="Toggle Theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <div className="flex bg-slate-900/60 border border-slate-900 p-1 rounded-xl no-print">
          <button
            onClick={() => setActiveTab('itinerary')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'itinerary' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Itinerary
          </button>
          <button
            onClick={() => setActiveTab('hotels')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'hotels' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building className="h-3.5 w-3.5" />
            Hotels
          </button>
          <button
            onClick={() => setActiveTab('packing')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'packing' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Packing
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'expenses' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            Expenses
          </button>
        </div>
      </div>
    </header>

      {/* Main Panel Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 animate-fade-in">
        {/* --- TAB 1: ITINERARY --- */}
        {activeTab === 'itinerary' && (
          <div className="space-y-10">
            {/* SVG Animated Route Map */}
            <div className="bg-slate-950 dark:bg-slate-900/10 border border-slate-200 dark:border-slate-900 rounded-2xl p-6 no-print">
              <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider mb-4 border-b border-slate-200 dark:border-slate-900 pb-2">
                Travel Route Map (SVG)
              </h3>
              <div className="w-full overflow-x-auto py-2">
                <div className="min-w-[500px] h-32 relative flex items-center justify-between px-8 bg-slate-900/20 rounded-xl border border-slate-200 dark:border-slate-900/50">
                  {/* Origin */}
                  <div className="flex flex-col items-center z-10 group cursor-help relative">
                    <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-950 border-2 border-indigo-500 flex items-center justify-center text-indigo-500 font-bold hover:scale-110 transition-transform">
                      O
                    </div>
                    <span className="text-xs font-semibold text-slate-200 mt-2">{trip.origin || 'Delhi'}</span>
                    <span className="text-[10px] text-slate-500">Departure</span>
                    {/* Tooltip */}
                    <div className="absolute top-[-40px] bg-slate-950 border border-slate-800 text-[10px] text-slate-300 px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap">
                      Starting Origin Point
                    </div>
                  </div>

                  {/* Flight/Transit Path (Animated Connection) */}
                  <div className="flex-1 h-0.5 relative mx-4 bg-slate-800">
                    <div className="absolute inset-0 bg-indigo-500 animate-pulse transition-all" style={{ width: '100%' }} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-indigo-400 text-xs animate-bounce" style={{ animationDuration: '3s' }}>
                      ✈
                    </div>
                  </div>

                  {/* Destination */}
                  <div className="flex flex-col items-center z-10 group cursor-help relative">
                    <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-950 border-2 border-emerald-500 flex items-center justify-center text-emerald-500 font-bold hover:scale-110 transition-transform">
                      D
                    </div>
                    <span className="text-xs font-semibold text-slate-200 mt-2">{trip.destination}</span>
                    <span className="text-[10px] text-slate-500">{trip.numberOfDays} Days Trip</span>
                    {/* Tooltip */}
                    <div className="absolute top-[-40px] bg-slate-950 border border-slate-800 text-[10px] text-slate-300 px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap">
                      Target Destination
                    </div>
                  </div>

                  {/* Hotel Connection */}
                  <div className="flex-1 h-0.5 relative mx-4 bg-slate-800">
                    <div className="absolute inset-0 bg-emerald-500" style={{ width: '100%' }} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-emerald-400 text-[10px] leading-none">
                      🏨
                    </div>
                  </div>

                  {/* Suggested Hotel Stay */}
                  <div className="flex flex-col items-center z-10 group cursor-help relative">
                    <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-950 border-2 border-amber-500 flex items-center justify-center text-amber-500 font-bold hover:scale-110 transition-transform">
                      H
                    </div>
                    <span className="text-xs font-semibold text-slate-200 mt-2 truncate max-w-[80px]">
                      {trip.suggestedHotels?.[0]?.name.split(' ')[0] || 'Hotel'}
                    </span>
                    <span className="text-[10px] text-slate-500">Base Camp</span>
                    {/* Tooltip */}
                    <div className="absolute top-[-40px] right-2 bg-slate-950 border border-slate-800 text-[10px] text-slate-300 px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap">
                      {trip.suggestedHotels?.[0]?.name || 'Suggested Hotel'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated 3-Day Weather Forecast */}
            <div className="bg-slate-950 dark:bg-slate-900/10 border border-slate-200 dark:border-slate-900 rounded-2xl p-6 no-print">
              <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider mb-4 border-b border-slate-200 dark:border-slate-900 pb-2">
                Simulated 3-Day Weather Forecast
              </h3>
              <div className="grid grid-cols-3 gap-4">
                {getWeatherForecast(trip.destination).map((forecast, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-900/30 border border-slate-200 dark:border-slate-900/50 text-center flex flex-col items-center justify-center">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">{forecast.day}</span>
                    <span className="text-3xl my-2 leading-none">{forecast.type.split(' ')[1] || forecast.type.slice(-2)}</span>
                    <span className="text-sm font-bold text-slate-100">{forecast.temp}°C</span>
                    <span className="text-[10px] text-slate-500 mt-1 capitalize leading-tight">{forecast.type.split(' ')[0]} • {forecast.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Travel Advisory and Tips widget */}
            {trip.advisory && (
              <div className="bg-slate-950 dark:bg-slate-900/10 border border-slate-200 dark:border-slate-900 rounded-2xl p-6 no-print">
                <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider mb-4 border-b border-slate-200 dark:border-slate-900 pb-2">
                  AI Travel Advisory & Smart Tips
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Weather & Emergencies */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-900/30 border border-slate-200 dark:border-slate-900">
                      <h4 className="font-semibold text-amber-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Sun className="h-3.5 w-3.5" />
                        Climate Profile
                      </h4>
                      <p className="text-slate-300 text-sm leading-relaxed">{trip.advisory.weatherProfile}</p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/30 border border-slate-200 dark:border-slate-900">
                      <h4 className="font-semibold text-rose-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Local Emergency Contacts
                      </h4>
                      <ul className="space-y-1.5">
                        {trip.advisory.emergencyContacts.map((contact, idx) => (
                          <li key={idx} className="text-slate-300 text-sm flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0" />
                            {contact}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Cultural & Transit Tips */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-900/30 border border-slate-200 dark:border-slate-900">
                      <h4 className="font-semibold text-indigo-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Compass className="h-3.5 w-3.5" />
                        Cultural Etiquette & Tips
                      </h4>
                      <ul className="space-y-1.5">
                        {trip.advisory.culturalTips.map((tip, idx) => (
                          <li key={idx} className="text-slate-300 text-sm flex items-start gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/30 border border-slate-200 dark:border-slate-900">
                      <h4 className="font-semibold text-emerald-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5" />
                        Transit & Logistics Tips
                      </h4>
                      <ul className="space-y-1.5">
                        {trip.advisory.transitTips.map((tip, idx) => (
                          <li key={idx} className="text-slate-300 text-sm flex items-start gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Travel Journal / Notepad Card */}
            <div className="bg-slate-950 dark:bg-slate-900/10 border border-slate-200 dark:border-slate-900 rounded-2xl p-6 no-print">
              <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider mb-2 border-b border-slate-200 dark:border-slate-900 pb-2 flex items-center gap-2">
                📓 Travel Journal & Notepad
              </h3>
              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Log reservations, flight details, packing notes, and coordinates here. All data saves securely to Mongoose.
              </p>
              <textarea
                rows={4}
                value={notepadText}
                onChange={(e) => setNotepadText(e.target.value)}
                placeholder="Type your notes here... (e.g. Flight 6E-205 PNR: XYZ123, Check-in at 2 PM)"
                className="w-full p-4 text-sm bg-slate-900 border border-slate-200 dark:border-slate-900 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition leading-relaxed"
              />
              <div className="flex justify-end mt-3">
                <button
                  onClick={handleSaveNotepad}
                  disabled={savingNotepad}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-650 rounded-xl transition cursor-pointer"
                >
                  {savingNotepad ? 'Saving Notes...' : 'Save Notepad'}
                </button>
              </div>
            </div>

            {trip.itinerary.map((dayPlan) => (
              <div key={dayPlan.day} className="relative border-l-2 border-slate-900 pl-6 sm:pl-8 space-y-4 print-card">
                {/* Day Marker */}
                <div className="absolute -left-[11px] top-0 h-5 w-5 rounded-full bg-indigo-600 border-4 border-slate-950 flex items-center justify-center shadow-lg shadow-indigo-600/30" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                  <h2 className="text-xl font-bold text-slate-100">Day {dayPlan.day}</h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveRegenDay(dayPlan.day)}
                      disabled={dayRegenerating === dayPlan.day}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/30 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer text-slate-400"
                    >
                      <RefreshCw className={`h-3 w-3 ${dayRegenerating === dayPlan.day ? 'animate-spin' : ''}`} />
                      Regenerate Day (AI)
                    </button>
                    <button
                      onClick={() => setActiveAddDay(dayPlan.day)}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/30 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer text-slate-400"
                    >
                      <Plus className="h-3 w-3" />
                      Add Activity
                    </button>
                  </div>
                </div>

                {/* Inline Forms for Add Activity */}
                {activeAddDay === dayPlan.day && (
                  <div className="p-5 border border-slate-800 bg-slate-900/50 rounded-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-100">Add Custom Activity</h4>
                      <button onClick={() => setActiveAddDay(null)} className="text-slate-500 hover:text-slate-300">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Time of Day</label>
                        <select
                          value={newActivity.time}
                          onChange={(e) => setNewActivity({ ...newActivity, time: e.target.value })}
                          className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                        >
                          <option>Morning</option>
                          <option>Afternoon</option>
                          <option>Evening</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Activity Title</label>
                        <input
                          type="text"
                          placeholder="e.g. Visit Louvre Museum"
                          value={newActivity.activity}
                          onChange={(e) => setNewActivity({ ...newActivity, activity: e.target.value })}
                          className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Description</label>
                      <textarea
                        rows={2}
                        placeholder="Provide details about coordinates, tickets, lunch spots..."
                        value={newActivity.description}
                        onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => setActiveAddDay(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-850 hover:bg-slate-900 text-slate-400"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleAddActivity(dayPlan.day)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                      >
                        Save Activity
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Forms for AI Regeneration */}
                {activeRegenDay === dayPlan.day && (
                  <div className="p-5 border border-indigo-900/30 bg-indigo-950/10 rounded-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-indigo-400 animate-bounce" />
                        Regenerate Day {dayPlan.day} with AI
                      </h4>
                      <button onClick={() => setActiveRegenDay(null)} className="text-slate-500 hover:text-slate-300">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-slate-400">
                        Provide custom instructions for this day:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 'Make it more outdoor-focused with hiking options' or 'Add vegetarian food spots'"
                        value={regenInstruction}
                        onChange={(e) => setRegenInstruction(e.target.value)}
                        className="w-full px-4 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => setActiveRegenDay(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-850 hover:bg-slate-900 text-slate-400"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleRegenerateDay(dayPlan.day)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-650 hover:bg-indigo-550 text-white font-semibold"
                      >
                        Ask AI Agent
                      </button>
                    </div>
                  </div>
                )}

                {/* Activities Cards */}
                {dayRegenerating === dayPlan.day ? (
                  <div className="flex flex-col items-center justify-center p-12 border border-slate-900 bg-slate-900/10 rounded-2xl gap-3">
                    <Loader className="h-8 w-8 text-indigo-500 animate-spin" />
                    <p className="text-sm text-indigo-400 font-semibold">AI is updating your Day {dayPlan.day} itinerary...</p>
                  </div>
                ) : dayPlan.activities.length === 0 ? (
                  <div className="p-8 border border-dashed border-slate-900 rounded-2xl text-center text-slate-500 text-sm">
                    No activities planned. Click 'Add Activity' to customize this day.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {dayPlan.activities.map((act, idx) => (
                      <div
                        key={act._id || idx}
                        className="group flex gap-4 p-5 rounded-2xl border border-slate-900 bg-slate-900/20 hover:border-slate-800/80 transition relative"
                      >
                        {/* Time tag */}
                        <div className="shrink-0">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                              act.time === 'Morning'
                                ? 'bg-sky-500/10 text-sky-400 border border-sky-500/10'
                                : act.time === 'Afternoon'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10'
                                : 'bg-violet-500/10 text-violet-400 border border-violet-500/10'
                            }`}
                          >
                            {act.time}
                          </span>
                        </div>

                        {/* Text */}
                        <div className="flex-1 space-y-1">
                          <h3 className="font-bold text-slate-100 text-base">{act.activity}</h3>
                          <p className="text-slate-400 text-sm leading-relaxed">{act.description}</p>
                        </div>

                        {/* Action buttons */}
                        <button
                          onClick={() => handleRemoveActivity(dayPlan.day, idx)}
                          className="absolute right-4 top-4 p-2 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition duration-200 cursor-pointer"
                          title="Delete activity"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* --- TAB 2: HOTELS --- */}
        {activeTab === 'hotels' && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-100">Suggested Hotel Choices</h2>
              <p className="text-sm text-slate-400">
                Recommended accommodation for a {trip.budgetType.toLowerCase()} budget.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {trip.suggestedHotels.map((hotel, idx) => (
                <div
                  key={hotel._id || idx}
                  className="p-6 rounded-2xl border border-slate-900 bg-slate-900/30 hover:border-slate-800 transition flex flex-col justify-between"
                >
                  <div>
                    {/* Hotel rating */}
                    <div className="flex items-center gap-1 mb-3">
                      <div className="flex text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-current" />
                      </div>
                      <span className="text-xs font-semibold text-slate-400">{hotel.rating} / 5</span>
                    </div>

                    <h3 className="font-bold text-slate-100 text-lg mb-2">{hotel.name}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed mb-4">{hotel.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-900/80 flex items-center justify-between text-xs">
                    <span className="text-slate-500 uppercase font-semibold">Tier</span>
                    <span className="px-2 py-1 rounded bg-slate-900 border border-slate-800 font-semibold text-indigo-400">
                      {hotel.priceRange}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- TAB 3: PACKING LIST --- */}
        {activeTab === 'packing' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Form side */}
            <div className="md:col-span-1 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-100">Packing Assistant</h2>
                <p className="text-sm text-slate-400">
                  Manage your packing checklist. Check items off or add new ones.
                </p>
              </div>

              {/* Dynamic Packing Progress Bar */}
              {trip.packingList && trip.packingList.length > 0 && (
                <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-3 no-print">
                  <div className="flex justify-between text-xs font-semibold text-slate-300">
                    <span>Packing Progress</span>
                    <span>
                      {trip.packingList.filter((p) => p.packed).length} of {trip.packingList.length} packed ({Math.round(
                        (trip.packingList.filter((p) => p.packed).length / trip.packingList.length) * 100
                      )}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-900/50">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round(
                          (trip.packingList.filter((p) => p.packed).length / trip.packingList.length) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <form onSubmit={handleAddPacking} className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-100">Add Checklist Item</h3>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-400">Item Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Swimwear, Adapter"
                    value={newPackingItem.item}
                    onChange={(e) => setNewPackingItem({ ...newPackingItem, item: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-400">Category</label>
                  <select
                    value={newPackingItem.category}
                    onChange={(e) => setNewPackingItem({ ...newPackingItem, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option>Essentials</option>
                    <option>Clothing</option>
                    <option>Toiletries</option>
                    <option>Electronics</option>
                    <option>Gear</option>
                    <option>Other</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={addingPacking}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-650 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
                >
                  {addingPacking ? 'Saving...' : 'Add Item'}
                </button>
              </form>
            </div>

            {/* List side */}
            <div className="md:col-span-2 space-y-6">
              {['Essentials', 'Clothing', 'Toiletries', 'Electronics', 'Gear', 'Other'].map((category) => {
                const categoryItems = trip.packingList.filter((p) => p.category === category);
                if (categoryItems.length === 0) return null;

                return (
                  <div key={category} className="bg-slate-900/10 border border-slate-900 rounded-2xl p-6">
                    <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider mb-4 border-b border-slate-900 pb-2">
                      {category}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {categoryItems.map((p) => (
                        <div
                          key={p._id}
                          className="flex items-center justify-between p-3 border border-slate-900 bg-slate-950/20 rounded-xl hover:border-slate-850 group transition"
                        >
                          <button
                            onClick={() => handleTogglePacking(p._id)}
                            className="flex items-center gap-3 text-left focus:outline-none cursor-pointer flex-1"
                          >
                            <span
                              className={`h-5 w-5 rounded-md border flex items-center justify-center transition shrink-0 ${
                                p.packed
                                  ? 'bg-emerald-600 border-emerald-500 text-white'
                                  : 'border-slate-700 bg-slate-950 hover:border-slate-600'
                              }`}
                            >
                              {p.packed && <Check className="h-3 w-3" />}
                            </span>
                            <span
                              className={`text-sm transition-all truncate max-w-[150px] sm:max-w-[200px] ${
                                p.packed ? 'text-slate-500 line-through' : 'text-slate-300'
                              }`}
                            >
                              {p.item}
                            </span>
                          </button>
                          <button
                            onClick={() => handleDeletePacking(p._id)}
                            className="p-1 text-slate-600 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition duration-150 cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* --- TAB 4: EXPENSES --- */}
        {activeTab === 'expenses' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Visual Charts and progress meters */}
              <div className="md:col-span-2 space-y-6">
                {/* Overall budget gauge card */}
                <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
                  {/* SVG Radial Gauge */}
                  <div className="shrink-0 relative h-32 w-32 flex items-center justify-center">
                    <svg className="h-full w-full transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="54"
                        className="stroke-slate-900 fill-none"
                        strokeWidth="8"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="54"
                        className="fill-none transition-all duration-700"
                        stroke={totalActualExpense > totalEstBudget ? '#f43f5e' : '#6366f1'}
                        strokeWidth="8"
                        strokeDasharray={2 * Math.PI * 54}
                        strokeDashoffset={
                          2 * Math.PI * 54 * (1 - Math.min(totalActualExpense / (totalEstBudget || 1), 1))
                        }
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-xs text-slate-500 uppercase font-semibold">Spent</span>
                      <span className="text-lg font-extrabold text-slate-100">
                        {Math.round((totalActualExpense / (totalEstBudget || 1)) * 100)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2">
                    <h3 className="font-bold text-slate-100 text-lg">Overall Spending Performance</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      Compare your actual expenses logged against the AI estimated budget. Keep your travel spending in check!
                    </p>
                    <div className="flex gap-4 pt-2 text-sm">
                      <div>
                        <p className="text-slate-500 text-xs uppercase font-semibold">AI Estimate</p>
                        <p className="text-slate-100 font-bold text-base">₹{totalEstBudget}</p>
                      </div>
                      <div className="border-l border-slate-900 pl-4">
                        <p className="text-slate-500 text-xs uppercase font-semibold">Actual Logged</p>
                        <p className={`font-bold text-base ${totalActualExpense > totalEstBudget ? 'text-rose-400' : 'text-emerald-400'}`}>
                          ₹{totalActualExpense}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress meters for each category */}
                <div className="bg-slate-900/10 border border-slate-900 rounded-2xl p-6 space-y-5">
                  <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider border-b border-slate-900 pb-2">
                    Expenditure Breakdown
                  </h3>
                  <div className="space-y-4">
                    {budgetCategories.map((cat) => {
                      const ratio = cat.est > 0 ? cat.act / cat.est : 0;
                      const percent = cat.est > 0 ? Math.min(Math.round(ratio * 100), 100) : 0;

                      return (
                        <div key={cat.key} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-300">{cat.label}</span>
                            <span className="text-slate-400">
                              {cat.est > 0 ? (
                                <>
                                  <span className={cat.act > cat.est ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                                    ₹{cat.act}
                                  </span>{' '}
                                  / ₹{cat.est}
                                </>
                              ) : (
                                `₹${cat.act} logged`
                              )}
                            </span>
                          </div>

                          {/* Custom horizontal progress meter */}
                          <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-900/50">
                            {cat.est > 0 ? (
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  ratio > 1.0 ? 'bg-rose-500' : ratio > 0.85 ? 'bg-amber-500' : 'bg-indigo-500'
                                }`}
                                style={{ width: `${percent}%` }}
                              />
                            ) : (
                              <div className="h-full rounded-full bg-slate-650" style={{ width: cat.act > 0 ? '100%' : '0' }} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Log List */}
                <div className="bg-slate-900/10 border border-slate-900 rounded-2xl p-6">
                  <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider mb-4 border-b border-slate-900 pb-2">
                    Expense Registry
                  </h3>
                  {trip.expenses.length === 0 ? (
                    <p className="text-slate-500 text-sm py-4 text-center">No transactions registered. Log your first expense on the right.</p>
                  ) : (
                    <div className="divide-y divide-slate-900 max-h-60 overflow-y-auto pr-1">
                      {trip.expenses.map((expense) => (
                        <div key={expense._id} className="py-3 flex items-center justify-between group">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                                {expense.category}
                              </span>
                              <span className="text-sm font-bold text-slate-200">{expense.description}</span>
                            </div>
                            <span className="text-slate-500 text-xs mt-1 block">
                              {new Date(expense.date).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-slate-100 text-sm">₹{expense.amount}</span>
                            <button
                              onClick={() => handleDeleteExpense(expense._id)}
                              className="p-1 text-slate-650 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                              title="Delete transaction"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Input Form side */}
              <div className="md:col-span-1 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-100">Expense Tracker</h2>
                  <p className="text-sm text-slate-400">
                    Log your flights, hotels, meals, or other expenses.
                  </p>
                </div>

                <form onSubmit={handleAddExpenseSubmit} className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-indigo-400" />
                    Log Travel Expense
                  </h3>

                  {/* Collapsible Currency Converter Widget */}
                  <div className="p-3 border border-slate-800 bg-slate-950/50 rounded-xl space-y-2.5 no-print">
                    <div className="flex items-center justify-between cursor-pointer" onClick={() => setShowConverter(!showConverter)}>
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                        💵 Foreign Currency Converter
                      </span>
                      <span className="text-[10px] text-indigo-400">{showConverter ? 'Hide' : 'Show'}</span>
                    </div>
                    
                    {showConverter && (
                      <div className="space-y-2 pt-2 border-t border-slate-900">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] text-slate-500 font-medium mb-1">Foreign Amount</label>
                            <input
                              type="number"
                              min="0"
                              placeholder="100"
                              value={foreignAmount}
                              onChange={(e) => {
                                setForeignAmount(e.target.value);
                                handleConvert(e.target.value, foreignCurrency);
                              }}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-500 font-medium mb-1">Currency</label>
                            <select
                              value={foreignCurrency}
                              onChange={(e) => {
                                setForeignCurrency(e.target.value);
                                handleConvert(foreignAmount, e.target.value);
                              }}
                              className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-slate-200 focus:outline-none"
                            >
                              <option value="USD">USD ($)</option>
                              <option value="EUR">EUR (€)</option>
                              <option value="GBP">GBP (£)</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-slate-400">Equivalent INR:</span>
                          <span className="font-bold text-slate-100">₹{convertedINR}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setNewExpense({ ...newExpense, amount: String(convertedINR) });
                            setShowConverter(false);
                          }}
                          className="w-full py-1 text-[10px] font-semibold text-white bg-slate-850 hover:bg-slate-800 rounded transition cursor-pointer"
                        >
                          Apply to Amount Input
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Amount */}
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-400">Amount (INR)</label>
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder="e.g. 150"
                      value={newExpense.amount}
                      onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-400">Description</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Flight to Narita Airport"
                      value={newExpense.description}
                      onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Category Selection */}
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-400">Category</label>
                    <select
                      value={newExpense.category}
                      onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value as any })}
                      className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      <option>Flights</option>
                      <option>Accommodation</option>
                      <option>Food</option>
                      <option>Activities</option>
                      <option>Other</option>
                    </select>
                  </div>

                  {/* Date */}
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-400">Transaction Date</label>
                    <input
                      type="date"
                      required
                      value={newExpense.date}
                      onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={addingExpense}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-650 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
                  >
                    {addingExpense ? 'Recording...' : 'Register Expense'}
                  </button>
                </form>
              </div>
            </div>

            {/* Transit Options Panel */}
            {trip.transportOptions && trip.transportOptions.length > 0 && (
              <div className="bg-slate-950 dark:bg-slate-900/10 border border-slate-200 dark:border-slate-900 rounded-2xl p-6">
                <div className="mb-6">
                  <h3 className="font-bold text-slate-100 text-lg">Recommended Travel Transit Options</h3>
                  <p className="text-sm text-slate-400 mt-1">
                    AI estimated transport fares from <span className="font-semibold text-slate-200">{trip.origin || 'Delhi'}</span> to <span className="font-semibold text-slate-200">{trip.destination}</span> for <span className="font-semibold text-indigo-400">{trip.numberOfTravelers} {trip.numberOfTravelers === 1 ? 'traveler' : 'travelers'}</span> matching a <span className="font-semibold text-indigo-400">{trip.budgetType}</span> budget.
                  </p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {trip.transportOptions.map((option, idx) => {
                    const isLogging = loggingTransitId === option.mode;
                    return (
                      <div
                        key={option._id || idx}
                        className="bg-slate-900/20 border border-slate-200 dark:border-slate-900 rounded-2xl p-5 hover:border-indigo-500/30 transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                              option.mode === 'Flight'
                                ? 'bg-sky-500/10 text-sky-400 border border-sky-500/10'
                                : option.mode === 'Train'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                            }`}>
                              {option.mode}
                            </span>
                            <span className="text-xs text-slate-500">{option.duration}</span>
                          </div>
                          
                          <h4 className="font-bold text-slate-100 text-base mb-1">{option.provider}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed mb-4">{option.description}</p>
                        </div>
                        
                        <div className="pt-4 border-t border-slate-200 dark:border-slate-900/80 flex items-center justify-between gap-4">
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Fare</span>
                            <span className="font-extrabold text-slate-100 text-lg">₹{option.totalFareINR}</span>
                          </div>
                          <button
                            onClick={() => handleLogTransitExpense(option)}
                            disabled={loggingTransitId !== null}
                            className="px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-650 rounded-xl transition cursor-pointer"
                          >
                            {isLogging ? 'Logging...' : 'Log to Expenses'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
