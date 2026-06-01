export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RouteInfo {
  distanceText: string;
  durationText: string;
  distanceMeters: number;
  durationSeconds: number;
  routeName: string;
  polyline?: string;
}

export async function geocodeAddress(address: string, city: string): Promise<Coordinates | null> {
  try {
    const query = encodeURIComponent(`${address}, ${city}, Pakistan`);
    const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`, {
      headers: {
        // Nominatim requires a user-agent to avoid being blocked
        'User-Agent': 'Madadgaar-AI-Hackathon-App'
      }
    });

    if (!response.ok) {
      console.error("Geocoding failed:", response.statusText);
      return null;
    }

    const data = await response.json();
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon) // Nominatim returns 'lon' for longitude
      };
    }
    
    return null;
  } catch (error) {
    console.error("Error calling Nominatim API:", error);
    return null;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<{ address: string; city: string } | null> {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
      headers: {
        'User-Agent': 'Madadgaar-AI-Hackathon-App'
      }
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (data && data.address) {
      const address = data.address.suburb || data.address.neighbourhood || data.address.residential || data.address.road || 'Current Location';
      const rawCity = data.address.city || data.address.town || data.address.state || '';
      
      // Map raw city name to supported ones
      let city = 'Islamabad';
      if (rawCity.toLowerCase().includes('karachi')) city = 'Karachi';
      else if (rawCity.toLowerCase().includes('lahore')) city = 'Lahore';
      
      return { address, city };
    }
    return null;
  } catch (error) {
    console.error("Error in reverse geocoding:", error);
    return null;
  }
}

export async function fetchRouteInfo(start: Coordinates, end: Coordinates): Promise<RouteInfo | null> {
  try {
    const response = await fetch('/api/route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start, end })
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Route API failed: ${text}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Route lookup failed:', error);
    return null;
  }
}
