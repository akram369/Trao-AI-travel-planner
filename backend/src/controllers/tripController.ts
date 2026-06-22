import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Trip from '../models/Trip';
import { aiService } from '../services/aiService';

// Ensure data isolation helper
const findUserTrip = async (tripId: string, userId: string) => {
  const trip = await Trip.findById(tripId);
  if (!trip) return null;
  if (trip.userId.toString() !== userId) return 'UNAUTHORIZED';
  return trip;
};

// Create new trip
export const createTrip = async (req: AuthRequest, res: Response) => {
  try {
    const { origin, destination, numberOfDays, numberOfTravelers, budgetType, interests } = req.body;

    if (!destination || !numberOfDays || !budgetType) {
      return res.status(400).json({ message: 'Destination, number of days, and budget type are required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const travelersCount = Number(numberOfTravelers) || 1;
    const startOrigin = origin?.trim() || 'Delhi';

    // Call AI service in parallel to build details
    const [itineraryResult, hotelsResult, packingResult, transitResult, advisoryResult] = await Promise.all([
      aiService.generateItineraryAndBudget(destination, Number(numberOfDays), budgetType, interests || [], travelersCount),
      aiService.generateHotels(destination, budgetType),
      aiService.generatePackingList(destination, Number(numberOfDays), interests || []),
      aiService.generateTransitOptions(startOrigin, destination, travelersCount, budgetType),
      aiService.generateTravelAdvisory(destination),
    ]);

    const packingList = (packingResult || []).map((item: any) => ({
      item: item.item,
      category: item.category,
      packed: false,
    }));

    const newTrip = new Trip({
      userId: req.user.id,
      origin: startOrigin,
      destination,
      numberOfDays: Number(numberOfDays),
      numberOfTravelers: travelersCount,
      budgetType,
      interests: interests || [],
      itinerary: itineraryResult.itinerary,
      estimatedBudget: itineraryResult.estimatedBudget,
      suggestedHotels: hotelsResult,
      packingList,
      expenses: [],
      transportOptions: transitResult || [],
      advisory: advisoryResult || null,
    });

    const savedTrip = await newTrip.save();
    res.status(201).json(savedTrip);
  } catch (error) {
    console.error('Create trip error:', error);
    res.status(500).json({ message: 'Server error generating trip itinerary' });
  }
};

// Get all trips for logged in user
export const getTrips = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trips = await Trip.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(trips);
  } catch (error) {
    console.error('Get trips error:', error);
    res.status(500).json({ message: 'Server error fetching trips' });
  }
};

// Get single trip details
export const getTripById = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (trip === 'UNAUTHORIZED') {
      return res.status(403).json({ message: 'Access denied: Data isolation breach' });
    }

    res.json(trip);
  } catch (error) {
    console.error('Get trip by ID error:', error);
    res.status(500).json({ message: 'Server error fetching trip details' });
  }
};

// Delete a trip
export const deleteTrip = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (trip === 'UNAUTHORIZED') {
      return res.status(403).json({ message: 'Access denied: Cannot delete other user\'s trip' });
    }

    await Trip.findByIdAndDelete(id);
    res.json({ success: true, message: 'Trip deleted successfully' });
  } catch (error) {
    console.error('Delete trip error:', error);
    res.status(500).json({ message: 'Server error deleting trip' });
  }
};

// Remove activity
export const removeActivity = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { day, activityIndex } = req.body; // day: 1-indexed

    if (day === undefined || activityIndex === undefined) {
      return res.status(400).json({ message: 'Day and ActivityIndex are required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    const dayPlan = trip.itinerary.find((d: any) => d.day === day);
    if (!dayPlan) {
      return res.status(400).json({ message: `Day ${day} plan not found in itinerary` });
    }

    if (activityIndex < 0 || activityIndex >= dayPlan.activities.length) {
      return res.status(400).json({ message: 'Invalid activity index' });
    }

    dayPlan.activities.splice(activityIndex, 1);
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Remove activity error:', error);
    res.status(500).json({ message: 'Server error editing itinerary' });
  }
};

// Add activity
export const addActivity = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { day, time, activity, description } = req.body;

    if (day === undefined || !time || !activity || !description) {
      return res.status(400).json({ message: 'Day, time, activity title, and description are required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    const dayPlan = trip.itinerary.find((d: any) => d.day === day);
    if (!dayPlan) {
      return res.status(400).json({ message: `Day ${day} plan not found in itinerary` });
    }

    dayPlan.activities.push({ time, activity, description });
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Add activity error:', error);
    res.status(500).json({ message: 'Server error adding activity' });
  }
};

// Regenerate specific day's itinerary using AI agent
export const regenerateDay = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { day, instruction } = req.body;

    if (day === undefined || !instruction) {
      return res.status(400).json({ message: 'Day and regeneration instruction are required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    // Call AI regeneration service
    const regeneratedDayPlan = await aiService.regenerateDayItinerary(
      trip.destination,
      trip.budgetType,
      trip.interests,
      trip.itinerary,
      Number(day),
      instruction
    );

    // Update that specific day
    const dayIndex = trip.itinerary.findIndex((d: any) => d.day === Number(day));
    if (dayIndex !== -1) {
      trip.itinerary[dayIndex] = regeneratedDayPlan;
    } else {
      trip.itinerary.push(regeneratedDayPlan);
      trip.itinerary.sort((a: any, b: any) => a.day - b.day);
    }

    await trip.save();
    res.json(trip);
  } catch (error) {
    console.error('Regenerate day error:', error);
    res.status(500).json({ message: 'Server error regenerating day itinerary' });
  }
};

// Smart Packing Checklist Controllers
export const addPackingItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { item, category } = req.body;

    if (!item || !category) {
      return res.status(400).json({ message: 'Item name and category are required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    trip.packingList.push({ item, category, packed: false });
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Add packing item error:', error);
    res.status(500).json({ message: 'Server error updating checklist' });
  }
};

export const togglePackingItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { itemId } = req.body;

    if (!itemId) {
      return res.status(400).json({ message: 'ItemId is required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    const packingItem = trip.packingList.find((p: any) => p._id.toString() === itemId);
    if (!packingItem) {
      return res.status(404).json({ message: 'Packing item not found' });
    }

    packingItem.packed = !packingItem.packed;
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Toggle packing item error:', error);
    res.status(500).json({ message: 'Server error updating checklist item' });
  }
};

export const deletePackingItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const itemId = req.params.itemId as string;

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    trip.packingList = trip.packingList.filter((p: any) => p._id.toString() !== itemId);
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Delete packing item error:', error);
    res.status(500).json({ message: 'Server error deleting checklist item' });
  }
};

// Expense Tracker Controllers
export const addExpense = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { category, amount, date, description } = req.body;

    if (!category || amount === undefined || !description) {
      return res.status(400).json({ message: 'Category, amount, and description are required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    trip.expenses.push({
      category,
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      description,
    });

    await trip.save();
    res.json(trip);
  } catch (error) {
    console.error('Add expense error:', error);
    res.status(500).json({ message: 'Server error logging expense' });
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const expenseId = req.params.expenseId as string;

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    trip.expenses = trip.expenses.filter((e: any) => e._id.toString() !== expenseId);
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ message: 'Server error deleting expense' });
  }
};

export const updateNotes = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { notes } = req.body;

    if (notes === undefined) {
      return res.status(400).json({ message: 'Notes field is required' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const trip = await findUserTrip(id, req.user.id);
    if (!trip || trip === 'UNAUTHORIZED') {
      return res.status(trip === 'UNAUTHORIZED' ? 403 : 404).json({
        message: trip === 'UNAUTHORIZED' ? 'Access denied' : 'Trip not found',
      });
    }

    trip.notes = notes;
    await trip.save();

    res.json(trip);
  } catch (error) {
    console.error('Update notes error:', error);
    res.status(500).json({ message: 'Server error updating notes' });
  }
};
