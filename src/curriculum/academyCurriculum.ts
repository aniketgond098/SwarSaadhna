export type SupportedLessonLanguage = 'hi';

export interface AcademyLesson {
  id: string;
  week: number;
  title: string;
  objective: string;
  estimatedMinutes: number;
  revisionTask: string;
  hindiExplanation: string;
  hindiGuidedTip: string;
  explanations: Record<SupportedLessonLanguage, string>;
  audioTokens?: string[];
  noteDurationMs?: number;
  linkedChallengeId?: string;
  linkedSongId?: string;
  linkedTaalId?: 'dadra' | 'keharwa' | 'teentaal';
  linkedSemiClassicalId?: string;
}

export interface AcademyModule {
  week: number;
  title: string;
  phaseLabel: string;
  englishSummary: string;
  hindiOverview: string;
  lessons: AcademyLesson[];
}

export const ACADEMY_MODULES: AcademyModule[] = [
  {
    week: 1,
    title: 'Foundation of Voice & Swara',
    phaseLabel: 'Phase 1 · Posture, Breath & Sa',
    englishSummary: 'Build calm sitting posture, natural diaphragmatic breath, and discover your comfortable tonic Sa.',
    hindiOverview: 'इस पहले सप्ताह में हम आवाज़ की सही नींव रखेंगे — आराम से बैठना, गहरी सांस लेना और अपने आरामदायक सा (Sa) को महसूस करना।',
    lessons: [
      {
        id: 'w1_posture',
        week: 1,
        title: 'Singing Posture & Relaxation',
        objective: 'Sit upright with relaxed shoulders, jaw, and neck so your breath flows freely.',
        estimatedMinutes: 5,
        revisionTask: 'Check shoulder and jaw tension once before every Riyaz session.',
        hindiExplanation:
          'सीधी लेकिन ढीली रीढ़ के साथ बैठें। कंधे ऊपर न उठाएं और जबड़े को बिल्कुल आराम में रखें। गला तब मीठा और खुला बोलता है जब गर्दन और छाती पर कोई दबाव न हो।',
        hindiGuidedTip: 'गाने से पहले 3 बार कंधे पीछे घुमाकर ढीला छोड़ें।',
        explanations: {
          hi: 'सीधी लेकिन ढीली रीढ़ के साथ बैठें। कंधे ऊपर न उठाएं और जबड़े को बिल्कुल आराम में रखें। गला तब मीठा और खुला बोलता है जब गर्दन और छाती पर कोई दबाव न हो।',
        },
      },
      {
        id: 'w1_breathing',
        week: 1,
        title: 'Abdominal Breathing Basics',
        objective: 'Practice silent nasal inhalation that expands the lower belly without lifting the chest.',
        estimatedMinutes: 6,
        revisionTask: 'Do 5 slow belly-breath cycles with a soft "Ssss" exhale.',
        hindiExplanation:
          'सांस लेते समय छाती या कंधे ऊपर न खींचें, बल्कि नाभि के पास पेट को हल्का बाहर आने दें। धीरे-धीरे मुंह से "स्स..." की आवाज़ के साथ सांस छोड़ें। यही शांत नियंत्रण लंबे सुर पकड़ने की ताक़त देता है।',
        hindiGuidedTip: 'पेट पर हाथ रखकर महसूस करें कि सांस अंदर जाते समय हाथ बाहर आता है।',
        explanations: {
          hi: 'सांस लेते समय छाती या कंधे ऊपर न खींचें, बल्कि नाभि के पास पेट को हल्का बाहर आने दें। धीरे-धीरे मुंह से "स्स..." की आवाज़ के साथ सांस छोड़ें। यही शांत नियंत्रण लंबे सुर पकड़ने की ताक़त देता है।',
        },
      },
      {
        id: 'w1_hum_om',
        week: 1,
        title: 'Humming & Omkar Warm-up',
        objective: 'Warm up vocal cords gently with closed-lip Bhramari humming and soft Om resonance.',
        estimatedMinutes: 6,
        revisionTask: 'Hum softly on your Sa for 4 gentle breaths.',
        hindiExplanation:
          'होंठ हल्के से बंद रखकर "म्म्म..." गुनगुनाएं और होंठों पर हल्का कंपन महसूस करें। फिर "ओऽऽम्" बोलकर आवाज़ को बिना ज़ोर लगाए खोलें। यह सुबह के गले को बिना थकाए तैयार करता है।',
        hindiGuidedTip: 'आवाज़ ज़्यादा ज़ोर से नहीं, बिल्कुल आराम से मखमली रखें।',
        explanations: {
          hi: 'होंठ हल्के से बंद रखकर "म्म्म..." गुनगुनाएं और होंठों पर हल्का कंपन महसूस करें। फिर "ओऽऽम्" बोलकर आवाज़ को बिना ज़ोर लगाए खोलें। यह सुबह के गले को बिना थकाए तैयार करता है।',
        },
        audioTokens: ['S'],
        noteDurationMs: 2400,
      },
      {
        id: 'w1_what_is_sa',
        week: 1,
        title: 'Understanding Your Tonic (Sa)',
        objective: 'Hear how Sa acts as the home note relative to which all other swaras and film melodies exist.',
        estimatedMinutes: 5,
        revisionTask: 'Play your Tanpura Sa and match it softly before starting any exercise.',
        hindiExplanation:
          'सा (षड्ज) आपके संगीत का घर है। बॉलीवुड का कोई भी गाना हो या राग, बाकी सभी सुर इसी सा से अपनी दूरी बनाते हैं। आपका सा वही होना चाहिए जहाँ नीचे "प" और ऊपर "सां" आराम से गले में आए।',
        hindiGuidedTip: 'नीचे "Hear Sa" दबाकर पहले मन में सुनें, फिर गुनगुनाएं।',
        explanations: {
          hi: 'सा (षड्ज) आपके संगीत का घर है। बॉलीवुड का कोई भी गाना हो या राग, बाकी सभी सुर इसी सा से अपनी दूरी बनाते हैं। आपका सा वही होना चाहिए जहाँ नीचे "प" और ऊपर "सां" आराम से गले में आए।',
        },
        audioTokens: ['S', '.P', 'S'],
        noteDurationMs: 1400,
      },
      {
        id: 'w1_hold_sa',
        week: 1,
        title: 'Holding a Steady Sa',
        objective: 'Sustain Sa cleanly against the Tanpura without wavering or pushing.',
        estimatedMinutes: 8,
        revisionTask: 'Hold steady Sa 5 times for at least 5 seconds each.',
        hindiExplanation:
          'तानपूरे के साथ सा को सीधी रेखा की तरह टिकाकर रखें — न ऊपर भागने दें, न नीचे गिरने दें। अगर माइक है तो लाइव पिच ग्राफ पर अपनी लकीर सीधी देखें, या बिना माइक सिर्फ कान से तानपूरे में आवाज़ मिलाएं।',
        hindiGuidedTip: 'सुर हिलने लगे तो नया नोट पकड़ने से बेहतर है सांस रोककर दोबारा शांत सा लगाएं।',
        explanations: {
          hi: 'तानपूरे के साथ सा को सीधी रेखा की तरह टिकाकर रखें — न ऊपर भागने दें, न नीचे गिरने दें। अगर माइक है तो लाइव पिच ग्राफ पर अपनी लकीर सीधी देखें, या बिना माइक सिर्फ कान से तानपूरे में आवाज़ मिलाएं।',
        },
        audioTokens: ['S'],
        noteDurationMs: 2500,
        linkedChallengeId: 'l1_sa',
      },
    ],
  },
  {
    week: 2,
    title: 'Introduction to 7 Shuddha Swaras',
    phaseLabel: 'Phase 1 · Pure Scale Awareness',
    englishSummary: 'Meet the 7 Shuddha swaras, train ear recognition, and navigate lower, middle, and upper octaves.',
    hindiOverview: 'दूसरे सप्ताह में आप सात शुद्ध सुरों (सा रे ग म प ध नि) की पहचान, तीनों सप्तक और आरोह-अवरोह सीखेंगे।',
    lessons: [
      {
        id: 'w2_seven_swaras',
        week: 2,
        title: 'Meet Sa, Re, Ga, Ma, Pa, Dha, Ni',
        objective: 'Listen and sing each of the 7 Shuddha swaras slowly with clear pronunciation.',
        estimatedMinutes: 8,
        revisionTask: 'Listen to each individual swar button and hum it back calmly.',
        hindiExplanation:
          'सा, रे, ग, म, प, ध, नि — ये सात शुद्ध सुर संगीत की सात सीढ़ियाँ हैं। इनमें सा और प अचल हैं (कभी बदलते नहीं), जबकि रे ग म ध नि आगे चलकर कोमल या तीव्र रूप लेते हैं।',
        hindiGuidedTip: 'हर सुर को अलग-अलग साफ बोलें, जल्दीबाज़ी में सुर मिलाकर न निकलें।',
        explanations: {
          hi: 'सा, रे, ग, म, प, ध, नि — ये सात शुद्ध सुर संगीत की सात सीढ़ियाँ हैं। इनमें सा और प अचल हैं (कभी बदलते नहीं), जबकि रे ग म ध नि आगे चलकर कोमल या तीव्र रूप लेते हैं।',
        },
        audioTokens: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
        noteDurationMs: 950,
        linkedChallengeId: 'l1_pa',
      },
      {
        id: 'w2_ear_recognition',
        week: 2,
        title: 'Swar Recognition & Ear Listening',
        objective: 'Hear Sa and Pa as anchor intervals and distinguish Ga vs Ma in the middle octave.',
        estimatedMinutes: 7,
        revisionTask: 'Play Sa -> Ga -> Pa and notice how stable Pa sounds against the Tanpura.',
        hindiExplanation:
          'अच्छा गायक पहले कान से सुनता है, फिर गले से गाता है। जब आप सा से सीधे प पर जाते हैं तो एक खुली गूंज सुनाई देती है। पहले सुनकर मन में सुर की तस्वीर बनाएं, फिर मुंह से बोलें।',
        hindiGuidedTip: 'आंखें बंद करके सिर्फ "सा - ग - प" सुनें और उसकी गूंज पहचानें।',
        explanations: {
          hi: 'अच्छा गायक पहले कान से सुनता है, फिर गले से गाता है। जब आप सा से सीधे प पर जाते हैं तो एक खुली गूंज सुनाई देती है। पहले सुनकर मन में सुर की तस्वीर बनाएं, फिर मुंह से बोलें।',
        },
        audioTokens: ['S', 'G', 'P', 'G', 'S'],
        noteDurationMs: 1100,
      },
      {
        id: 'w2_three_saptaks',
        week: 2,
        title: 'Mandra, Madhya & Taar Saptak',
        objective: 'Understand the 3 octaves: chest-warm Mandra, speaking Madhya, and bright Taar.',
        estimatedMinutes: 7,
        revisionTask: 'Sing .P .D .N S cleanly to feel lower chest resonance.',
        hindiExplanation:
          'मंद सप्तक (.नि .ध .प) में आवाज़ छाती के निचले हिस्से से भारी निकलती है। मध्य सप्तक (सा रे ग...) आपकी सामान्य आरामदायक आवाज़ है। तार सप्तक (सां रें...) ऊपर की ओर हल्का और चमकीला होता है — गले को कसें नहीं, आवाज़ को माथे की ओर आगे महसूस करें।',
        hindiGuidedTip: 'तार सप्तक में चिल्लाने के बजाय आवाज़ को हल्का और आगे की तरफ रखें।',
        explanations: {
          hi: 'मंद सप्तक (.नि .ध .प) में आवाज़ छाती के निचले हिस्से से भारी निकलती है। मध्य सप्तक (सा रे ग...) आपकी सामान्य आरामदायक आवाज़ है। तार सप्तक (सां रें...) ऊपर की ओर हल्का और चमकीला होता है — गले को कसें नहीं, आवाज़ को माथे की ओर आगे महसूस करें।',
        },
        audioTokens: ['.P', '.N', 'S', 'P', "S'"],
        noteDurationMs: 1150,
      },
      {
        id: 'w2_aroha_avroha',
        week: 2,
        title: 'Basic Aroha and Avroha',
        objective: 'Ascend smoothly S R G m P D N S\' and descend cleanly back to Sa.',
        estimatedMinutes: 8,
        revisionTask: 'Sing full Aroha-Avroha 3 times at slow tempo without going flat on descent.',
        hindiExplanation:
          'नीचे से ऊपर जाने को आरोह (S R G m P D N S\') और ऊपर से नीचे आने को अवरोह (S\' N D P m G R S) कहते हैं। अक्सर नए सीखने वाले नीचे उतरते समय सुर ढीला छोड़ देते हैं — अवरोह में भी हर सीढ़ी उतनी ही साफ़ रखें।',
        hindiGuidedTip: 'ग और म के बीच आधा कदम है, म के बाद प पर ध्यान से जाएं।',
        explanations: {
          hi: 'नीचे से ऊपर जाने को आरोह (S R G m P D N S\') और ऊपर से नीचे आने को अवरोह (S\' N D P m G R S) कहते हैं। अक्सर नए सीखने वाले नीचे उतरते समय सुर ढीला छोड़ देते हैं — अवरोह में भी हर सीढ़ी उतनी ही साफ़ रखें।',
        },
        audioTokens: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'", 'N', 'D', 'P', 'm', 'G', 'R', 'S'],
        noteDurationMs: 850,
        linkedChallengeId: 'l2_aaroh',
      },
    ],
  },
  {
    week: 3,
    title: 'Swar Control & Simple Alankars',
    phaseLabel: 'Phase 1 · Agility & Aakar',
    englishSummary: 'Use symmetrical Alankars 1–5 and open Aakar vowel singing to sharpen vocal clarity and stamina.',
    hindiOverview: 'इस सप्ताह हम अलंकार 1 से 5, आकार ("आ") का अभ्यास और आवाज़ की सहनशक्ति बढ़ाएंगे।',
    lessons: [
      {
        id: 'w3_alankars_1_5',
        week: 3,
        title: 'Alankars 1–5 Patterns',
        objective: 'Practice single notes, doubles (SS RR), triplets (SRG), quads (SRGm), and pendulum patterns.',
        estimatedMinutes: 10,
        revisionTask: 'Sing Alankar 1 (pairs) and Alankar 2 (triplets) slowly in Sargam.',
        hindiExplanation:
          'अलंकार का मतलब है सुरों के सुंदर पैटर्न। जैसे सा सा, रे रे... या सा रे ग, रे ग म...। इससे गला लचीला होता है और बॉलीवुड गानों की तेज हरकतें आसानी से पकड़ में आती हैं।',
        hindiGuidedTip: 'हर दोहराए गए सुर (जैसे रे-रे) के बीच हल्का अंतर साफ सुनाई दे।',
        explanations: {
          hi: 'अलंकार का मतलब है सुरों के सुंदर पैटर्न। जैसे सा सा, रे रे... या सा रे ग, रे ग म...। इससे गला लचीला होता है और बॉलीवुड गानों की तेज हरकतें आसानी से पकड़ में आती हैं।',
        },
        audioTokens: ['S', 'R', 'R', 'G', 'G', 'm', 'm', 'P', 'P', 'D', 'D', 'N', 'N', "S'"],
        noteDurationMs: 650,
        linkedChallengeId: 'l4_alankar_pairs',
      },
      {
        id: 'w3_swar_clarity',
        week: 3,
        title: 'Swar Clarity & Steady Pitch',
        objective: 'Land cleanly on adjacent swaras without sliding unintentionally.',
        estimatedMinutes: 7,
        revisionTask: 'Practice Sa-Re-Ga-Re-Sa with crisp centers.',
        hindiExplanation:
          'जब तक आप खुद न चाहें, एक सुर से दूसरे सुर पर घिसटकर न जाएं। हर सुर के ठीक बीच में पैर रखने की आदत डालें। साफ सुर की पहचान ही गायक को तुरंत प्रोफेशनल बनाती है।',
        hindiGuidedTip: 'धीरे गाएं — तेज़ गाना बाद में अपने आप आ जाएगा।',
        explanations: {
          hi: 'जब तक आप खुद न चाहें, एक सुर से दूसरे सुर पर घिसटकर न जाएं। हर सुर के ठीक बीच में पैर रखने की आदत डालें। साफ सुर की पहचान ही गायक को तुरंत प्रोफेशनल बनाती है।',
        },
        audioTokens: ['S', 'R', 'G', 'R', 'S'],
        noteDurationMs: 1050,
        linkedChallengeId: 'l2_srg',
      },
      {
        id: 'w3_aakar_basics',
        week: 3,
        title: 'Aakar ("Aa") Singing Practice',
        objective: 'Sing Alankars on open vowel "Aa" instead of note names to prepare for real songs.',
        estimatedMinutes: 8,
        revisionTask: 'Sing 1 round in Sargam and 1 round in Aakar.',
        hindiExplanation:
          'सरगम (सा रे ग) बोलना आसान है क्योंकि व्यंजन गले को सहारा देते हैं। लेकिन गानों में लंबे शब्द खुले "आ" पर टिकते हैं। पहले पैटर्न सा रे ग में गाएं, फिर ठीक वही सुर केवल "आ..." बोलकर दोहराएं।',
        hindiGuidedTip: 'आकार में मुंह गोल और आराम से खुला रखें, आवाज़ को दबाएं नहीं।',
        explanations: {
          hi: 'सरगम (सा रे ग) बोलना आसान है क्योंकि व्यंजन गले को सहारा देते हैं। लेकिन गानों में लंबे शब्द खुले "आ" पर टिकते हैं। पहले पैटर्न सा रे ग में गाएं, फिर ठीक वही सुर केवल "आ..." बोलकर दोहराएं।',
        },
        audioTokens: ['S', 'R', 'G', 'R', 'G', 'm', 'G', 'm', 'P'],
        noteDurationMs: 680,
        linkedChallengeId: 'l4_alankar_triplets',
      },
      {
        id: 'w3_vocal_stamina',
        week: 3,
        title: 'Vocal Stamina & Long Holds',
        objective: 'Build steady breath support on Sa and Pa without voice tremor or fatigue.',
        estimatedMinutes: 7,
        revisionTask: 'Hold Sa for 8–10 seconds with calm steady tone.',
        hindiExplanation:
          'लंबे नोट पर आवाज़ कांपने का कारण अक्सर कमज़ोर पेट की सांस होती है, न कि गला। सांस खर्च करने में किफ़ायत रखें — शुरू में ही सारी हवा बाहर न फेंकें।',
        hindiGuidedTip: 'थकान लगे तो एक घूंट गुनगुना पानी पिएं और 30 सेकंड विश्राम लें।',
        explanations: {
          hi: 'लंबे नोट पर आवाज़ कांपने का कारण अक्सर कमज़ोर पेट की सांस होती है, न कि गला। सांस खर्च करने में किफ़ायत रखें — शुरू में ही सारी हवा बाहर न फेंकें।',
        },
        audioTokens: ['S', 'P'],
        noteDurationMs: 2200,
        linkedChallengeId: 'l3_breath_sa',
      },
    ],
  },
  {
    week: 4,
    title: 'Rhythm, Taal & Timing',
    phaseLabel: 'Phase 1 · Matra, Dadra & Keharwa',
    englishSummary: 'Internalize steady beat (Matra), Sam (Beat 1), Dadra (6 beats), and Keharwa (8 beats) used in 80%+ Bollywood songs.',
    hindiOverview: 'चौथे सप्ताह में आप ताल की दुनिया में कदम रखेंगे — मात्रा गिनना, दादरा (6 मात्रा), कहरवा (8 मात्रा) और ताल के साथ अलंकार गाना।',
    lessons: [
      {
        id: 'w4_matra_beat',
        week: 4,
        title: 'Concept of Beat (Matra) & Sam',
        objective: 'Feel equal spacing between beats and always recognize Beat 1 (Sam).',
        estimatedMinutes: 6,
        revisionTask: 'Clap evenly at 75 BPM counting 1-2-3-4 without speeding up.',
        hindiExplanation:
          'संगीत में समय के बराबर कदमों को "मात्रा" (Beat) कहते हैं। किसी भी ताल की पहली मात्रा को "सम" कहते हैं — यही वो जगह है जहाँ गाने की मुख्य लाइन लौटकर आती है।',
        hindiGuidedTip: 'ताली बजाते समय बीच की दूरी घड़ी की टिक-टिक की तरह एक बराबर रखें।',
        explanations: {
          hi: 'संगीत में समय के बराबर कदमों को "मात्रा" (Beat) कहते हैं। किसी भी ताल की पहली मात्रा को "सम" कहते हैं — यही वो जगह है जहाँ गाने की मुख्य लाइन लौटकर आती है।',
        },
        linkedTaalId: 'keharwa',
      },
      {
        id: 'w4_dadra_6',
        week: 4,
        title: 'Dadra Taal (6 Beats)',
        objective: 'Count and clap the swaying 3+3 waltz groove of Dadra (Dha Dhi Na | Dha Tu Na).',
        estimatedMinutes: 8,
        revisionTask: 'Loop Dadra at 80 BPM in the Taal Trainer for 2 minutes.',
        hindiExplanation:
          'दादरा 6 मात्रा की बहुत ही मीठी झूलती हुई ताल है: 1-2-3 (ताली), 4-5-6 (खाली)। कई क्लासिक और रोमांटिक बॉलीवुड गीत जैसे "लग जा गले" इसी 6-बीट चाल में चलते हैं।',
        hindiGuidedTip: 'पहले बिना गाए सिर्फ "1-2-3, 4-5-6" ताली और खाली हाथ के साथ बोलें।',
        explanations: {
          hi: 'दादरा 6 मात्रा की बहुत ही मीठी झूलती हुई ताल है: 1-2-3 (ताली), 4-5-6 (खाली)। कई क्लासिक और रोमांटिक बॉलीवुड गीत जैसे "लग जा गले" इसी 6-बीट चाल में चलते हैं।',
        },
        linkedTaalId: 'dadra',
      },
      {
        id: 'w4_keharwa_8',
        week: 4,
        title: 'Keharwa Taal (8 Beats)',
        objective: 'Master the 4+4 pulse of Keharwa (Dha Ge Na Ti | Na Ka Dhi Na), the heartbeat of Hindi film music.',
        estimatedMinutes: 8,
        revisionTask: 'Clap along with Keharwa at 85 BPM and hit Beat 1 accurately.',
        hindiExplanation:
          'कहरवा 8 मात्रा की सबसे लोकप्रिय बॉलीवुड ताल है: 1-2-3-4 (ताली), 5-6-7-8 (खाली)। ज़्यादातर आधुनिक और 90 के दशक के फिल्म गीत इसी 8 मात्रा की चाल में बजते हैं।',
        hindiGuidedTip: '5वीं मात्रा पर हाथ खोलकर "खाली" दिखाने से लय कभी नहीं भटकती।',
        explanations: {
          hi: 'कहरवा 8 मात्रा की सबसे लोकप्रिय बॉलीवुड ताल है: 1-2-3-4 (ताली), 5-6-7-8 (खाली)। ज़्यादातर आधुनिक और 90 के दशक के फिल्म गीत इसी 8 मात्रा की चाल में बजते हैं।',
        },
        linkedTaalId: 'keharwa',
      },
      {
        id: 'w4_alankars_in_taal',
        week: 4,
        title: 'Singing Alankars with the Beat',
        objective: 'Fit 1 note per beat cleanly in Keharwa (8 beats) and 3-note triplets in Dadra (6 beats).',
        estimatedMinutes: 8,
        revisionTask: 'Sing S R G m P D N S\' matching beats 1–8 of Keharwa.',
        hindiExplanation:
          'अब कहरवा की 8 मात्राओं पर पूरा आरोह बिठाएं: 1 पर सा, 2 पर रे... और 8 पर सां! जब अलंकार ताल के भीतर बंधता है, तभी असली गीत गाते समय लय पक्की होती है।',
        hindiGuidedTip: 'कहरवा शुरू करें और हर क्लिक पर ठीक एक सुर बोलें।',
        explanations: {
          hi: 'अब कहरवा की 8 मात्राओं पर पूरा आरोह बिठाएं: 1 पर सा, 2 पर रे... और 8 पर सां! जब अलंकार ताल के भीतर बंधता है, तभी असली गीत गाते समय लय पक्की होती है।',
        },
        audioTokens: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
        noteDurationMs: 700,
        linkedTaalId: 'keharwa',
      },
    ],
  },
  {
    week: 5,
    title: 'Komal & Tivra Swaras + Bollywood Feel',
    phaseLabel: 'Phase 2 · Emotional Swara Colors',
    englishSummary: 'Discover how flat Komal notes and sharp Tivra Ma create romance, longing, and drama in Bollywood melodies.',
    hindiOverview: 'पांचवें सप्ताह में आप कोमल (रे॒ ग॒ ध॒ नि॒) और तीव्र म॑ सुरों के भाव और बॉलीवुड गानों में उनकी पहचान सीखेंगे।',
    lessons: [
      {
        id: 'w5_komal_swaras',
        week: 5,
        title: 'Understanding Komal Re, Ga, Dha, Ni',
        objective: 'Hear and sing the soft, emotional half-step lower forms of Re, Ga, Dha, and Ni.',
        estimatedMinutes: 9,
        revisionTask: 'Compare Shuddha Ga vs Komal ga back-to-back relative to Sa.',
        hindiExplanation:
          'जब रे, ग, ध या नि अपने शुद्ध स्थान से आधा कदम नीचे आते हैं, तो वे "कोमल" कहलाते हैं। कोमल सुर सुनते ही मन में कोमलता, दर्द, भक्ति या गहरा प्यार जागता है — यही बॉलीवुड की सबसे भावुक चाबी है।',
        hindiGuidedTip: 'सा - ग (खुश/खुला) और सा - ग॒ (भावुक/मुलायम) का अंतर कान से सुनें।',
        explanations: {
          hi: 'जब रे, ग, ध या नि अपने शुद्ध स्थान से आधा कदम नीचे आते हैं, तो वे "कोमल" कहलाते हैं। कोमल सुर सुनते ही मन में कोमलता, दर्द, भक्ति या गहरा प्यार जागता है — यही बॉलीवुड की सबसे भावुक चाबी है।',
        },
        audioTokens: ['S', 'G', 'S', 'g', 'S', 'D', 'd', 'P'],
        noteDurationMs: 1050,
        linkedChallengeId: 'l5_kafi',
      },
      {
        id: 'w5_tivra_ma',
        week: 5,
        title: 'Understanding Tivra Ma (Ma॑)',
        objective: 'Hear the bright upward pull of Tivra Ma used in Raga Yaman and classic romantic hits.',
        estimatedMinutes: 7,
        revisionTask: 'Sing G - M - P cleanly without letting Tivra Ma drop back to Shuddha ma.',
        hindiExplanation:
          'मा सिर्फ शुद्ध नहीं रहता — जब वह आधा कदम ऊपर चढ़कर प के पास चला जाए, तो वह "तीव्र म॑" कहलाता है। शाम के राग यमन और सैकड़ों रोमांटिक फिल्म गानों में यही तीव्र म॑ चमक लाता है।',
        hindiGuidedTip: 'प को मन में सुनकर म॑ को प के थोड़ा करीब रखें।',
        explanations: {
          hi: 'मा सिर्फ शुद्ध नहीं रहता — जब वह आधा कदम ऊपर चढ़कर प के पास चला जाए, तो वह "तीव्र म॑" कहलाता है। शाम के राग यमन और सैकड़ों रोमांटिक फिल्म गानों में यही तीव्र म॑ चमक लाता है।',
        },
        audioTokens: ['S', 'R', 'G', 'm', 'G', 'M', 'P'],
        noteDurationMs: 1050,
        linkedChallengeId: 'l5_yaman',
      },
      {
        id: 'w5_film_song_ear',
        week: 5,
        title: 'Hearing Shuddha vs Komal in Film Songs',
        objective: 'Identify whether an iconic melody leans bright/shuddha or tender/komal without guessing.',
        estimatedMinutes: 6,
        revisionTask: 'Listen to 1 Song Academy track and spot its komal or shuddha character.',
        hindiExplanation:
          'जब भी कोई गाना सुनें, खुद से पूछें: क्या यह सुर सुनने में खुला और चमकीला है (शुद्ध), या फिर मुलायम और थोड़ा झुका हुआ (कोमल)? यही आदत आपको गानों की सरगम खुद पकड़ने की शक्ति देगी।',
        hindiGuidedTip: 'पहले सिर्फ गाने के शुरुआती 2 शब्दों में ही यह फर्क ढूंढें।',
        explanations: {
          hi: 'जब भी कोई गाना सुनें, खुद से पूछें: क्या यह सुर सुनने में खुला और चमकीला है (शुद्ध), या फिर मुलायम और थोड़ा झुका हुआ (कोमल)? यही आदत आपको गानों की सरगम खुद पकड़ने की शक्ति देगी।',
        },
        audioTokens: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'"],
        noteDurationMs: 900,
      },
      {
        id: 'w5_komal_ear_drills',
        week: 5,
        title: 'Komal & Shuddha Ear Training Drills',
        objective: 'Alternate cleanly between S R G S and S R g S to stabilize pitch memory.',
        estimatedMinutes: 8,
        revisionTask: 'Switch smoothly between Shuddha Re/Ga and Komal re/ga 4 times.',
        hindiExplanation:
          'छोटा सा अभ्यास: पहले गाएं सा रे ग रे सा, फिर सा रे ग॒ रे सा, और फिर सा रे॒ ग रे॒ सा। हर बदलाव में अपने सा से रिश्ता टूटने न दें।',
        hindiGuidedTip: 'बीच में तानपूरा चलता रहे ताकि सा की याद ताज़ा रहे।',
        explanations: {
          hi: 'छोटा सा अभ्यास: पहले गाएं सा रे ग रे सा, फिर सा रे ग॒ रे सा, और फिर सा रे॒ ग रे॒ सा। हर बदलाव में अपने सा से रिश्ता टूटने न दें।',
        },
        audioTokens: ['S', 'R', 'G', 'R', 'S', 'R', 'g', 'R', 'S'],
        noteDurationMs: 850,
      },
    ],
  },
  {
    week: 6,
    title: 'Beginner Voice Ornamentation',
    phaseLabel: 'Phase 2 · Meend, Kana Swar & Control',
    englishSummary: 'Add graceful connectedness (Meend), light touch notes (Kana Swar), and clean pitch steadiness.',
    hindiOverview: 'छठे सप्ताह में आपकी आवाज़ में रेशमी जुड़ाव (मींड), कण-स्वर का स्पर्श और अवांछित कंपन पर नियंत्रण आएगा।',
    lessons: [
      {
        id: 'w6_meend_intro',
        week: 6,
        title: 'Introduction to Meend (Smooth Glide)',
        objective: 'Connect two swaras in one unbroken vowel stream without stepping through mechanically.',
        estimatedMinutes: 8,
        revisionTask: 'Practice Sa -> Re -> Ga glide slowly in Aakar.',
        hindiExplanation:
          'मींड भारतीय गायकी की जान है — जैसे रेशम का धागा दो मोतियों को जोड़ता है। सीढ़ी की तरह अलग-अलग कदम रखने के बजाय, सा से ग तक आवाज़ को बिना तोड़े फिसलाते हुए ले जाएं।',
        hindiGuidedTip: 'Semi-Classical Studio में "Meend" बटन से पहले ग्लाइड सुनें।',
        explanations: {
          hi: 'मींड भारतीय गायकी की जान है — जैसे रेशम का धागा दो मोतियों को जोड़ता है। सीढ़ी की तरह अलग-अलग कदम रखने के बजाय, सा से ग तक आवाज़ को बिना तोड़े फिसलाते हुए ले जाएं।',
        },
        audioTokens: ['S', 'R', 'G', 'R', 'S'],
        noteDurationMs: 1200,
        linkedChallengeId: 'l3_meend_sg',
        linkedSemiClassicalId: 'sc_meend',
      },
      {
        id: 'w6_smooth_transitions',
        week: 6,
        title: 'Smooth Transitions Across Intervals',
        objective: 'Jump cleanly from Sa to Pa and Ga to Dha without losing breath energy.',
        estimatedMinutes: 7,
        revisionTask: 'Practice S -> P -> S and G -> D -> G gently.',
        hindiExplanation:
          'बॉलीवुड के गानों में कई बार सुर सीधे 3 या 4 कदम ऊपर छलांग लगाता है। जब सा से प पर जाएं, तो गले को झटका न दें — मन में प को पहले सुनें और शांत सांस के साथ ऊपर आएं।',
        hindiGuidedTip: 'ऊंचे सुर पर जाने से पहले पेट से हल्का सहारा दें।',
        explanations: {
          hi: 'बॉलीवुड के गानों में कई बार सुर सीधे 3 या 4 कदम ऊपर छलांग लगाता है। जब सा से प पर जाएं, तो गले को झटका न दें — मन में प को पहले सुनें और शांत सांस के साथ ऊपर आएं।',
        },
        audioTokens: ['S', 'P', 'S', 'G', 'D', 'P'],
        noteDurationMs: 1100,
      },
      {
        id: 'w6_kana_swar',
        week: 6,
        title: 'Touch Notes (Kana Swar)',
        objective: 'Lightly brush an upper neighbor note before settling onto the main swar.',
        estimatedMinutes: 7,
        revisionTask: 'Touch Ma lightly before landing on Ga (m->G) and Pa before ma (P->m).',
        hindiExplanation:
          'कण-स्वर का अर्थ है मुख्य सुर पर बैठने से पहले ऊपर या नीचे वाले सुर को हवा की तरह हल्का छू लेना। यह छोटी सी चमक सादे सुर को तुरंत फिल्मी और मधुर बना देती है।',
        hindiGuidedTip: 'कण-स्वर पर रुकना नहीं है, बस हल्का स्पर्श करके मुख्य सुर पर टिकना है।',
        explanations: {
          hi: 'कण-स्वर का अर्थ है मुख्य सुर पर बैठने से पहले ऊपर या नीचे वाले सुर को हवा की तरह हल्का छू लेना। यह छोटी सी चमक सादे सुर को तुरंत फिल्मी और मधुर बना देती है।',
        },
        audioTokens: ['m', 'G', 'P', 'm', 'G', 'R', 'S'],
        noteDurationMs: 780,
      },
      {
        id: 'w6_vibrato_control',
        week: 6,
        title: 'Controlling Unintended Vibrato & Shake',
        objective: 'Sing pure steady straight tones by default before adding subtle artistic expression.',
        estimatedMinutes: 6,
        revisionTask: 'Hold Ga and Pa completely straight for 6 seconds.',
        hindiExplanation:
          'शुरुआत में गले का कांपना (shake/vibrato) अक्सर अस्थिर सांस की निशानी होता है। पहले बिल्कुल सीधा, ठहरा हुआ सुर साधना सीखें — तभी आपकी आवाज़ असली क्लासिकल वज़न पकड़ेगी।',
        hindiGuidedTip: 'सुर को झील के शांत पानी जैसा मानें — कोई लहर नहीं।',
        explanations: {
          hi: 'शुरुआत में गले का कांपना (shake/vibrato) अक्सर अस्थिर सांस की निशानी होता है। पहले बिल्कुल सीधा, ठहरा हुआ सुर साधना सीखें — तभी आपकी आवाज़ असली क्लासिकल वज़न पकड़ेगी।',
        },
        audioTokens: ['G', 'P'],
        noteDurationMs: 2000,
        linkedChallengeId: 'l3_breath_pa',
      },
    ],
  },
  {
    week: 7,
    title: 'First Simple Bollywood Songs',
    phaseLabel: 'Phase 3 · Real Song Application',
    englishSummary: 'Learn your first complete Bollywood melodies phrase-by-phrase with Hindi diction, rhythm, and smart breath placement.',
    hindiOverview: 'सातवें सप्ताह से हम सीधे बॉलीवुड गानों की तैयारी शुरू करेंगे — एक-एक पंक्ति, शब्दों का साफ़ उच्चारण और सांस लेने की सही जगह।',
    lessons: [
      {
        id: 'w7_phrase_by_phrase',
        week: 7,
        title: 'Learning Melody Phrase by Phrase',
        objective: 'Break a song into short 1–2 bar phrases and master pitch in humming before adding words.',
        estimatedMinutes: 10,
        revisionTask: 'Open a beginner song in Learn Songs and complete Phrase 1 & 2.',
        hindiExplanation:
          'पूरा गाना एक साथ रटने की कोशिश न करें। सिर्फ पहली 4–5 स्वरों की पंक्ति चुनें, पहले उसे गुनगुनाएं ("म्म्म्" या "आ" में), फिर जब सुर पक्का लगे तब असली शब्द जोड़ें।',
        hindiGuidedTip: 'किसी भी पंक्ति को तब तक 5 बार दोहराएं जब तक वह बिना सोचे न निकले।',
        explanations: {
          hi: 'पूरा गाना एक साथ रटने की कोशिश न करें। सिर्फ पहली 4–5 स्वरों की पंक्ति चुनें, पहले उसे गुनगुनाएं ("म्म्म्" या "आ" में), फिर जब सुर पक्का लगे तब असली शब्द जोड़ें।',
        },
        linkedSongId: 'ek-pyaar-ka-nagma',
      },
      {
        id: 'w7_lyrics_rhythm',
        week: 7,
        title: 'Matching Lyrics with Rhythm',
        objective: 'Place stressed song syllables cleanly on Beat 1 (Sam) and strong matras.',
        estimatedMinutes: 8,
        revisionTask: 'Tap Keharwa or Dadra quietly on your lap while speaking song words in rhythm.',
        hindiExplanation:
          'सिर्फ सुर सही होना काफी नहीं — गाने के शब्द सही समय पर आने चाहिए। गाने से पहले शब्दों को ताल की टिक-टिक के साथ कविता की तरह बोलकर देख लें कि कौन सा शब्द पहली मात्रा पर आता है।',
        hindiGuidedTip: 'शब्दों की लंबाई ताल से मिलाकर रखें, बीच में भागें नहीं।',
        explanations: {
          hi: 'सिर्फ सुर सही होना काफी नहीं — गाने के शब्द सही समय पर आने चाहिए। गाने से पहले शब्दों को ताल की टिक-टिक के साथ कविता की तरह बोलकर देख लें कि कौन सा शब्द पहली मात्रा पर आता है।',
        },
        linkedTaalId: 'keharwa',
      },
      {
        id: 'w7_hindi_diction',
        week: 7,
        title: 'Clear Hindi & Urdu Pronunciation',
        objective: 'Articulate soft consonants, nukta/khari sounds lightly without choking the vowel stream.',
        estimatedMinutes: 7,
        revisionTask: 'Read your song lines aloud slowly with rounded open vowels.',
        hindiExplanation:
          'बॉलीवुड गायकी में शब्द दिल तक तभी पहुंचते हैं जब उच्चारण साफ़ हो। व्यंजन छोटे और फुर्तीले बोलें ताकि स्वरों ("आ, ए, ई, ओ") को चमकने की पूरी जगह मिले। "स/श", "ज/ज़" और "फ/फ़" का अंतर प्यार से निभाएं।',
        hindiGuidedTip: 'शब्द बोलते समय होंठ और जीभ फुर्ती से चलाएं, गला शांत रखें।',
        explanations: {
          hi: 'बॉलीवुड गायकी में शब्द दिल तक तभी पहुंचते हैं जब उच्चारण साफ़ हो। व्यंजन छोटे और फुर्तीले बोलें ताकि स्वरों ("आ, ए, ई, ओ") को चमकने की पूरी जगह मिले। "स/श", "ज/ज़" और "फ/फ़" का अंतर प्यार से निभाएं।',
        },
        linkedSemiClassicalId: 'sc_pronunciation',
      },
      {
        id: 'w7_song_breath',
        week: 7,
        title: 'Smart Breath Placement in Songs',
        objective: 'Plan quiet breath marks between complete grammatical phrases rather than mid-word.',
        estimatedMinutes: 7,
        revisionTask: 'Mark 2 natural breath pauses in your active Song Academy notes.',
        hindiExplanation:
          'कभी भी एक शब्द या अधूरे वाक्य के बीच में सांस न तोड़ें। हर गाने में पंक्ति के अंत या कॉमा जैसी जगहें होती हैं जहाँ चुपचाप सांस भरनी होती है — इन्हें पहले से तय कर लें।',
        hindiGuidedTip: 'सांस भरते समय माइक या कमरे में तेज़ "सूं..." की आवाज़ न आए।',
        explanations: {
          hi: 'कभी भी एक शब्द या अधूरे वाक्य के बीच में सांस न तोड़ें। हर गाने में पंक्ति के अंत या कॉमा जैसी जगहें होती हैं जहाँ चुपचाप सांस भरनी होती है — इन्हें पहले से तय कर लें।',
        },
        linkedSemiClassicalId: 'sc_breath',
      },
    ],
  },
  {
    week: 8,
    title: 'Expression & Romantic Bollywood Singing',
    phaseLabel: 'Phase 3 · Tone, Dynamics & Bhav',
    englishSummary: 'Cultivate effortless soft singing, emotional phrasing (Bhav), and objective self-listening.',
    hindiOverview: 'आठवें सप्ताह में हम आवाज़ में मिठास, कोमल गायकी, उतार-चढ़ाव (Dynamics) और भावनात्मक अभिव्यक्ति (भाव) लाएंगे।',
    lessons: [
      {
        id: 'w8_soft_singing',
        week: 8,
        title: 'Singing Softly Without Vocal Strain',
        objective: 'Maintain crisp pitch even at gentle conversational volume without breathy collapse.',
        estimatedMinutes: 8,
        revisionTask: 'Sing a romantic phrase at 40% volume keeping full resonance.',
        hindiExplanation:
          'धीमा और मीठा गाना अक्सर ज़ोर से गाने से ज़्यादा कठिन होता है। जब कम आवाज़ में गाएं, तब भी पेट का सहारा ढीला न करें — वरना सुर नीचे गिर जाएगा।',
        hindiGuidedTip: 'ऐसे गाएं जैसे किसी पास बैठे मित्र को कहानी सुना रहे हों।',
        explanations: {
          hi: 'धीमा और मीठा गाना अक्सर ज़ोर से गाने से ज़्यादा कठिन होता है। जब कम आवाज़ में गाएं, तब भी पेट का सहारा ढीला न करें — वरना सुर नीचे गिर जाएगा।',
        },
        linkedSongId: 'lag-ja-gale',
      },
      {
        id: 'w8_dynamics',
        week: 8,
        title: 'Dynamics: Soft vs Strong Phrasing',
        objective: 'Shape a phrase by swelling gently toward peak notes and tapering calmly on endings.',
        estimatedMinutes: 7,
        revisionTask: 'Practice starting a phrase softly, peaking at Pa/Dha, and fading gently.',
        hindiExplanation:
          'पूरा गाना एक जैसी तेज़ आवाज़ में गाने से भावना खत्म हो जाती है। पंक्ति की शुरुआत नर्म रखें, ऊंचे मुख्य शब्द पर हल्की चमक बढ़ाएं और अंत में प्यार से विराम दें।',
        hindiGuidedTip: 'अंत के शब्द को अचानक झटके से न काटें, धीरे विराम दें।',
        explanations: {
          hi: 'पूरा गाना एक जैसी तेज़ आवाज़ में गाने से भावना खत्म हो जाती है। पंक्ति की शुरुआत नर्म रखें, ऊंचे मुख्य शब्द पर हल्की चमक बढ़ाएं और अंत में प्यार से विराम दें।',
        },
      },
      {
        id: 'w8_bhav_expression',
        week: 8,
        title: 'Emotional Expression (Bhav)',
        objective: 'Connect word meaning and mood directly to micro-pauses and vocal warmth.',
        estimatedMinutes: 7,
        revisionTask: 'Write one mood sentence in your Riyaz Diary before singing a romantic track.',
        hindiExplanation:
          'श्रोता सुरों की गिनती नहीं, आपकी भावना महसूस करते हैं। गाने से 10 सेकंड पहले सोचें कि यह गीत खुशी, विरह, भक्ति या सुकून किस भाव का है — वही भाव चेहरे और आवाज़ में आ जाएगा।',
        hindiGuidedTip: 'शब्द का अर्थ समझकर गाएं, सिर्फ नकल न करें।',
        explanations: {
          hi: 'श्रोता सुरों की गिनती नहीं, आपकी भावना महसूस करते हैं। गाने से 10 सेकंड पहले सोचें कि यह गीत खुशी, विरह, भक्ति या सुकून किस भाव का है — वही भाव चेहरे और आवाज़ में आ जाएगा।',
        },
      },
      {
        id: 'w8_self_listening',
        week: 8,
        title: 'Self-Listening & Honest Review',
        objective: 'Build a habit of recording a 30-second clip on your phone and checking pitch and clarity calmly.',
        estimatedMinutes: 6,
        revisionTask: 'Log one honest confidence note and one revision target in Riyaz Diary.',
        hindiExplanation:
          'खुद की आवाज़ सुनना शुरुआत में अजीब लग सकता है, लेकिन यही आपका सबसे अच्छा गुरु है। किसी भी फोन रिकॉर्डिंग को सुनकर बस दो बातें लिखें: क्या सुर टिके रहे, और कौन सा शब्द सबसे अच्छा लगा।',
        hindiGuidedTip: 'खुद की आलोचना नहीं, सुधार का एक छोटा बिंदु ढूंढें।',
        explanations: {
          hi: 'खुद की आवाज़ सुनना शुरुआत में अजीब लग सकता है, लेकिन यही आपका सबसे अच्छा गुरु है। किसी भी फोन रिकॉर्डिंग को सुनकर बस दो बातें लिखें: क्या सुर टिके रहे, और कौन सा शब्द सबसे अच्छा लगा।',
        },
      },
    ],
  },
  {
    week: 9,
    title: 'Introduction to Semi-Classical Foundations',
    phaseLabel: 'Phase 4 · Essential Beginner Ragas',
    englishSummary: 'Meet Bilawal, Yaman, Bhupali, and Kafi — four foundational ragas behind countless Bollywood classics.',
    hindiOverview: 'नौवें सप्ताह में आप बिलावल, यमन, भूपाली और काफ़ी — इन चार प्रमुख रागों की पहचान और बॉलीवुड गानों से इनका रिश्ता सीखेंगे।',
    lessons: [
      {
        id: 'w9_raga_bilawal',
        week: 9,
        title: 'Raga Bilawal — Bright Morning Foundation',
        objective: 'Understand Bilawal (all Shuddha swaras) and practice its bright morning chalan.',
        estimatedMinutes: 8,
        revisionTask: 'Hear Bilawal Pakad and sing Aaroh-Avroh cleanly.',
        hindiExplanation:
          'राग बिलावल में सभी 7 शुद्ध सुर लगते हैं। इसका स्वभाव खुला, साफ़ और सकारात्मक है। आपकी बुनियादी सरगम और कई देशभक्ति व सरल फिल्म गीत इसी शुद्ध ढांचे के करीब होते हैं।',
        hindiGuidedTip: 'ग और नि को थोड़ा निखारकर शुद्ध रखें।',
        explanations: {
          hi: 'राग बिलावल में सभी 7 शुद्ध सुर लगते हैं। इसका स्वभाव खुला, साफ़ और सकारात्मक है। आपकी बुनियादी सरगम और कई देशभक्ति व सरल फिल्म गीत इसी शुद्ध ढांचे के करीब होते हैं।',
        },
        audioTokens: ['G', 'R', 'G', 'P', 'D', 'N', "S'"],
        noteDurationMs: 850,
        linkedChallengeId: 'l2_aaroh',
      },
      {
        id: 'w9_raga_yaman',
        week: 9,
        title: 'Raga Yaman — King of Evening Melodies',
        objective: 'Feel the beauty of Tivra Ma (Ma॑) and Mandra Ni lead-in (.N R G M D N S\').',
        estimatedMinutes: 9,
        revisionTask: 'Practice .N R G R S with calm evening feel.',
        hindiExplanation:
          'राग यमन शाम का अत्यंत मधुर राग है जिसमें तीव्र म॑ लगता है और शुरुआत अक्सर मंद .नि से होती है। अनगिनत सदाबहार रोमांटिक बॉलीवुड गीत राग यमन के रंग से प्रेरित हैं।',
        hindiGuidedTip: '.नि से रे पर प्यार से कदम रखें, सा को थोड़ा छुपाकर लाएं।',
        explanations: {
          hi: 'राग यमन शाम का अत्यंत मधुर राग है जिसमें तीव्र म॑ लगता है और शुरुआत अक्सर मंद .नि से होती है। अनगिनत सदाबहार रोमांटिक बॉलीवुड गीत राग यमन के रंग से प्रेरित हैं।',
        },
        audioTokens: ['.N', 'R', 'G', 'M', 'P', 'M', 'G', 'R', 'S'],
        noteDurationMs: 880,
        linkedChallengeId: 'l5_yaman',
      },
      {
        id: 'w9_raga_bhupali',
        week: 9,
        title: 'Raga Bhupali — Pentatonic Serenity',
        objective: 'Sing the open 5-note scale S R G P D S\' omitting Ma and Ni.',
        estimatedMinutes: 8,
        revisionTask: 'Practice Bhupali Pakad: G R S .D S R G.',
        hindiExplanation:
          'राग भूपाली में केवल पाँच सुर (सा रे ग प ध) लगते हैं — म और नि बिल्कुल नहीं लगते। इसकी सादगी और खुलेपन के कारण नए गायकों और मधुर फिल्म धुनों में यह बहुत प्रिय है।',
        hindiGuidedTip: 'ग से प और ध से सां के बीच खुला अंतर साफ़ महसूस करें।',
        explanations: {
          hi: 'राग भूपाली में केवल पाँच सुर (सा रे ग प ध) लगते हैं — म और नि बिल्कुल नहीं लगते। इसकी सादगी और खुलेपन के कारण नए गायकों और मधुर फिल्म धुनों में यह बहुत प्रिय है।',
        },
        audioTokens: ['S', 'R', 'G', 'P', 'D', "S'", 'D', 'P', 'G', 'R', 'S'],
        noteDurationMs: 850,
        linkedChallengeId: 'l5_bhupali',
      },
      {
        id: 'w9_raga_kafi',
        week: 9,
        title: 'Raga Kafi — Semi-Classical Expressiveness',
        objective: 'Explore Komal ga and Komal ni in Kafi, ideal for Thumri, Ghazal, and folk-inspired songs.',
        estimatedMinutes: 8,
        revisionTask: 'Practice S R g m P m g R S.',
        hindiExplanation:
          'राग काफ़ी में कोमल ग॒ और कोमल नि॒ लगते हैं। होरी, ठुमरी, ग़ज़ल और लोक-रंग के अर्ध-शास्त्रीय बॉलीवुड गीतों में राग काफ़ी की मिठास खूब मिलती है।',
        hindiGuidedTip: 'ग॒ को हल्के कण के साथ लगाने से काफ़ी का असली रंग खिलता है।',
        explanations: {
          hi: 'राग काफ़ी में कोमल ग॒ और कोमल नि॒ लगते हैं। होरी, ठुमरी, ग़ज़ल और लोक-रंग के अर्ध-शास्त्रीय बॉलीवुड गीतों में राग काफ़ी की मिठास खूब मिलती है।',
        },
        audioTokens: ['S', 'R', 'g', 'm', 'P', 'm', 'g', 'R', 'S'],
        noteDurationMs: 850,
        linkedChallengeId: 'l5_kafi',
      },
      {
        id: 'w9_raga_in_films',
        week: 9,
        title: 'Recognizing Raga Feel in Film Songs',
        objective: 'Understand how film composers blend classical raga phrases freely with modern harmonies.',
        estimatedMinutes: 6,
        revisionTask: 'Compare Yaman vs Bhupali moods inside the Raga Reference tab.',
        hindiExplanation:
          'फिल्म संगीतकार शास्त्रीय राग से प्रेरणा लेते हैं, लेकिन गाने की भावना के लिए कभी-कभी बाहर के सुर भी जोड़ देते हैं। इसलिए रटने के बजाय हर राग के मुख्य मूड और पकड़ को कान में बसाएं।',
        hindiGuidedTip: 'पकड़ सुनकर पहचानें कि कौन सा सुर गाने का मुख्य ठिकाना है।',
        explanations: {
          hi: 'फिल्म संगीतकार शास्त्रीय राग से प्रेरणा लेते हैं, लेकिन गाने की भावना के लिए कभी-कभी बाहर के सुर भी जोड़ देते हैं। इसलिए रटने के बजाय हर राग के मुख्य मूड और पकड़ को कान में बसाएं।',
        },
      },
    ],
  },
  {
    week: 10,
    title: 'Semi-Classical Techniques',
    phaseLabel: 'Phase 4 · Murki, Meend, Alap & Light Taan',
    englishSummary: 'Build tasteful agility with Murki turns, deep Meend sweeps, Alap openings, and clean light Taans.',
    hindiOverview: 'दसवें सप्ताह में अर्ध-शास्त्रीय गायकी के चार खास अंग — मुर्की, गहरी मींड, आलाप और हल्की तान का अभ्यास होगा।',
    lessons: [
      {
        id: 'w10_murki_basics',
        week: 10,
        title: 'Murki Basics — Fast Delicate Turns',
        objective: 'Practice slow 3-note turns (e.g. G-m-G or P-D-P) before gently increasing clarity.',
        estimatedMinutes: 9,
        revisionTask: 'Practice slow G-m-G-R-S turns in Aakar inside Semi-Classical Studio.',
        hindiExplanation:
          'मुर्की 2 या 3 सुरों का बहुत तेज़ और नाज़ुक घुमाव है, जो थिरकते हुए गले की खूबसूरती दिखाता है। मुर्की सीखने का राज़ है: पहले 5 दिन बिल्कुल धीमी गति में हर सुर साफ बोलना, तभी तेज़ गति में सफ़ाई आएगी।',
        hindiGuidedTip: 'गले को कसकर झटका न दें — हल्की मुस्कान और खुले जबड़े से अभ्यास करें।',
        explanations: {
          hi: 'मुर्की 2 या 3 सुरों का बहुत तेज़ और नाज़ुक घुमाव है, जो थिरकते हुए गले की खूबसूरती दिखाता है। मुर्की सीखने का राज़ है: पहले 5 दिन बिल्कुल धीमी गति में हर सुर साफ बोलना, तभी तेज़ गति में सफ़ाई आएगी।',
        },
        audioTokens: ['G', 'm', 'G', 'R', 'S'],
        noteDurationMs: 480,
        linkedSemiClassicalId: 'sc_murki',
      },
      {
        id: 'w10_meend_mastery',
        week: 10,
        title: 'Meend Mastery Across Fifth & Octave',
        objective: 'Sustain unbroken glides across wider intervals (Pa to Taar Sa and Ga to Sa).',
        estimatedMinutes: 8,
        revisionTask: 'Practice P -> S\' -> P smooth glide gently.',
        hindiExplanation:
          'अब छोटे सुरों से आगे बढ़कर प से ऊपर सां तक एक ही सांस में बिना टूटे फिसलने का अभ्यास करें। यह अभ्यास गले में गहराई और आवाज़ में भराव लाता है।',
        hindiGuidedTip: 'ऊपर पहुंचते समय आवाज़ को और पतला व केंद्रित महसूस करें।',
        explanations: {
          hi: 'अब छोटे सुरों से आगे बढ़कर प से ऊपर सां तक एक ही सांस में बिना टूटे फिसलने का अभ्यास करें। यह अभ्यास गले में गहराई और आवाज़ में भराव लाता है।',
        },
        audioTokens: ['P', "S'", 'P'],
        noteDurationMs: 1400,
        linkedChallengeId: 'l3_meend_ps',
      },
      {
        id: 'w10_alap_opening',
        week: 10,
        title: 'Alap Style Song Openings',
        objective: 'Sing unmeasured slow vowel phrases against the Tanpura before rhythm begins.',
        estimatedMinutes: 8,
        revisionTask: 'Sing a 15-second gentle Aakar Alap on Sa, Re, Ga, Pa.',
        hindiExplanation:
          'कई बड़े बॉलीवुड गीत ताल शुरू होने से पहले एक शांत आलाप ("आ..." या हमिंग) से खुलते हैं। आलाप में ताल की पाबंदी नहीं होती — पूरा ध्यान तानपूरे की गूंज और माहौल बनाने पर होता है।',
        hindiGuidedTip: 'सांस के अंत में सुर शांत रखें, बीच में विराम लें।',
        explanations: {
          hi: 'कई बड़े बॉलीवुड गीत ताल शुरू होने से पहले एक शांत आलाप ("आ..." या हमिंग) से खुलते हैं। आलाप में ताल की पाबंदी नहीं होती — पूरा ध्यान तानपूरे की गूंज और माहौल बनाने पर होता है।',
        },
        audioTokens: ['.N', 'R', 'G', 'R', 'S'],
        noteDurationMs: 1300,
        linkedSemiClassicalId: 'sc_alap',
      },
      {
        id: 'w10_light_taan',
        week: 10,
        title: 'Light Taan Agility Exercises',
        objective: 'Run clean octave patterns smoothly on "Aa" at comfortable double tempo.',
        estimatedMinutes: 8,
        revisionTask: 'Practice Bhupali or Yaman 5-note fast ascent cleanly.',
        hindiExplanation:
          'तान का अर्थ है सुरों की तेज़ लेकिन साफ़ लड़ी। पेट से हल्का उछाल देकर आकार में तेज़ सुर बोलने से गले की जकड़न खुलती है और गानों के कठिन टुकड़े आसान बनते हैं।',
        hindiGuidedTip: 'गति उतनी ही रखें जहाँ हर एक सुर अलग-अलग सुनाई दे।',
        explanations: {
          hi: 'तान का अर्थ है सुरों की तेज़ लेकिन साफ़ लड़ी। पेट से हल्का उछाल देकर आकार में तेज़ सुर बोलने से गले की जकड़न खुलती है और गानों के कठिन टुकड़े आसान बनते हैं।',
        },
        audioTokens: ['.N', 'R', 'G', 'M', 'P', 'D', 'N', "S'", 'N', 'D', 'P', 'M', 'G', 'R', 'S'],
        noteDurationMs: 420,
        linkedChallengeId: 'l7_sapaat_taan',
      },
    ],
  },
  {
    week: 11,
    title: 'Semi-Classical Bollywood Songs',
    phaseLabel: 'Phase 4 · Expressive Performance Craft',
    englishSummary: 'Blend classical swara precision, subtle Murki, and tender emotional expression in semi-classical songs.',
    hindiOverview: 'ग्यारहवें सप्ताह में आप अर्ध-शास्त्रीय बॉलीवुड गानों की बारीकियां, भाव-मिश्रण और कठिन पंक्तियों का धीमा अभ्यास करेंगे।',
    lessons: [
      {
        id: 'w11_semiclassical_melody',
        week: 11,
        title: 'Learning Semi-Classical Film Melodies',
        objective: 'Apply Meend and gentle ornamentation cleanly within structured semi-classical phrases.',
        estimatedMinutes: 10,
        revisionTask: 'Practice a Semi-Classical Song Academy track phrase by phrase.',
        hindiExplanation:
          'अर्ध-शास्त्रीय बॉलीवुड गीतों (जैसे "मोहे रंग दो लाल" या "नैना बरसे") में शास्त्रीय सुरों के साथ दिल की नाज़ुक कहानी जुड़ती है। हर सजावट को दिखावे की तरह नहीं, भाव की तरह गाएं।',
        hindiGuidedTip: 'गाने के पहले सिर्फ शुरुआती मुखड़े के 2 वाक्यों पर ही गहरा काम करें।',
        explanations: {
          hi: 'अर्ध-शास्त्रीय बॉलीवुड गीतों (जैसे "मोहे रंग दो लाल" या "नैना बरसे") में शास्त्रीय सुरों के साथ दिल की नाज़ुक कहानी जुड़ती है। हर सजावट को दिखावे की तरह नहीं, भाव की तरह गाएं।',
        },
        linkedSongId: 'mohe-rang-do-laal',
      },
      {
        id: 'w11_classical_romance',
        week: 11,
        title: 'Combining Classical Discipline with Romance',
        objective: 'Balance authentic Hindustani intonation with gentle modern microphone intimacy.',
        estimatedMinutes: 8,
        revisionTask: 'Alternate singing 1 phrase classical-open and 1 phrase intimate-soft.',
        hindiExplanation:
          'शास्त्रीय गायकी आवाज़ को मज़बूत बनाती है, और बॉलीवुड गायकी उसे कोमल व नज़दीकी बनाती है। दोनों का सुंदर संतुलन तब बनता है जब सुर पक्का रहे और शब्द बिल्कुल मुलायम निकलें।',
        hindiGuidedTip: 'शब्दों के अंतिम अक्षर को नरम छोड़ें।',
        explanations: {
          hi: 'शास्त्रीय गायकी आवाज़ को मज़बूत बनाती है, और बॉलीवुड गायकी उसे कोमल व नज़दीकी बनाती है। दोनों का सुंदर संतुलन तब बनता है जब सुर पक्का रहे और शब्द बिल्कुल मुलायम निकलें।',
        },
      },
      {
        id: 'w11_slow_phrase_drills',
        week: 11,
        title: 'Practicing Difficult Phrases at Half-Speed',
        objective: 'Isolate tricky turns, flag them as Difficult, and repeat 6 times at 60% speed.',
        estimatedMinutes: 9,
        revisionTask: 'Flag any tough song phrase as Difficult and practice it slowly.',
        hindiExplanation:
          'किसी भी गाने की कठिन लाइन अगर असली स्पीड में फंसती है, तो उसे दोबारा तेज़ गाकर मत उलझाएं। स्पीड आधी करें, सिर्फ उसकी सरगम बोलें, फिर आकार में गाएं, और अंत में शब्द बिठाएं।',
        hindiGuidedTip: 'मुश्किल पंक्ति को 6 बार धीमे गाने से वह दिमाग में पक्की छप जाती है।',
        explanations: {
          hi: 'किसी भी गाने की कठिन लाइन अगर असली स्पीड में फंसती है, तो उसे दोबारा तेज़ गाकर मत उलझाएं। स्पीड आधी करें, सिर्फ उसकी सरगम बोलें, फिर आकार में गाएं, और अंत में शब्द बिठाएं।',
        },
      },
    ],
  },
  {
    week: 12,
    title: 'Performance Confidence & Independent Singing',
    phaseLabel: 'Phase 4 · Stage & Lifetime Riyaz',
    englishSummary: 'Bring full songs together over Tanpura or accompaniment, keep tempo steady, fix off-key spots, and own your lifelong Riyaz routine.',
    hindiOverview: 'बारहवें सप्ताह में आप पूरा गाना आत्मविश्वास से गाना, लय में टिके रहना, बेसुरे हिस्से ठीक करना और अपना दैनिक रियाज़ प्लान बनाना सीखेंगे।',
    lessons: [
      {
        id: 'w12_full_song_tanpura',
        week: 12,
        title: 'Singing Full Songs with Tanpura',
        objective: 'Hold your pitch center across an entire song without relying on the original singer’s voice.',
        estimatedMinutes: 10,
        revisionTask: 'Sing one completed song end-to-end with only the Tanpura drone running.',
        hindiExplanation:
          'असली गायक तब बनता है जब मूल गायक की आवाज़ बंद हो और सिर्फ तानपूरा या कराओके चल रहा हो। पहले मुखड़ा और एक अंतरा सिर्फ तानपूरे पर गाकर देखें — आपका आत्मविश्वास दोगुना हो जाएगा।',
        hindiGuidedTip: 'कहीं भूलें भी तो लय और सा न छोड़ें, चुपचाप अगली पंक्ति से जुड़ जाएं।',
        explanations: {
          hi: 'असली गायक तब बनता है जब मूल गायक की आवाज़ बंद हो और सिर्फ तानपूरा या कराओके चल रहा हो। पहले मुखड़ा और एक अंतरा सिर्फ तानपूरे पर गाकर देखें — आपका आत्मविश्वास दोगुना हो जाएगा।',
        },
      },
      {
        id: 'w12_tempo_discipline',
        week: 12,
        title: 'Maintaining Tempo Discipline',
        objective: 'Prevent rushing fast passages and dragging sustained emotional endings.',
        estimatedMinutes: 7,
        revisionTask: 'Sing your chosen song while tapping Dadra or Keharwa quietly.',
        hindiExplanation:
          'अक्सर उत्साह में गायक तेज़ हो जाता है या लंबे नोट पर धीमा पड़ जाता है। ताल को अपना सहारा मानें — हाथ या पैर से हल्की मात्रा गिनते रहने से पूरा गाना कसा हुआ रहता है।',
        hindiGuidedTip: 'अंतराल (music piece) के दौरान भी मन में 1-2-3-4 गिनते रहें।',
        explanations: {
          hi: 'अक्सर उत्साह में गायक तेज़ हो जाता है या लंबे नोट पर धीमा पड़ जाता है। ताल को अपना सहारा मानें — हाथ या पैर से हल्की मात्रा गिनते रहने से पूरा गाना कसा हुआ रहता है।',
        },
        linkedTaalId: 'teentaal',
      },
      {
        id: 'w12_fix_offkey',
        week: 12,
        title: 'Diagnosing & Fixing Off-Key Sections',
        objective: 'Pinpoint whether an off-key spot is flat (low energy), sharp (neck tension), or wrong swar memory.',
        estimatedMinutes: 8,
        revisionTask: 'Identify 1 shaky line in a song and verify its exact swaras against Sa.',
        hindiExplanation:
          'अगर कोई पंक्ति बेसुरी लगे, तो पहले जांचें: क्या आप थके हैं और सुर नीचे (Flat) जा रहा है, या गले पर ज़ोर डालकर ऊपर (Sharp) खींच रहे हैं? उस अकेली पंक्ति को तानपूरे पर धीमे से 5 बार बजाकर मिलाएं।',
        hindiGuidedTip: 'मुश्किल शब्द से एक सुर पहले वाले आसान सुर को ठीक पकड़ें।',
        explanations: {
          hi: 'अगर कोई पंक्ति बेसुरी लगे, तो पहले जांचें: क्या आप थके हैं और सुर नीचे (Flat) जा रहा है, या गले पर ज़ोर डालकर ऊपर (Sharp) खींच रहे हैं? उस अकेली पंक्ति को तानपूरे पर धीमे से 5 बार बजाकर मिलाएं।',
        },
      },
      {
        id: 'w12_personal_riyaz',
        week: 12,
        title: 'Building Your Lifelong Daily Riyaz Plan',
        objective: 'Customize your Morning (voice & breath) and Evening (Alankar, expression & songs) Riyaz routine.',
        estimatedMinutes: 7,
        revisionTask: 'Customize and save your Morning & Evening step durations in Daily Riyaz.',
        hindiExplanation:
          'नियमित थोड़ा रियाज़ कभी-कभार के 2 घंटे से बहुत बेहतर है। सुबह 15–20 मिनट शांत सा, सांस और आकार का रियाज़ करें; शाम को अलंकार, ताल, मुर्की और अपने पसंदीदा बॉलीवुड गीत का अभ्यास करें।',
        hindiGuidedTip: 'अपनी दैनिक दिनचर्या को Daily Riyaz टैब में अपनी सुविधा अनुसार सेट करें।',
        explanations: {
          hi: 'नियमित थोड़ा रियाज़ कभी-कभार के 2 घंटे से बहुत बेहतर है। सुबह 15–20 मिनट शांत सा, सांस और आकार का रियाज़ करें; शाम को अलंकार, ताल, मुर्की और अपने पसंदीदा बॉलीवुड गीत का अभ्यास करें।',
        },
      },
    ],
  },
];

export const ALL_CURRICULUM_LESSONS: AcademyLesson[] = ACADEMY_MODULES.flatMap(
  (mod) => mod.lessons
);
