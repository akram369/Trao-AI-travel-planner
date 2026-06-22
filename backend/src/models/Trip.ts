import mongoose, { Schema, Document } from 'mongoose';

export interface IActivity {
  time: string;
  activity: string;
  description: string;
}

export interface IDayPlan {
  day: number;
  activities: IActivity[];
}

export interface IEstimatedBudget {
  flights: number;
  accommodation: number;
  food: number;
  activities: number;
  total: number;
}

export interface ISuggestedHotel {
  name: string;
  description: string;
  priceRange: 'Budget Friendly' | 'Mid Range' | 'Luxury';
  rating: number;
}

export interface IPackingItem {
  _id?: mongoose.Types.ObjectId;
  item: string;
  category: string;
  packed: boolean;
}

export interface IExpense {
  _id?: mongoose.Types.ObjectId;
  category: 'Flights' | 'Accommodation' | 'Food' | 'Activities' | 'Other';
  amount: number;
  date: Date;
  description: string;
}

export interface ITransportOption {
  _id?: mongoose.Types.ObjectId;
  mode: 'Flight' | 'Train' | 'Bus';
  provider: string;
  duration: string;
  totalFareINR: number;
  description: string;
}

export interface ITravelAdvisory {
  weatherProfile: string;
  culturalTips: string[];
  transitTips: string[];
  emergencyContacts: string[];
}

export interface ITrip extends Document {
  userId: mongoose.Types.ObjectId;
  origin: string;
  destination: string;
  numberOfDays: number;
  numberOfTravelers: number;
  budgetType: 'Low' | 'Medium' | 'High';
  interests: string[];
  itinerary: IDayPlan[];
  estimatedBudget: IEstimatedBudget;
  suggestedHotels: ISuggestedHotel[];
  packingList: IPackingItem[];
  expenses: IExpense[];
  transportOptions: ITransportOption[];
  advisory?: ITravelAdvisory;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const ActivitySchema = new Schema({
  time: { type: String, required: true },
  activity: { type: String, required: true },
  description: { type: String, required: true },
});

const DayPlanSchema = new Schema({
  day: { type: Number, required: true },
  activities: [ActivitySchema],
});

const EstimatedBudgetSchema = new Schema({
  flights: { type: Number, default: 0 },
  accommodation: { type: Number, default: 0 },
  food: { type: Number, default: 0 },
  activities: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
});

const SuggestedHotelSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  priceRange: { type: String, enum: ['Budget Friendly', 'Mid Range', 'Luxury'], required: true },
  rating: { type: Number, default: 4 },
});

const PackingItemSchema = new Schema({
  item: { type: String, required: true },
  category: { type: String, required: true },
  packed: { type: Boolean, default: false },
});

const ExpenseSchema = new Schema({
  category: { type: String, enum: ['Flights', 'Accommodation', 'Food', 'Activities', 'Other'], required: true },
  amount: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  description: { type: String, required: true },
});

const TransportOptionSchema = new Schema({
  mode: { type: String, enum: ['Flight', 'Train', 'Bus'], required: true },
  provider: { type: String, required: true },
  duration: { type: String, required: true },
  totalFareINR: { type: Number, required: true },
  description: { type: String, required: true },
});

const TripSchema = new Schema<ITrip>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    origin: { type: String, default: 'Delhi' },
    destination: { type: String, required: true },
    numberOfDays: { type: Number, required: true },
    numberOfTravelers: { type: Number, default: 1 },
    budgetType: { type: String, enum: ['Low', 'Medium', 'High'], required: true },
    interests: [{ type: String }],
    itinerary: [DayPlanSchema],
    estimatedBudget: { type: EstimatedBudgetSchema, required: true },
    suggestedHotels: [SuggestedHotelSchema],
    packingList: [PackingItemSchema],
    expenses: [ExpenseSchema],
    transportOptions: [TransportOptionSchema],
    advisory: {
      weatherProfile: { type: String, default: '' },
      culturalTips: [{ type: String }],
      transitTips: [{ type: String }],
      emergencyContacts: [{ type: String }],
    },
    notes: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Trip || mongoose.model<ITrip>('Trip', TripSchema);
