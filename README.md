# 🎓 SEMO Smart Campus Agent System

> An AI-powered multi-agent campus intelligence dashboard built for Southeast Missouri State University — monitoring parking, shuttles, energy, events, and classrooms in real time.

**🔗 Live Demo:** [semo-smart-campus.vercel.app](https://semo-smart-campus.vercel.app)

![Status](https://img.shields.io/badge/Status-Live-22c55e?style=flat-square)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Claude AI](https://img.shields.io/badge/Claude-AI-C41230?style=flat-square)
![Vercel](https://img.shields.io/badge/Deployed-Vercel-000000?style=flat-square&logo=vercel)
![GitHub](https://img.shields.io/badge/GitHub-thasan907-181717?style=flat-square&logo=github)

---

## 📌 Overview

The SEMO Smart Campus Agent System is a full-stack React application that simulates a real-time AI-powered campus management platform. It features **5 specialized AI agents**, each responsible for a different area of campus operations — all powered by the **Anthropic Claude API** with streaming responses and conversational memory.

This project was built to demonstrate multi-agent AI architecture, real-time UI design, SVG animation, and API integration using modern React.

---

## 🔗 Links

| | Link |
|---|---|
| 🌐 Live App | [semo-smart-campus.vercel.app](https://semo-smart-campus.vercel.app) |
| 💻 Source Code | [github.com/thasan907/semo-smart-campus](https://github.com/thasan907/semo-smart-campus) |

---

## ✨ Features

### 🏠 Live Dashboard
- Real-time clock ticking every second
- Campus-wide stats (students, buildings, parking spots, shuttle routes)
- 5 clickable agent cards with live alert indicators (green = normal, red pulsing = alert)
- Color-coded alerts feed — critical / warning / normal
- Campus overview bar charts
- Master AI assistant with full knowledge of all campus systems

### 🚗 Parking Agent
- Real-time lot occupancy for Lot A, B, C and EV stations
- Visual parking spot grid (open, taken, EV ⚡, handicap ♿)
- 3-hour predictive availability chart
- AI chat that recommends the best spot based on current data

### 🚌 Shuttle Agent *(most advanced feature)*
- **Animated SVG campus map** with a live 🚌 bus emoji moving along the route automatically
- 4 switchable routes — each with a unique color (red, orange, purple, blue)
- Pulsing stop animation using SVG `<animate>` elements
- Smooth bus movement using `requestAnimationFrame`
- ETA display per stop, on-time / delayed badge
- Stop-by-stop progress grid with live status dots

### ⚡ Energy Agent
- Live building energy monitoring across 5 campus buildings
- Solar generation tracking and CO₂ savings display
- Daily cost estimation with projected end-of-day spend
- AI-generated optimization recommendations (HVAC, smart lighting, solar expansion)

### 📅 Events Agent
- Full today's schedule with time, location, and color-coded category badges
- Parking impact warnings for high-attendance events
- Personalized AI event recommendations

### 🏫 Classroom Agent
- Room-by-room availability grid for Academic Hall (9 rooms)
- Occupancy progress bars, seat count, and next-available time
- AI study space finder — ask for a room for any group size

---

## 🤖 AI Agent Architecture

Each panel has its own **specialized AI agent** powered by Claude:

```
Master Agent (Dashboard)
├── Parking Agent     — lot data, predictions, EV availability
├── Shuttle Agent     — routes, ETAs, directions, delay alerts
├── Energy Agent      — usage analysis, cost savings, optimization
├── Events Agent      — schedule, recommendations, parking impact
└── Classroom Agent   — room availability, study space finder
```

Each agent:
- Has a **custom system prompt** with real campus data baked in
- Maintains **conversation memory** so Claude remembers past messages
- Uses **streaming responses** — text appears word by word as it's generated
- Shows **animated typing dots** while the AI is thinking

---

## 🛠 Tech Stack

| Technology | Usage |
|---|---|
| **React 18** | Frontend UI and component architecture |
| **Claude API (claude-sonnet-4-6)** | AI agent responses with streaming |
| **SVG + requestAnimationFrame** | Animated live shuttle bus tracker |
| **CSS-in-JS** | All styling via inline JS objects — no CSS library |
| **Vercel** | Production deployment and hosting |
| **React Hooks** | useState, useEffect, useRef throughout |

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- An [Anthropic API key](https://console.anthropic.com)

### Installation

```bash
# Clone the repo
git clone https://github.com/thasan907/semo-smart-campus.git
cd semo-smart-campus

# Install dependencies
npm install

# Create your environment file
echo "REACT_APP_ANTHROPIC_KEY=your-api-key-here" > .env

# Start development server
npm start
```

Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

### Deploy to Production

```bash
npm run build
vercel --prod
```

---

## 📁 Project Structure

```
semo-smart-campus/
├── public/
│   └── index.html
├── src/
│   ├── App.js          ← Entire application lives here
│   └── index.js        ← React entry point
├── .env                ← API key (never committed to git)
├── .gitignore
├── README.md
└── package.json
```

> All 6 panels, shared components, data, animations, and styles live in `src/App.js` — intentionally kept as a single file for easy portfolio review.

---

## 🎨 Design Decisions

**SEMO Brand Colors** — Primary red `#C41230` used throughout to match the university identity

**Single file architecture** — All panels and logic in one file for clarity and easy code review by recruiters

**No CSS framework** — All styling done with inline JavaScript style objects to demonstrate CSS knowledge without dependencies

**Simulated real-time data** — Campus data simulates what a production system would receive from IoT sensors and university APIs

**Streaming AI** — Uses the Anthropic streaming API so responses feel instant and conversational

**requestAnimationFrame animation** — The shuttle bus uses browser-native animation for smooth 60fps movement with zero dependencies

---

## 🔮 Future Improvements

- [ ] Connect to real SEMO parking sensor API
- [ ] Live GPS integration for actual shuttle tracking
- [ ] Mobile responsive layout
- [ ] Dark mode toggle
- [ ] Push notifications for campus alerts
- [ ] User login for personalized recommendations
- [ ] Historical usage charts with D3.js

---

## 👨‍💻 Author

**Toufique Hasan**
Southeast Missouri State University — CS Department
Cape Girardeau, Missouri

[![GitHub](https://img.shields.io/badge/GitHub-thasan907-181717?style=flat-square&logo=github)](https://github.com/thasan907)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">

**Built with React + Claude AI · Deployed on Vercel**

*Southeast Missouri State University · Cape Girardeau, MO*

</div>
