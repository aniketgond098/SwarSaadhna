export interface SemiClassicalTechnique {
  id: string;
  lessonId: string;
  title: string;
  sanskritLabel: string;
  recommendedMinutes: number;
  englishSummary: string;
  hindiExplanation: string;
  hindiExample: string;
  practiceChecklist: string[];
  audioTokens: string[];
  glideMode?: boolean;
  noteDurationMs: number;
  linkedChallengeId?: string;
}

export const SEMI_CLASSICAL_TECHNIQUES: SemiClassicalTechnique[] = [
  {
    id: 'sc_meend',
    lessonId: 'sc_meend',
    title: 'Meend — Smooth Continuous Glide',
    sanskritLabel: 'मींड · Silky Pitch Connection',
    recommendedMinutes: 5,
    englishSummary:
      'Connect neighboring or distant swaras in one unbroken vowel stream without stepping mechanically.',
    hindiExplanation:
      'मींड का अर्थ है एक सुर से दूसरे सुर पर बिना टूटे, रेशम की तरह फिसलते हुए जाना। जब आप सा से रे और फिर ग तक जाते हैं, तो बीच की आवाज़ बंद नहीं होनी चाहिए — एक ही "आ..." में ऊपर बहें।',
    hindiExample:
      'उदाहरण अभ्यास (Sa → Re → Ga): सा पर 1 सेकंड टिकें, फिर रे से होते हुए धीरे ग पर फिसलें और वापस सा पर उतरें।',
    practiceChecklist: [
      'Hear the Sa -> Re -> Ga glide audio first before singing.',
      'Hold steady belly breath so the glide never breaks in the middle.',
      'Practice slow 3-second ascent and descent before tightening speed.',
    ],
    audioTokens: ['S', 'R', 'G', 'R', 'S'],
    glideMode: true,
    noteDurationMs: 1150,
    linkedChallengeId: 'l3_meend_sg',
  },
  {
    id: 'sc_murki',
    lessonId: 'sc_murki',
    title: 'Murki — Fast Delicate Vocal Turn',
    sanskritLabel: 'मुर्की · Nimble Ornamentation',
    recommendedMinutes: 5,
    englishSummary:
      'Execute crisp 3-note turns cleanly at slow speed first so fast Bollywood embellishments stay in tune.',
    hindiExplanation:
      'मुर्की 2 या 3 सुरों का छोटा, तेज़ और नाज़ुक घुमाव है जो गाने में तुरंत चमक लाता है। मुर्की का सुनहरा नियम है: पहले 50% धीमी गति में हर सुर अलग-अलग साफ़ गाएं, फिर धीरे-धीरे गति बढ़ाएं।',
    hindiExample:
      'उदाहरण अभ्यास: ग-म-ग-रे-सा या प-ध-प-म-ग को पहले "आ" में धीमे गाएं, फिर सहजता से तेज़ करें।',
    practiceChecklist: [
      'Keep the jaw and tongue relaxed — do not force speed from the throat.',
      'Ensure each note in the 3-note turn hits pitch center cleanly at slow tempo.',
      'Finish on a settled, steady target swar.',
    ],
    audioTokens: ['G', 'm', 'G', 'R', 'S', 'P', 'D', 'P', 'm', 'G'],
    noteDurationMs: 480,
  },
  {
    id: 'sc_aakar',
    lessonId: 'sc_aakar',
    title: 'Aakar — Open Vowel ("Aa") Clarity',
    sanskritLabel: 'आकार · Resonance & Open Throat',
    recommendedMinutes: 5,
    englishSummary:
      'Sing scales and patterns on pure open "Aa" instead of note names to unlock lyrical song tone.',
    hindiExplanation:
      'सरगम (सा रे ग) बोलने से व्यंजन आवाज़ को सहारा देते हैं, लेकिन गानों में लंबे अलाप और शब्द खुले "आ" पर चलते हैं। आकार का रियाज़ आवाज़ को गोलाई, गहराई और गूंज देता है।',
    hindiExample:
      'उदाहरण अभ्यास: सा-रे-ग-म-प-म-ग-रे-सा को पहले सरगम में, फिर ठीक उसी सुर पर केवल "आऽऽ..." बोलकर गाएं।',
    practiceChecklist: [
      'Drop the lower jaw comfortably (two fingers space mentally, no tension).',
      'Keep the vowel consistent ("Aa") rather than drifting into "Uh" or "O".',
      'Notice vibration resonating gently in your mouth and chest.',
    ],
    audioTokens: ['S', 'R', 'G', 'm', 'P', 'm', 'G', 'R', 'S'],
    noteDurationMs: 750,
    linkedChallengeId: 'l4_alankar_triplets',
  },
  {
    id: 'sc_alap',
    lessonId: 'sc_alap',
    title: 'Alap — Free-Rhythm Expressive Opening',
    sanskritLabel: 'आलाप · Atmosphere & Calm',
    recommendedMinutes: 5,
    englishSummary:
      'Unfold a raga or song mood calmly over the Tanpura before rhythm enters, focusing on tone and pauses.',
    hindiExplanation:
      'आलाप ताल से आज़ाद शांत विस्तार है। इसमें कोई जल्दबाज़ी नहीं होती — आप तानपूरे की गूंज में सा, रे, ग और प के बीच छोटे-छोटे सुंदर वाक्य सजाकर सुनने वाले का मन शांत करते हैं।',
    hindiExample:
      'उदाहरण अभ्यास (यमन/भूपाली रंग): मंद .नि - रे - ग - रे - सा पर शांत विराम के साथ "आ..." गाएं।',
    practiceChecklist: [
      'Let the Tanpura drone ring for 4 seconds before your first note.',
      'Leave meaningful silent pauses (2–3 seconds) between short phrases.',
      'End each phrase softly without abruptly cutting off breath.',
    ],
    audioTokens: ['.N', 'R', 'G', 'R', 'S'],
    noteDurationMs: 1350,
    linkedChallengeId: 'l7_yaman_vistaar',
  },
  {
    id: 'sc_breath',
    lessonId: 'sc_breath',
    title: 'Breath Control & Endurance',
    sanskritLabel: 'प्राण व दम · Diaphragmatic Support',
    recommendedMinutes: 5,
    englishSummary:
      'Paced airflow from the lower belly keeps long romantic lines steady and protects throat health.',
    hindiExplanation:
      'अच्छी गायकी की असली ताक़त गले में नहीं, सांस के शांत नियंत्रण में होती है। जब सांस नाभि के पास से धीरे-धीरे बराबर निकलती है, तो ऊंचे और लंबे दोनों सुर बिना थकान के निखरते हैं।',
    hindiExample:
      'उदाहरण अभ्यास: 4 सेकंड गहरी सांस लें, 2 सेकंड शांत रुकें, और 10–12 सेकंड लगातार एक बराबर सा गाएं।',
    practiceChecklist: [
      'Avoid lifting shoulders during inhalation.',
      'Pace breath output evenly in the first 3 seconds so you do not run dry early.',
      'Mark clean phrase breaks inside songs before singing.',
    ],
    audioTokens: ['S', 'P'],
    noteDurationMs: 2400,
    linkedChallengeId: 'l3_breath_sa',
  },
  {
    id: 'sc_pronunciation',
    lessonId: 'sc_pronunciation',
    title: 'Hindi Diction & Lyrical Clarity',
    sanskritLabel: 'उच्चारण व शब्द सौंदर्य',
    recommendedMinutes: 4,
    englishSummary:
      'Balance crisp Hindi/Urdu consonants with spacious vowels so words sound heartfelt and intelligible.',
    hindiExplanation:
      'बॉलीवुड और अर्ध-शास्त्रीय गीतों में सुर के साथ शब्द की सुंदरता भी ज़रूरी है। व्यंजनों (क, त, स, म) को हल्का और साफ़ बोलें, लेकिन लंबे हिस्से में हमेशा खुले स्वर (आ, ई, ऊ, ए) को बहने दें।',
    hindiExample:
      'उदाहरण अभ्यास: "स - श", "ज - ज़", और "फ - फ़" वाले शब्दों को पहले ताल में बिना सुर के साफ़ पढ़ें, फिर सुर जोड़ें।',
    practiceChecklist: [
      'Speak the line calmly at conversation pitch before singing.',
      'Finish final consonants cleanly without swallowing word endings.',
      'Keep vowel shape open even on emotional soft lines.',
    ],
    audioTokens: ['S', 'R', 'G', 'R', 'S'],
    noteDurationMs: 850,
  },
];
