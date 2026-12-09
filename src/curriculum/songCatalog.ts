export type SongCategoryId =
  | 'very_easy'
  | 'romantic_slow'
  | 'nineties_melodic'
  | 'modern_emotional'
  | 'semi_classical'
  | 'raga_based'
  | 'devotional_peaceful'
  | 'mid_tempo_groove';

export interface SongCategoryMeta {
  id: SongCategoryId;
  label: string;
  subtitle: string;
}

export const SONG_CATEGORIES: SongCategoryMeta[] = [
  { id: 'very_easy', label: 'Very Easy Beginner Songs', subtitle: 'Simple stepwise scales & gentle range' },
  { id: 'romantic_slow', label: 'Romantic Slow Melodies', subtitle: 'Smooth breath phrasing & expressive sustain' },
  { id: 'nineties_melodic', label: '90s Melodic Songs', subtitle: 'Lyrical phrasing & classic film craft' },
  { id: 'modern_emotional', label: 'Arijit / Modern Emotional', subtitle: 'Soft intimacy, dynamics & chest-to-head blend' },
  { id: 'semi_classical', label: 'Semi-Classical Bollywood', subtitle: 'Meend, Murki, Alap & classical polish' },
  { id: 'raga_based', label: 'Raga-Based Songs', subtitle: 'Film songs rooted in Hindustani raga moods' },
  { id: 'devotional_peaceful', label: 'Devotional / Peaceful Songs', subtitle: 'Calm meditative pitch stability' },
  { id: 'mid_tempo_groove', label: 'Mid-Tempo Groove Songs', subtitle: 'Crisp Keharwa timing & rhythmic clarity' },
];

export interface SongPhraseDrill {
  id: string;
  title: string;
  sectionLabel: 'Sthayi / Mukhda' | 'Antara' | 'Alaap / Ornament';
  swarTokens: string[];
  noteDurationMs: number;
  breathCue: string;
  hindiPracticeInstruction: string;
  pronunciationTip: string;
}

export interface SongEntry {
  id: string;
  title: string;
  filmOrAlbum: string;
  releaseYear: number;
  singer: string;
  composer: string;
  category: SongCategoryId;
  difficulty: 'Beginner' | 'Early Intermediate' | 'Intermediate';
  tempoLabel: 'Slow' | 'Medium' | 'Groove';
  taalName: 'Dadra (6 beats)' | 'Keharwa (8 beats)' | 'Teentaal (16 beats)';
  ragaInfo: string;
  ragaAttributionVerified: boolean;
  vocalRangeNotice: string;
  hasVerifiedRangeInfo: boolean;
  keyTechniques: string[];
  suggestedSaNote: string;
  externalListenUrl: string;
  externalListenLabel: string;
  overviewEnglish: string;
  hindiTeacherOverview: string;
  commonMistakesHindi: string;
  swaraDrills: SongPhraseDrill[];
}

export const SONG_CATALOG: SongEntry[] = [
  {
    id: 'ek-pyaar-ka-nagma',
    title: 'Ek Pyaar Ka Nagma Hai',
    filmOrAlbum: 'Shor',
    releaseYear: 1972,
    singer: 'Lata Mangeshkar, Mukesh',
    composer: 'Laxmikant–Pyarelal',
    category: 'very_easy',
    difficulty: 'Beginner',
    tempoLabel: 'Slow',
    taalName: 'Keharwa (8 beats)',
    ragaInfo: 'Not formally attributed to a single pure raga (uses mostly Shuddha & expressive touch tones)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — set your own comfortable Madhya Saptak Sa in Calibrate Sa before practicing.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Steady Sa/Pa Anchoring', 'Gentle Breath Control', 'Simple Stepwise Phrasing'],
    suggestedSaNote: 'C3 / G#3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Ek+Pyaar+Ka+Nagma+Hai+Shor+Lata+Mangeshkar+Mukesh',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'An ideal first Hindi film song built around calm, conversational melodic arches and clear steady pacing.',
    hindiTeacherOverview:
      'यह गाना शुरुआती सीखने वालों के लिए वरदान है क्योंकि इसकी चाल धीमी और बोल बिल्कुल साफ़ हैं। इसमें गले पर ज़ोर डाले बिना मध्य सप्तक के शांत सुरों का अभ्यास होता है।',
    commonMistakesHindi:
      'पंक्ति के अंत में सांस जल्दी न छोड़ें — आखिरी शब्द को धीमे विराम के साथ पूरा करें।',
    swaraDrills: [
      {
        id: 'ekp_p1',
        title: 'Phrase 1: Opening Stepwise Hum Motif',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['S', 'R', 'G', 'R', 'S', '.N', 'S'],
        noteDurationMs: 850,
        breathCue: 'Breathe quietly before Phrase 1; sustain gently through the turnaround.',
        hindiPracticeInstruction:
          'पहले सिर्फ "म्म्म्" गुनगुनाकर इन 7 स्वरों की दूरी कान में बसाएं, फिर खुले "आ" में गाएं।',
        pronunciationTip: 'Keep "Pyaar" light on the consonant cluster without squeezing the throat.',
      },
      {
        id: 'ekp_p2',
        title: 'Phrase 2: Warm Mid-Phrase Resolution',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['G', 'm', 'P', 'm', 'G', 'R', 'S'],
        noteDurationMs: 850,
        breathCue: 'Take a fresh belly breath; relax jaw on Ma to Ga descent.',
        hindiPracticeInstruction:
          'प से नीचे सा तक उतरते समय हर सुर पर बराबर वजन रखें, नीचे गिरने न दें।',
        pronunciationTip: 'Round the vowel softly on sustained endings.',
      },
      {
        id: 'ekp_p3',
        title: 'Phrase 3: Upper Lift Exercise (Antara Contour)',
        sectionLabel: 'Antara',
        swarTokens: ['P', 'D', 'N', "S'", 'N', 'D', 'P'],
        noteDurationMs: 820,
        breathCue: 'Support from lower belly as you ascend toward Taar Sa.',
        hindiPracticeInstruction:
          'प से सां तक चढ़ते समय आवाज़ को हल्का और आगे की तरफ रखें, चिल्लाएं नहीं।',
        pronunciationTip: 'Maintain clean crisp vowel openness on high syllables.',
      },
    ],
  },
  {
    id: 'lag-ja-gale',
    title: 'Lag Ja Gale',
    filmOrAlbum: 'Woh Kaun Thi?',
    releaseYear: 1964,
    singer: 'Lata Mangeshkar',
    composer: 'Madan Mohan',
    category: 'romantic_slow',
    difficulty: 'Early Intermediate',
    tempoLabel: 'Slow',
    taalName: 'Dadra (6 beats)',
    ragaInfo: 'Commonly associated with Pahadi-inspired folk/light-classical colors (not a strict classical bandish)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — includes expressive upper-middle climbs; adjust Sa comfortably lower if high phrases feel tight.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Dadra Sway', 'Meend Glides', 'Soft Intimate Tone', 'Bhav Expression'],
    suggestedSaNote: 'C#3 / A3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Lag+Ja+Gale+Woh+Kaun+Thi+Lata+Mangeshkar',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'A timeless study in slow 6-beat Dadra swaying, connected Meend phrasing, and delicate romantic restraint.',
    hindiTeacherOverview:
      '"लग जा गले" में दादरा (6 मात्रा) का सुंदर झूला और मींड की मिठास है। इस गाने को ज़ोर से नहीं, बल्कि बेहद नर्म और दिल से गाया जाता है।',
    commonMistakesHindi:
      'जल्दीबाज़ी में दादरा की 6 मात्राओं का झूला न तोड़ें और ऊंचे सुर पर गला न कसें।',
    swaraDrills: [
      {
        id: 'ljg_p1',
        title: 'Phrase 1: Gentle Dadra Opening Arc',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['S', 'R', 'G', 'P', 'G', 'R', 'S'],
        noteDurationMs: 920,
        breathCue: 'Feel 1-2-3 | 4-5-6 sway internally before singing.',
        hindiPracticeInstruction:
          'सा-रे-ग-प की इस मीठी चढ़ाई को बिना झटके, रेशम की तरह जोड़कर गाएं।',
        pronunciationTip: 'Soften final consonants gently on sustained words.',
      },
      {
        id: 'ljg_p2',
        title: 'Phrase 2: Soft Meend Caress',
        sectionLabel: 'Alaap / Ornament',
        swarTokens: ['P', 'G', 'm', 'G', 'R', 'S'],
        noteDurationMs: 950,
        breathCue: 'Breathe softly at the comma; let pitch taper gracefully.',
        hindiPracticeInstruction:
          'प से ग और फिर रे-सा पर आते समय कोमल भावना रखें, बहुत धीमी सांस खर्च करें।',
        pronunciationTip: 'Avoid hard glottal stops between vowel phrases.',
      },
      {
        id: 'ljg_p3',
        title: 'Phrase 3: Expressive Peak Contour',
        sectionLabel: 'Antara',
        swarTokens: ['G', 'P', 'D', "S'", 'D', 'P', 'G'],
        noteDurationMs: 900,
        breathCue: 'Full quiet breath before lifting into Dha and Taar Sa.',
        hindiPracticeInstruction:
          'पहले सिर्फ प-ध-सां का मींड धीमी स्पीड में अभ्यास करें, फिर पूरी पंक्ति जोड़ें।',
        pronunciationTip: 'Keep the jaw relaxed on upper-register vowels.',
      },
    ],
  },
  {
    id: 'pehla-nasha',
    title: 'Pehla Nasha',
    filmOrAlbum: 'Jo Jeeta Wohi Sikandar',
    releaseYear: 1992,
    singer: 'Udit Narayan, Sadhana Sargam',
    composer: 'Jatin–Lalit',
    category: 'nineties_melodic',
    difficulty: 'Beginner',
    tempoLabel: 'Slow',
    taalName: 'Dadra (6 beats)',
    ragaInfo: 'Not formally attributed to a raga (bright Shuddha-leaning romantic film composition)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — friendly beginner range when tuned to a comfortable Madhya Sa.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Alap Style Intro', 'Lyrical 90s Phrasing', 'Steady Tempo Transitions'],
    suggestedSaNote: 'C3 / G#3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Pehla+Nasha+Jo+Jeeta+Wohi+Sikandar',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'An approachable 90s classic combining a dreamy unmeasured intro feeling with smooth 6-beat Dadra phrases.',
    hindiTeacherOverview:
      '90 के दशक का यह मधुर गीत शुरुआती अभ्यास के लिए बहुत अच्छा है। इसके सुर सीधे और खुले हैं, और दादरा की चाल इसे बहुत लयात्मक बनाती है।',
    commonMistakesHindi:
      'गाने की शुरुआत वाले शांत हिस्से को तेज़ न करें; ताल शुरू होने से पहले आराम से ठहरें।',
    swaraDrills: [
      {
        id: 'pn_p1',
        title: 'Phrase 1: Open Dreamy Alap Exercise',
        sectionLabel: 'Alaap / Ornament',
        swarTokens: ['S', 'G', 'P', 'm', 'G', 'R', 'S'],
        noteDurationMs: 1000,
        breathCue: 'Take a deep slow breath and float effortlessly across Ga and Pa.',
        hindiPracticeInstruction:
          'शुरुआती हिस्से को आकार में शांत हवा की तरह बहाकर गाएं, जैसे सुबह की ताज़ी हवा।',
        pronunciationTip: 'Deliver gentle consonants without clipping vowel warmth.',
      },
      {
        id: 'pn_p2',
        title: 'Phrase 2: Lyrical 6-Beat Hook Contour',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['G', 'R', 'G', 'm', 'P', 'G', 'R', 'S'],
        noteDurationMs: 780,
        breathCue: 'Tap 1-2-3 | 4-5-6 quietly while singing the phrase.',
        hindiPracticeInstruction:
          'दादरा ताल के 6 कदमों पर बराबर बैठकर यह पंक्ति 4 बार दोहराएं।',
        pronunciationTip: 'Keep "sh" and "s" sounds smooth and soft.',
      },
    ],
  },
  {
    id: 'tum-hi-ho',
    title: 'Tum Hi Ho',
    filmOrAlbum: 'Aashiqui 2',
    releaseYear: 2013,
    singer: 'Arijit Singh',
    composer: 'Mithoon',
    category: 'modern_emotional',
    difficulty: 'Early Intermediate',
    tempoLabel: 'Slow',
    taalName: 'Keharwa (8 beats)',
    ragaInfo: 'Not a classical raga (contemporary minor-mood Bollywood scale using Komal ga, dha, ni colors)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — modern ballad with quiet low verses and emotional upper-octave chorus; choose Sa slightly lower if verses strain.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Komal Emotional Colors', 'Dynamics (Soft to Strong)', 'Modern Breath Control'],
    suggestedSaNote: 'C3 / G#3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Tum+Hi+Ho+Aashiqui+2+Arijit+Singh',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'Train modern Arijit-style emotional restraint: hushed intimate verses building cleanly into an open chorus.',
    hindiTeacherOverview:
      'आधुनिक इमोशनल गानों में आवाज़ की कोमलता और भावना का उतार-चढ़ाव बहुत मायने रखता है। यहाँ कोमल ग॒ और कोमल ध॒ के साथ धीमे से ऊंचे भाव तक जाना सीखेंगे।',
    commonMistakesHindi:
      'शुरुआत में बहुत हवादार (breathy) न गाएं कि सुर बेसुरा लगे, और ऊंचे अंतरे पर गला न दबाएं।',
    swaraDrills: [
      {
        id: 'thh_p1',
        title: 'Phrase 1: Intimate Minor Grounding',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['S', 'R', 'g', 'R', 'S', '.n', 'S'],
        noteDurationMs: 880,
        breathCue: 'Keep 40% gentle volume with full belly support.',
        hindiPracticeInstruction:
          'कोमल ग॒ और कोमल .नि॒ पर बहुत नर्म ठहराव दें — आवाज़ दिल के करीब रखें।',
        pronunciationTip: 'Soften ending syllables so lines connect emotionally.',
      },
      {
        id: 'thh_p2',
        title: 'Phrase 2: Emotional Dynamic Lift',
        sectionLabel: 'Antara',
        swarTokens: ['g', 'm', 'P', 'd', 'P', 'm', 'g', 'R', 'S'],
        noteDurationMs: 800,
        breathCue: 'Breathe quietly before climbing; avoid pushing throat volume abruptly.',
        hindiPracticeInstruction:
          'म-प-ध॒ पर हल्की चमक बढ़ाएं और उतरते समय शांत होकर सा पर लौटें।',
        pronunciationTip: 'Keep vowels open ("Aa/Oo") when singing higher emotional lines.',
      },
    ],
  },
  {
    id: 'mohe-rang-do-laal',
    title: 'Mohe Rang Do Laal',
    filmOrAlbum: 'Bajirao Mastani',
    releaseYear: 2015,
    singer: 'Shreya Ghoshal, Pandit Birju Maharaj',
    composer: 'Sanjay Leela Bhansali',
    category: 'semi_classical',
    difficulty: 'Intermediate',
    tempoLabel: 'Medium',
    taalName: 'Keharwa (8 beats)',
    ragaInfo: 'Widely noted for rich Hindustani semi-classical colors (Yaman/Kalyan-like expressive touches)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — features delicate Murki turns and wide dynamic phrasing; practice tricky turns at half-speed first.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Murki Ornaments', 'Meend Connection', 'Semi-Classical Bhav'],
    suggestedSaNote: 'C3 / A3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Mohe+Rang+Do+Laal+Bajirao+Mastani+Shreya+Ghoshal',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'A flagship modern semi-classical Bollywood piece teaching delicate Murki turns, poise, and rhythmic grace.',
    hindiTeacherOverview:
      'यह अर्ध-शास्त्रीय बॉलीवुड गायकी का शानदार उदाहरण है। इसमें धीमे-धीमे सुंदर मुर्कियां और शास्त्रीय ठहराव दोनों मिलते हैं। पहले गति आधी रखकर हर सुर साफ़ करें।',
    commonMistakesHindi:
      'तेज़ मुर्की की नकल करने में सुरों को गोल-मोल न करें — धीमी गति में तीन-तीन सुर साफ़ बोलें।',
    swaraDrills: [
      {
        id: 'mrdl_p1',
        title: 'Phrase 1: Graceful Yaman-Style Entrance',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['.N', 'R', 'G', 'M', 'G', 'R', 'S'],
        noteDurationMs: 850,
        breathCue: 'Touch Mandra Ni softly and glide into Re and Ga.',
        hindiPracticeInstruction:
          'मंद .नि से शुरू करके तीव्र म॑ तक बिल्कुल शांत शास्त्रीय अंदाज़ में चलें।',
        pronunciationTip: 'Pronounce "Laal" with a spacious, resonant vowel.',
      },
      {
        id: 'mrdl_p2',
        title: 'Phrase 2: Slow Semi-Classical Murki Turn Drill',
        sectionLabel: 'Alaap / Ornament',
        swarTokens: ['G', 'M', 'P', 'M', 'G', 'R', 'G', 'R', 'S'],
        noteDurationMs: 560,
        breathCue: 'Keep abdominal support steady; let only the voice turn lightly.',
        hindiPracticeInstruction:
          'प-म॑-ग और ग-रे-सा के छोटे घुमाव को पहले बहुत धीरे और स्पष्ट आकार में साधें।',
        pronunciationTip: 'Avoid tension in the tongue root during quick turns.',
      },
    ],
  },
  {
    id: 'aaja-re-pardesi',
    title: 'Aaja Re Pardesi',
    filmOrAlbum: 'Madhumati',
    releaseYear: 1958,
    singer: 'Lata Mangeshkar',
    composer: 'Salil Chowdhury',
    category: 'raga_based',
    difficulty: 'Early Intermediate',
    tempoLabel: 'Medium',
    taalName: 'Dadra (6 beats)',
    ragaInfo: 'Widely cited in Indian music pedagogy for Bhimpalasi-like Komal ga & Komal ni colors',
    ragaAttributionVerified: true,
    vocalRangeNotice: 'Not verified — expressive ascent to upper octave; start with comfortable Sa and sing upper phrases lightly.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Komal ga & ni Intonation', '6-Beat Calling Phrases', 'Meend'],
    suggestedSaNote: 'C3 / A3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Aaja+Re+Pardesi+Madhumati+Lata+Mangeshkar',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'Explore yearning Bhimpalasi-hued Komal ga and Komal ni intervals set over an iconic calling cadence.',
    hindiTeacherOverview:
      'यह कालजयी गीत भीमपलासी के भाव — कोमल ग॒ और कोमल नि॒ की पुकार — को बहुत सरल ढंग से समझाता है। इसमें सुरों की पुकार और मींड दोनों का सुंदर अभ्यास होता है।',
    commonMistakesHindi:
      'ऊंची पुकार में सुर को तीखा (Sharp) न खींचें — कोमल ग॒ और नि॒ की नर्मी बचाकर रखें।',
    swaraDrills: [
      {
        id: 'arp_p1',
        title: 'Phrase 1: Classic Calling Arc (.n S g m P)',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['.n', 'S', 'g', 'm', 'P', 'm', 'g', 'R', 'S'],
        noteDurationMs: 820,
        breathCue: 'Feel the pull from .ni -> Sa -> ga -> ma -> Pa.',
        hindiPracticeInstruction:
          'कोमल .नि॒ से सा-ग॒-म-प तक पुकार के भाव में चलें और उतरते समय ग॒-रे-सा मुलायम रखें।',
        pronunciationTip: 'Sustain open vowels evenly without tightening the neck.',
      },
      {
        id: 'arp_p2',
        title: 'Phrase 2: Upper Call Motif',
        sectionLabel: 'Antara',
        swarTokens: ['m', 'P', 'n', "S'", 'n', 'D', 'P'],
        noteDurationMs: 820,
        breathCue: 'Breathe silently before ma-Pa-ni-Sa ascent.',
        hindiPracticeInstruction:
          'म-प-नि॒-सां को हल्के हेड-रिसोनेंस में लेकर आएं, आवाज़ को मोटा या भारी न करें।',
        pronunciationTip: 'Keep open jaw alignment on high syllables.',
      },
    ],
  },
  {
    id: 'teri-hai-zameen',
    title: 'Teri Hai Zameen Tera Aasman',
    filmOrAlbum: 'The Burning Train',
    releaseYear: 1980,
    singer: 'Padmini Kolhapure, Sushma Shrestha',
    composer: 'R. D. Burman',
    category: 'devotional_peaceful',
    difficulty: 'Beginner',
    tempoLabel: 'Slow',
    taalName: 'Dadra (6 beats)',
    ragaInfo: 'Not formally attributed (peaceful prayer melody rooted in clean, accessible beginner intervals)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — comfortable narrow-to-moderate beginner range ideal for calm morning practice.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Pure Shuddha Pitch', 'Calm Breath Control', 'Steady Dadra Pulse'],
    suggestedSaNote: 'C#3 / A3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Teri+Hai+Zameen+Tera+Aasman+Burning+Train',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'A serene, uplifting prayer song perfect for stabilizing pitch accuracy and peaceful morning breathing.',
    hindiTeacherOverview:
      'यह शांत और भक्तिमय प्रार्थना गीत सुबह के रियाज़ और सुरों को साफ़ करने के लिए बेहतरीन है। इसके छोटे वाक्य नए विद्यार्थियों को जल्दी आत्मविश्वास देते हैं।',
    commonMistakesHindi:
      'आसान समझकर ताल न छोड़ें — 6 मात्रा की शांत गति में हर पंक्ति को पूरा सम्मान दें।',
    swaraDrills: [
      {
        id: 'thz_p1',
        title: 'Phrase 1: Peaceful Invocation Contour',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['S', 'R', 'G', 'G', 'm', 'G', 'R', 'S'],
        noteDurationMs: 880,
        breathCue: 'Breathe gently between lines; sing with calm sincerity.',
        hindiPracticeInstruction:
          'सरल सा-रे-ग-म-ग-रे-सा पैटर्न को बिल्कुल साफ और बिना कंपन के गाएं।',
        pronunciationTip: 'Articulate "Zameen" clearly with gentle warmth.',
      },
      {
        id: 'thz_p2',
        title: 'Phrase 2: Gentle Fifth Lift',
        sectionLabel: 'Antara',
        swarTokens: ['G', 'm', 'P', 'P', 'D', 'P', 'm', 'G'],
        noteDurationMs: 880,
        breathCue: 'Relax shoulders as melody lifts softly to Pancham and Dha.',
        hindiPracticeInstruction:
          'प और ध पर ठहराव दें और फिर म-ग पर कोमलता से नीचे उतरें।',
        pronunciationTip: 'Keep every syllable unhurried and even.',
      },
    ],
  },
  {
    id: 'chura-liya-hai',
    title: 'Chura Liya Hai Tumne Jo Dil Ko',
    filmOrAlbum: 'Yaadon Ki Baaraat',
    releaseYear: 1973,
    singer: 'Asha Bhosle, Mohammed Rafi',
    composer: 'R. D. Burman',
    category: 'mid_tempo_groove',
    difficulty: 'Beginner',
    tempoLabel: 'Groove',
    taalName: 'Keharwa (8 beats)',
    ragaInfo: 'Not formally attributed (classic groove-driven Bollywood composition with crisp rhythmic phrasing)',
    ragaAttributionVerified: false,
    vocalRangeNotice: 'Not verified — friendly range with crisp rhythmic accents; great for Keharwa timing practice.',
    hasVerifiedRangeInfo: false,
    keyTechniques: ['Keharwa Groove Locking', 'Crisp Syllable Diction', 'Clean Interval Jumps'],
    suggestedSaNote: 'C3 / G#3',
    externalListenUrl: 'https://www.youtube.com/results?search_query=Chura+Liya+Hai+Tumne+Yaadon+Ki+Baaraat',
    externalListenLabel: 'Listen via Official YouTube Search',
    overviewEnglish: 'Build rhythmic precision, crisp consonant articulation, and playful 8-beat Keharwa groove.',
    hindiTeacherOverview:
      'यह सदाबहार गीत लय और ताज़गी सिखाता है। 8 मात्रा के कहरवा में शब्दों को फुर्ती और मुस्कुराहट के साथ कैसे बिठाते हैं, इसका सबसे मज़ेदार अभ्यास यही है।',
    commonMistakesHindi:
      'लय में आने वाले छोटे विराम (rests) को खाएं नहीं — बीच के खाली हिस्से को भी महसूस करें।',
    swaraDrills: [
      {
        id: 'clh_p1',
        title: 'Phrase 1: Crisp Rhythmic Hook Pattern',
        sectionLabel: 'Sthayi / Mukhda',
        swarTokens: ['S', 'G', 'P', 'D', 'P', 'G', 'R', 'S'],
        noteDurationMs: 680,
        breathCue: 'Lock into Keharwa 1-2-3-4 | 5-6-7-8 beat cycle.',
        hindiPracticeInstruction:
          'कहरवा 90 BPM पर चलाकर हर बीट के साथ फुर्तीले और साफ सुर गाएं।',
        pronunciationTip: 'Articulate consonants lightly without interrupting groove momentum.',
      },
      {
        id: 'clh_p2',
        title: 'Phrase 2: Playful Call & Return',
        sectionLabel: 'Antara',
        swarTokens: ['G', 'm', 'P', 'D', 'n', 'D', 'P', 'm', 'G'],
        noteDurationMs: 680,
        breathCue: 'Quick quiet sip of breath between rhythmic sentences.',
        hindiPracticeInstruction:
          'चढ़ाव और उतार में हल्का उछाल रखें ताकि गाने में खुशी और रफ़्तार बनी रहे।',
        pronunciationTip: 'Keep phrases bouncy and light rather than heavy.',
      },
    ],
  },
];
