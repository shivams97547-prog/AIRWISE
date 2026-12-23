# 🌍 AIRWISE

### Your Personal Urban Air Intelligence

**Understand Pollution. Discover Cleaner Choices. Make Every Breath Count.**

> Air pollution is not just an environmental statistic. It is an everyday problem that affects how people travel, work, study, and live.
>
> AIRWISE aims to transform complex air-quality information into understandable insights and practical everyday decisions.

---

## 🎯 The Problem

Urban air pollution is a growing challenge. People often encounter AQI values and pollution statistics but struggle to understand:

- How polluted is their surrounding area?
- Which locations have better air quality?
- How can they make more informed travel decisions?
- When should they be more cautious about outdoor activities?
- How can they improve indoor air awareness?

Existing information can be scattered across different platforms, making it difficult to turn environmental data into practical decisions.

## 💡 Our Solution — AIRWISE

AIRWISE is an urban air-quality intelligence platform designed to bring environmental information, interactive exploration, AI-assisted explanations, and actionable guidance into one experience.



Instead of simply displaying pollution numbers, AIRWISE focuses on four principles:

| Principle  | Purpose                                              |
| ---------- | ---------------------------------------------------- |
| Understand | Make air-quality information easier to understand    |
| Explore    | Discover pollution patterns and monitoring locations |
| Inform     | Provide useful environmental insights and alerts     |
| Act        | Support better everyday environmental decisions      |

---

## 🚀 Core Features

### 1. Air Quality Intelligence Dashboard

- Overview of available air-quality indicators.
- PM2.5 and PM10 monitoring.
- Environmental trends and visualizations.
- Monitoring station information.
- Daily air-quality insights.

### 2. Air Quality Explorer

- Explore available monitoring locations.
- Search supported cities and areas.
- View available pollutant measurements.
- Understand environmental readings.

### 3. Pollution Heatmap

- Visual representation of available pollution data.
- Monitoring station markers.
- Location-based pollution exploration.
- Detailed station information.

### 4. Cleaner Routes

- Explore alternative travel routes.
- Compare estimated pollution exposure.
- Understand pollution differences across route segments.

*Route recommendations depend on the availability and quality of location and environmental data.*

### 5. AI Air Assistant

- AI-assisted explanations of air-quality information.
- Environmental awareness and guidance.
- Contextual responses using available data.

### 6. Smart Pollution Alerts

- Configurable pollution thresholds.
- Air-quality notification interface.
- Alert history and monitoring.

### 7. My Clean Air Day

- Daily environmental insights.
- Practical clean-air recommendations.
- Awareness of outdoor conditions.

### 8. Indoor Air Guide

- Indoor air-quality awareness.
- Guidance on common indoor pollution sources.
- Air purifier information and calculator.

### 9. Green Habit Challenge

- Environment-friendly daily habits.
- Interactive sustainability activities.
- Encouragement towards responsible choices.

### 10. Sustainable Swaps

- Explore sustainable alternatives.
- Discover environmentally conscious everyday choices.

---

## 🏗️ System Architecture

AIRWISE follows a frontend-backend architecture with external environmental services.
```
                 USER
                  |
                  ▼
          REACT FRONTEND
                  |
                  ▼
          EXPRESS BACKEND
                  |
        ┌─────────┼─────────┐
        |         |         |
        ▼         ▼         ▼
      OpenAQ   OpenWeather  Gemini
        |         |         |
        └─────────┼─────────┘
                  |
                  ▼
             MONGODB
                  |
                  ▼
          PROCESSED DATA
                  |
                  ▼
          USER INTERFACE
```

**Architecture responsibilities:**

- Frontend: User interface, navigation, visualizations and interactions.
- Backend: API communication, business logic and data processing.
- OpenAQ: Available air-quality measurement data.
- OpenWeatherMap: Weather-related information.
- Google Gemini: AI-assisted environmental explanations.
- MongoDB: Persistent application data where configured.

---

## 🧰 Technology Stack

| Technology         | Purpose                  |
| ------------------ | ------------------------ |
| React              | Frontend development     |
| JavaScript         | Application logic        |
| CSS                | Interface styling        |
| Node.js            | Backend runtime          |
| Express.js         | Backend API framework    |
| MongoDB            | Data persistence         |
| OpenAQ API         | Air-quality measurements |
| OpenWeatherMap API | Weather information      |
| Google Gemini API  | AI-assisted explanations |
| Git & GitHub       | Version control          |

---

## 🔄 How AIRWISE Works

The platform is designed around the following workflow:



**Step 1 — Data Collection**



Retrieve available environmental measurements and weather information from external services.



**Step 2 — Data Processing**



Validate responses, handle missing information, and process supported measurements.



**Step 3 — Environmental Insights**



Present available information through dashboards, visualizations, and location exploration.



**Step 4 — AI Assistance**



Use relevant environmental context to support explanations and user understanding.



**Step 5 — User Action**



Help users explore cleaner choices and become more aware of their surroundings.

---

## 🔌 External API Integrations

### OpenAQ

Used to access available air-quality measurements from monitoring locations.

### OpenWeatherMap

Used to retrieve weather-related information.

### Google Gemini

Used to support AI-assisted environmental explanations.

### MongoDB

Intended for persistent application data and storage.



**Data integrity principle:** AIRWISE should distinguish raw pollutant measurements from calculated AQI values. AQI must only be presented when the required measurements and an appropriate documented calculation methodology are available.

---

## 🔐 Security & Reliability

AIRWISE aims to follow these engineering principles:

- Keep API credentials on the backend.
- Store secrets in environment variables.
- Validate incoming user input.
- Handle API failures gracefully.
- Avoid displaying fabricated environmental readings.
- Use request timeouts and appropriate error handling.
- Communicate unavailable or outdated data clearly.
- Protect sensitive user information.

---

## 📸 Application Screenshots

Add screenshots of the actual working application here.

| Module               | Screenshot                       |
| -------------------- | -------------------------------- |
| Dashboard            | `screenshots/dashboard.png`      |
| Air Quality Explorer | `screenshots/explorer.png`       |
| Pollution Heatmap    | `screenshots/heatmap.png`        |
| Cleaner Routes       | `screenshots/cleaner-routes.png` |
| AI Air Assistant     | `screenshots/ai-assistant.png`   |
| Smart Alerts         | `screenshots/alerts.png`         |
| Indoor Air Guide     | `screenshots/indoor-guide.png`   |

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js
- npm
- Git
- MongoDB connection, if database functionality is enabled
- Required API credentials

### 1. Clone the Repository
```
git clone YOUR_GITHUB_REPOSITORY_URL
cd AIRWISE
```

### 2. Install Frontend Dependencies
```
cd frontend
npm install
```

### 3. Install Backend Dependencies
```
cd ../backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the backend directory.
```
PORT=5000
MONGODB_URI=your_mongodb_uri
OPENAQ_API_KEY=your_openaq_key
OPENWEATHER_API_KEY=your_openweather_key
GEMINI_API_KEY=your_gemini_key
```

Use only the variable names actually required by your backend implementation.



**Never commit real API keys, credentials, or `.env` files to GitHub.**

### 5. Start the Backend
```
cd backend
npm run dev
```

### 6. Start the Frontend

Open another terminal:
```
cd frontend
npm run dev
```

Check the actual package scripts and update these commands if necessary.

---

## 🧪 Testing & Quality Assurance

The following areas should be tested before production deployment:

| Area           | Validation                                 |
| -------------- | ------------------------------------------ |
| Frontend       | Navigation, components and interactions    |
| Backend        | API responses and error handling           |
| External APIs  | Connectivity, invalid keys and rate limits |
| Database       | Connection and read/write operations       |
| Security       | Secret exposure and input validation       |
| Accessibility  | Keyboard navigation and semantic elements  |
| Responsiveness | Mobile, tablet and desktop                 |
| Performance    | Loading time and unnecessary requests      |

Only report test counts or successful results after actually running the tests.

---

## ⚠️ Assumptions & Limitations

- Air-quality coverage depends on available monitoring stations.
- Not every location will have real-time measurements.
- External APIs may have usage limits or temporary outages.
- Cleaner-route estimates depend on available route and pollution data.
- AI-generated explanations may require verification against environmental sources.
- AIRWISE is an environmental awareness platform, not a medical diagnosis service.

---

## 🔮 Future Scope

- Improved monitoring station coverage.
- More reliable pollution exposure estimation.
- Historical air-quality analysis.
- Improved alert delivery.
- Better personalized environmental insights.
- Expanded testing and monitoring.
- Improved accessibility and performance.

---

## 🌱 Our Vision

We believe environmental information should not remain limited to technical reports and complicated statistics.



AIRWISE aims to make air-quality information easier to understand, explore, and use in everyday life.



**Because understanding the air around us is the first step towards making better choices.**

---

## 👨‍💻 Contributors

Developed as a technology project focused on urban air-quality awareness and environmental sustainability.

---

## 📄 License

Add the appropriate license after selecting one for this repository.  

⭐ If you like this project, don't forget to give it a star!




