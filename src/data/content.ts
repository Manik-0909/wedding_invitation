export type Lang = 'en' | 'hi';

export interface WeddingEvent {
  id: string;
  title: string;
  startIso: string; // YYYYMMDDTHHMMSS in IST (+05:30 -> UTC converted in ICS)
  endIso: string;
  location: string;
  description: string;
}

export const WEDDING_EVENTS: Record<string, WeddingEvent> = {
  satsang: {
    id: 'satsang',
    title: 'Satsang — Manik & Shweta Wedding',
    startIso: '20270114T073000Z', // 1:00 PM IST
    endIso: '20270114T103000Z',
    location: 'Ward No. 10, Kathua, Jammu & Kashmir',
    description: 'Satsang ceremony for the wedding of Manik & Shweta.'
  },
  shagun: {
    id: 'shagun',
    title: 'Shagun & Dinner — Manik & Shweta Wedding',
    startIso: '20270117T123000Z', // 6:00 PM IST
    endIso: '20270117T163000Z',
    location: 'Ranjit Resort, Bas Stand, Kathua',
    description: 'Shagun ceremony and Dinner hosted by the Gupta Family.'
  },
  sehra: {
    id: 'sehra',
    title: 'Sehra Bandi — Manik & Shweta Wedding',
    startIso: '20270118T103000Z', // 4:00 PM IST
    endIso: '20270118T120000Z',
    location: 'Ward No. 10, Kathua, Jammu & Kashmir',
    description: 'Traditional Sehra Bandi ceremony of Manik.'
  },
  barat: {
    id: 'barat',
    title: 'Departure of Barat — Manik & Shweta Wedding',
    startIso: '20270118T123000Z', // 6:00 PM IST
    endIso: '20270118T173000Z',
    location: "Mamta's Palace, Surajpur, Mohtali, Himachal Pradesh",
    description: "Departure of Barat and Wedding Ceremony at Mamta's Palace, Surajpur, Mohtali, HP."
  }
};

export function downloadEventIcs(eventKey: string): void {
  const ev = WEDDING_EVENTS[eventKey];
  if (!ev) return;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Manik & Shweta//Royal Wedding Invitation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.id}-manik-shweta-2027@wedding`,
    `DTSTAMP:20261201T000000Z`,
    `DTSTART:${ev.startIso}`,
    `DTEND:${ev.endIso}`,
    `SUMMARY:${ev.title}`,
    `LOCATION:${ev.location}`,
    `DESCRIPTION:${ev.description}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `manik-shweta-${ev.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getGuestName(): string | null {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('guest');
  if (!raw) return null;
  const cleaned = raw.trim().slice(0, 64);
  return cleaned.length > 0 ? cleaned : null;
}

export function isGenerateRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path.endsWith('/generate') || window.location.hash === '#/generate';
}

export const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  en: {
    loaderCaption: 'Please wait, something royal is arriving',
    soundOff: 'Sound',
    soundOn: 'Playing',
    shareBtn: 'Share',
    familyInvites: 'THE GUPTA FAMILY INVITES YOU',
    tapDoors: 'Tap the Doors to Open',
    tapFireworks: 'Tap seal for fireworks',
    skipIntro: 'Skip Intro →',
    scrollCue: 'Scroll to Journey',
    sec01: 'Divine Blessings',
    sec02: 'The Royal Invitation',
    sec03: 'The Union',
    sec04: 'Golden Moments',
    sec05: 'Pre-Wedding Portraits',
    sec06: 'The Auspicious Hour',
    sec07: 'R.S.V.P. & Wishes',
    ancestorsLine:
      'With the heavenly blessings of<br /><strong>Late Smt. Ram Payari</strong> &amp; <strong>Late Sh. Kunj Lal Gupta</strong>',
    hostsLine: 'Smt. Meenu Mahajan &amp; Sh. Rakesh Gupta',
    invitationCopy:
      'earnestly desire your distinguished presence &amp; valuable company to share the joyous moments of the auspicious occasion of the Marriage Ceremony of their loving son',
    brideFamily:
      'D/o. Smt. Raj Kumari &amp; Sh. Krishan Chand of Bhojpur, Teh. Indora (H.P.)',
    brideResidence: 'at their residence, Ward No. 10, Kathua (J&amp;K)',
    ev1Date: 'JAN 2027 · THURSDAY',
    ev1Title: 'Satsang',
    ev1Time: '1:00 PM IST',
    ev1Venue: 'Residence, Ward No. 10, Kathua (J&amp;K)',
    ev2Date: 'JAN 2027 · SUNDAY',
    ev2Title: 'Shagun &amp; Dinner',
    ev2Time: '6:00 PM IST',
    ev2Venue: 'Ranjit Resort, Bas Stand, Kathua',
    ev3Date: 'JAN 2027 · MONDAY',
    ev3Title: 'Sehra Bandi',
    ev3Time: '4:00 PM IST',
    ev3Venue: 'Residence, Ward No. 10, Kathua (J&amp;K)',
    ev4Date: 'JAN 2027 · MONDAY',
    ev4Title: 'Departure of Barat',
    ev4Time: '6:00 PM IST',
    ev4Venue: "Venue: Mamta's Palace, Surajpur, Mohtali, HP",
    addCal: 'Add to Calendar',
    openMaps: 'Open in Maps',
    galleryTitle: 'Captured in Gold',
    gallerySub:
      'Drag to glide through the portrait frames — curated placeholders ready for your photographs.',
    countdownTitle: 'Counting Down to Forever',
    days: 'DAYS',
    hrs: 'HRS',
    min: 'MIN',
    sec: 'SEC',
    countdownDone: 'The celebration has begun.',
    callBtn: 'Call',
    whatsappBtn: 'RSVP on WhatsApp',
    shareInvite: 'Share Invitation',
    compliments: 'With best compliments: Gupta Family',
    closingLine: "We can't wait to celebrate with you.",
    dockEvents: 'Events',
    dockTime: 'Timer',
    dockRsvp: 'R.S.V.P.'
  },
  hi: {
    loaderCaption: 'कृपया प्रतीक्षा करें, एक शाही निमन्त्रण खुल रहा है',
    soundOff: 'ध्वनि',
    soundOn: 'सक्रिय',
    shareBtn: 'साझा करें',
    familyInvites: 'गुप्ता परिवार आपका हार्दिक स्वागत करता है',
    tapDoors: 'प्रवेश के लिए द्वार पर स्पर्श करें',
    tapFireworks: 'आतिशबाज़ी के लिए मुहर छुएँ',
    skipIntro: 'आगे बढ़ें →',
    scrollCue: 'यात्रा के लिए स्क्रॉल करें',
    sec01: 'दिव्य आशीर्वाद',
    sec02: 'शाही निमन्त्रण',
    sec03: 'शुभ परिणय',
    sec04: 'मांगलिक कार्यक्रम',
    sec05: 'प्री-वेडिंग झलकियाँ',
    sec06: 'शुभ मुहूर्त',
    sec07: 'दर्शनाभिलाषी',
    ancestorsLine:
      'स्वर्गीय <strong>श्रीमती राम प्यारी</strong> एवं स्वर्गीय <strong>श्री कुंज लाल गुप्ता</strong> के पावन आशीर्वाद से',
    hostsLine: 'श्रीमती मीनू महाजन एवं श्री राकेश गुप्ता',
    invitationCopy:
      'अपने सुपुत्र के शुभ विवाह के पावन अवसर पर आपकी गरिमामयी उपस्थिति एवं स्नेहपूर्ण आशीर्वाद की सादर कामना करते हैं',
    brideFamily:
      'सुपुत्री श्रीमती राज कुमारी एवं श्री किशन चंद, भोजपुर, तह. इंदौरा (हि.प्र.)',
    brideResidence: 'निवास स्थान: वार्ड नं. 10, कठुआ (जम्मू एवं कश्मीर)',
    ev1Date: 'जनवरी 2027 · गुरुवार',
    ev1Title: 'सत्संग',
    ev1Time: 'दोपहर 1:00 बजे',
    ev1Venue: 'निवास स्थान, वार्ड नं. 10, कठुआ (जम्मू एवं कश्मीर)',
    ev2Date: 'जनवरी 2027 · रविवार',
    ev2Title: 'शगुन एवं प्रीतिभोज',
    ev2Time: 'सायं 6:00 बजे',
    ev2Venue: 'रणजीत रिसॉर्ट, बस स्टैंड, कठुआ',
    ev3Date: 'जनवरी 2027 · सोमवार',
    ev3Title: 'सेहरा बंदी',
    ev3Time: 'सायं 4:00 बजे',
    ev3Venue: 'निवास स्थान, वार्ड नं. 10, कठुआ (जम्मू एवं कश्मीर)',
    ev4Date: 'जनवरी 2027 · सोमवार',
    ev4Title: 'बारात प्रस्थान',
    ev4Time: 'सायं 6:00 बजे',
    ev4Venue: 'स्थान: ममता पैलेस, सूरजपुर, मोहतली, हि.प्र.',
    addCal: 'कैलेंडर में जोड़ें',
    openMaps: 'मैप में देखें',
    galleryTitle: 'स्वर्णिम स्मृतियाँ',
    gallerySub: 'चित्रों को देखने के लिए स्लाइड करें — आपके प्री-वेडिंग फ़ोटो के लिए तैयार।',
    countdownTitle: 'शुभ घड़ी की प्रतीक्षा',
    days: 'दिन',
    hrs: 'घंटे',
    min: 'मिनट',
    sec: 'सेकंड',
    countdownDone: 'उत्सव प्रारंभ हो चुका है।',
    callBtn: 'कॉल करें',
    whatsappBtn: 'WhatsApp पर RSVP',
    shareInvite: 'निमन्त्रण साझा करें',
    compliments: 'विनीत: गुप्ता परिवार',
    closingLine: 'हम आपके स्वागत की प्रतीक्षा कर रहे हैं।',
    dockEvents: 'कार्यक्रम',
    dockTime: 'मुहूर्त',
    dockRsvp: 'संपर्क'
  }
};
