export type BeatRole = 'sam' | 'tali' | 'khali' | 'beat';

export interface TaalBeatDef {
  beatNumber: number;
  bol: string;
  role: BeatRole;
  handCue: string;
}

export interface TaalDefinition {
  id: 'dadra' | 'keharwa' | 'teentaal';
  lessonId: string;
  name: string;
  beatsCount: number;
  vibhagLabel: string;
  defaultBpm: number;
  minBpm: number;
  maxBpm: number;
  bolSummary: string;
  usageSummary: string;
  hindiExplanation: string;
  thekaDistinctionHindi: string;
  clapInstructionsEnglish: string;
  beats: TaalBeatDef[];
}

export const TAAL_CATALOG: TaalDefinition[] = [
  {
    id: 'dadra',
    lessonId: 'taal_dadra',
    name: 'Dadra Taal',
    beatsCount: 6,
    vibhagLabel: '2 Vibhags (3 + 3)',
    defaultBpm: 84,
    minBpm: 50,
    maxBpm: 160,
    bolSummary: 'Dha Dhi Na | Dha Tu Na',
    usageSummary: 'Swaying 6-beat cycle common in romantic melodies, Ghazals, Bhajans, and light classical songs.',
    hindiExplanation:
      'दादरा 6 मात्रा की बहुत ही मधुर और झूलती हुई ताल है। इसमें 3-3 मात्रा के दो हिस्से होते हैं: पहली मात्रा पर "सम" (ताली) और चौथी मात्रा पर "खाली" (हाथ खोलकर इशारा) आता है।',
    thekaDistinctionHindi:
      'शास्त्रीय तबला ठेका में इसके बोल "धा धी ना | धा तू ना" होते हैं; शुरुआती ताली अभ्यास के लिए आप इसे सरल "1-2-3 (ताली), 4-5-6 (खाली)" गिनती की तरह समझ सकते हैं।',
    clapInstructionsEnglish: 'Beat 1: Clap (Sam) · Beats 2–3: Count · Beat 4: Open Hand Wave (Khali) · Beats 5–6: Count',
    beats: [
      { beatNumber: 1, bol: 'Dha', role: 'sam', handCue: 'Clap (Sam ×)' },
      { beatNumber: 2, bol: 'Dhi', role: 'beat', handCue: 'Finger 1' },
      { beatNumber: 3, bol: 'Na', role: 'beat', handCue: 'Finger 2' },
      { beatNumber: 4, bol: 'Dha', role: 'khali', handCue: 'Wave (Khali 0)' },
      { beatNumber: 5, bol: 'Tu', role: 'beat', handCue: 'Finger 1' },
      { beatNumber: 6, bol: 'Na', role: 'beat', handCue: 'Finger 2' },
    ],
  },
  {
    id: 'keharwa',
    lessonId: 'taal_keharwa',
    name: 'Keharwa Taal',
    beatsCount: 8,
    vibhagLabel: '2 Vibhags (4 + 4)',
    defaultBpm: 92,
    minBpm: 55,
    maxBpm: 175,
    bolSummary: 'Dha Ge Na Ti | Na Ka Dhi Na',
    usageSummary: 'The foundational 8-beat groove heard across the majority of Bollywood songs, folk, and Bhajans.',
    hindiExplanation:
      'कहरवा 8 मात्रा की सबसे प्रचलित बॉलीवुड ताल है। इसके 4-4 मात्रा के दो हिस्से हैं: मात्रा 1 पर सम (ताली) और मात्रा 5 पर खाली। अधिकतर फिल्मी गीतों की मुख्य लाइन मात्रा 1 पर आकर मिलती है।',
    thekaDistinctionHindi:
      'पारंपरिक ठेका बोल "धा गे न ति | न क धी न" हैं (कई लोक व फिल्मी गानों में इसके ठेके के हल्के प्रकार भी बजते हैं); शुरुआती अभ्यास के लिए 1-2-3-4 (ताली) और 5-6-7-8 (खाली) की बराबर गिनती पक्की रखें।',
    clapInstructionsEnglish: 'Beat 1: Clap (Sam) · Beats 2–4: Count · Beat 5: Open Hand Wave (Khali) · Beats 6–8: Count',
    beats: [
      { beatNumber: 1, bol: 'Dha', role: 'sam', handCue: 'Clap (Sam ×)' },
      { beatNumber: 2, bol: 'Ge', role: 'beat', handCue: 'Count 2' },
      { beatNumber: 3, bol: 'Na', role: 'beat', handCue: 'Count 3' },
      { beatNumber: 4, bol: 'Ti', role: 'beat', handCue: 'Count 4' },
      { beatNumber: 5, bol: 'Na', role: 'khali', handCue: 'Wave (Khali 0)' },
      { beatNumber: 6, bol: 'Ka', role: 'beat', handCue: 'Count 6' },
      { beatNumber: 7, bol: 'Dhi', role: 'beat', handCue: 'Count 7' },
      { beatNumber: 8, bol: 'Na', role: 'beat', handCue: 'Count 8' },
    ],
  },
  {
    id: 'teentaal',
    lessonId: 'taal_teentaal',
    name: 'Teentaal',
    beatsCount: 16,
    vibhagLabel: '4 Vibhags (4 + 4 + 4 + 4)',
    defaultBpm: 96,
    minBpm: 50,
    maxBpm: 180,
    bolSummary: 'Dha Dhin Dhin Dha | Dha Dhin Dhin Dha | Dha Tin Tin Ta | Ta Dhin Dhin Dha',
    usageSummary: 'Standard 16-beat Hindustani classical cycle for Bandishes, Alankars, and semi-classical compositions.',
    hindiExplanation:
      'तीनताल शास्त्रीय संगीत का सबसे प्रमुख 16 मात्रा का चक्र है। इसमें 4-4 मात्रा के 4 विभाग होते हैं: मात्रा 1 (सम), मात्रा 5 (दूसरी ताली), मात्रा 9 (खाली), और मात्रा 13 (तीसरी ताली)।',
    thekaDistinctionHindi:
      'शुद्ध पारंपरिक ठेका बोल "धा धिं धिं धा..." हैं। जब यह कठिन लगे, तो पहले केवल ताली-ताली-खाली-ताली (1, 5, 9, 13) का हाथ का पैटर्न पक्का करें।',
    clapInstructionsEnglish: 'Beat 1: Sam Clap (×) · Beat 5: Tali (2) · Beat 9: Wave Khali (0) · Beat 13: Tali (3)',
    beats: [
      { beatNumber: 1, bol: 'Dha', role: 'sam', handCue: 'Sam Clap (×)' },
      { beatNumber: 2, bol: 'Dhin', role: 'beat', handCue: 'Count 2' },
      { beatNumber: 3, bol: 'Dhin', role: 'beat', handCue: 'Count 3' },
      { beatNumber: 4, bol: 'Dha', role: 'beat', handCue: 'Count 4' },
      { beatNumber: 5, bol: 'Dha', role: 'tali', handCue: 'Tali 2' },
      { beatNumber: 6, bol: 'Dhin', role: 'beat', handCue: 'Count 6' },
      { beatNumber: 7, bol: 'Dhin', role: 'beat', handCue: 'Count 7' },
      { beatNumber: 8, bol: 'Dha', role: 'beat', handCue: 'Count 8' },
      { beatNumber: 9, bol: 'Dha', role: 'khali', handCue: 'Khali Wave (0)' },
      { beatNumber: 10, bol: 'Tin', role: 'beat', handCue: 'Count 10' },
      { beatNumber: 11, bol: 'Tin', role: 'beat', handCue: 'Count 11' },
      { beatNumber: 12, bol: 'Ta', role: 'beat', handCue: 'Count 12' },
      { beatNumber: 13, bol: 'Ta', role: 'tali', handCue: 'Tali 3' },
      { beatNumber: 14, bol: 'Dhin', role: 'beat', handCue: 'Count 14' },
      { beatNumber: 15, bol: 'Dhin', role: 'beat', handCue: 'Count 15' },
      { beatNumber: 16, bol: 'Dha', role: 'beat', handCue: 'Count 16' },
    ],
  },
];
