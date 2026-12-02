import { BloodGroup } from '../../../generated/prisma/client.js';

export interface FaqEntry {
  id: string;
  keywords: readonly string[];
  question: string;
  answer: string;
  navigationTarget?: string;
}

export const MEDICAL_DISCLAIMER_BY_LANG: Record<string, string> = {
  en: 'Jyoti provides platform and general blood donation guidance only and does not replace medical professionals or authorized blood bank decisions.',
  hi: 'ज्योति केवल प्लेटफ़ॉर्म और सामान्य रक्तदान मार्गदर्शन प्रदान करती है; यह चिकित्सा विशेषज्ञों या अधिकृत ब्लड बैंक के निर्णयों का स्थान नहीं लेती।',
  bn: 'জ্যোতি শুধুমাত্র প্ল্যাটফর্ম ও সাধারণ রক্তদান সংক্রান্ত সহায়তা দেয়; এটি চিকিৎসক বা অনুমোদিত ব্লাড ব্যাংকের সিদ্ধান্তের বিকল্প নয়।',
  ta: 'ஜோதி பொதுவான இரத்த தான வழிகாட்டுதலை மட்டுமே வழங்குகிறது; இது மருத்துவர்கள் அல்லது அங்கீகரிக்கப்பட்ட இரத்த வங்கிகளின் முடிவுகளுக்கு மாற்றல்ல.',
  te: 'జ్యోతి సాధారణ రక్తదాన మార్గదర్శకత్వం మాత్రమే అందిస్తుంది; ఇది వైద్య నిపుణులు లేదా రక్త బ్యాంకు నిర్ణయాలకు ప్రత్యామ్నాయం కాదు.',
  mr: 'ज्योती फक्त प्लॅटफॉर्म आणि सामान्य रक्तदान मार्गदर्शन देते; ती वैद्यकीय तज्ज्ञ किंवा अधिकृत ब्लड बँकेच्या निर्णयांची जागा घेत नाही.',
};

export const LOCALIZED_GREETINGS: Record<string, string> = {
  en: 'Hello! I am Jyoti, your RedHope blood donation assistant.',
  hi: 'नमस्ते! मैं ज्योति हूँ, आपकी रेडहोप रक्तदान सहायक।',
  bn: 'নমস্কার! আমি জ্যোতি, আপনার রেডহোপ রক্তদান সহায়ক।',
  ta: 'வணக்கம்! நான் ஜோதி, உங்கள் ரெட்ஹோப் இரத்த தான உதவியாளர்.',
  te: 'నమస్కారం! నేను జ్యోతి, మీ రెడ్‌హోప్ రక్తదాన సహాయకురాలిని.',
  mr: 'नमस्कार! मी ज्योती आहे, तुमची रेडहोप रक्तदान सहाय्यक.',
};

export const BLOOD_COMPATIBILITY: Record<
  BloodGroup,
  { canDonateTo: readonly BloodGroup[]; canReceiveFrom: readonly BloodGroup[] }
> = {
  [BloodGroup.O_NEG]: {
    canDonateTo: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG],
  },
  [BloodGroup.O_POS]: {
    canDonateTo: [
      BloodGroup.O_POS,
      BloodGroup.A_POS,
      BloodGroup.B_POS,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG, BloodGroup.O_POS],
  },
  [BloodGroup.A_NEG]: {
    canDonateTo: [
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG, BloodGroup.A_NEG],
  },
  [BloodGroup.A_POS]: {
    canDonateTo: [BloodGroup.A_POS, BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
    ],
  },
  [BloodGroup.B_NEG]: {
    canDonateTo: [
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
    canReceiveFrom: [BloodGroup.O_NEG, BloodGroup.B_NEG],
  },
  [BloodGroup.B_POS]: {
    canDonateTo: [BloodGroup.B_POS, BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
    ],
  },
  [BloodGroup.AB_NEG]: {
    canDonateTo: [BloodGroup.AB_NEG, BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.A_NEG,
      BloodGroup.B_NEG,
      BloodGroup.AB_NEG,
    ],
  },
  [BloodGroup.AB_POS]: {
    canDonateTo: [BloodGroup.AB_POS],
    canReceiveFrom: [
      BloodGroup.O_NEG,
      BloodGroup.O_POS,
      BloodGroup.A_NEG,
      BloodGroup.A_POS,
      BloodGroup.B_NEG,
      BloodGroup.B_POS,
      BloodGroup.AB_NEG,
      BloodGroup.AB_POS,
    ],
  },
};

export const BLOOD_DONATION_FAQS: readonly FaqEntry[] = [
  {
    id: 'eligibility',
    keywords: [
      'eligible',
      'eligibility',
      'who can donate',
      'age',
      'weight',
      'qualify',
      'can i donate',
      'रक्तदान',
      'पात्र',
      'রক্তদান',
    ],
    question: 'Who is eligible to donate blood?',
    answer:
      'Generally, healthy adults aged 18–65 weighing at least 50 kg with normal hemoglobin levels can donate whole blood. You should feel well on donation day and wait at least 90 days between whole-blood donations.',
    navigationTarget: 'donor_hub',
  },
  {
    id: 'interval',
    keywords: [
      'how often',
      'interval',
      'days',
      'cooldown',
      'again',
      'next donation',
      '90',
    ],
    question: 'How often can I donate blood?',
    answer:
      'RedHope tracks a 90-day cooldown between whole-blood donations. Once 90 days have passed since your last donation, your donor profile is marked eligible again.',
    navigationTarget: 'donor_hub',
  },
  {
    id: 'preparation',
    keywords: [
      'prepare',
      'before',
      'eat',
      'drink',
      'fasting',
      'after',
      'recovery',
      'procedure',
      'process',
    ],
    question: 'How should I prepare before and after donating blood?',
    answer:
      'Eat a balanced, iron-rich meal and drink plenty of water before donating—never donate on an empty stomach. Bring a valid photo ID, rest for 10–15 minutes afterward, and stay hydrated for the next 24 hours.',
  },
  {
    id: 'emergency-request',
    keywords: [
      'create request',
      'emergency',
      'need blood',
      'urgent',
      'how to request',
      'submit request',
    ],
    question: 'How do I create an emergency blood request on RedHope?',
    answer:
      'Tap "Create Request" (or tell me the patient name, blood group, units needed, hospital/city, and contact phone) and RedHope will automatically notify nearby verified blood banks and eligible matching donors.',
    navigationTarget: 'create_request',
  },
  {
    id: 'find-blood',
    keywords: [
      'search blood',
      'find blood',
      'blood bank',
      'availability',
      'nearby',
      'hospital',
    ],
    question: 'How do I search for blood availability or nearby blood banks?',
    answer:
      'Open the Search tab and choose a blood group and city or enable location, or ask me directly (for example: "Find O+ blood near Kolkata").',
    navigationTarget: 'search',
  },
  {
    id: 'camps',
    keywords: ['camp', 'camps', 'register camp', 'donation camp', 'event'],
    question: 'How do I find and register for a blood donation camp?',
    answer:
      'Visit the Community tab to browse upcoming donation camps near your city and register in one tap. You can also ask me for personalized camp recommendations.',
    navigationTarget: 'community',
  },
  {
    id: 'compatibility',
    keywords: [
      'compatible',
      'compatibility',
      'universal donor',
      'universal recipient',
      'match',
    ],
    question: 'How does blood group compatibility work?',
    answer:
      'O- is the universal red-cell donor (can donate to all groups), while AB+ is the universal recipient. In emergencies, always follow the treating hospital and blood bank cross-match guidance.',
  },
];

export interface NavigationGuide {
  target: string;
  keywords: readonly string[];
  label: string;
  description: string;
}

export const PLATFORM_NAVIGATION_GUIDES: readonly NavigationGuide[] = [
  {
    target: 'search',
    keywords: ['search', 'find blood', 'blood bank', 'availability'],
    label: 'Blood & Organization Search',
    description:
      'Search live blood inventory by blood group and discover nearby verified blood banks.',
  },
  {
    target: 'create_request',
    keywords: ['create request', 'new request', 'emergency', 'request blood'],
    label: 'Create Emergency Request',
    description:
      'Submit an urgent blood request to alert nearby verified organizations and matching donors.',
  },
  {
    target: 'requests',
    keywords: ['my requests', 'track', 'status', 'progress'],
    label: 'Track Blood Requests',
    description:
      'View active requests, progress timeline updates, organization responses, and messages.',
  },
  {
    target: 'community',
    keywords: ['camp', 'campaign', 'community', 'event'],
    label: 'Camps & Community',
    description:
      'Discover and register for upcoming donation camps and community campaigns.',
  },
  {
    target: 'donor_hub',
    keywords: ['donor', 'donation history', 'milestone', 'eligibility'],
    label: 'Donor Hub',
    description:
      'Manage donor availability, view donation history, 90-day eligibility, and milestones.',
  },
  {
    target: 'notifications',
    keywords: ['notification', 'alert', 'preference', 'quiet hours'],
    label: 'Notifications & Preferences',
    description:
      'Check request alerts, camp reminders, and customize notification preferences.',
  },
];

export function getDisclaimer(language: string): string {
  return (
    MEDICAL_DISCLAIMER_BY_LANG[language] ?? MEDICAL_DISCLAIMER_BY_LANG['en']
  );
}

export function getLocalizedGreeting(language: string): string {
  return LOCALIZED_GREETINGS[language] ?? LOCALIZED_GREETINGS['en'];
}

export function matchFaq(question: string): FaqEntry | null {
  const normalized = question.toLowerCase();
  let bestMatch: FaqEntry | null = null;
  let bestScore = 0;

  for (const entry of BLOOD_DONATION_FAQS) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (normalized.includes(kw)) {
        score += kw.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  return bestMatch;
}

export function matchNavigation(text: string): NavigationGuide | null {
  const normalized = text.toLowerCase();
  for (const guide of PLATFORM_NAVIGATION_GUIDES) {
    if (guide.keywords.some((kw) => normalized.includes(kw))) {
      return guide;
    }
  }
  return null;
}
