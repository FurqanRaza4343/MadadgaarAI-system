import { Provider } from '../types';
import { GoogleAntigravity } from '../services/antigravity';

export class DiscoveryAgent {
  static async findProviders(
    service: string,
    location: string,
    userCoords?: { lat: number; lng: number }
  ): Promise<Provider[]> {
    // Step 1: Use Antigravity for location intelligence
    const geoData = await GoogleAntigravity.analyzeText({
      text: location,
      language: 'ur',
      features: ['entities']
    });

    // Step 2: Get mock providers (will replace with real API)
    const providers = this.mockProviders.filter(p => 
      p.category === service && 
      p.city === geoData.entities?.location?.[0]
    );

    // Step 3: Calculate distances if coordinates available
    if (userCoords) {
      return providers.map(p => ({
        ...p,
        distance: this.calculateDistance(userCoords, { lat: p.lat || 0, lng: p.lng || 0 })
      }));
    }

    return providers;
  }

  private static calculateDistance(
    point1: { lat: number; lng: number },
    point2: { lat: number; lng: number }
  ): string {
    const R = 6371; // Earth radius in km
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLon = (point2.lng - point1.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return `${(R * c).toFixed(1)}km`;
  }

  private static mockProviders: Provider[] = [
    {
      id: '1',
      name: 'Ali AC Services',
      category: 'AC Technician',
      location: 'G-13',
      city: 'Islamabad',
      distance: '2.1km',
      rating: 4.5,
      completedJobs: 42,
      status: 'Available',
      lat: 33.6844,
      lng: 73.0479
    },
    {
      id: '2',
      name: 'Bilal Electrician',
      category: 'Electrician',
      location: 'F-7',
      city: 'Islamabad',
      distance: '5.3km',
      rating: 4.2,
      completedJobs: 28,
      status: 'Available',
      lat: 33.7215,
      lng: 73.0423
    }
  ];
}