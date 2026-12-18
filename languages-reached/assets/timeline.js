/* Tongues Reached — the spread of Scripture across history.
   milestones = individually-shown translations (ancient + Reformation/early-modern), each with a
   running `total` (languages reached so far — exact for the ancient firsts, approximate thereafter;
   the live counter then races to the real present-day figure in the modern "bloom").
   Dates use accepted approximations ("c."). grandTotal / remaining are the citeable present figures
   (UBS/Wycliffe 2025): ~795 full Bibles + ~1,815 New Testaments = ~2,610 with NT or better;
   roughly 1,500 languages still have no Scripture at all. */
window.TONGUES = {
  title: 'Languages Reached',
  subtitle: 'How the Scriptures spread across the world — one language at a time',
  era1: 'The Ancient World',
  era2: 'The Modern Age',
  grandTotal: 2610,
  bloomFromYear: 1840,
  bloomToYear: 2025,
  remainingLangs: 1500,
  revealLine: '2,610 languages now hold the New Testament or the whole Bible.',
  revealSub: 'About 1,500 languages are still waiting — shown in red. Tap one to see why.',
  finaleLead: 'For every tongue, every tribe, every nation.',
  finaleTail: 'The work is not finished.',
  closing: 'The spread goes on.',
  milestones: [
    // --- the ancient world (exact firsts) ---
    { when:'c. 400 BC', lang:'Hebrew',   place:'Jerusalem',       lat:31.78, lng:35.23, total:1,  note:'The Old Testament in its original Hebrew — the source the light spreads from.' },
    { when:'c. 250 BC', lang:'Greek',     place:'Alexandria',     lat:31.20, lng:29.92, total:2,  note:'The Septuagint — Hebrew Scripture rendered into Greek; the New Testament would be written in Greek too.' },
    { when:'c. AD 170', lang:'Syriac',    place:'Edessa',         lat:37.16, lng:38.79, total:3,  note:'Scripture in the Aramaic world — the Diatessaron, and later the Peshitta.' },
    { when:'c. AD 200', lang:'Latin',     place:'Rome',           lat:41.90, lng:12.50, total:4,  note:'The Old Latin across the Roman world; Jerome’s Vulgate followed c. AD 405.' },
    { when:'c. AD 250', lang:'Coptic',    place:'Egypt',          lat:27.18, lng:31.18, total:5,  note:'The Scriptures in the language of Christian Egypt.' },
    { when:'c. AD 350', lang:'Gothic',    place:'the Danube',     lat:44.00, lng:25.00, total:6,  note:'Ulfilas devised an alphabet to translate for the Goths.' },
    { when:'c. AD 405', lang:'Armenian',  place:'Armenia',        lat:40.18, lng:44.51, total:7,  note:'Mesrop Mashtots created an alphabet so Armenia could read the Word.' },
    { when:'c. AD 450', lang:'Ge’ez',    place:'Aksum, Ethiopia',lat:14.13, lng:38.72, total:8,  note:'Scripture in Ge’ez, the sacred tongue of the Ethiopian church.' },
    { when:'c. AD 480', lang:'Georgian',  place:'Georgia',        lat:41.72, lng:44.78, total:9,  note:'The Word in the language of the Caucasus.' },
    { when:'c. AD 863', lang:'Slavonic',  place:'Great Moravia',  lat:48.30, lng:17.30, total:10, note:'Cyril and Methodius brought the Scriptures to the Slavs.' },
    { when:'c. AD 900', lang:'Arabic',    place:'Baghdad',        lat:33.33, lng:44.40, total:11, note:'Portions of Scripture spread across the Arabic-speaking world.' },
    // --- the Reformation & the first reach overseas ---
    { when:'1382', lang:'English',   place:'England',          lat:52.20, lng:-1.50, total:18, note:'John Wycliffe’s hand-copied English Bible, from the Latin.' },
    { when:'1456', lang:'Latin (printed)', place:'Mainz',      lat:50.00, lng:8.27,  total:20, note:'Gutenberg’s press prints the Bible — Scripture can now multiply.' },
    { when:'1522', lang:'German',    place:'Wittenberg',       lat:51.87, lng:12.65, total:26, note:'Luther’s New Testament, translated from the Greek.' },
    { when:'1611', lang:'English',   place:'England',          lat:52.40, lng:-1.10, total:34, note:'The King James Bible.' },
    { when:'1663', lang:'Algonquian',place:'New England',      lat:42.30, lng:-71.10,total:46, note:'John Eliot’s Bible for the Wampanoag — the first Bible printed in the Americas.' },
    { when:'1714', lang:'Tamil',     place:'South India',      lat:11.00, lng:79.80, total:56, note:'Ziegenbalg’s Tamil New Testament — Scripture reaches India’s languages.' },
    { when:'1809', lang:'Bengali',   place:'Bengal',           lat:22.60, lng:88.40, total:70, note:'William Carey’s Bengali Bible opens the modern missionary age.' },
    { when:'1839', lang:'Hawaiian',  place:'Hawaiʻi',     lat:21.30, lng:-157.80,total:120,note:'The Hawaiian Bible — Scripture leaps across the Pacific.' }
  ],
  // land that lights up when each milestone fires, index-aligned to milestones: [lat, lng, radius].
  // a language can brighten several homelands (e.g. English → England + the USA).
  glowsByMilestone: [
    [[31.5,35,13]],                 // Hebrew — the Levant
    [[38,23,15],[31.2,29.9,11]],    // Greek — Greece + Alexandria
    [[36,39,15]],                   // Syriac — upper Mesopotamia
    [[41.9,12.5,22],[36,10,30]],    // Latin — Italy + the Roman Mediterranean
    [[27,30,16]],                   // Coptic — Egypt
    [[46,22,20]],                   // Gothic — the Danube
    [[40.2,44.5,12]],               // Armenian
    [[12,39,15]],                   // Ge'ez — Ethiopia
    [[42,44,11]],                   // Georgian
    [[49,20,26]],                   // Slavonic — eastern Europe
    [[26,45,28],[28,16,32]],        // Arabic — Middle East + North Africa
    [[52.5,-1.5,13]],               // English (Wycliffe) — England
    [[50,9,18]],                    // Latin printed (Gutenberg) — the Rhineland
    [[51,10,18]],                   // German (Luther)
    [[52.5,-1.5,13],[39,-98,30]],   // English (KJV) — England + the USA
    [[42.3,-71,12]],                // Algonquian — New England
    [[11,78,16],[7.5,81,10]],       // Tamil — South India + Sri Lanka
    [[23.7,90,15]],                 // Bengali — Bengal
    [[20.8,-156.3,11]]              // Hawaiian
  ],
  // exact country names (from countries.js) whose land fills in when each milestone fires
  countriesByMilestone: [
    ['Israel'],
    ['Greece','Egypt'],
    ['Syria','Iraq'],
    ['Italy'],
    ['Egypt'],
    ['Romania'],
    ['Armenia'],
    ['Ethiopia'],
    ['Georgia'],
    ['Czech Republic','Slovakia','Bulgaria'],
    ['Egypt','Iraq','Syria','Lebanon'],
    ['United Kingdom'],
    ['Germany'],
    ['Germany','Austria','Switzerland'],
    ['United Kingdom','United States of America'],
    ['United States of America','Canada'],
    ['India','Sri Lanka'],
    ['Bangladesh','India'],
    ['United States of America']
  ],
  // the modern bloom: regions that light GREEN as the Word spreads to hundreds, then thousands
  greenRegions: [
    { la:[30,54], lo:[-124,-72], n:8 },   // North America
    { la:[9,21],  lo:[-104,-84], n:3 },   // Central America
    { la:[-38,6], lo:[-74,-38],  n:8 },   // South America
    { la:[40,60], lo:[-8,19],    n:7 },   // Western Europe
    { la:[44,60], lo:[20,44],    n:5 },   // Eastern Europe
    { la:[5,14],  lo:[-14,9],    n:5 },   // West Africa
    { la:[-30,4], lo:[25,41],    n:6 },   // East & Southern Africa
    { la:[26,37], lo:[36,54],    n:3 },   // Middle East
    { la:[9,27],  lo:[73,87],    n:6 },   // South Asia
    { la:[-7,19], lo:[96,124],   n:7 },   // Southeast Asia
    { la:[23,44], lo:[102,139],  n:6 },   // East Asia
    { la:[-38,-12],lo:[116,176], n:5 },   // Oceania
    { la:[-16,16],lo:[158,179],  n:3 }    // Pacific Islands
  ],
  // still waiting — concentrated in the 10/40 window. each red light carries the reason
  // its languages are hard to reach (figures are representative, not exact counts).
  redRegions: [
    { la:[11,17], lo:[-9,34], n:7, name:'The Sahel',
      waiting:'~200 languages', peoples:'Fulani, Songhai, Kanuri, Zarma',
      why:'A vast, strongly Muslim belt of desert and semi-desert. Many peoples are nomadic, villages are far apart, and armed conflict across the region makes long-term translation work dangerous and slow.' },
    { la:[6,17], lo:[31,47], n:4, name:'Horn of Africa & Sudan',
      waiting:'~150 languages', peoples:'Beja, Somali clans, Nuba peoples',
      why:'War, displacement and closed borders keep outsiders out. Most peoples are Muslim and pastoral, moving with their herds, and few of their languages have ever been written down.' },
    { la:[16,27], lo:[43,54], n:3, name:'The Arabian Peninsula',
      waiting:'~60 language varieties', peoples:'Gulf & Bedouin Arabic, Mehri, Soqotri',
      why:'The heartland of Islam. Translating or distributing the Bible is restricted or illegal in much of the region, and foreign workers are rarely granted long-term access.' },
    { la:[29,37], lo:[53,71], n:4, name:'Iran & Afghanistan',
      waiting:'~80 languages', peoples:'Pashto, Dari, Baloch, Hazaragi',
      why:'Largely closed countries where conversion and Scripture distribution are forbidden. Rugged mountains isolate communities, and decades of war have cut off access entirely.' },
    { la:[25,33], lo:[69,84], n:5, name:'Pakistan & North India',
      waiting:'~300 languages', peoples:'Sindhi, Saraiki, Bhojpuri, Awadhi',
      why:'One of the most unreached places on earth. Enormous Muslim and Hindu populations, hundreds of distinct tongues, deep caste and village divisions, and rising pressure on religious minorities.' },
    { la:[21,28], lo:[74,86], n:11, name:'North & Central India',
      waiting:'~400+ languages', peoples:'Bhojpuri, Awadhi, Rajasthani, Bhili, Marwari',
      why:'India has the Bible in Hindi and many major tongues, yet the Indo-Gangetic plain is the single largest unreached bloc on earth — hundreds of millions of people across hundreds of languages, divided by caste and village, where the gospel has barely reached.' },
    { la:[19,27], lo:[84,94], n:7, name:'East India & the Tribal Belt',
      waiting:'~150 languages', peoples:'Santali, Ho, Bodo, Odia tribal groups',
      why:'Remote Adivasi (tribal) peoples across Jharkhand, Odisha and the north-east. Many speak oral-only languages, live in isolated forest and hill country, and face rising pressure on religious minorities.' },
    { la:[28,35], lo:[83,99], n:8, name:'The Himalaya & Tibet',
      waiting:'~120 languages', peoples:'Tibetan dialects, Tamang, Magar',
      why:'High-mountain Buddhist peoples scattered across valleys that take days to reach. Tibet is tightly restricted, and many languages exist only in speech, never in print.' },
    { la:[37,44], lo:[76,94], n:7, name:'Xinjiang & the Far Northwest',
      waiting:'~40 languages', peoples:'Uyghur, Kazakh, Kyrgyz, Dongxiang',
      why:'A heavily Muslim, tightly controlled region of deserts and mountains. Religious materials are restricted and surveillance is intense, so many Turkic peoples have little or no Scripture in their own language.' },
    { la:[23,30], lo:[99,110], n:10, name:'Southwest & Inland China',
      waiting:'~150+ languages', peoples:'Yi, Miao, Zhuang, Bouyei groups',
      why:'China has the Bible in Mandarin, but dozens of minority peoples across Yunnan, Guizhou and Guangxi speak languages with no Scripture — many never written down — and religious materials are limited.' },
    { la:[16,27], lo:[95,105], n:3, name:'The SE Asian Highlands',
      waiting:'~130 languages', peoples:'Shan, Wa, Hmong, Karen subgroups',
      why:'Hill tribes hidden in remote mountain ranges across Myanmar, Laos and Thailand. Civil war and closed areas, Buddhist and animist traditions, and oral-only languages all slow the work.' },
    { la:[-8,5], lo:[96,116], n:8, name:'Sumatra, Java & the Sunda Islands',
      waiting:'~150 languages', peoples:'Acehnese, Minangkabau, Sundanese, Madurese',
      why:'Indonesia has the Bible in its national language, but some of the largest Muslim peoples on earth live across Sumatra and Java. Islam is deeply rooted, open evangelism is restricted, and many regional languages have little or no Scripture.' },
    { la:[-9,2], lo:[118,141], n:7, name:'Eastern Indonesia & Papua',
      waiting:'~250 languages', peoples:'interior Papuan & Sulawesi peoples',
      why:'Among the most linguistically diverse places on earth — thousands of islands and dense jungle interiors. Highland Papua is reachable only on foot or by small plane, and hundreds of tongues remain unwritten.' },
    { la:[-11,3], lo:[-73,-50], n:6, name:'The Amazon Basin',
      waiting:'~250 languages', peoples:'Yanomami, Tikuna, isolated Amazonian peoples',
      why:'South America has the Scriptures in Spanish and Portuguese, but deep in the rainforest of Brazil, Peru and their neighbours live hundreds of indigenous peoples — some never contacted by the outside world. Their lands are reachable only by river or small plane, their languages are spoken and never written, and many groups keep outsiders away.' },
    { la:[21,34], lo:[-10,25], n:7, name:'North Africa & the Sahara',
      waiting:'~100 languages', peoples:'Tashelhit, Kabyle, Tuareg, Saharan Arabic',
      why:'The Maghreb and the Sahara are almost entirely Muslim, and Bible distribution is restricted or banned. Millions speak Berber (Amazigh) languages that have little or no Scripture, and open Christian work is nearly impossible.' },
    { la:[2,11], lo:[6,30], n:10, name:'Nigeria & Central Africa',
      waiting:'~500 languages', peoples:'Middle Belt, Chadic, Adamawa & Ubangian peoples',
      why:'Nigeria alone has some five hundred languages, and the belt running east through Cameroon, Chad and the Central African Republic holds hundreds more. Many are small, oral-only tongues, and the region is torn between a Muslim north and a Christian south.' },
    { la:[37,46], lo:[55,75], n:5, name:'Central Asia',
      waiting:'~80 languages', peoples:'Uzbek, Turkmen, Tajik, Karakalpak, Pamiri peoples',
      why:'The Muslim republics of the old Silk Road, where governments tightly control religion and Scripture distribution. The major languages have some Scripture, but dozens of smaller mountain and steppe tongues have none.' },
    { la:[-10,-1], lo:[141,152], n:6, name:'Papua New Guinea',
      waiting:'~300 languages', peoples:'highland & Sepik peoples',
      why:'The most linguistically dense country on earth — over eight hundred living languages. Communities are cut off by mountains and jungle, reachable only on foot or by small plane, and hundreds of their languages have never been written down.' }
  ],
  // The modern spread, driven by HISTORY not geography. Every reached land-cell is assigned to the era
  // it was actually reached. RULES ARE MATCHED IN ORDER, first hit wins, and they are listed FRONTIER-
  // FIRST so the last-reached places (New Guinea, the deep Amazon, the African interior) claim their
  // late year before a broad early box can swallow them; the runtime then SORTS the field by `year`,
  // so on screen it still runs 1840 → today, the established Christian world first, outward to the
  // frontier. The final rule has regions:null = catch-all, so no reached land is ever left dark. At
  // runtime the field is subsampled (with ≥1 point guaranteed per country) so the number of lit points
  // tracks the real present figure (~2,610); counter + field of lights climb together. Era-accurate,
  // not pinpoint per language. regions = boxes [latMin,latMax,lngMin,lngMax].
  eraRules: [
    { year:1975, label:'The Translation Explosion', regions:[
      [-12,1,128,153],[-15,7,-74,-47] ] },                       // New Guinea, the deep Amazon
    { year:1945, label:'Into the Interior', regions:[
      [-20,10,-82,-55],[-11,8,95,129],[-16,10,8,30] ] },         // Andes/W. Amazon, island SE Asia, Central African interior
    { year:1910, label:'Across Africa & Asia', regions:[
      [-26,16,-18,48],[-10,25,90,130],[25,50,50,100],[-26,-11,43,51] ] },
    { year:1875, label:'The Missionary Century', regions:[
      [-30,25,-118,-34],[5,32,68,90],[20,54,100,146],[-35,-22,12,34],[-25,30,150,180],[-25,30,-180,-150] ] },
    { year:1840, label:'The Established World', regions:[
      [35,72,-25,45],[45,72,30,65],[25,72,-170,-52],[-45,-10,112,154],[-48,-34,165,179],[-56,-30,-77,-52] ] },
    { year:2005, label:'The Final Reach', regions:null }
  ]
};
