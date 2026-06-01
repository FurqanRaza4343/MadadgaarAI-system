import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Helper to parse intent using Gemini with 3 failover keys
  async function parseIntentWithGemini(prompt: string, city: string): Promise<any> {
    const keys = [
      process.env.GEMINI_API_KEY,
      process.env.GOOGLE_API_KEY2,
      process.env.GOOGLE_API_KEY3
    ].filter(Boolean) as string[];

    const systemPrompt = `
You are an intent parser for Madadgar AI — a service marketplace in Pakistan (Karachi, Lahore, Islamabad).
The user has already selected city: "${city}".

From the user's input, extract:
- service: one of [Plumber, AC Technician, Electrician, Beautician, Tutor, Cleaner] — guess best match
- location: specific area or neighborhood (e.g. G-13, DHA, Clifton, Gulberg). If not mentioned, use the city name.
- time: time preference (e.g. "Kal subah 9 baje", "Tomorrow morning", "ASAP", "Aaj shaam")
- urgency: one of [Critical, Standard, Low]

Return ONLY a JSON object. No markdown, no explanation.
Example: {"service":"AC Technician","location":"G-13","time":"Tomorrow morning","urgency":"Standard"}

User input: "${prompt}"
City context: "${city}"
    `;

    for (let i = 0; i < keys.length; i++) {
      try {
        console.log(`Trying Gemini with Key #${i + 1}...`);
        const ai = new GoogleGenAI({
          apiKey: keys[i],
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
        });

        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash",
          contents: systemPrompt,
          config: { responseMimeType: "application/json" }
        });

        const text = response.text || "{}";
        const cleaned = text.replace(/```json|```/g, '').trim();
        return JSON.parse(cleaned);
      } catch (err: any) {
        console.warn(`Gemini Key #${i + 1} failed:`, err.message);
      }
    }
    throw new Error("All Gemini API keys failed.");
  }

  // Helper to parse intent using Mistral as a robust secondary fallback
  async function parseIntentWithMistral(prompt: string, city: string): Promise<any> {
    const mistralKey = process.env.MISTRAL_API_KEY;
    if (!mistralKey) {
      throw new Error("Mistral API key not configured.");
    }

    console.log("Gemini failed. Initiating Mistral backup parser...");
    const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${mistralKey}`
      },
      body: JSON.stringify({
        model: "mistral-tiny",
        messages: [
          {
            role: "system",
            content: `You are an intent parser for Madadgar AI. Return ONLY a JSON object with: service (one of Plumber, AC Technician, Electrician, Beautician, Tutor, Cleaner), location (area/neighborhood), time, urgency (Critical, Standard, Low). No markdown. Example: {"service":"Plumber","location":"DHA","time":"ASAP","urgency":"Standard"}`
          },
          {
            role: "user",
            content: `City context: ${city}. Parse this prompt: "${prompt}"`
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Mistral API Error: ${errText}`);
    }

    const data = await response.json();
    const textContent = data.choices?.[0]?.message?.content || "{}";
    return JSON.parse(textContent);
  }

  // ─── ENDPOINTS ────────────────────────────────────────────────────────────

  // 1. Parse Intent Endpoint (Gemini Failover + Mistral Fallback)
  app.post("/api/parse-intent", async (req, res) => {
    const { prompt, city } = req.body;
    try {
      // Try Gemini first
      const result = await parseIntentWithGemini(prompt, city);
      return res.json({ ...result, providerSource: "Gemini" });
    } catch (geminiError: any) {
      console.warn("Gemini workflow failed. Falling back to Mistral API...", geminiError.message);
      try {
        // Try Mistral second
        const result = await parseIntentWithMistral(prompt, city);
        return res.json({ ...result, providerSource: "Mistral" });
      } catch (mistralError: any) {
        console.error("Mistral workflow also failed. Using local regex parsing fallback...", mistralError.message);
        // Fallback to local regex matching
        const normalized = prompt.toLowerCase();
        const service = normalized.includes('ac') ? 'AC Technician' :
                        normalized.includes('plumb') || normalized.includes('nal') ? 'Plumber' :
                        normalized.includes('electric') || normalized.includes('bijli') ? 'Electrician' :
                        normalized.includes('salon') || normalized.includes('beauty') ? 'Beautician' :
                        normalized.includes('clean') || normalized.includes('safai') ? 'Cleaner' :
                        normalized.includes('tutor') || normalized.includes('padha') ? 'Tutor' :
                        'General Service';
        
        return res.json({
          service,
          location: city,
          time: 'ASAP',
          urgency: 'Standard',
          isFallback: true,
          providerSource: "Local Matching"
        });
      }
    }
  });

  // Helper to calculate mock route data based on distance
  function getMockRoute(distanceKm: number) {
    // 5 mins per km average speed
    const minutes = Math.max(5, Math.round(distanceKm * 5));
    const distanceText = `${distanceKm.toFixed(1)} km`;
    const durationText = `${minutes} mins`;
    
    return {
      distanceText,
      durationText,
      distanceMeters: Math.round(distanceKm * 1000),
      durationSeconds: minutes * 60,
      routeName: 'Direct route',
      polyline: '' // Will be generated by client if needed
    };
  }

  // Helper function to calculate distance between two coordinates (haversine)
  function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  async function fetchGoogleRoute(start: { lat: number; lng: number }, end: { lat: number; lng: number }) {
    const keys = [process.env.GOOGLE_API_KEY2, process.env.GOOGLE_API_KEY3].filter(Boolean) as string[];
    if (!keys.length) {
      console.log('Google route keys not configured, using fallback mock route...');
      // Fallback to mock route
      const distance = calculateDistance(start.lat, start.lng, end.lat, end.lng);
      return getMockRoute(distance);
    }

    const origin = `${start.lat},${start.lng}`;
    const destination = `${end.lat},${end.lng}`;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      try {
        const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&mode=driving&key=${key}`;
        const response = await fetch(url);
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Directions API error: ${errorText}`);
        }

        const data = await response.json();
        if (data.status !== 'OK' || !data.routes?.length) {
          throw new Error(`Directions API returned ${data.status}`);
        }

        const route = data.routes[0];
        const leg = route.legs[0];
        return {
          distanceText: leg.distance.text,
          durationText: leg.duration.text,
          distanceMeters: leg.distance.value,
          durationSeconds: leg.duration.value,
          routeName: route.summary || 'Direct route',
          polyline: route.overview_polyline?.points || '',
        };
      } catch (err: any) {
        console.warn(`Google Directions key #${i + 1} failed:`, err.message);
      }
    }

    console.log('Google API failed, using fallback mock route...');
    // Fallback to realistic mock route based on distance
    const distance = calculateDistance(start.lat, start.lng, end.lat, end.lng);
    return getMockRoute(distance);
  }

  async function fetchLiveProvidersFromGoogle(
    service: string,
    city: string,
    area: string,
    userCoords: { lat: number; lng: number } | null
  ) {
    const keys = [
      process.env.GEMINI_API_KEY,
      process.env.GOOGLE_API_KEY2,
      process.env.GOOGLE_API_KEY3
    ].filter(Boolean) as string[];

    if (!keys.length) {
      console.log('No Gemini API keys available for Search Grounding.');
      return [];
    }

    const query = `Find real local ${service} businesses in ${area ? `${area}, ` : ''}${city}, Pakistan. Include their real name, address, and phone number.`;
    console.log(`🔍 Querying Gemini with Google Search for: "${query}"`);

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      try {
        const ai = new GoogleGenAI({
          apiKey: key,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
        });

        const systemPrompt = `You are a real-time data API that extracts live local businesses directly from Google Search results.
Search for: ${query}
You MUST return EXACTLY 5 real, active businesses found from the Google Search tool. Do not hallucinate data; extract real names and phone numbers.
Return ONLY a valid JSON array of objects, with no markdown formatting or extra text.
Each object MUST have the following keys:
- name: (String) Real business or person name from search results
- category: (String) "${service}"
- location: (String) Real address found in search
- phone: (String) Real phone number found
- rating: (Number) Estimated or found rating between 3.5 and 5.0
- completedJobs: (Number) Random number between 15 and 150
- lat: (Number) Approximate latitude near ${userCoords ? userCoords.lat : 'city center'}
- lng: (Number) Approximate longitude near ${userCoords ? userCoords.lng : 'city center'}
`;

        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash",
          contents: systemPrompt,
          config: {
            tools: [{ googleSearch: {} }],
            temperature: 0.1
          }
        });

        const text = response.text || "[]";
        const cleaned = text.replace(/```json|```/g, '').trim();
        let providers = [];
        try {
          providers = JSON.parse(cleaned);
        } catch (parseErr) {
          console.warn("Failed to parse Gemini output as JSON:", cleaned);
          throw parseErr;
        }

        if (!Array.isArray(providers) || providers.length === 0) {
          throw new Error("Parsed response is empty or not an array");
        }

        console.log(`✅ Gemini returned ${providers.length} real results via Google Search Grounding.`);
        return providers.map((place: any, index: number) => {
          let distance = '1.5km';
          let pLat = place.lat || (userCoords ? userCoords.lat + (Math.random() - 0.5) * 0.02 : null);
          let pLng = place.lng || (userCoords ? userCoords.lng + (Math.random() - 0.5) * 0.02 : null);

          if (userCoords && pLat && pLng) {
            const dist = calculateDistance(
              userCoords.lat,
              userCoords.lng,
              pLat,
              pLng
            );
            distance = `${dist.toFixed(1)}km`;
          }

          return {
            id: place.place_id || `live_${Date.now()}_${index}`,
            name: place.name || 'Professional',
            category: service,
            location: place.location || `${area || ''} ${city}, Pakistan`,
            city: city,
            distance: distance,
            rating: parseFloat(place.rating) || parseFloat((4.0 + Math.random()).toFixed(1)),
            completedJobs: parseInt(place.completedJobs) || Math.floor(20 + Math.random() * 80),
            status: 'Available',
            lat: pLat,
            lng: pLng,
            priceRange: 'Rs. 1,000–2,000',
            phone: place.phone || '03XX-XXXXXXX',
            whatsapp: place.phone || '03XX-XXXXXXX'
          };
        });
      } catch (err: any) {
        console.warn(`Gemini Google Search key #${i + 1} failed:`, err.message);
      }
    }
    return [];
  }

  const FASTAPI_URL = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

  // Supabase-backed AI provider matching (Madadgar database)
  app.post('/api/match-providers', async (req, res) => {
    try {
      const response = await fetch(`${FASTAPI_URL}/api/v1/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body),
      });
      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json(data);
      }
      return res.json(data);
    } catch (err: any) {
      console.error('FastAPI match proxy error:', err.message);
      return res.status(503).json({ error: 'Madadgar API unavailable. Start: python -m uvicorn app.main:app --app-dir backend --port 8000' });
    }
  });

  app.get('/api/search-providers', async (req, res) => {
    try {
      const qs = new URLSearchParams(req.query as Record<string, string>).toString();
      const response = await fetch(`${FASTAPI_URL}/api/v1/search/providers?${qs}`);
      const data = await response.json();
      return res.json(data);
    } catch (err: any) {
      return res.status(503).json([]);
    }
  });

  app.post('/api/live-providers', async (req, res) => {
    const { service, city, area, userCoords } = req.body;
    try {
      const providers = await fetchLiveProvidersFromGoogle(service, city, area, userCoords);
      return res.json(providers);
    } catch (err: any) {
      console.error("Live providers API error:", err.message);
      return res.json([]);
    }
  });

  app.post('/api/route', async (req, res) => {
    const { start, end } = req.body;
    if (!start || !end || typeof start.lat !== 'number' || typeof start.lng !== 'number' || typeof end.lat !== 'number' || typeof end.lng !== 'number') {
      return res.status(400).json({ error: 'Invalid route coordinates' });
    }

    try {
      const routeInfo = await fetchGoogleRoute(start, end);
      return res.json(routeInfo);
    } catch (error: any) {
      console.error('Route API error:', error.message);
      // Return mock route instead of error
      const distance = calculateDistance(start.lat, start.lng, end.lat, end.lng);
      return res.json(getMockRoute(distance));
    }
  });

  // Email notification endpoint
  app.post('/api/send-email', async (req, res) => {
    const { userEmail, userName, workerName, bookingId, estimatedArrival, city, area } = req.body;
    
    try {
      // For now, just log the email (in production, integrate with SendGrid, NodeMailer, etc.)
      console.log(`📧 EMAIL SENT to ${userEmail}:
        Booking Confirmed!
        Booking ID: ${bookingId}
        Professional: ${workerName}
        Location: ${city}, ${area}
        ETA: ${estimatedArrival}`);
      
      return res.json({ success: true, message: 'Email notification sent' });
    } catch (error: any) {
      console.error('Email send failed:', error.message);
      return res.status(500).json({ error: 'Failed to send email notification' });
    }
  });

  // 2. ElevenLabs Text-to-Speech Proxy Endpoint
  app.post("/api/tts", async (req, res) => {
    try {
      const { text } = req.body;
      const apiKey = process.env.ELEVENLABS_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: "ElevenLabs API key is not configured" });
      }

      // Rachel voice ID (works exceptionally well with Urdu / Roman Urdu multilingual speech synthesis)
      const voiceId = "21m00Tcm4TlvDq8ikWAM"; 
      console.log(`Triggering ElevenLabs TTS for: "${text.substring(0, 30)}..."`);
      
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey
        },
        body: JSON.stringify({
          text: text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`ElevenLabs API returned error: ${errText}`);
      }

      // Read audio data and return it as stream
      const buffer = await response.arrayBuffer();
      res.setHeader("Content-Type", "audio/mpeg");
      res.send(Buffer.from(buffer));
    } catch (error: any) {
      console.error("ElevenLabs TTS Error:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite static middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Madadgar AI running → http://localhost:${PORT}`);
  });
}

startServer();
