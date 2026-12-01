/** Deskripsi ID resmi per slug; dipakai jika sheet masih placeholder atau kosong. */
export const WAYANG_DESCRIPTION_ID: Record<string, string> = {
  arjuna:
    "Salah satu tokoh Mahabharata, putra Pandu dan Kunti, Pandawa ketiga dari lima bersaudara. Arjuna dikenal sebagai pemanah terhebat—lambang disiplin, fokus, dan pengabdian.",

  srikandi:
    "Salah satu istri Arjuna; prajurit gagah yang menjadi mitra sejatinya di medan perang. Dalam tradisi wayang ia sering dibandingkan dengan sosok pejuang wanita yang teguh.",

  "arjuna-and-srikandi":
    "Pasangan ikonik wayang—kesatria dan pendampingnya—sering dipentaskan berdampingan dalam pertunjukan dan koleksi studio.",

  rama:
    "Pahlawan utama Ramayana. Kisahnya tentang melawan Rahwana demi mendapatkan kembali Shinta, sekaligus melambangkan dharma—tugas suci dan keadilan.",

  shinta:
    "Istri Rama; kecantikan dan kesetiaannya diuji ketika diculik Rahwana. Dalam wayang ia melambangkan iman dan keteguhan hati.",

  "rama-and-shinta":
    "Rama dan Shinta—simbol cinta sejati dan harmoni—kerap ditampilkan berpasangan dalam wayang kulit dan golek Makutharama.",

  "tree-of-life": `Gunungan (pohon kehidupan) membuka dan menutup pertunjukan wayang. Ada dua sisi: surga melambangkan kemakmuran dan energi baik; neraka dipakai untuk menangkal roh jahat atau mengungkapkan emosi dalam cerita.

SISI SURGA:
1. Harimau: ambisi
2. Kerbau: kekuatan dan kerja keras
3. Dua penjaga (Sapta Patala): tempat harus dirawat agar aman dan damai
4. Burung: kedamaian dan surgawi
5. Ular: bumi dan kesuburan
6. Monyet: kecerdasan
7. Kala: naluri
8. Ranting: hubungan dan harapan hidup terus tumbuh

SISI NERAKA:
Digunakan untuk menolak roh jahat atau meluapkan amarah dalam lakon—sisi yang “keras” dari gunungan.`,

  garuda:
    "Rajawala suci dalam epik Hindu, tunggangan abadi Dewa Wisnu. Garuda melambangkan perlindungan, kekuatan ilahi, dan kemandirian.",

  hanoman:
    "Kera putih pemberani dalam Ramayana; penolong setia Rama melawan Rahwana. Simbol pengabdian, keberanian, dan kesetiaan.",

  kamajaya:
    "Dewa asmara yang tampan dan penuh kasih; suami Dewi Ratih. Melambangkan cinta sejati dalam mitologi Jawa.",

  "dewi-ratih":
    "Dewi cinta, istri Kamajaya. Melambangkan kasih, keharmonisan, dan daya tarik dalam cerita wayang.",

  "kamajaya-and-dewi-ratih":
    "Pasangan dewa cinta wayang—sering berdampingan dalam pertunjukan dan koleksi sebagai simbol kasih yang seimbang.",

  semar:
    "Penasihat bijak para ksatria; di balik wujud sederhana ada kebijaksanaan dan kekuatan spiritual yang besar.",

  rahwana:
    "Antagonis utama Ramayana; raja raksa yang menguji cinta Rama–Shinta. Melambangkan nafsu dan kekuatan yang melawan dharma.",

  bima:
    "Pandawa kedua; kekuatan fisik, keberanian, dan sifat lugas dalam epik Mahabharata.",

  yudistira:
    "Pandawa tertua, pemimpin yang adil; melambangkan kebijaksanaan dan kesetiaan pada kebenaran.",

  setiyaki:
    "Tokoh Mahabharata, juga dikenal sebagai Topo Ngame, panglima kerajaan Korawa (Dorowati). Memegang gada besi kuning—simbol kekuatan dan ketahanan. Dikenal jujur, setia, dan tekun menjalankan kewajiban.",

  nakula:
    "Pandawa keempat; terkenal tampan dan mahir berkuda. Salah satu lima bersaudara dalam Mahabharata.",

  sahadeva:
    "Pandawa bungsu (Sadewa); dikenal bijaksana dan berwawasan. Melambangkan kearifan dalam lima Pandawa.",
};

const PLACEHOLDER_ID = /terjemahan\s*id|isi\s*nanti/i;

export function isWayangDescriptionIdPlaceholder(text: string | undefined): boolean {
  if (!text?.trim()) return true;
  return PLACEHOLDER_ID.test(text);
}

export function wayangDescriptionIdForSlug(slug: string): string | undefined {
  return WAYANG_DESCRIPTION_ID[slug];
}