# Trao - AI Travel Planner

Trao is a full-stack, multi-user travel planning web application. It enables users to instantly generate detailed day-by-day travel itineraries, estimate trip budgets, receive hotel suggestions, prepare smart packing lists, and track actual expenditures against AI estimates in real-time.

---

## Technical Stack & Justification

*   **Frontend**: Next.js 15 (React 19) + Tailwind CSS (v4) + TypeScript
    *   *Justification*: Next.js App Router provides swift client-side routing, optimized component loading, and excellent SEO capability. Tailwind CSS delivers premium aesthetic styling with minimal code footprint.
*   **Backend**: Node.js + Express.js + TypeScript
    *   *Justification*: Express is a lightweight framework for building robust REST API endpoints. Using TypeScript across both frontend and backend ensures contract compliance (shared models) and reduces compiler bugs.
*   **Database**: MongoDB + Mongoose
    *   *Justification*: Document-oriented schemas map perfectly to the hierarchical, dynamic structure of travel itineraries (containing arrays of daily plans, packing checklists, and transaction lists).
*   **AI Agent**: Google Gemini (via `@google/generative-ai`)
    *   *Justification*: Gemini 1.5 Flash is fast, cost-effective, and natively supports JSON Schema outputs via its `responseMimeType: "application/json"` generation configuration.

---

## Key Features

1.  **Strict Data Isolation Auth**: JWT bearer token-based registration and login, ensuring users can only read or write their own itineraries.
2.  **AI Itinerary & Budget Generator**: Form captures destination, days, budget tier, and interests, generating customized morning, afternoon, and evening plans alongside estimated USD costs.
3.  **Suggested Accommodation**: AI recommends hotels matching the destination and user budget preference, complete with ratings and descriptions.
4.  **AI Itinerary Mutations (Editing)**:
    *   *Delete activity*: Remove any specific activity.
    *   *Add activity*: Insert custom activities (Title, description, time-slot) to any day.
    *   *AI Day Regeneration*: Ask the AI to regenerate a specific day matching custom prompt instructions (e.g. *"make day 3 include nature hiking"*).
5.  **Smart Packing Checklist (Creative Feature 1)**: AI compiles packing lists matching the local weather and interest tags (e.g., hiking boots for "Adventure", extra cash/bags for "Shopping"). Checklist state is saved to the database.
6.  **Expense Tracker (Creative Feature 2)**: Users log actual expenses (Flights, Food, Accommodation, etc.) and visualize budget consumption via clean, responsive SVG radial gauges and progress meters.

---

## High-Level Architecture

```
                                +-------------------+
                                |  Next.js Frontend |
                                | (Tailwind Client) |
                                +---------+---------+
                                          | HTTP REST (JWT Auth)
                                          v
                                +---------+---------+
                                |  Express Backend  |
                                | (Node.js Service) |
                                +----+----+----+----+
                                     |    |    |
          +--------------------------+    |    +--------------------------+
          | Auth / DB Operations          | AI Prompt Pipelines          | Health Checks
          v                               v                              v
+---------+---------+           +---------+---------+          +---------+---------+
|      MongoDB      |           |    Gemini API     |          |    /health &     |
| (Atlas or Local)  |           | (Google Gen AI)   |          |  Base Endpoints  |
+-------------------+           +-------------------+          +-------------------+
```

---

## Local Setup Instructions

### Prerequisites
*   Node.js (v18+)
*   npm (v9+)
*   MongoDB (running locally on port 27017 or a MongoDB Atlas URI)

### Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure environment variables:
    *   Copy `.env.example` to `.env`
    ```bash
    cp .env.example .env
    ```
    *   Configure your `GEMINI_API_KEY`, `MONGODB_URI`, and `JWT_SECRET` (the service will automatically fall back to mock generation if the Gemini API Key is left default or empty).
4.  Compile TypeScript and run the server:
    *   **Development**: `npm run dev`
    *   **Production Build**: `npm run build && npm start`
    *   The API will listen at `http://localhost:5000`.

### Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run Next.js dev server:
    ```bash
    npm run dev
    ```
4.  Open `http://localhost:3000` in your web browser.

---

## Authentication & Authorization Approach

*   **Security**: Passwords are securely hashed before database persistence using `bcryptjs` (10 salt rounds).
*   **Sessions**: Upon successful validation, the backend signs a JSON Web Token (JWT) with a 7-day expiration.
*   **Route Guarding**: All `/api/trips/*` endpoints pass through `authMiddleware.ts` which decrypts the bearer token and passes the parsed user ID to the request object.
*   **Data Isolation**: Every database operation queries by both the resource ID and `userId` to ensure data isolation. (e.g. `Trip.find({ userId: req.user.id })`). Accessing or modifying someone else's trip ID returns a `403 Forbidden` response.

---

## AI Agent Design & Prompt Strategies

The backend AI service connects to Gemini's `gemini-1.5-flash` model. 
*   **JSON Enforcement**: It defines strict schema responses and configures `responseMimeType: "application/json"`.
*   **Robust Fallback Handling**: If the API call fails or the key is not set, a mock generator automatically returns context-aware itineraries, budget lists, hotels, and packing items. This ensures seamless client testing without requiring immediate API keys.
*   **Contextual Day Regeneration**: The `regenerateDayItinerary` prompt supplies the AI with the full existing travel schedule, destination parameters, and the user's specific text instruction, updating only the designated day's nested document block.

---

## Creative Feature: Smart Packing Assistant & Expense Tracker

### 1. Smart Packing Assistant
*   *Problem Solved*: Travelers often forget essentials or overpack items inappropriate for their specific destination climate or selected vacation goals.
*   *Mechanism*: When generating the itinerary, our AI agent generates a list of packing checklist items (categorized into Essentials, Clothing, Gear, Electronics, Toiletries). For example, a traveler going to Switzerland for "Adventure" receives recommendations for trekking shoes, waterproof layers, and adapters, while a user going to Milan for "Shopping" is suggested reusable shopping bags and local payment tools. The user checkoffs items in real-time, saving checklist states dynamically.

### 2. Live Trip Expense Tracker
*   *Problem Solved*: Travel planners estimate budget categories initially, but keeping track of physical spending against predictions during the trip is highly fragmented.
*   *Mechanism*: Under the "Expenses" dashboard tab, users can log specific actual payments (Flights, Accommodation, Food, Activities, Other). A custom SVG visual progress gauge calculates the percentage spent overall. Horizontal meters compare actual expenditures side-by-side with the AI's estimates, displaying a clear alert color (Green -> Yellow -> Red warning) if the actual logged amounts exceed the initial predictions.

---

## Known Limitations

*   **Offline Mode**: Currently, state mutations require a persistent database connection. Offline caching can be resolved in a future version using browser IndexedDB storage synchronization.
*   **Currency Converter**: Budget estimates are currently limited to USD. Real-time multi-currency conversions based on destination location is planned for version 1.1.
