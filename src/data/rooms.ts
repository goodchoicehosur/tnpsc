import { Room } from '../types';

export const PRESET_ROOMS: Room[] = [
  {
    id: 'room-tamil-full',
    title: 'General Tamil Mastery Room',
    title_tamil: 'பொதுத்தமிழ் முழுத் தேர்வு அரங்கம்',
    description: '6th முதல் 12th வரை புதிய பாடத்திட்டம்: இலக்கியம், இலக்கணம் மற்றும் தமிழறிஞர்கள் வினாக்கள்.',
    category: 'tamil',
    subjectFilter: 'General Tamil',
    durationMinutes: 30,
    questionCount: 30,
    icon: 'BookOpen',
    badge: '100% சமச்சீர் கல்வி'
  },
  {
    id: 'room-gs-polity-history',
    title: 'General Studies Core Room',
    title_tamil: 'பொது அறிவு பிரதான அரங்கம்',
    description: 'இந்திய ஆட்சியியல் (Polity), வரலாறு (History), புவியியல் மற்றும் பொருளாதாரம்.',
    category: 'gs',
    subjectFilter: 'General Studies',
    durationMinutes: 30,
    questionCount: 30,
    icon: 'Landmark',
    badge: 'TNPSC PYQ & Syllabus'
  },
  {
    id: 'room-unit8-special',
    title: 'Unit-8 & Unit-9 Special Room',
    title_tamil: 'அலகு 8 மற்றும் 9 சிறப்பு அரங்கம்',
    description: 'தமிழ் சமுதாய வரலாறு, தொல்லியல் கண்டுபிடிப்புகள், திருக்குறள் & தமிழக வளர்ச்சி நிர்வாகம்.',
    category: 'gs',
    topicFilter: 'Unit 8: Tamil Society & Heritage',
    durationMinutes: 20,
    questionCount: 20,
    icon: 'Flame',
    badge: 'High Scoring Unit'
  },
  {
    id: 'room-maths-aptitude',
    title: 'Maths & Mental Ability Room',
    title_tamil: 'கணிதம் & திறனறிதல் அரங்கம்',
    description: 'மீ.பொ.வ, மீ.பொ.ம, சதவீதம், விகிதம், தனிவட்டி, சுருக்குதல் மற்றும் எண் தொடர்கள்.',
    category: 'maths',
    subjectFilter: 'Aptitude & Mental Ability',
    durationMinutes: 25,
    questionCount: 20,
    icon: 'Calculator',
    badge: '25/25 Target'
  },
  {
    id: 'room-full-mock',
    title: 'Grand TNPSC Full Mock Exam',
    title_tamil: 'முழு மாதிரித் தேர்வு (Full Mock Room)',
    description: 'அசல் தேர்வு முறை: 35 பொதுத்தமிழ் + 35 பொது அறிவு + 15 கணித வினாக்கள் அடங்கிய முழுத் தேர்வு.',
    category: 'mock',
    durationMinutes: 75,
    questionCount: 75,
    icon: 'Award',
    badge: 'Group 4 / Group 2'
  },
  {
    id: 'room-express-speed',
    title: 'Express 15-Min Quick Booster',
    title_tamil: '15 நிமிட விரைவுப் பயிற்சி அரங்கம்',
    description: 'அனைத்துப் பாடங்களிலிருந்தும் கலவையான 15 விரைவு வினாக்கள். தினசரி பயிற்சிக்கு ஏற்றது.',
    category: 'mock',
    durationMinutes: 15,
    questionCount: 15,
    icon: 'Zap',
    badge: 'Daily Booster'
  }
];
