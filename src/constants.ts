import { Provider, AgentLog } from './types';

export const PROVIDERS: Provider[] = [
  // ── ISLAMABAD ──
  { id: 'p1', name: 'Ali Hassan', category: 'Plumber', location: 'G-13, Islamabad', city: 'Islamabad', distance: '1.2km', rating: 4.9, lat: 33.6515, lng: 72.9734, priceRange: 'Rs. 800–1,200', status: 'Available', phone: '+92-300-1234567', whatsapp: '+92-300-1234567', completedJobs: 87 },
  { id: 'p2', name: 'Usman AC Services', category: 'AC Technician', location: 'I-8, Islamabad', city: 'Islamabad', distance: '2.1km', rating: 4.8, lat: 33.6685, lng: 73.0754, priceRange: 'Rs. 1,500–2,500', status: 'Available', phone: '+92-311-9876543', whatsapp: '+92-311-9876543', completedJobs: 142 },
  { id: 'p3', name: 'Bilal Electric', category: 'Electrician', location: 'G-11, Islamabad', city: 'Islamabad', distance: '3.4km', rating: 4.7, lat: 33.6625, lng: 73.0064, priceRange: 'Rs. 600–1,000', status: 'Busy', phone: '+92-333-4567890', whatsapp: '+92-333-4567890', completedJobs: 210 },
  { id: 'p4', name: 'Raza Plumbing Co.', category: 'Plumber', location: 'F-7, Islamabad', city: 'Islamabad', distance: '4.1km', rating: 4.6, lat: 33.7225, lng: 73.0564, priceRange: 'Rs. 700–1,100', status: 'Available', phone: '+92-321-1112233', whatsapp: '+92-321-1112233', completedJobs: 56 },
  { id: 'p5', name: 'CoolBreeze AC', category: 'AC Technician', location: 'DHA Phase 2, Islamabad', city: 'Islamabad', distance: '2.8km', rating: 4.9, lat: 33.5185, lng: 73.1254, priceRange: 'Rs. 2,000–3,000', status: 'Available', phone: '+92-300-9988776', whatsapp: '+92-300-9988776', completedJobs: 98 },
  { id: 'p9', name: 'Ahmed Home Tutor', category: 'Tutor', categorySlug: 'tutor', location: 'F-6, Islamabad', city: 'Islamabad', distance: '0.8km', rating: 4.8, lat: 33.6565, lng: 72.9784, priceRange: 'Rs. 4,000–10,000/mo', status: 'Available', phone: '+92-333-1234123', whatsapp: '+92-333-1234123', completedJobs: 178, tutorLevels: ['matric', 'inter'], tutorEducation: 'MSc Physics — QAU', teachesUpTo: 'FSc', tutorSubjects: 'Math, Physics' },
  { id: 'p10', name: 'SparkFix Electric', category: 'Electrician', location: 'I-10, Islamabad', city: 'Islamabad', distance: '1.8km', rating: 4.5, lat: 33.6425, lng: 73.0364, priceRange: 'Rs. 700–1,200', status: 'Available', phone: '+92-312-9090901', whatsapp: '+92-312-9090901', completedJobs: 65 },
  { id: 'p8', name: 'CleanSweep ISB', category: 'Cleaner', location: 'Bahria Town, Islamabad', city: 'Islamabad', distance: '1.8km', rating: 4.6, lat: 33.5225, lng: 73.1064, priceRange: 'Rs. 2,000–4,000', status: 'Available', phone: '+92-300-1122334', whatsapp: '+92-300-1122334', completedJobs: 45 },
  // ── KARACHI ──
  { id: 'p6', name: 'Zara Beauty Salon', category: 'Beautician', location: 'Clifton, Karachi', city: 'Karachi', distance: '0.6km', rating: 5.0, lat: 24.8138, lng: 67.0326, priceRange: 'Rs. 1,500–3,000', status: 'Available', phone: '+92-312-5544332', whatsapp: '+92-312-5544332', completedJobs: 220 },
  { id: 'p11', name: 'Karachi Plumbers Co.', category: 'Plumber', location: 'DHA Phase 6, Karachi', city: 'Karachi', distance: '1.4km', rating: 4.6, lat: 24.7968, lng: 67.0546, priceRange: 'Rs. 900–1,400', status: 'Available', phone: '+92-300-7654321', whatsapp: '+92-300-7654321', completedJobs: 112 },
  { id: 'p12', name: 'IceCool AC Karachi', category: 'AC Technician', location: 'Gulshan-e-Iqbal, Karachi', city: 'Karachi', distance: '2.3km', rating: 4.7, lat: 24.9188, lng: 67.0956, priceRange: 'Rs. 1,800–2,800', status: 'Available', phone: '+92-311-2233445', whatsapp: '+92-311-2233445', completedJobs: 89 },
  { id: 'p13', name: 'Wattson Electric KHI', category: 'Electrician', location: 'PECHS, Karachi', city: 'Karachi', distance: '3.1km', rating: 4.5, lat: 24.8648, lng: 67.0586, priceRange: 'Rs. 800–1,300', status: 'Busy', phone: '+92-333-6677889', whatsapp: '+92-333-6677889', completedJobs: 145 },
  { id: 'p14', name: 'KHI Home Cleaners', category: 'Cleaner', location: 'North Nazimabad, Karachi', city: 'Karachi', distance: '2.0km', rating: 4.4, lat: 24.9458, lng: 67.0386, priceRange: 'Rs. 1,800–3,500', status: 'Available', phone: '+92-321-9988001', whatsapp: '+92-321-9988001', completedJobs: 77 },
  { id: 'p15', name: 'Prof. Sara (Tutor)', category: 'Tutor', categorySlug: 'tutor', location: 'Clifton Block 5, Karachi', city: 'Karachi', distance: '0.5km', rating: 4.9, lat: 24.8168, lng: 67.0316, priceRange: 'Rs. 6,000–10,000/mo', status: 'Available', phone: '+92-300-5566778', whatsapp: '+92-300-5566778', completedJobs: 256, tutorLevels: ['inter', 'university'], tutorEducation: 'MA English — Karachi University', teachesUpTo: 'University', tutorSubjects: 'English, Sociology' },
  { id: 'p16', name: 'Glamour Touch Karachi', category: 'Beautician', location: 'Bahadurabad, Karachi', city: 'Karachi', distance: '3.4km', rating: 4.6, lat: 24.8828, lng: 67.0676, priceRange: 'Rs. 1,200–2,500', status: 'Available', phone: '+92-312-1234567', whatsapp: '+92-312-1234567', completedJobs: 134 },
  // ── LAHORE ──
  { id: 'p7', name: 'Sir Bilal (O/A Tutor)', category: 'Tutor', categorySlug: 'tutor', location: 'Johar Town, Lahore', city: 'Lahore', distance: '0.6km', rating: 4.9, lat: 31.4737, lng: 74.2768, priceRange: 'Rs. 10,000/mo', status: 'Available', phone: '+92-345-6677889', whatsapp: '+92-345-6677889', completedJobs: 310, tutorLevels: ['university'], tutorEducation: 'O/A Level Certified — Lahore', teachesUpTo: 'A Levels & University', tutorSubjects: 'Math, Accounting, Economics' },
  { id: 'p17', name: 'Lahore Plumbing Pro', category: 'Plumber', location: 'DHA Lahore Phase 5', city: 'Lahore', distance: '1.8km', rating: 4.7, lat: 31.4637, lng: 74.4098, priceRange: 'Rs. 850–1,300', status: 'Available', phone: '+92-300-1122111', whatsapp: '+92-300-1122111', completedJobs: 98 },
  { id: 'p18', name: 'FreezeTech AC Lahore', category: 'AC Technician', location: 'Gulberg III, Lahore', city: 'Lahore', distance: '1.2km', rating: 4.8, lat: 31.5077, lng: 74.3488, priceRange: 'Rs. 1,700–2,600', status: 'Available', phone: '+92-311-4455667', whatsapp: '+92-311-4455667', completedJobs: 201 },
  { id: 'p19', name: 'Lahore Electric Masters', category: 'Electrician', location: 'Model Town, Lahore', city: 'Lahore', distance: '2.6km', rating: 4.6, lat: 31.4827, lng: 74.3258, priceRange: 'Rs. 750–1,200', status: 'Available', phone: '+92-333-8877665', whatsapp: '+92-333-8877665', completedJobs: 167 },
  { id: 'p20', name: 'Sana Beauty & Spa', category: 'Beautician', location: 'Cavalry Ground, Lahore', city: 'Lahore', distance: '3.0km', rating: 4.8, lat: 31.5037, lng: 74.3728, priceRange: 'Rs. 1,400–2,800', status: 'Available', phone: '+92-321-3344556', whatsapp: '+92-321-3344556', completedJobs: 189 },
  { id: 'p21', name: 'CleanHome Lahore', category: 'Cleaner', location: 'Bahria Town, Lahore', city: 'Lahore', distance: '2.2km', rating: 4.5, lat: 31.3657, lng: 74.1878, priceRange: 'Rs. 2,200–4,000', status: 'Available', phone: '+92-300-9876100', whatsapp: '+92-300-9876100', completedJobs: 54 },
];

export const AGENT_LOGS: AgentLog[] = [];

export const CATEGORY_MAP: Record<string, string[]> = {
  'Plumber': ['plumber', 'plumbing', 'pipe', 'leak', 'water', 'toilet', 'tap', 'nali', 'paani', 'nal'],
  'AC Technician': ['ac', 'air condition', 'cooling', 'technician', 'thanda', 'inverter', 'split', 'aircon'],
  'Electrician': ['electric', 'bijli', 'wiring', 'wire', 'switch', 'fan', 'light', 'short', 'voltage'],
  'Beautician': ['beauty', 'salon', 'facial', 'hair', 'makeup', 'wax', 'mehandi', 'baal', 'manicure', 'beautician'],
  'Tutor': ['tutor', 'teacher', 'tuition', 'padhna', 'math', 'english', 'study', 'ustaz', 'padhai'],
  'Cleaner': ['clean', 'safai', 'sweep', 'mop', 'dust', 'laundry', 'wash', 'ghar', 'jhadu'],
};

export const MOCK_COORDINATES: Record<string, { lat: number; lng: number }> = {
  // Islamabad
  'Islamabad:G-13': { lat: 33.6515, lng: 72.9734 },
  'Islamabad:G-11': { lat: 33.6625, lng: 73.0064 },
  'Islamabad:G-6': { lat: 33.7295, lng: 73.0754 },
  'Islamabad:F-7': { lat: 33.7225, lng: 73.0564 },
  'Islamabad:I-8': { lat: 33.6685, lng: 73.0754 },
  'Islamabad:D-12': { lat: 33.6885, lng: 72.9864 },
  'Islamabad:E-11': { lat: 33.6985, lng: 72.9964 },
  'Islamabad:Bahria Town': { lat: 33.5225, lng: 73.1064 },
  
  // Karachi
  'Karachi:Clifton': { lat: 24.8138, lng: 67.0326 },
  'Karachi:Gulshan-e-Iqbal': { lat: 24.9188, lng: 67.0956 },
  'Karachi:DHA Phase 6': { lat: 24.7968, lng: 67.0546 },
  'Karachi:PECHS': { lat: 24.8648, lng: 67.0586 },
  'Karachi:North Nazimabad': { lat: 24.9458, lng: 67.0386 },
  'Karachi:Defence': { lat: 24.7968, lng: 67.0546 },
  'Karachi:Bahadurabad': { lat: 24.8828, lng: 67.0676 },
  'Karachi:Malir': { lat: 24.8988, lng: 67.1886 },

  // Lahore
  'Lahore:Johar Town': { lat: 31.4697, lng: 74.2728 },
  'Lahore:DHA Phase 5': { lat: 31.4637, lng: 74.4098 },
  'Lahore:Gulberg III': { lat: 31.5077, lng: 74.3488 },
  'Lahore:Model Town': { lat: 31.4827, lng: 74.3258 },
  'Lahore:Cavalry Ground': { lat: 31.5037, lng: 74.3728 },
  'Lahore:Bahria Town': { lat: 31.3657, lng: 74.1878 },
  'Lahore:Cantt': { lat: 31.5204, lng: 74.3587 },
  'Lahore:Mall Road': { lat: 31.5582, lng: 74.3263 }
};
