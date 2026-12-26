// The school page's <title>: the name, then where the school is, because most names don't say it and many schools share one.
// "School in ..." is added only when the name has no word of its own for a school.

const BRAND = 'GamaTrain'
// Google cuts a longer title on most screens, so the brand gives way first. The name and the place are never cut.
const TITLE_LENGTH = 60

// The start of a word that already says "school", in the languages the directory's names use.
const SCHOOL_WORD_STARTS = [
  // English, Romance and Germanic languages
  'school', 'academy', 'academi', 'college', 'institut', 'kindergarten', 'preschool', 'nursery', 'gymnasi', 'lyce', 'lycé', 'universi',
  'escuela', 'escola', 'colegio', 'colégio', 'colegiu', 'liceo', 'liceu', 'guarder', 'creche', 'crèche', 'école', 'ecole', 'collège', 'maternelle', 'scolaire', 'escolar', 'secundaria', 'educativ', 'schol',
  'schul', 'hochschul', 'grundschul', 'scuola', 'istituto', 'asilo', 'basisschool', 'skol', 'förskol', 'skole', 'barnehage', 'børnehave',
  // Slavic, Baltic, Turkic, South-East Asian and African languages in Latin script
  'škol', 'szkoł', 'szkol', 'liceum', 'technikum', 'przedszkol', 'gymnáz', 'gimnaz', 'mateřsk', 'matersk', 'școal', 'şcoal', 'grădini',
  'okul', 'ilkokul', 'ortaokul', 'anaokul', 'kolej', 'akadem', 'kreş', 'sekolah', 'madrasa', 'madrassa', 'madrasat', 'madrese', 'maktab', 'perguruan', 'shule', 'skuli', 'vidyalaya', 'viduhala', 'chekechea',
  // Cyrillic and Greek
  'школ', 'гимнази', 'гімназі', 'лицей', 'ліцей', 'училищ', 'колледж', 'коледж', 'академи', 'вртић', 'σχολ', 'λύκει', 'λυκει', 'γυμνάσι', 'γυμνασι', 'κολέγι', 'νηπιαγωγεί', 'δημοτικ',
  // Hebrew, Arabic, Persian and Urdu
  'בית ספר', 'בי״ס', 'מכללה', 'ישיבה', 'גן ילדים', 'مدرس', 'مدارس', 'معهد', 'أكاديمي', 'اكاديمي', 'كلية', 'روضة', 'حضانة', 'ثانوية', 'اعدادية', 'إعدادية', 'متوسطة', 'ابتدائية', 'جامعة', 'دانشگاه', 'قوتابخان', 'آموزشگاه', 'دبستان', 'دبیرستان', 'هنرستان', 'کودکستان',
  'اسکول', 'کالج', 'اکیڈمی',
  // Indian languages
  'विद्यालय', 'स्कूल', 'पाठशाला', 'महाविद्यालय', 'कॉलेज', 'विद्या', 'বিদ্যালয়', 'স্কুল', 'পাঠশালা', 'মহাবিদ্যালয়', 'কলেজ', 'মাদ্রাসা',
].map(normalize)

// Short words that also start other words or names, so only the whole word counts.
const SCHOOL_WORDS = ['kita', 'lise', 'lisesi', 'sdn', 'smp', 'sma', 'smk']

// Written without spaces between words, or joined to the word before: found anywhere in the name.
const SCHOOL_WORD_PARTS = [
  '学校', '學校', '学院', '學院', '中学', '中學', '小学', '小學', '大学', '大學', '高中', '高校', '学園', 'スクール', '幼儿园', '幼兒園', '幼稚園', '幼稚园', '保育園',
  '학교', '학원', '유치원', '어린이집', 'โรงเรียน', 'วิทยาลัย', 'อนุบาล', 'สถาบัน',
  'विद्यालय', 'বিদ্যালয়', 'schule', 'school', 'skola', 'skolan', 'skole', 'okulu',
].map(normalize)

const UNSPACED_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u

// Same word, one spelling: accents and Arabic vowel marks go, and a quote inside a Hebrew word is always the same one.
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036F\u064B-\u065F\u0670]/g, '')
    .replace(/(?<=\p{Script=Hebrew})["'׳״](?=\p{Script=Hebrew})/gu, '״')
}

const cleanText = (text?: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()

// The text as words with one space around each, so " york " is found in "New York" but not in "Yorkshire".
const asWords = (text: string) => ` ${normalize(text).replace(/[^\p{L}\p{M}\p{N}״]+/gu, ' ').trim()} `

const saysSchool = (name: string) => {
  const words = asWords(name)
  return SCHOOL_WORDS.some(word => words.includes(` ${word} `))
    || SCHOOL_WORD_STARTS.some(start => words.includes(` ${start}`))
    || SCHOOL_WORD_PARTS.some(part => words.includes(part))
}

const mentions = (name: string, place: string) =>
  UNSPACED_SCRIPT.test(place) ? normalize(name).includes(normalize(place)) : asWords(name).includes(asWords(place))

type SchoolTitleSource = {
  name?: string | null
  cityTitle?: string | null
  stateTitle?: string | null
  countryTitle?: string | null
}

/** "Lincoln High School, Chicago | GamaTrain", "Sunrise – School in Nairobi | GamaTrain". */
export const getSchoolTitle = (school: SchoolTitleSource) => {
  const name = cleanText(school.name)
  const [city, state, country] = [school.cityTitle, school.stateTitle, school.countryTitle].map(cleanText)
  // The smallest place the name doesn't have yet: "Springfield High School" gets its state.
  const place = [city, state, country].find(title => title && !mentions(name, title))
  if (!place) return `${name} | GamaTrain School Finder`

  const title = saysSchool(name) ? `${name}, ${place}` : `${name} – School in ${place}`
  const branded = `${title} | ${BRAND}`
  return branded.length <= TITLE_LENGTH ? branded : title
}

/** Half of the schools (even ids) have the new title, so Search Console can compare it with the old one. */
export const hasPlaceInTitle = (id: number | string) => Number(id) % 2 === 0
