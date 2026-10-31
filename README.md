# ACCESSVERSE
> **AI-Powered Community Accessibility & Intelligent Navigation Platform**
> *"One person's barrier report becomes everyone's navigation advantage."*

---

## 🌟 Overview & Product Vision

**ACCESSVERSE** is a production-grade, AI-powered, community-driven accessibility navigation platform designed to empower people with diverse mobility requirements (manual and power wheelchair users, walker and cane pedestrians, parents with strollers, and visually impaired navigators) to navigate cities safely, independently, and with dignity.

When **User A** discovers an obstacle (such as a broken pavement, sunken curb, steep staircase without a ramp, or construction blockage) and reports it at that exact map coordinate, **every other user** navigating through that corridor automatically receives a calculated, safe alternative route avoiding that hazard in real time.

---

## 🎨 Visual Design & Brand Identity

Built with a bespoke, welcoming accessibility-tech aesthetic:

| Element | Hex Color | Role |
|---|---|---|
| **Main Background** | `#F7F6F0` | Warm ivory |
| **Card Background** | `#FFFFFF` | Crisp white with subtle elevation shadows |
| **Primary** | `#245C4A` | Forest green |
| **Secondary** | `#398C83` | Teal |
| **Soft Accent** | `#DCE9DF` | Sage |
| **Primary Text** | `#26342F` | Charcoal |
| **Secondary Text** | `#78847D` | Muted grey |
| **Active Barrier** | `#E45B56` | Coral red marker & blocked route |
| **Alternative Route**| `#279B65` | Prominent green detour |
| **Warning Accent** | `#E8A43A` | Warm amber |
| **Borders** | `#E6EAE5` | Soft grey |

---

## 🚀 Key Features

1. **Shared Community Barrier Memory**:
   - Persistent database records shared across all sessions and users.
   - Exact geographical coordinates (`lat`/`lng`), category, description, optional photo, severity, and timestamps.
   - Duplicate prevention within 15 meters.

2. **Simultaneous Red and Green Route Visualization**:
   - **Original Route (Red)**: Dashed coral red line (`#E45B56`) showing previous/blocked path with blocking obstacle markers.
   - **Alternative Route (Green)**: Solid forest green line (`#279B65`) showing the safe detour.
   - **Side-by-Side Comparison**: Metric cards detailing distances, estimated travel durations, and barriers avoided.

3. **Intelligent Pedestrian Routing Engine**:
   - True pedestrian path calculation using OpenStreetMap OSRM routing engine with fallback street grid synthesizer.
   - Spatial buffer analysis (`@turf/turf`) around reported hazards (30m perimeter).
   - Dynamic detour waypoint computation orthogonal to blocking barriers.

4. **6 Adaptive Mobility Profiles**:
   - `Manual Wheelchair`: Strictly avoids stairs, steep inclines > 6%, and broken footpaths.
   - `Power Wheelchair`: Prioritizes wide curb cuts, level ground transitions, and elevator links.
   - `Walker & Cane`: Filters out slippery ramps and high-step thresholds.
   - `Stroller / Pram`: Focuses on step-free curb drops.
   - `Visual Guide`: Highlights tactile paving and warning alerts for missing auditory crosswalks.
   - `All Profiles`: Standard pedestrian overview.

5. **Google Gemma 4 AI Intelligence**:
   - Grounded strictly in real database barrier records and routing metrics.
   - **Gemma 4 Models**: Configurable support for `gemma-4-26b-a4b-it` (26B MoE) and `gemma-4-31b-it` (31B Dense).
   - **Natural Language Categorizer**: Converts unstructured notes into structured barrier categories and severity.
   - **Route Explainer**: Explains trade-offs and detour reasons in supportive, clear language.
   - **Conversational Assistant**: Live urban accessibility guidance with real-time status telemetry.
   - **Waypoint & Mobility Profiler**: Extracts pickup/destination and mobility mode constraints from voice/natural queries.

6. **Weather-Aware Accessibility (Open-Meteo)**:
   - Live meteorological integration via official Open-Meteo API.
   - Wet pavement and ramp traction warnings for manual and power wheelchairs.
   - Heat stress and hot metallic surface alerts.
   - Destabilizing wind and thunderstorm safety advisories.
   - Route corridor weather sampling with segment-by-segment hazard impact.

7. **Real-Time WebSockets Synchronization**:
   - Powered by Socket.IO.
   - Instant toast notifications and route updates when new obstacles are reported or resolved.

8. **Community Verification & Moderation**:
   - Peer voting ("Still Present" vs "Mark Cleared").
   - Admin moderation dashboard to review photos, resolve municipal repairs, or remove duplicates.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, Leaflet & React-Leaflet, Canvas-Confetti.
- **Backend**: Node.js, Express.js, Socket.IO, `@turf/turf`, Axios, Multer, bcryptjs, jsonwebtoken.
- **Database**: Persistent SQLite database via Node.js native `DatabaseSync` engine (`server/data/accessverse.db`).
- **AI Integration**: Google Gemma 4 (`gemma-4-26b-a4b-it`, `gemma-4-31b-it`) via Google AI Studio API or local inference server (Ollama / vLLM).
- **Weather Service**: Official Open-Meteo API (`https://api.open-meteo.com/v1/forecast`).
- **Cartography**: OpenStreetMap, CartoDB Positron editorial tiles, Nominatim Geocoding API.

---

## 📦 Getting Started

### 1. Prerequisites
- Node.js v18 or higher (v20+ recommended)
- npm or pnpm

### 2. Installation
From the root directory:
```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Environment Configuration
Create `.env` in `server/`:
```env
PORT=5000
JWT_SECRET=accessverse_super_secret_jwt_key_2026

# Optional: Google Gemini API Key for live LLM insights
# Get your free key at https://aistudio.google.com/
GEMINI_API_KEY=
```

### 4. Running the Application

#### Option A: Run Full Application (Production Mode)
```bash
# Build the client and run unified fullstack server on port 5000
npm run build:client
npm start
```
Open **`http://localhost:5000`** in your browser.

#### Option B: Run in Development Mode
In Terminal 1 (Backend API & Socket.IO):
```bash
cd server
npm run dev
```

In Terminal 2 (Vite Frontend with Hot-Reload):
```bash
cd client
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 🔑 Pre-Seeded Test Accounts

| Role | Email | Password | Details |
|---|---|---|---|
| **Demo User** | `demo@accessverse.org` | `access1234` | Maya Chen (Wheelchair Advocate) |
| **Admin Auditor** | `admin@accessverse.org` | `AdminAccess2026!` | City Accessibility Coordinator |

*(You can also register any new account on the registration page with custom mobility preferences).*

---

## 🧪 Acceptance Test Suite

To run the automated 11-step end-to-end acceptance suite:
```bash
node server/test-in-process.js
```
This tests:
1. Health check & database connection
2. User authentication & session persistence
3. Multi-user shared memory (User A report -> User B detection)
4. Dynamic pedestrian rerouting (Red blocked path vs Green safe detour)
5. Simultaneous route geometry generation
6. Community peer verification
7. Gemini AI categorization and conversational assistant
8. Deep Memory statistics aggregation
9. Admin status resolution and real-time sync

---

## 📄 License
MIT © ACCESSVERSE Team

