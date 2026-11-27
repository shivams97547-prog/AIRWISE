// RailMate AI Travel Assistant — Rule-based Intent Engine
// No external API. Runs fully offline. Sample data only.

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  quickReplies?: string[];
  action?: { label: string; path: string };
}

interface Intent {
  keywords: string[];
  response: string;
  quickReplies?: string[];
  action?: { label: string; path: string };
}

const INTENTS: Intent[] = [
  // --- Greetings ---
  {
    keywords: ['hello', 'hi', 'hey', 'namaste', 'namaskar', 'good morning', 'good evening', 'good afternoon', 'start'],
    response: `👋 Hello! I'm **RailMate AI Assistant** — your smart travel companion.\n\nI can help you with:\n🚆 Train search & booking\n📍 PNR status\n🍱 Food ordering\n📡 Live train status\n🛏️ Berth layout\n🔔 Platform alerts\n🆘 Emergency contacts\n🗺️ Journey sharing\n\nWhat do you need help with today?`,
    quickReplies: ['Search Trains', 'PNR Status', 'Live Train Status', 'Order Food'],
  },

  // --- Train Search / Booking ---
  {
    keywords: ['book', 'booking', 'ticket', 'reserve', 'search train', 'find train', 'train from', 'train to'],
    response: `🎫 **Booking a Train Ticket**\n\nHere's how to book:\n1. Click **Book Ticket** in the navigation\n2. Enter your **From** and **To** stations\n3. Select **Journey Date** and **Travel Class**\n4. Click **Search Trains** to see available trains\n5. Select a train and proceed to book\n\n📌 Available classes: SL, 3A, 2A, 1A, CC\n\n> ⚠️ This is a demo platform. No real booking is processed.`,
    quickReplies: ['Go to Booking', 'Check Train Status', 'What classes are available?'],
    action: { label: '🎫 Book a Ticket', path: '/booking' },
  },

  // --- PNR ---
  {
    keywords: ['pnr', 'pnr status', 'check pnr', 'ticket status', 'reservation status'],
    response: `🔍 **PNR Status Check**\n\nTo check your PNR status:\n1. Go to **Dashboard** after logging in\n2. Enter your **10-digit PNR number**\n3. Get real-time booking status\n\n**Sample PNR:** 1234567890\n- Train: 12302 Howrah Rajdhani\n- Status: **Confirmed (CNF)** — B4, 32 (Lower)\n- Journey: Howrah → New Delhi (Nov 20, 2026)\n\n> ℹ️ Connect to official IRCTC for live PNR data.`,
    quickReplies: ['Go to Dashboard', 'Check Live Status', 'Berth Layout'],
    action: { label: '📋 My Dashboard', path: '/dashboard' },
  },

  // --- Live Status ---
  {
    keywords: ['live', 'live status', 'live tracking', 'train location', 'where is train', 'train running', 'running status', 'delay', 'late'],
    response: `📡 **Live Train Status**\n\nSearch any train by **number or name** to see:\n- 📍 Current location (last station crossed)\n- ⏱️ Delay in minutes\n- 🗺️ Full route with timeline\n- ✅ Completed, current & upcoming stations\n- 🔄 Auto-refresh every 60 seconds\n\n**Popular trains to track:**\n• 12302 — Howrah Rajdhani Express\n• 12259 — Sealdah Duronto Express\n• 12019 — Howrah Shatabdi Express\n\n> ⚠️ Sample data shown. Connect a verified API for real-time tracking.`,
    quickReplies: ['Track 12302', 'Track 12259', 'Go to Live Status'],
    action: { label: '📡 Live Train Status', path: '/live-status' },
  },

  // --- Food ---
  {
    keywords: ['food', 'meal', 'order food', 'eat', 'hungry', 'snack', 'breakfast', 'lunch', 'dinner', 'veg', 'non veg', 'tiffin', 'biryani', 'thali'],
    response: `🍱 **Order Food on Train**\n\nRailMate lets you order fresh meals delivered to your seat!\n\n**How to order:**\n1. Go to **Order Food**\n2. Enter your **PNR** or **Train number**\n3. Browse the menu (veg & non-veg)\n4. Add items to cart & place order\n\n**Popular items:**\n🍛 Veg Thali — ₹120\n🍗 Chicken Biryani — ₹180\n🫓 Paneer Sandwich — ₹80\n☕ Tea/Coffee — ₹25\n\n> ⚠️ Demo only. No real payment processed.`,
    quickReplies: ['Order Food Now', 'What cuisines are available?', 'Track my order'],
    action: { label: '🍱 Order Food', path: '/food' },
  },

  // --- Berth / Seat Layout ---
  {
    keywords: ['berth', 'seat', 'layout', 'coach layout', 'upper berth', 'lower berth', 'middle berth', 'side lower', 'side upper', 'sleeper', '3ac', '2ac', '1ac', 'ac', 'coach diagram'],
    response: `🛏️ **Seat & Berth Layout**\n\nVisualize your exact berth position in the coach!\n\n**Supported coach types:**\n• **SL** — Sleeper Class (8 bays × 8 berths)\n• **3A** — AC 3 Tier (8 bays × 8 berths)\n• **2A** — AC 2 Tier (6 bays × 4 berths)\n• **1A** — AC First Class (4 compartments)\n• **CC** — Chair Car (rows of seats)\n\n**Berth positions:** Lower · Middle · Upper · Side Lower · Side Upper\n\nEnter your coach number and berth number to highlight your exact seat.`,
    quickReplies: ['View Berth Layout', 'What is my berth type?', 'Coach Finder'],
    action: { label: '🛏️ Berth Layout', path: '/berth-layout' },
  },

  // --- Platform Alerts ---
  {
    keywords: ['platform', 'platform change', 'platform number', 'which platform', 'platform alert', 'platform notification'],
    response: `🔔 **Platform Change Alerts**\n\nNever miss a platform change with RailMate!\n\n**Features:**\n• Real-time platform number display\n• 🚨 Alert badge when platform changes\n• Time of latest update shown\n• Subscribe to alerts for your train\n\n**Sample — Howrah Station:**\n| Train | Original | Current | Status |\n|-------|---------|---------|--------|\n| 12302 Rajdhani | PF 7 | PF 8 | ⚠️ Changed |\n| 12259 Duronto | PF 9 | PF 9 | ✅ No change |\n\n> ⚠️ Sample data. Connect verified railway API for live platform info.`,
    quickReplies: ['Check Platform Alerts', 'Subscribe to Alerts', 'Live Status'],
    action: { label: '🔔 Platform Alerts', path: '/platform-alerts' },
  },

  // --- Arrival Alarm ---
  {
    keywords: ['alarm', 'arrival alarm', 'destination alert', 'wake me up', 'notify arrival', 'alert before station', 'station alert'],
    response: `⏰ **Arrival Alarm**\n\nSet an alarm to wake you up before your destination station!\n\n**How it works:**\n1. Log in and go to **Arrival Alarm**\n2. Enter your **train number** and **destination station**\n3. Set how many minutes before arrival to alert (5–60 min)\n4. Enable browser notifications\n5. RailMate alerts you based on estimated arrival\n\n**Works with Live Train Tracking** to give accurate alerts based on real delay data.\n\n> ⚠️ Requires browser notification permission. For demo purposes.`,
    quickReplies: ['Set Arrival Alarm', 'Live Train Status', 'My Dashboard'],
    action: { label: '⏰ Set Alarm', path: '/arrival-alarm' },
  },

  // --- Complaints ---
  {
    keywords: ['complaint', 'complain', 'report', 'issue', 'problem', 'dirty', 'cleanliness', 'staff', 'behaviour', 'grievance', 'feedback'],
    response: `📝 **File a Complaint**\n\nRailMate lets you report issues with your journey:\n\n**Complaint categories:**\n• 🚽 Cleanliness & sanitation\n• 👮 Staff behaviour\n• 🛏️ Coach maintenance\n• 🍽️ Food quality\n• 🔒 Safety concerns\n• ⏱️ Train delays\n• 📶 Other issues\n\n**How to file:**\n1. Log in → go to **Complaints**\n2. Select category, enter train & PNR\n3. Describe the issue\n4. Submit — you'll get a tracking ID\n\n> ℹ️ Complaints are submitted in demo mode.`,
    quickReplies: ['File a Complaint', 'Track Complaint', 'Emergency Contacts'],
    action: { label: '📝 File Complaint', path: '/complaints' },
  },

  // --- Coach Finder ---
  {
    keywords: ['coach', 'coach finder', 'find coach', 'coach position', 'where is coach', 'bogey', 'compartment position'],
    response: `🚃 **Train Coach Finder**\n\nFind exactly where your coach stops on the platform!\n\n**How to use:**\n1. Go to **Coach Finder**\n2. Enter your **train number** and **coach number** (e.g., B4, S7, A1)\n3. See the coach position from the engine\n4. Know exactly where to stand on the platform\n\n**Example:**\n• Train 12302, Coach B4 → 11th coach from engine\n• Platform position: **Middle section**\n\nSave time — walk to the right spot before the train arrives!`,
    quickReplies: ['Find My Coach', 'Berth Layout', 'Platform Alerts'],
    action: { label: '🚃 Coach Finder', path: '/coach-finder' },
  },

  // --- Boarding ---
  {
    keywords: ['boarding', 'boarding guide', 'how to board', 'first time', 'guide', 'tips', 'help boarding', 'station guide'],
    response: `🧭 **Boarding Guide**\n\nFirst time travelling by train? RailMate has you covered!\n\n**Step-by-step boarding guide:**\n1. ✅ Arrive at station **30 min early**\n2. 🔍 Check the **departure board** for platform\n3. 📱 Verify your coach using **Coach Finder**\n4. 🧳 Find the right platform section\n5. 🛂 Show e-ticket / ID at coach door\n6. 🛏️ Locate your berth using **Berth Layout**\n\n**Documents to carry:** e-ticket + any photo ID (Aadhaar, Passport, PAN)`,
    quickReplies: ['View Boarding Guide', 'Find My Coach', 'Berth Layout'],
    action: { label: '🧭 Boarding Guide', path: '/boarding' },
  },

  // --- Emergency ---
  {
    keywords: ['emergency', 'help', 'sos', 'accident', 'medical', 'doctor', 'police', 'fire', 'danger', 'unsafe', 'harassment', 'theft', 'robbery'],
    response: `🆘 **Emergency Assistance**\n\n⚠️ **In a real emergency, call these numbers immediately:**\n\n📞 **Railway Emergency:** 139\n📞 **Police:** 100\n📞 **Ambulance:** 108\n📞 **Fire Brigade:** 101\n📞 **Women Helpline:** 1091\n📞 **Child Helpline:** 1098\n\n**On RailMate Emergency page you can:**\n• View all helpline numbers\n• Report non-critical issues\n• Get safety tips\n• Access emergency contacts\n\n> 🚨 For life-threatening emergencies, **call 139 immediately**.`,
    quickReplies: ['Emergency Page', 'File Complaint', 'Contact Support'],
    action: { label: '🆘 Emergency Help', path: '/emergency' },
  },

  // --- Share Journey ---
  {
    keywords: ['share', 'share journey', 'share location', 'share train', 'family tracking', 'track me', 'share link', 'journey link'],
    response: `🔗 **Share My Journey**\n\nLet family and friends track your train journey in real-time!\n\n**How to share:**\n1. Log in → go to **Share Journey**\n2. Enter train number, route & date\n3. Choose what to share (ETA, progress)\n4. Set expiry time (1–24 hours)\n5. Copy the link and share via WhatsApp, SMS, etc.\n\nAnyone with the link can view your journey — **no login required**.\n\n**Privacy:** You control what's visible and when the link expires.`,
    quickReplies: ['Share My Journey', 'Live Status', 'My Dashboard'],
    action: { label: '🔗 Share Journey', path: '/share-journey' },
  },

  // --- Notifications ---
  {
    keywords: ['notification', 'notifications', 'alerts', 'updates', 'news', 'messages'],
    response: `🔔 **Smart Notification Centre**\n\nAll your railway alerts in one place!\n\n**Types of notifications:**\n• 🕐 Train delay alerts\n• ❌ Cancellation notices\n• 🔄 Diversion updates\n• 🚉 Platform change alerts\n• 🍱 Food order status\n• 📝 Complaint updates\n• ⏰ Arrival alarm triggers\n\nFilter by **All · Unread · Delays · Platform · Food · Complaints**`,
    quickReplies: ['View Notifications', 'Platform Alerts', 'Arrival Alarm'],
    action: { label: '🔔 Notifications', path: '/notifications' },
  },

  // --- Languages ---
  {
    keywords: ['language', 'hindi', 'bengali', 'english', 'translate', 'bhasha', 'change language'],
    response: `🌐 **Multi-Language Support**\n\nRailMate supports **3 languages:**\n\n🇬🇧 **English** (EN)\n🇮🇳 **Hindi** (HI) — हिंदी\n🇧🇩 **Bengali** (BN) — বাংলা\n\n**To switch language:**\nClick the 🌐 globe icon in the **top navigation bar** and select your preferred language.\n\nThe interface will update instantly — navigation, labels and messages adapt to your choice.`,
    quickReplies: ['Switch to Hindi', 'Switch to Bengali', 'Got it'],
  },

  // --- Stations ---
  {
    keywords: ['station', 'stations', 'station code', 'howrah', 'sealdah', 'new delhi', 'mumbai', 'chennai', 'bangalore', 'kolkata', 'pune'],
    response: `🚉 **Popular Railway Stations**\n\n| Station | Code |\n|---------|------|\n| Howrah Junction | HWH |\n| Sealdah | SDAH |\n| Kolkata | KOAA |\n| New Delhi | NDLS |\n| Mumbai CSMT | CSTM |\n| Dhanbad | DHN |\n| Patna Junction | PNBE |\n| Bangalore City | SBC |\n| Chennai Central | MAS |\n| Hyderabad | HYB |\n\nUse these codes in the **Train Search** form for faster results.`,
    quickReplies: ['Search Trains', 'Live Status', 'Book Ticket'],
    action: { label: '🔍 Search Trains', path: '/booking' },
  },

  // --- Refund / Cancellation ---
  {
    keywords: ['cancel', 'cancellation', 'refund', 'tdr', 'cancel ticket', 'money back'],
    response: `❌ **Ticket Cancellation & Refund**\n\n> ⚠️ This is a **demo platform**. For real cancellations and refunds, use the official **IRCTC website** (irctc.co.in).\n\n**General IRCTC rules (informational):**\n• Cancel 48+ hrs before: Minimal charges\n• Cancel 12–48 hrs before: 25% deduction\n• Cancel <12 hrs before: 50% deduction\n• No-show: No refund\n\n**TDR (Ticket Deposit Receipt):** File online for special cases like train cancellation or late running >3 hrs.`,
    quickReplies: ['Book a New Ticket', 'File Complaint', 'Contact Support'],
  },

  // --- Waitlist / RAC ---
  {
    keywords: ['waitlist', 'waiting list', 'wl', 'rac', 'reservation against cancellation', 'confirmed', 'will i get seat'],
    response: `📋 **Waitlist & RAC Explained**\n\n**RAC (Reservation Against Cancellation):**\n• You get **half a berth** (share with one person)\n• Likely to get a full berth as cancellations happen\n\n**Waitlist (WL):**\n• No guaranteed seat\n• Gets confirmed as cancellations happen before journey date\n• Check status 24 hrs before departure\n\n**Tip:** WL 1–10 usually confirms if charts haven't prepared. Check on IRCTC for live status.`,
    quickReplies: ['Check PNR Status', 'Book Another Ticket', 'Berth Layout'],
  },

  // --- Rajdhani / Express / Popular Trains ---
  {
    keywords: ['rajdhani', 'shatabdi', 'duronto', 'express', 'mail', '12302', '12259', '12019', 'popular train'],
    response: `🚆 **Popular Trains on RailMate**\n\n| Train | Number | Route | Type |\n|-------|--------|-------|------|\n| Howrah Rajdhani | 12302 | HWH→NDLS | Rajdhani |\n| Sealdah Duronto | 12259 | SDAH→NDLS | Duronto |\n| Howrah Shatabdi | 12019 | HWH→RNJP | Shatabdi |\n| Gitanjali Express | 12860 | HWH→CSTM | Express |\n| Coromandel Express | 12841 | HWH→MAS | Express |\n\nSearch any of these in the **Live Status** tracker for the journey timeline.`,
    quickReplies: ['Track 12302', 'Search Trains', 'Book Ticket'],
    action: { label: '📡 Live Status', path: '/live-status' },
  },

  // --- Fallback ---
  {
    keywords: [],
    response: `🤔 I didn't quite understand that. Here are some things I can help you with:\n\n• 🎫 **Book a train ticket**\n• 📡 **Live train tracking**\n• 🍱 **Order food on train**\n• 🛏️ **Berth layout**\n• 🔔 **Platform alerts**\n• ⏰ **Arrival alarm**\n• 🆘 **Emergency contacts**\n• 📝 **File a complaint**\n\nTry asking: *"How do I check PNR?"* or *"Which platform is my train on?"*`,
    quickReplies: ['Book Ticket', 'Live Status', 'Order Food', 'Emergency Help'],
  },
];

export function getAIResponse(userMessage: string): Intent {
  const lower = userMessage.toLowerCase().trim();

  // Find best matching intent
  for (const intent of INTENTS.slice(0, -1)) {
    for (const keyword of intent.keywords) {
      if (lower.includes(keyword)) {
        return intent;
      }
    }
  }

  // Return fallback
  return INTENTS[INTENTS.length - 1];
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 11);
}

export const QUICK_ACTION_CHIPS = [
  'Book a Ticket',
  'Live Train Status',
  'Order Food',
  'PNR Status',
  'Platform Alerts',
  'Emergency Help',
];
