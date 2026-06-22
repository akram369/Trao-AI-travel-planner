import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the Gemini API client safely
const getGenAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY' || apiKey === 'your_gemini_api_key_here' || apiKey === '') {
    console.warn('WARNING: GEMINI_API_KEY is not configured or uses placeholder value. Using mock fallback generator.');
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
};

// Fallback Generators
const getMockItineraryAndBudget = (destination: string, days: number, budgetType: string, interests: string[], numberOfTravelers: number = 1) => {
  const activitiesPool = {
    Morning: [
      `Visit local historical sites in ${destination}`,
      `Scenic walking tour of ${destination} downtown`,
      `Explore traditional morning markets`,
      `Sunrise view and photography walk`,
    ],
    Afternoon: [
      `Enjoy local cuisines at popular cafes`,
      `Visit cultural museums and art galleries`,
      `Shopping spree for unique souvenirs`,
      `Guided nature hike and adventure tour`,
    ],
    Evening: [
      `Stroll through local night markets and sample street food`,
      `Sunset cruise or rooftop lounge experience`,
      `Attend a traditional cultural performance`,
      `Dinner at a highly-rated local restaurant`,
    ],
  };

  const itinerary = [];
  for (let i = 1; i <= days; i++) {
    const dayActivities = [];
    const times: ('Morning' | 'Afternoon' | 'Evening')[] = ['Morning', 'Afternoon', 'Evening'];
    for (const time of times) {
      const idx = (i + time.length) % activitiesPool[time].length;
      dayActivities.push({
        time,
        activity: activitiesPool[time][idx],
        description: `Experience the best of ${destination} during the ${time.toLowerCase()}. Perfect for interests like ${interests.slice(0, 2).join(', ') || 'Exploration'}.`,
      });
    }
    itinerary.push({
      day: i,
      activities: dayActivities,
    });
  }

  // Budget calculations in INR (Indian Rupees) scaled by number of travelers
  const multiplier = budgetType === 'High' ? 2.5 : budgetType === 'Medium' ? 1.5 : 1.0;
  const flights = Math.round(15000 * multiplier * numberOfTravelers);
  const roomsCount = Math.ceil(numberOfTravelers / 2); // 1 room shared per 2 travelers
  const accommodation = Math.round(3500 * days * multiplier * roomsCount);
  const food = Math.round(1200 * days * multiplier * numberOfTravelers);
  const activities = Math.round(1000 * days * multiplier * numberOfTravelers);

  return {
    itinerary,
    estimatedBudget: {
      flights,
      accommodation,
      food,
      activities,
      total: flights + accommodation + food + activities,
    },
  };
};

const getMockHotels = (destination: string, budgetType: string) => {
  const budgetPrefix = budgetType === 'Low' ? 'Budget Friendly' : budgetType === 'High' ? 'Luxury' : 'Mid Range';
  return [
    {
      name: `${destination} Grand Stay`,
      description: `Centrally located hotel offering excellent service, modern amenities, and easy transit access in ${destination}.`,
      priceRange: budgetPrefix as any,
      rating: 4.6,
    },
    {
      name: `${destination} Heritage Hotel`,
      description: `A charming property showcasing the local culture, comfortable bedding, and friendly staff.`,
      priceRange: budgetPrefix as any,
      rating: 4.4,
    },
    {
      name: `${destination} Boutique Suites`,
      description: `Stylish and cozy spaces perfect for travelers who want to explore local cafes and hotspots.`,
      priceRange: budgetPrefix as any,
      rating: 4.8,
    },
  ];
};

const getMockPackingList = (destination: string, days: number, interests: string[]) => {
  const items = [
    { item: 'Passport and Travel Documents', category: 'Essentials' },
    { item: 'Credit Cards and Cash', category: 'Essentials' },
    { item: 'Chargers & Power Bank', category: 'Electronics' },
    { item: 'Comfortable Walking Shoes', category: 'Clothing' },
    { item: 'Weather-appropriate Clothes', category: 'Clothing' },
    { item: 'Toiletries Kit', category: 'Toiletries' },
    { item: 'First-aid Basics & Medications', category: 'Essentials' },
  ];

  if (interests.includes('Adventure')) {
    items.push({ item: 'Waterproof Backpack', category: 'Gear' });
    items.push({ item: 'Hiking Shoes & Durable Outerwear', category: 'Gear' });
  }
  if (interests.includes('Shopping')) {
    items.push({ item: 'Reusable Shopping Bags', category: 'Gear' });
  }
  if (interests.includes('Culture') || interests.includes('Food')) {
    items.push({ item: 'Hand Sanitizer & Wet Wipes', category: 'Toiletries' });
  }

  return items;
};

const getMockTransitOptions = (origin: string, destination: string, numberOfTravelers: number, budgetType: string) => {
  const multiplier = budgetType === 'High' ? 2.2 : budgetType === 'Medium' ? 1.3 : 0.8;
  return [
    {
      mode: 'Flight' as const,
      provider: 'IndiGo Airlines',
      duration: '2h 15m',
      totalFareINR: Math.round(5200 * multiplier * numberOfTravelers),
      description: `Economy class flight from ${origin} to ${destination}.`,
    },
    {
      mode: 'Train' as const,
      provider: 'Rajdhani Express',
      duration: '14h 45m',
      totalFareINR: Math.round(1950 * multiplier * numberOfTravelers),
      description: `AC 3-Tier Sleeper berth from ${origin} to ${destination}.`,
    },
    {
      mode: 'Bus' as const,
      provider: 'Zingbus Sleeper',
      duration: '18h 30m',
      totalFareINR: Math.round(1100 * multiplier * numberOfTravelers),
      description: `AC Multi-Axle Premium Sleeper coach from ${origin} to ${destination}.`,
    },
  ];
};

const getMockTravelAdvisory = (destination: string) => {
  return {
    weatherProfile: `Expected climate in ${destination} is generally pleasant with temperatures ranging from 15°C to 26°C. Light humidity.`,
    culturalTips: [
      `Respect local religious sites and follow dress guidelines.`,
      `Learn basic greeting words like Hello and Thank You in the local language.`,
      `Avoid public displays of loud behavior.`,
    ],
    transitTips: [
      `Use officially licensed public transit buses and subway trains.`,
      `Buy a reloadable local travel transit card at station kiosks for ease of boarding.`,
      `Taxis are widely available, but verify the fare meter is running before departure.`,
    ],
    emergencyContacts: [
      `Police Hotline: 112`,
      `Medical Emergency: 102`,
      `Tourist Helpline: 1800-11-1363`,
    ],
  };
};

// AI Agent Wrapper
export const aiService = {
  generateItineraryAndBudget: async (
    destination: string,
    days: number,
    budgetType: 'Low' | 'Medium' | 'High',
    interests: string[],
    numberOfTravelers: number = 1
  ) => {
    const genAI = getGenAIClient();
    if (!genAI) {
      return getMockItineraryAndBudget(destination, days, budgetType, interests, numberOfTravelers);
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `
        You are an expert travel planner agent.
        Generate a detailed travel itinerary and estimated budget for:
        Destination: ${destination}
        Duration: ${days} days
        Number of Travelers: ${numberOfTravelers}
        Budget Level: ${budgetType} (Low = budget-friendly options, Medium = moderate expenses, High = premium/luxury choices)
        Interests: ${interests.join(', ') || 'Sightseeing'}

        Make the itinerary specific to the destination, featuring real and popular places, local foods, and experiences. Ensure each day has exactly 3 activities (Morning, Afternoon, Evening).
        Calculate realistic estimated budget values in Indian Rupees (INR, ₹) for ${numberOfTravelers} travelers, based on:
        - Flights: total cost for ${numberOfTravelers} people
        - Hotel accommodation: total cost for ${days} days, assuming sharing rooms (roughly 1 room per 2 travelers, so ${Math.ceil(numberOfTravelers / 2)} rooms needed)
        - Food: total cost for ${numberOfTravelers} people over ${days} days
        - Activities: total cost for ${numberOfTravelers} people over ${days} days. Ensure the values are generated in standard Indian Rupee amounts.

        Return ONLY a JSON object matching this schema:
        {
          "itinerary": [
            {
              "day": 1,
              "activities": [
                {
                  "time": "Morning" | "Afternoon" | "Evening",
                  "activity": "Detailed activity title",
                  "description": "Engaging description of the activity, location, and tips."
                }
              ]
            }
          ],
          "estimatedBudget": {
            "flights": number,
            "accommodation": number,
            "food": number,
            "activities": number,
            "total": number (sum of the above)
          }
        }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const jsonText = response.text();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Gemini generation failed, falling back to mock:', error);
      return getMockItineraryAndBudget(destination, days, budgetType, interests);
    }
  },

  generateHotels: async (destination: string, budgetType: 'Low' | 'Medium' | 'High') => {
    const genAI = getGenAIClient();
    if (!genAI) {
      return getMockHotels(destination, budgetType);
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `
        You are an expert travel agent.
        Suggest 3 to 4 recommended hotels in ${destination} appropriate for a ${budgetType} traveler budget.
        Each hotel price range should reflect the level of budget:
        - If budget is Low: return hotels tagged 'Budget Friendly'
        - If budget is Medium: return hotels tagged 'Mid Range'
        - If budget is High: return hotels tagged 'Luxury'

        Return ONLY a JSON array matching this schema:
        [
          {
            "name": "Hotel Name",
            "description": "Engaging short summary mentioning the hotel's style, location relevance, and key amenities.",
            "priceRange": "Budget Friendly" | "Mid Range" | "Luxury",
            "rating": number (between 1.0 and 5.0, e.g. 4.6)
          }
        ]
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const jsonText = response.text();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Gemini hotel generation failed, falling back to mock:', error);
      return getMockHotels(destination, budgetType);
    }
  },

  generatePackingList: async (destination: string, days: number, interests: string[]) => {
    const genAI = getGenAIClient();
    if (!genAI) {
      return getMockPackingList(destination, days, interests);
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `
        Generate a packing checklist for a ${days}-day trip to ${destination} with interests: ${interests.join(', ') || 'Sightseeing'}.
        Consider the weather and appropriate items for these interests. Create 8-15 items.

        Return ONLY a JSON array of items matching this schema:
        [
          {
            "item": "Item name",
            "category": "Essentials" | "Clothing" | "Toiletries" | "Electronics" | "Gear" | "Other"
          }
        ]
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const jsonText = response.text();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Gemini packing list failed, falling back to mock:', error);
      return getMockPackingList(destination, days, interests);
    }
  },

  regenerateDayItinerary: async (
    destination: string,
    budgetType: 'Low' | 'Medium' | 'High',
    interests: string[],
    existingItinerary: any[],
    dayToRegenerate: number,
    instruction: string
  ) => {
    const genAI = getGenAIClient();
    if (!genAI) {
      // Mock day regeneration: append instruction details to mock activities
      const mockResult = getMockItineraryAndBudget(destination, dayToRegenerate, budgetType, interests);
      const dayPlan = mockResult.itinerary[0]; // grab day 1 of generator
      dayPlan.day = dayToRegenerate;
      dayPlan.activities = dayPlan.activities.map((act) => ({
        ...act,
        activity: `${act.activity} (Customized)`,
        description: `${act.description} Adjusted specifically to incorporate: "${instruction}".`,
      }));
      return dayPlan;
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `
        You are a travel assistant agent.
        The user has a trip to ${destination} with a budget of ${budgetType} and interests: ${interests.join(', ')}.
        Here is the current day-by-day plan:
        ${JSON.stringify(existingItinerary)}

        Please regenerate ONLY Day ${dayToRegenerate} matching the following instruction: "${instruction}"
        Maintain 3 activities (Morning, Afternoon, Evening) for that day. Make the activities creative and highly aligned to the instruction.

        Return ONLY a JSON object matching this schema for that single day:
        {
          "day": number (should be ${dayToRegenerate}),
          "activities": [
            {
              "time": "Morning" | "Afternoon" | "Evening",
              "activity": "Activity title",
              "description": "Short description reflecting the updated activities."
            }
          ]
        }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const jsonText = response.text();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Gemini day regeneration failed, falling back to mock:', error);
      const mockResult = getMockItineraryAndBudget(destination, dayToRegenerate, budgetType, interests);
      const dayPlan = mockResult.itinerary[0];
      dayPlan.day = dayToRegenerate;
      dayPlan.activities = dayPlan.activities.map((act) => ({
        ...act,
        activity: `${act.activity} (${instruction})`,
        description: `Modified activity matching the instruction: "${instruction}".`,
      }));
      return dayPlan;
    }
  },

  generateTransitOptions: async (
    origin: string,
    destination: string,
    numberOfTravelers: number,
    budgetType: 'Low' | 'Medium' | 'High'
  ) => {
    const genAI = getGenAIClient();
    if (!genAI) {
      return getMockTransitOptions(origin, destination, numberOfTravelers, budgetType);
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `
        You are an expert transportation routing assistant.
        Provide estimated transportation fare options (Flights, Trains, and Buses) for traveling from Origin: "${origin}" to Destination: "${destination}".
        The estimates must scale for ${numberOfTravelers} traveler(s) and be suitable for a ${budgetType} budget.
        
        Calculate realistic estimated total fare costs in Indian Rupees (INR, ₹) for all ${numberOfTravelers} travelers combined.
        
        Provide exactly 3 options (one Flight, one Train, and one Bus if possible. If flights or trains are not realistic for the distance, provide reasonable substitutes).
        
        Return ONLY a JSON array matching this schema:
        [
          {
            "mode": "Flight" | "Train" | "Bus",
            "provider": "e.g. IndiGo, Rajdhani Express, Zingbus",
            "duration": "e.g. 2h 15m or 14h 30m",
            "totalFareINR": number,
            "description": "Short summary of booking class and route (e.g. AC 3-Tier Sleeper, Economy direct flight, etc.)."
          }
        ]
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const jsonText = response.text();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Gemini transit option generation failed, falling back to mock:', error);
      return getMockTransitOptions(origin, destination, numberOfTravelers, budgetType);
    }
  },

  generateTravelAdvisory: async (destination: string) => {
    const genAI = getGenAIClient();
    if (!genAI) {
      return getMockTravelAdvisory(destination);
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `
        You are an expert travel safety and logistics advisor.
        Provide a concise travel advisory and smart tips guide for:
        Destination: "${destination}"

        Return ONLY a JSON object matching this schema:
        {
          "weatherProfile": "Short summary of destination's average weather, climate profile, and clothing suggestions.",
          "culturalTips": ["List 2 to 4 major cultural tips (etiquette, customs, tipping guidelines) specific to this place."],
          "transitTips": ["List 2 to 3 transit advice items (best transport cards, transit apps, safety) specific to this place."],
          "emergencyContacts": ["List 2 to 3 emergency numbers (police, medical, tourist desk) specific to this country/city."]
        }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const jsonText = response.text();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Gemini advisory generation failed, falling back to mock:', error);
      return getMockTravelAdvisory(destination);
    }
  },
};
