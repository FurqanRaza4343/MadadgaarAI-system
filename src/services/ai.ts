import { ParsedIntent } from '../types';

export async function parseIntent(prompt: string, city: string): Promise<ParsedIntent> {
  try {
    const response = await fetch('/api/parse-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, city })
    });

    if (!response.ok) {
      throw new Error('Intent parsing failed');
    }

    return await response.json();
  } catch (error) {
    console.error('AI parsing failed:', error);
    // Fallback local regex matching
    const normalized = prompt.toLowerCase();
    const service = normalized.includes('ac') ? 'AC Technician' :
                    normalized.includes('plumb') ? 'Plumber' :
                    normalized.includes('electric') ? 'Electrician' :
                    normalized.includes('beauty') || normalized.includes('salon') ? 'Beautician' :
                    normalized.includes('clean') ? 'Cleaner' :
                    normalized.includes('tutor') ? 'Tutor' :
                    'General Service';
    
    return {
      service,
      location: city,
      time: 'ASAP',
      urgency: 'Standard',
      isFallback: true,
      providerSource: 'Local Regex'
    };
  }
}
