import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  createTrip,
  getTrips,
  getTripById,
  deleteTrip,
  removeActivity,
  addActivity,
  regenerateDay,
  addPackingItem,
  togglePackingItem,
  deletePackingItem,
  addExpense,
  deleteExpense,
  updateNotes,
} from '../controllers/tripController';

const router = Router();

// Apply authMiddleware globally to all trip routes
router.use(authMiddleware as any);

router.post('/', createTrip as any);
router.get('/', getTrips as any);
router.get('/:id', getTripById as any);
router.delete('/:id', deleteTrip as any);

// Itinerary updates
router.put('/:id/activity/remove', removeActivity as any);
router.put('/:id/activity/add', addActivity as any);
router.put('/:id/regenerate-day', regenerateDay as any);

// Packing checklist updates
router.post('/:id/packing', addPackingItem as any);
router.put('/:id/packing/toggle', togglePackingItem as any);
router.delete('/:id/packing/:itemId', deletePackingItem as any);

// Expense tracker updates
router.post('/:id/expenses', addExpense as any);
router.delete('/:id/expenses/:expenseId', deleteExpense as any);

// Travel Notepad notes updates
router.put('/:id/notes', updateNotes as any);

export default router;
