# AccessVerse

**AI-Powered Inclusive Navigation Platform**

AccessVerse is an AI-powered accessibility and navigation platform designed to make public spaces more inclusive and accessible. It helps users identify physical accessibility barriers, report obstacles, and explore alternative routes through an interactive map.

By combining community-driven accessibility reporting, Google's Gemma AI, OpenStreetMap, and weather-aware navigation, AccessVerse aims to make everyday journeys safer, smarter, and more accessible for everyone.

Features

- **AI-Powered Assistant**: Integrates Google's Gemma AI to provide intelligent assistance and support voice-based user interactions.
- **Interactive Map**: Explore locations and routes using OpenStreetMap with interactive map controls and zoom functionality.
- **Accessibility Barrier Reporting**: Allows users to report physical obstacles and accessibility issues at specific locations.
- **Community-Driven Accessibility**: Displays previously reported barriers to help other users identify accessibility challenges.
- **Alternative Route Exploration**: Identifies reported barriers along selected routes and helps users explore alternative routes that avoid those obstacles.
- **Route Visualization**: Displays affected routes in red and alternative routes in green for easy identification.
- **Weather-Aware Navigation**: Integrates the Open-Meteo API to provide weather information for informed journey planning.
- **Voice-Based Interaction**: Enables users to interact with the AI assistant through voice input for a convenient experience.

Tech Stack

- **Frontend**: React.js, JavaScript, CSS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **AI Integration**: Google Gemma AI
- **Mapping**: OpenStreetMap, Leaflet
- **Routing**: OpenStreetMap-based routing services
- **Weather API**: Open-Meteo
- **Version Control**: Git and GitHub

Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/)
- [MongoDB](https://www.mongodb.com/) (Local installation or MongoDB Atlas)
- Google AI Studio API key for Gemma AI integration

Project Structure

AccessVerse/
├── frontend/     # React frontend application
├── backend/      # Node.js/Express backend API
└── README.md     # Project documentation


Installation

1. Clone the Repository


git clone https://github.com/Ujwala1427/accessverse.git
cd accessverse


2. Install Backend Dependencies


cd backend
npm install


3. Install Frontend Dependencies

Open another terminal:

cd frontend
npm install

Environment Configuration

Configure the required environment variables before running the application.

Backend Setup

Create a `.env` file inside the `backend/` directory based on your backend configuration.

env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
GEMMA_API_KEY=your_google_ai_studio_api_key

- PORT: Port number on which the backend server runs.
- MONGODB_URI: MongoDB connection string.
- GEMMA_API_KEY: API key used for Google Gemma AI integration.


Create a `.env` file inside the `frontend/` directory if required by your application.


VITE_API_URL=http://localhost:5000/api

- `VITE_API_URL`: Backend API endpoint used by the frontend.

**Note:** Environment variable names must match those used in your source code. Never upload API keys, database credentials, or sensitive configuration files to GitHub.

 Running the Application

 Start the Backend

Open a terminal and execute:

cd backend
npm run dev

The backend server will start on the configured port (typically `http://localhost:5000`).

Start the Frontend

Open another terminal and execute:

bash
cd frontend
npm run dev


The frontend development server will start using Vite.

Open the URL displayed in the terminal (typically `http://localhost:5173`) to access AccessVerse.

Requirements

Backend Dependencies

- `express`: Web framework for creating backend APIs.
- `mongoose`: MongoDB object modeling and database interaction.
- `cors`: Enables cross-origin communication between frontend and backend.
- `dotenv`: Manages environment variables and application configuration.
- `@google/genai`: Google GenAI SDK for integrating supported AI models, if used by the Gemma integration.
- `nodemon`: Automatically restarts the backend server during development.

Frontend Dependencies

- `react`: JavaScript library for building interactive user interfaces.
- `react-dom`: Renders React components in the browser.
- `react-router-dom`: Handles client-side navigation and routing.
- `axios`: Handles HTTP requests and communication with backend APIs.
- `vite`: Frontend development server and build tool.
- `leaflet`: Interactive map library.
- `react-leaflet`: React components for integrating Leaflet maps.
- `lucide-react`: Provides icons for the user interface.

External APIs and Services

- **Google AI Studio / Gemma**: Supports AI-powered assistance and intelligent interactions.
- **OpenStreetMap**: Provides geographical map data and visualization.
- **Open-Meteo API**: Provides weather information for weather-aware navigation.
- **OpenStreetMap Routing Services**: Supports route exploration and alternative route visualization.

