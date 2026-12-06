const fig = (src, no, caption) =>
  `<figure><img src="screenshots/${src}" alt=""><figcaption><strong>Figure ${no}.</strong> ${caption}</figcaption></figure>`;

const note = (label, html) => `<div class="callout"><strong class="lbl">${label}</strong>${html}</div>`;
const warn = (label, html) => `<div class="callout warn"><strong class="lbl">${label}</strong>${html}</div>`;

function table(headers, rows, cls = "small") {
  const head = headers.map((h) => `<th>${h}</th>`).join("");
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("");
  return `<table class="${cls}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function flow(steps) {
  return `<div class="flow">${steps
    .map((step, index) => `${index ? '<div class="arrow">↓</div>' : ""}<div class="box">${step}</div>`)
    .join("")}</div>`;
}

export function body(lang) {
  const id = lang === "id";
  const t = (a, b) => (id ? a : b);
  const H = t(
    ["Field", "Apa yang diisi", "Contoh", "Hasil di website"],
    ["Field", "What to enter", "Example", "Result on the website"],
  );
  return `
<h2 class="kicker">${t("Bab 1", "Chapter 1")}</h2>
<h2 id="c1">${t("Ikhtisar website", "Website overview")}</h2>
<p class="lede">${t(
    "Makutharama Travel tampil di publik sebagai The Grand Voyage: atelier perjalanan dari Makutharama Puppet Studio di Jakarta. Situs ini menjual tur yang pelan dan berbasis cerita, bukan daftar destinasi generik.",
    "Makutharama Travel appears in public as The Grand Voyage: the travel atelier of Makutharama Puppet Studio in Jakarta. The site sells unhurried, story-led tours rather than a generic destination list.",
  )}</p>
<p>${t(
    "Tujuan situs bagi pengunjung adalah memilih paket, melihat ketersediaan, memesan, membayar dengan bukti transfer, membaca cerita studio, dan menghubungi tim. Tujuan bagi administrator adalah mengubah katalog, harga, kapasitas, armada, dan pesan tamu tanpa membuka kode.",
    "For a visitor, the site is for choosing a package, seeing availability, booking, paying with a transfer receipt, reading the studio story, and reaching the team. For an administrator, it is for changing the catalogue, prices, capacity, fleet, and guest messages without opening the code.",
  )}</p>
${fig(
  "01-home-hero.png",
  "1.1",
  t(
    "Beranda produksi. Header memuat logo, pencarian, bahasa, mata uang, tombol Plan Your Voyage, dan menu utama.",
    "Production homepage. The header carries the logo, search, language, currency, Plan Your Voyage, and the main menu.",
  ),
)}
<h3>${t("Navigasi yang benar-benar ada", "Navigation that is actually present")}</h3>
<p>${t(
    "Menu desktop, dari kiri ke kanan: Tour Package, Car Rental, Inspiration, Destination, Wayang, About Us, Contact, Bookings. Di kanan atas ada Search, pemilih bahasa, pemilih mata uang, dan Plan Your Voyage. Tombol WhatsApp hijau menempel di setiap halaman yang diaudit.",
    "The desktop menu, left to right: Tour Package, Car Rental, Inspiration, Destination, Wayang, About Us, Contact, Bookings. At the top right are Search, the language switcher, the currency switcher, and Plan Your Voyage. A green WhatsApp button sits on every page audited.",
  )}</p>
${table(
  t(["Menu", "Alamat", "Fungsi"], ["Menu", "Address", "Purpose"]),
  [
    ["Tour Package", "/journeys", t("Katalog tur dan filter", "Tour catalogue and filters")],
    ["Car Rental", "/car-rental", t("Saat audit: halaman coming soon", "At audit: a coming-soon page")],
    ["Inspiration", "/inspiration", t("Artikel bacaan", "Reading articles")],
    ["Destination", "/destination", t("Peta destinasi", "Destination map")],
    ["Wayang", "/wayang", t("Tokoh wayang", "Puppet characters")],
    ["About Us", "/about", t("Cerita studio", "Studio story")],
    ["Contact", "/contact", t("Formulir pesan", "Message form")],
    ["Bookings", "/orders", t("Lacak pesanan", "Track a booking")],
  ],
)}
${fig(
  "23-mobile-menu.png",
  "1.2",
  t(
    "Di layar sempit, menu yang sama dibuka dari tombol Menu. Plan Your Voyage menjadi tombol Book.",
    "On a narrow screen the same menu opens from the Menu button. Plan Your Voyage becomes a Book button.",
  ),
)}
${fig(
  "22-mobile-home.png",
  "1.3",
  t(
    "Beranda ponsel. Hero, dua tombol ajakan, dan WhatsApp tetap ada. Menu horizontal berubah menjadi ikon.",
    "Phone homepage. The hero, two calls to action, and WhatsApp remain. The horizontal menu becomes icons.",
  ),
)}
<p>${t(
    "Alias yang diverifikasi: /tours membuka /journeys, /contact-us membuka /contact, dan /book tanpa paket membuka /journeys. /login tidak membuat akun tamu; halaman itu kembali ke beranda. Masuk admin hanya lewat /admin/login.",
    "Verified aliases: /tours opens /journeys, /contact-us opens /contact, and /book without a package opens /journeys. /login does not create a guest account; that page returns home. Admin sign-in is only at /admin/login.",
  )}</p>
${note(
  t("Hubungan dengan Admin Panel", "Link to the Admin Panel"),
  t(
    "<p>Hampir semua kartu, harga, tanggal buka, dan pesan di situs publik dibaca dari Google Spreadsheet. Administrator mengubahnya lewat Admin Panel. Dua halaman publik — Inspiration dan About Us — tampil di situs, tetapi pada panel produksi yang diaudit tidak ada menu admin untuk keduanya. Penjelasan ada di Bab 4.</p>",
    "<p>Nearly every card, price, open date, and message on the public site is read from a Google Spreadsheet. Administrators change those through the Admin Panel. Two public pages — Inspiration and About Us — are on the site, but the production panel audited here has no admin menu for either. Chapter 4 explains that limit.</p>",
  ),
)}

<h2 class="kicker chapter">${t("Bab 2", "Chapter 2")}</h2>
<h2 id="c2">${t("Panduan pengunjung", "Public website guide")}</h2>
<h3>2.1 ${t("Beranda", "Homepage")}</h3>
<p>${t(
    "Beranda membuka dengan video latar. Teks yang tampil pada audit: eyebrow “Jakarta · Heritage Tours”, judul “Restore the art of slow exploration.”, dan paragraf tentang perjalanan pelan di Jakarta. Tiga penanda kepercayaan: Classic Luxury, Bespoke Service, Authentic Experience. Kartu wayang di kanan berputar (contoh yang tertangkap: Semar).",
    "The homepage opens on a background video. Copy seen at audit: the eyebrow “Jakarta · Heritage Tours”, the title “Restore the art of slow exploration.”, and a paragraph about unhurried Jakarta travel. Three trust marks: Classic Luxury, Bespoke Service, Authentic Experience. A puppet card on the right rotates (the captured frame shows Semar).",
  )}</p>
<p>${t(
    "Explore Journeys menuju /journeys. Our Story menuju /about. Video latar diubah di Admin → Landing video. Kartu wayang berasal dari karakter yang aktif di Admin → Wayang.",
    "Explore Journeys goes to /journeys. Our Story goes to /about. The background video is changed in Admin → Landing video. The puppet card comes from characters that are active in Admin → Wayang.",
  )}</p>
<h3>2.2 ${t("Guest favorites", "Guest favorites")}</h3>
<p>${t(
    "Di bawah hero ada bagian Guest favorites: kartu tur yang paling sering dipesan. Setiap kartu menampilkan foto, badge durasi (Half day atau Full day), persen diskon bila ada, lokasi, durasi, nama paket, harga coret, dan harga per tamu. Tombol pada kartu: Itinerary & details, dan Book Now (atau Pesan, mengikuti bahasa).",
    "Under the hero is Guest favorites: the tour cards guests book most. Each card shows a photo, a duration badge (Half day or Full day), a discount percent when one exists, location, duration, package name, a compare-at price, and a per-guest price. Card actions: Itinerary & details, and Book Now (or Pesan, following the language).",
  )}</p>
${fig(
  "02-home-favorites.png",
  "2.1",
  t(
    "Tiga kartu Guest favorites di beranda, dengan filter Half-day, Full-day, dan All tours, plus pencarian lokasi dan tanggal.",
    "Three Guest favorites cards on the homepage, with Half-day, Full-day, and All tours filters, plus location and date search.",
  ),
)}
<p>${t(
    "Kartu yang tampil, urutannya, fotonya, dan tier harga yang dipakai kartu diatur di Admin → Packages (aktif, guest favorites, urutan home, foto, harga kartu). Angka rupiahnya diubah di Admin → Prices.",
    "Which cards appear, their order, their photos, and which price tier the card uses are set in Admin → Packages (active, guest favorites, home order, photo, card price). The rupiah amounts are changed in Admin → Prices.",
  )}</p>
<h3>2.3 ${t("Peta destinasi", "Destination map")}</h3>
${fig(
  "03-home-destinations.png",
  "2.2",
  t(
    "Bagian destinasi di beranda. Jakarta dapat dipilih. Bandung, Yogyakarta, dan Bromo bertanda coming soon pada audit.",
    "The destination section on the homepage. Jakarta can be selected. Bandung, Yogyakarta, and Bromo were marked coming soon at audit.",
  ),
)}
<p>${t(
    "Penanda yang Available membuka halaman kota. Penanda yang belum available tidak membuka halaman penuh. Status itu adalah saklar Available di Admin → Destinations.",
    "An Available marker opens the city page. A marker that is not yet available does not open a full page. That status is the Available switch in Admin → Destinations.",
  )}</p>
<h3>2.4 ${t("Mengapa memilih kami, kutipan, dan footer", "Why choose us, the quote, and the footer")}</h3>
${fig(
  "04-home-why.png",
  "2.3",
  t(
    "Bagian alasan memilih Makutharama: studio sejak 1990-an, ulasan tamu, pembatalan, kunjungan studio, lalu empat janji layanan.",
    "The reasons-to-choose section: the studio since the 1990s, guest reviews, cancellation, the studio visit, then four service promises.",
  ),
)}
${fig(
  "05-home-footer.png",
  "2.4",
  t(
    "Footer dan bilah kontak. Email, telepon, jam operasi, tautan destinasi, tautan berguna, dan catatan pembayaran transfer.",
    "Footer and contact bar. Email, phone, operating hours, destination links, useful links, and the transfer-payment note.",
  ),
)}
<p>${t(
    "Pada audit, bilah emas menampilkan hello@makutharama.com, +62 821 2345 779, dan jam Mon–Fri 8:00–17:00 serta Sat–Sun 9:00–17:00 WIB. Footer mengulang tautan menu dan menulis bahwa pembayaran dilakukan dengan transfer lalu bukti dikirim. Halaman Contact, pada saat yang sama, menulis “Closed · 9:00 AM – 5:00 PM WIB” dan “Phone number shared upon booking confirmation”. Kedua teks itu tampil bersamaan. Administrator yang ingin menyamakan jam perlu mengetahui bahwa jam di footer bukan field yang ditemukan di Admin Panel pada audit ini.",
    "At audit the gold bar showed hello@makutharama.com, +62 821 2345 779, and hours of Mon–Fri 8:00–17:00 and Sat–Sun 9:00–17:00 WIB. The footer repeats the menu links and states that payment is a transfer followed by a receipt. The Contact page, at the same time, read “Closed · 9:00 AM – 5:00 PM WIB” and “Phone number shared upon booking confirmation”. Both texts were on screen together. An administrator who wants the hours to match should know that the footer hours were not a field found in the Admin Panel during this audit.",
  )}</p>
<h3>2.5 ${t("Halaman paket tur", "Tour package pages")}</h3>
${fig(
  "07-journeys.png",
  "2.5",
  t(
    "Katalog /journeys. Pengunjung menyaring lokasi, durasi, tanggal, lalu All, Half day, atau Full day.",
    "The /journeys catalogue. Visitors filter by location, duration, and date, then All, Half day, or Full day.",
  ),
)}
<p>${t(
    "Tiga paket yang tampil pada audit: Jakarta City Half Day Tour 101, Jakarta City Full Day Tour, dan Jakarta City Half-Day Tour with Lunch. Membuka kartu masuk ke /journeys/[slug].",
    "Three packages were on screen at audit: Jakarta City Half Day Tour 101, Jakarta City Full Day Tour, and Jakarta City Half-Day Tour with Lunch. Opening a card goes to /journeys/[slug].",
  )}</p>
${fig(
  "09-journey-booking.png",
  "2.6",
  t(
    "Detail perjalanan: ringkasan, itinerary, dan panel Check availability dengan dewasa, anak, kalender, dan harga per tamu.",
    "Journey detail: overview, itinerary, and the Check availability panel with adults, children, a calendar, and the per-guest price.",
  ),
)}
<p>${t(
    "Panel pemesanan ada di halaman tur, bukan di formulir terpisah yang selalu terbuka. Pengunjung memilih jumlah dewasa dan anak, tanggal yang dibuka admin, lalu jam jemput. Warna kalender: masih ada kursi, hampir penuh, penuh, atau belum dibuka. Harga mengikuti jumlah tamu (contoh yang tertangkap: harga grup 2–4 tamu). /book tanpa parameter hanya kembali ke katalog. Jika URL /book membawa nama paket, situs mengarahkan ke halaman tur tersebut.",
    "The booking panel lives on the tour page, not on a separate form that is always open. The visitor chooses adults and children, a date the administrator has opened, then a pickup time. Calendar colours: seats left, almost full, full, or not yet opened. The price follows the party size (the captured example showed the 2–4 guest group price). /book with no parameters only returns to the catalogue. If a /book URL carries a package name, the site sends the visitor to that tour page.",
  )}</p>
<p>${t(
    "Setelah pesanan tersimpan, tamu membayar sesuai rekening di Settings dan mengunggah bukti. Halaman bayar adalah /book/pay/[kode-pesanan]. Halaman konfirmasi adalah /book/confirmation/[kode-pesanan]. Keduanya membutuhkan kode pesanan, jadi tidak dibuka sebagai halaman umum pada audit ini. Status “proof submitted” pada pesanan sungguhan menunjukkan bahwa unggah bukti memang dipakai.",
    "After the order is stored, the guest pays the account held in Settings and uploads a receipt. The pay page is /book/pay/[order-code]. The confirmation page is /book/confirmation/[order-code]. Both need an order code, so they were not opened as public pages during this audit. A real order in “proof submitted” shows that receipt upload is in use.",
  )}</p>
<h3>2.6 ${t("Destinasi", "Destinations")}</h3>
${fig(
  "10-destinations.png",
  "2.7",
  t(
    "Hub /destination: peta Indonesia. Kartu Jakarta bertanda Available now dan punya tombol View itinerary.",
    "The /destination hub: a map of Indonesia. The Jakarta card was marked Available now and has View itinerary.",
  ),
)}
${fig(
  "11-jakarta.png",
  "2.8",
  t(
    "Halaman /destination/jakarta: judul hero, pengantar, tombol tur, dan bagian paket di bawahnya.",
    "The /destination/jakarta page: hero title, introduction, tour buttons, and a package section below.",
  ),
)}
<p>${t(
    "Pada audit, Jakarta dan Bali bertanda available di admin. Bandung, Yogyakarta, Bromo, dan satu destinasi bernama “destination” ada di daftar tetapi tidak bertanda available. Isi hero, fakta, dan foto kota diubah di Admin → Destinations.",
    "At audit, Jakarta and Bali were marked available in admin. Bandung, Yogyakarta, Bromo, and one destination named “destination” were in the list but not marked available. Hero copy, facts, and the city photo are edited in Admin → Destinations.",
  )}</p>
<h3>2.7 ${t("About, Inspiration, dan Wayang", "About, Inspiration, and Wayang")}</h3>
${fig("12-about.png", "2.9", t("Awal halaman /about: cerita studio dan tiga pokok.", "The top of /about: the studio story and three points."))}
${fig("13-about-gallery.png", "2.10", t("Lanjutan halaman About, termasuk galeri studio.", "Further down About, including the studio gallery."))}
${fig("15-inspiration.png", "2.11", t("Hub /inspiration dengan artikel unggulan. Contoh yang dibuka: Wayang for first-time visitors.", "The /inspiration hub with a featured article. The article opened was Wayang for first-time visitors."))}
${fig("17-wayang.png", "2.12", t("Halaman /wayang. Kartu tokoh membuka /wayang/[slug], misalnya Semar dan Arjuna.", "The /wayang page. A character card opens /wayang/[slug], for example Semar and Arjuna."))}
${warn(
  t("Bukan menu admin pada panel yang diaudit", "Not an admin menu on the panel that was audited"),
  t(
    "<p>Inspiration dan About Us tampil untuk pengunjung. Pada penelusuran utama, /admin/inspiration dan /admin/about mengembalikan 404 dan tidak ada di sidebar. Jika edisi panel Anda sudah menampilkan menu itu, gunakan menu tersebut. Jika tidak ada, isi kedua halaman tidak diubah dari Admin Panel. Wayang punya menu admin sendiri pada kedua keadaan.</p>",
    "<p>Inspiration and About Us are visible to visitors. During the main walkthrough, /admin/inspiration and /admin/about returned 404 and were not in the sidebar. If your edition of the panel already shows those menus, use them. If they are absent, those two pages are not edited from the Admin Panel. Wayang has its own admin menu in either case.</p>",
  ),
)}
<h3>2.8 ${t("Sewa mobil", "Car rental")}</h3>
${fig(
  "19-car-rental.png",
  "2.13",
  t(
    "Halaman /car-rental pada audit menampilkan “Car rental coming soon”, bukan daftar mobil.",
    "At audit, /car-rental showed “Car rental coming soon”, not a vehicle list.",
  ),
)}
<p>${t(
    "Harga dan foto mobil tetap tersimpan di Admin → Prices, bagian Sewa mobil, dan juga sebagai kunci car_ di Settings. Selama halaman publik bertuliskan coming soon, tamu tidak melihat armada itu. Saklar yang terkait adalah car_rental_public di Settings.",
    "Vehicle rates and photos are still stored in Admin → Prices, in the car-rental section, and also as car_ keys in Settings. While the public page says coming soon, guests do not see that fleet. The related switch is car_rental_public in Settings.",
  )}</p>
<h3>2.9 ${t("Kontak, ulasan, dan lacak pesanan", "Contact, reviews, and booking lookup")}</h3>
${fig(
  "14-contact.png",
  "2.14",
  t(
    "Formulir /contact: nama, email, telepon atau WhatsApp, dan pesan. Tombol Send message.",
    "The /contact form: name, email, phone or WhatsApp, and message. The button is Send message.",
  ),
)}
<p>${t(
    "Pesan masuk ke Admin → Inquiries. Pada audit ada dua pesan belum dibaca, jadi penyimpanan formulir terverifikasi. Pengiriman email salinan lewat Resend tidak diuji dengan mengirim pesan baru.",
    "Messages arrive in Admin → Inquiries. Two unread messages were present at audit, so form storage is verified. Sending a copy by email through Resend was not tested by submitting a new message.",
  )}</p>
${fig(
  "20-feedback.png",
  "2.15",
  t(
    "Halaman /feedback. Tamu memilih tur, bintang, nama, email, tanggal tur, dan teks ulasan.",
    "The /feedback page. The guest chooses a tour, stars, name, email, tour date, and review text.",
  ),
)}
${fig(
  "21-orders-lookup.png",
  "2.16",
  t(
    "Halaman /orders. Tamu melacak pesanan dengan kode ORD-… atau dengan email dan telepon yang sama seperti saat memesan.",
    "The /orders page. A guest tracks a booking with an ORD-… code, or with the same email and phone used at booking.",
  ),
)}
<p>${t(
    "Pencarian di header, pemilih bahasa, dan pemilih mata uang ada di setiap halaman berkepala situs. Bahasa English dan Bahasa Indonesia adalah teks asli. Bahasa lain yang dinyalakan admin memakai terjemahan otomatis. Mata uang yang tampil pada audit adalah IDR.",
    "Header search, the language switcher, and the currency switcher are on every page that uses the site header. English and Bahasa Indonesia are the original texts. Other languages the administrator enables use automatic translation. The currency on screen at audit was IDR.",
  )}</p>

<h2 class="kicker chapter">${t("Bab 3", "Chapter 3")}</h2>
<h2 id="c3">${t("Admin Panel", "Admin Panel")}</h2>
<h3>3.1 ${t("Masuk", "Sign in")}</h3>
<p>${t(
    "Buka https://www.makutharamatravel.com/admin/login dengan https. Satu kata sandi dipakai bersama. Kata sandi itu disimpan di lingkungan server sebagai ADMIN_PASSWORD. Panduan ini tidak menuliskan nilainya. Minta kredensial resmi kepada pengelola sistem. Tidak ada peran terpisah: siapa pun yang masuk dapat melihat pesanan, mengubah harga, dan menghapus data.",
    "Open https://www.makutharamatravel.com/admin/login over https. One shared password is used. That password is stored in the server environment as ADMIN_PASSWORD. This guide does not print its value. Ask the system owner for the official credential. There are no separate roles: anyone who signs in can see orders, change prices, and delete data.",
  )}</p>
${fig("a00-login.png", "3.1", t("Layar Studio admin. Satu field Password dan tombol Sign in.", "The Studio admin screen. One Password field and a Sign in button."))}
${warn(
  t("Jika masuk gagal", "If sign-in fails"),
  `<p>${t(
    "Periksa https, bukan http. Cookie sesi tidak menempel di http. Pesan “Invalid password” berarti kata sandi tidak sama dengan nilai di server. Pesan bahwa admin belum dikonfigurasi berarti variabel lingkungan kosong. Jangan menaruh kata sandi di spreadsheet atau di halaman publik.",
    "Use https, not http. The session cookie does not stick on http. “Invalid password” means the password does not match the server value. A message that admin is not configured means the environment variable is empty. Do not put the password in the spreadsheet or on a public page.",
  )}</p>`,
)}
<h3>3.2 ${t("Sidebar", "Sidebar")}</h3>
<p>${t(
    "Sidebar produksi yang terbuka pada audit, lengkap:",
    "The production sidebar opened during the audit, in full:",
  )}</p>
${table(
  t(
    ["No.", "Menu", "Bagian", "Fungsi", "Data", "Dampak ke situs publik"],
    ["No.", "Menu", "Group", "Function", "Data", "Effect on the public site"],
  ),
  [
    ["1", "Overview", t("Operasi", "Operations"), t("Ringkasan hari ini", "Today’s summary"), t("Pesanan, kapasitas, pesan", "Orders, capacity, messages"), t("Tidak mengubah tampilan", "Does not change the layout")],
    ["2", "Orders", t("Operasi", "Operations"), t("Daftar dan detail pesanan", "Order list and detail"), "orders, order_lines", t("Status dan jadwal tamu", "Guest status and schedule")],
    ["3", "Inquiries", t("Operasi", "Operations"), t("Pesan formulir kontak", "Contact-form messages"), "inquiries", t("Tidak tampil di beranda", "Not shown on the homepage")],
    ["4", "Reviews", t("Operasi", "Operations"), t("Ulasan tamu", "Guest reviews"), "guest_feedback", t("Ulasan di halaman tur", "Reviews on the tour page")],
    ["5", "Capacity", t("Operasi", "Operations"), t("Kalender kursi", "Seat calendar"), "availability", t("Tanggal yang bisa dipesan", "Dates that can be booked")],
    ["6", "Packages", t("Katalog", "Catalogue"), t("Paket tur", "Tour packages"), "packages", t("Kartu dan halaman tur", "Tour cards and tour pages")],
    ["7", "Prices", t("Katalog", "Catalogue"), t("Harga IDR, VIP, mobil", "IDR prices, VIP, cars"), "package_price_tiers, settings", t("Harga di kartu dan checkout", "Prices on cards and at checkout")],
    ["8", "Destinations", t("Katalog", "Catalogue"), t("Kota di peta", "Cities on the map"), t("data destinasi", "destination data"), t("Peta dan halaman kota", "Map and city pages")],
    ["9", "Wayang", t("Katalog", "Catalogue"), t("Tokoh", "Characters"), "characters", t("Halaman /wayang dan kartu hero", "The /wayang page and the hero card")],
    ["10", "Fleet & guides", t("Katalog", "Catalogue"), t("Mobil operasional dan pemandu", "Operational cars and guides"), "vehicles, guides", t("Penugasan di pesanan", "Assignment on an order")],
    ["11", "Languages", t("Situs", "Site"), t("Bahasa switcher", "Language switcher"), "settings", t("Menu bahasa di header", "Language menu in the header")],
    ["12", "Currencies", t("Situs", "Site"), t("Mata uang switcher", "Currency switcher"), "settings", t("Menu mata uang di header", "Currency menu in the header")],
    ["13", "Landing video", t("Situs", "Site"), t("Video beranda", "Homepage video"), "settings", t("Latar hero", "Hero background")],
    ["14", "Settings", t("Situs", "Site"), t("Kunci pengaturan", "Setting keys"), "settings", t("Rekening, kurs, nama situs, mobil", "Bank account, rate, site name, cars")],
  ],
)}
<p>${t(
    "Tautan Public site di bawah sidebar kembali ke beranda. Pada penelusuran utama, /admin/car-rental, /admin/inspiration, dan /admin/about mengembalikan 404, dan sidebar memuat Fleet & guides. Sewa mobil saat itu diurus di dalam Prices. Satu tangkapan detail pesanan yang diambil lebih kemudian menampilkan label Sewa mobil, Inspiration, dan About us di sidebar. Jika sidebar Anda sudah memuat ketiga menu itu, bukalah menu tersebut; field mobil di bab ini tetap berlaku, dan halaman publik Inspiration serta About tetap seperti Bab 2. Anggap keterangan 404 berlaku hanya bila menu itu memang tidak ada.",
    "Public site at the bottom of the sidebar returns to the homepage. During the main walkthrough, /admin/car-rental, /admin/inspiration, and /admin/about returned 404, and the sidebar contained Fleet & guides. Car rental was handled inside Prices. One later screenshot of an order shows Sewa mobil, Inspiration, and About us in the sidebar. If your sidebar already contains those three menus, open them; the car fields in this chapter still apply, and the public Inspiration and About pages remain as in Chapter 2. Treat the 404 note as current only when those menus are actually absent.",
  )}</p>
<h3>3.3 ${t("Overview", "Overview")}</h3>
${fig(
  "a01-overview.png",
  "3.2",
  t(
    "Overview. Nama tamu pada gambar ini disamarkan. Angka dan status adalah data produksi pada saat audit.",
    "Overview. Guest names in this figure are masked. The counts and statuses are production data at the time of the audit.",
  ),
)}
<p>${t(
    "Cara membaca layar ini, dari atas:",
    "How to read this screen, from the top:",
  )}</p>
<ul>
<li>${t("Pita kuning adalah pekerjaan yang menunggu: pesan belum dibaca, ulasan baru, atau tanggal yang kursinya habis. Open membawa ke menu terkait.", "Yellow strips are waiting work: unread messages, new reviews, or dates with no seats left. Open goes to the related menu.")}</li>
<li>${t("Upcoming departures: tur 14 hari ke depan. Kolom tanggal membuka detail pesanan.", "Upcoming departures: tours in the next 14 days. The date column opens the order.")}</li>
<li>${t("Tight capacity: tujuh hari dengan sisa kursi kecil. Angka 0 left berarti penuh.", "Tight capacity: seven days with few seats left. 0 left means full.")}</li>
<li>${t("Today: jumlah tur, tamu, penugasan, dan kotak masuk hari ini.", "Today: tours, guests, assignments, and the inbox for today.")}</li>
<li>${t("Revenue menghitung pesanan yang sudah dibayar sampai selesai, dalam dolar pada kartu itu.", "Revenue counts orders from paid through to done, in dollars on that card.")}</li>
<li>${t("Orders by stage menghitung pending payment, paid, confirmed, assigned, completed, dan cancelled.", "Orders by stage counts pending payment, paid, confirmed, assigned, completed, and cancelled.")}</li>
<li>${t("Latest bookings adalah pesanan terbaru. Assign fleet pada sebuah baris membuka pesanan agar mobil dan pemandu dipilih.", "Latest bookings are the newest orders. Assign fleet on a row opens the order so a vehicle and guide can be chosen.")}</li>
</ul>

<h2 class="kicker chapter">${t("Bab 4", "Chapter 4")}</h2>
<h2 id="c4">${t("Panduan isi", "Content guide")}</h2>
<p>${t(
    "Setiap tabel di bab ini diambil dari label yang tampil di Admin Panel produksi. Contoh adalah contoh pengisian, bukan data rahasia yang sedang tersimpan. Nomor rekening, kata sandi, dan data tamu tidak dicetak.",
    "Every table in this chapter comes from labels that appear in the production Admin Panel. Examples are examples of how to fill a field, not secret data currently stored. Account numbers, the password, and guest data are not printed.",
  )}</p>

<h3>4.1 Orders</h3>
${fig("a02-orders.png", "4.1", t("Daftar pesanan. Email pada gambar disamarkan. Ada ekspor CSV dan Excel, serta tab Slot calendar.", "The order list. Email addresses in the figure are masked. CSV and Excel export are available, plus a Slot calendar tab."))}
${fig("a17-order-detail.png", "4.2", t("Detail pesanan. Nama, email, telepon, dan alamat jemput pada gambar diganti. Bukti pembayaran tetap terlihat sebagai berkas.", "Order detail. Name, email, phone, and pickup in the figure are replaced. The payment receipt still shows as a file."))}
${table(H, [
  ["Name", t("Nama tamu", "Guest name"), "Maria Santoso", t("Identitas di daftar pesanan", "Identity on the order list")],
  ["Email", t("Email tamu", "Guest email"), "maria@example.com", t("Penerima kabar pesanan dan kunci lacak", "Order-mail recipient and a lookup key")],
  ["Phone", t("Telepon atau WhatsApp", "Phone or WhatsApp"), "+62 812 0000 0000", t("Kunci lacak kedua", "The second lookup key")],
  ["Pickup", t("Titik jemput", "Pickup point"), "Hotel lobby, Jakarta", t("Catatan operasional, bukan halaman publik", "An operations note, not a public page")],
  ["Transport", "Shared atau VIP", "Shared", t("Memakai kursi shared atau slot VIP", "Uses a shared seat or a VIP slot")],
  ["Tour date", t("Tanggal tur pada baris", "Tour date on the line"), "2026-12-08", t("Hari yang mengunci kapasitas", "The day that holds capacity")],
  ["Guests", t("Jumlah tamu pada baris, 1–30", "Guest count on the line, 1–30"), "2", t("Kursi yang dihitung ulang saat simpan", "Seats recounted on save")],
  ["Status", t("Tahap pesanan", "Order stage"), "confirmed", t("Tahap di Overview dan halaman lacak", "The stage on Overview and the lookup page")],
  ["Vehicle", t("Mobil dari Fleet", "A vehicle from Fleet"), "vip-1", t("Penugasan internal", "An internal assignment")],
  ["Guide", t("Pemandu dari Fleet", "A guide from Fleet"), "guide-1", t("Penugasan internal", "An internal assignment")],
  ["Internal notes", t("Catatan tim", "Team notes"), "Start time: 10:00", t("Tidak ditulis sebagai pemasaran", "Not written out as marketing copy")],
])}
<p>${t(
    "Status yang ada pada layar detail: pending payment, proof submitted, paid, confirmed, assigned, completed, cancelled. Tandai pesanan berhasil menyimpan status confirmed dan dipakai setelah bukti pembayaran ada. Cancelled menyimpan riwayat. Delete order permanently menghapus baris di orders dan order_lines. Hapus hanya jika pesanan memang salah. Untuk batal biasa, pakai cancelled lalu Save changes.",
    "Statuses on the detail screen: pending payment, proof submitted, paid, confirmed, assigned, completed, cancelled. Tandai pesanan berhasil saves confirmed and is used after a payment receipt exists. Cancelled keeps the history. Delete order permanently removes the rows in orders and order_lines. Delete only when the order is genuinely wrong. For an ordinary cancellation, use cancelled and then Save changes.",
  )}</p>
<p>${t(
    "Mengubah tanggal atau jumlah tamu memeriksa kapasitas sebelum simpan. Jika hari itu tutup atau kursi tidak cukup, simpan ditolak. Slot calendar di daftar pesanan memakai paket dan transport yang sama dengan Capacity.",
    "Changing the date or the guest count checks capacity before saving. If that day is closed or seats are short, the save is refused. The slot calendar on the order list uses the same package and transport as Capacity.",
  )}</p>

<h3>4.2 Inquiries</h3>
${fig("a03-inquiries.png", "4.3", t("Dua pesan kontak. Identitas pengirim disamarkan. Mark read mengubah pesan baru menjadi sudah dibaca.", "Two contact messages. Sender identity is masked. Mark read turns a new message into one that has been read."))}
<p>${t(
    "Field yang diisi tamu, lalu hanya dibaca admin: nama, email, telepon, pesan, bahasa, dan waktu. Admin tidak mengetik ulang pesan itu. Yang dilakukan admin: memilih jumlah baris (View), Mark read, dan Edit. Pita Overview menghitung pesan yang belum read. Formulir publik adalah /contact.",
    "Fields the guest fills, which the administrator then only reads: name, email, phone, message, language, and time. The administrator does not retype that message. What the administrator does: choose the page size (View), Mark read, and Edit. The Overview strip counts messages that are not yet read. The public form is /contact.",
  )}</p>

<h3>4.3 Reviews</h3>
${fig("a04-reviews.png", "4.4", t("Satu ulasan baru dari /feedback. Status on site dan tombol Apply. Identitas disamarkan.", "One new review from /feedback. Status on site and the Apply button. Identity is masked."))}
${table(H, [
  [t("Status on site", "Status on site"), t("Apakah ulasan boleh tampil", "Whether the review may appear"), "Published on site", t("Kutipan di halaman tur", "A quote on the tour page")],
])}
<p>${t(
    "Pilihan pada kontrol yang sama dengan label “New (awaiting review)” yang terlihat: New (awaiting review), Reviewed, Published on site, dan Hidden on site. Teks layar mengatakan ulasan baru juga bisa muncul di halaman tur, dan Hide on site dipakai untuk menyingkirkan spam. Apply menyimpan pilihan. Edit membuka tindakan lanjutan pada daftar. Jangan menghapus ulasan hanya untuk menyembunyikannya; sembunyikan dulu.",
    "The choices on the same control as the visible label “New (awaiting review)” are: New (awaiting review), Reviewed, Published on site, and Hidden on site. The screen says new reviews can also appear on the tour page, and Hide on site is used to remove spam. Apply stores the choice. Edit opens further list actions. Do not delete a review only to hide it; hide it first.",
  )}</p>

<h3>4.4 Capacity</h3>
${fig("a05-capacity.png", "4.5", t("Kalender Desember 2026 untuk satu paket dan transport Shared. Hari tanpa jadwal bertuliskan Tutup.", "The December 2026 calendar for one package and Shared transport. A day with no schedule reads Tutup (closed)."))}
${table(H, [
  ["Paket", t("Paket yang jadwalnya diatur", "The package whose schedule you are editing"), "Jakarta City Half Day Tour 101", t("Kalender di halaman tur itu", "The calendar on that tour page")],
  ["Transport", "Shared atau VIP", "Shared", t("Kursi jenis itu saja", "Only that kind of seat")],
  [t("Kursi per jam jemput", "Seats per pickup hour"), t("Diisi setelah tanggal diklik. Ini kapasitas tiap jam, bukan total sehari.", "Filled after a date is clicked. This is capacity per hour, not a daily total."), "12", t("Sisa kursi pada jam itu", "Seats left at that hour")],
  [t("Jam jemput", "Pickup times"), t("Jam yang ditawarkan, dipisah koma", "Offered times, separated by commas"), "08:00, 09:00, 13:00", t("Pilihan jam di panel pesan", "Time choices on the booking panel")],
])}
<p>${t(
    "Hari tanpa baris berarti 0 slot: tamu tidak bisa memesan. Buka hari dengan mengklik tanggal, mengisi kursi dan jam, lalu Simpan. Tutup hari menutup tanggal itu. Buka banyak hari sekaligus membuka rentang. Angka template saat membuka hari baru pada audit adalah 12 untuk shared. Warna: tutup, buka, hampir penuh, penuh.",
    "A day with no row means 0 slots: the guest cannot book. Open a day by clicking the date, filling seats and times, then Simpan. Tutup hari closes that date. Buka banyak hari sekaligus opens a range. The template number when opening a new day was 12 for shared at audit. Colours: closed, open, almost full, full.",
  )}</p>

<h3>4.5 Packages</h3>
${fig("a18-package-editor.png", "4.6", t("Editor paket. Foto, saklar Paket aktif, judul English, dan judul Bahasa Indonesia.", "The package editor. Photo, the Paket aktif switch, the English title, and the Bahasa Indonesia title."))}
${table(H, [
  [t("Foto / Upload", "Photo / Upload"), t("JPG, PNG, atau berkas gambar kartu. Sesuaikan crop memotong. Sembunyikan foto menampilkan paket tanpa gambar. URL eksternal boleh di bagian lanjutan.", "A JPG, PNG, or image file for the card. Sesuaikan crop trims it. Sembunyikan foto shows the package without a picture. An external URL is allowed in the advanced section."), t("Foto kota", "A city photo"), t("Gambar kartu di beranda, katalog, dan detail", "The card image on the homepage, catalogue, and detail")],
  ["Paket aktif", t("Nyala = tampil. Mati = hilang dari situs, tetap ada di admin.", "On = visible. Off = gone from the site, still in admin."), t("Nyala", "On"), t("Ada atau tidaknya paket di /journeys", "Whether the package exists on /journeys")],
  ["Judul (English) *", t("Nama paket bahasa Inggris. Wajib.", "English package name. Required."), "Jakarta City Half Day Tour", t("Judul saat bahasa English", "The title when the language is English")],
  ["Judul (Bahasa Indonesia)", t("Nama paket bahasa Indonesia. Boleh mengikuti judul Inggris bila ingin sama.", "Indonesian package name. It may follow the English title when they should match."), "Tur Setengah Hari Jakarta", t("Judul saat bahasa Indonesia", "The title when the language is Indonesian")],
  ["Deskripsi (English)", t("Ringkasan di halaman tur", "The summary on the tour page"), "A half-day route through Kota Tua…", t("Kotak Overview", "The Overview box")],
  ["Deskripsi (Bahasa Indonesia)", t("Ringkasan bahasa Indonesia", "The Indonesian summary"), "Rute setengah hari di Kota Tua…", t("Overview dalam bahasa Indonesia", "Overview in Indonesian")],
  [t("Yang termasuk (+ Tambah)", "Inclusions (+ Tambah)"), t("Satu poin tiap baris. Hapus menyingkirkan satu poin.", "One point per row. Hapus removes one point."), t("Jemput hotel", "Hotel pickup"), t("Daftar poin di halaman tur", "The point list on the tour page")],
  ["Jenis durasi *", "Half day atau Full day", "Half day", t("Filter dan badge kartu", "The filter and the card badge")],
  [t("Teks durasi di kartu", "Duration text on the card"), t("Teks bebas. Filter tetap mengikuti jenis durasi.", "Free text. The filter still follows the duration type."), "5–6 hours", t("Baris kecil di atas judul kartu", "The small line above the card title")],
  [t("Harga awal (coret)", "Compare-at price"), t("Harga sebelum diskon, untuk dicoret", "The price before discount, shown struck through"), "Rp2.000.000", t("Harga coret di kartu", "The struck price on the card")],
  ["Diskon %", t("Persen badge. Kosongkan bila harga coret sudah cukup untuk dihitung.", "Badge percent. Leave empty when the compare-at price is enough to calculate it."), "12", t("Label “12% off”", "The “12% off” label")],
  [t("Harga jual (tamu) *", "Selling price (guest) *"), t("Tier yang dipilih untuk tampil di kartu. Angka rupiahnya diubah di Prices.", "The tier chosen to appear on the card. The rupiah amount is edited in Prices."), "2–4 pax", t("Harga besar di kartu", "The large price on the card")],
  [t("Catatan harga", "Price note"), t("Kalimat pendek di bawah harga", "A short line under the price"), "per guest", t("Catatan di kartu", "The note on the card")],
  ["Rating", t("Angka 0–5", "A number from 0 to 5"), "4.9", t("Bintang di kartu", "Stars on the card")],
  [t("Jumlah ulasan", "Review count"), t("Bilangan bulat", "A whole number"), "24", t("“(24 reviews)”", "“(24 reviews)”")],
  ["Lokasi", t("Kota pada kartu", "City on the card"), "Jakarta", t("Baris lokasi dan filter", "The location line and the filter")],
  [t("Guest favorites", "Guest favorites"), t("Saklar agar kartu naik ke beranda. Urutan di tab Urutan home.", "Switch so the card rises to the homepage. Order is on the Urutan home tab."), t("Nyala, urutan 1", "On, order 1"), t("Bagian Guest favorites", "The Guest favorites section")],
  [t("Alamat / slug", "Address / slug"), t("Dibuat dari judul. Ubah hanya di bagian lanjutan. Mengganti slug mematikan URL lama.", "Built from the title. Change it only in the advanced section. Replacing the slug retires the old URL."), "jakarta-half-day", "/journeys/jakarta-half-day"],
])}
<p>${t(
    "Simpan ke Sheet menulis tab packages. Hapus menghapus paket dari katalog. Tab Urutan home menyusun kartu beranda lalu Simpan urutan. Harga angka rupiah per orang tidak diketik di sini; Prices adalah sumber angkanya. Bahasa selain English dan Indonesia menerjemahkan teks Inggris secara otomatis.",
    "Simpan ke Sheet writes the packages tab. Hapus removes the package from the catalogue. The Urutan home tab arranges homepage cards, then Simpan urutan. Per-person rupiah amounts are not typed here; Prices is the source of the numbers. Languages other than English and Indonesian translate the English text automatically.",
  )}</p>

<h3>4.6 Prices</h3>
${fig("a07-prices.png", "4.7", t("Harga tier untuk satu paket, dalam IDR per orang, lalu bagian penyesuaian tur.", "Tier prices for one package, in IDR per person, then the tour-adjustment section."))}
${table(H, [
  ["package_slug", t("Paket yang harganya diedit", "The package whose prices you are editing"), "Jakarta City Half Day Tour 101", t("Harga paket itu saja", "Only that package’s price")],
  ["1 pax", t("IDR per dewasa, tamu seorang", "IDR per adult, a guest alone"), "1600000", t("Harga saat 1 dewasa tanpa anak", "Price for 1 adult and no child")],
  ["1 pax + child", t("IDR per dewasa bila tepat 1 dewasa dan 1 anak", "IDR per adult when there is exactly 1 adult and 1 child"), "1600000", t("Tidak dihitung sebagai grup 2 orang", "Not counted as a party of 2")],
  ["2–4 pax", t("IDR per orang untuk rombongan 2 sampai 4", "IDR per person for a party of 2 to 4"), "1000000", t("Harga grup kecil", "The small-group price")],
  ["5–8 pax", t("IDR per orang, 5 sampai 8", "IDR per person, 5 to 8"), "900000", t("Harga grup menengah", "The mid-size group price")],
  ["9–14 pax", t("IDR per orang, 9 sampai 14", "IDR per person, 9 to 14"), "850000", t("Harga grup besar", "The larger group price")],
  ["15+ pax", t("IDR per orang, 15 atau lebih", "IDR per person, 15 or more"), "800000", t("Harga grup terbesar", "The largest group price")],
  [t("Anak (flat)", "Child (flat)"), t("IDR per anak, tidak ikut diskon grup", "IDR per child, not part of the group discount"), "300000", t("Tambahan anak di panel pesan", "The child add-on on the booking panel")],
  ["vip_upgrade_usd", t("USD sekali per pesanan, bukan per tamu. Hanya jika saklar VIP nyala.", "USD once per order, not per guest. Only if the VIP switch is on."), "40", t("Opsi Upgrade to private VIP car", "The Upgrade to private VIP car option")],
  [t("Upgrade VIP aktif", "VIP upgrade enabled"), t("Nyala = tamu boleh memilih mobil VIP. Mati = hanya shared.", "On = the guest may choose a VIP car. Off = shared only."), t("Nyala", "On"), t("Pilihan transport di pemesanan", "The transport choice at booking")],
  ["child_price_percent", t("Persen dari harga dewasa bila tier anak masih kosong. Abaikan bila tier anak sudah diisi.", "Percent of the adult price when the child tier is still empty. Ignore it once the child tier is filled."), "50", t("Cadangan harga anak", "The fallback child price")],
])}
<p>${t(
    "Ketik angka tanpa titik pemisah ribuan, misalnya 1600000. Simpan tier menyimpan tabel IDR. Bagian Sewa mobil di halaman yang sama mengatur enam kendaraan: Avanza, Ertiga, Innova, Fortuner, Alphard, dan Hiace. Tiap mobil punya empat field.",
    "Type the number without a thousands separator, for example 1600000. Simpan tier stores the IDR table. The car-rental section on the same page manages six vehicles: Avanza, Ertiga, Innova, Fortuner, Alphard, and Hiace. Each vehicle has four fields.",
  )}</p>
${table(H, [
  ["car_[mobil]_image", t("URL atau path foto, atau Upload foto (JPEG, PNG, WebP)", "A photo URL or path, or Upload foto (JPEG, PNG, WebP)"), "/car-rental/avanza.jpg", t("Foto kartu mobil bila halaman sewa dibuka", "The car-card photo when the rental page is open")],
  ["car_[mobil]_usd", t("Tarif harian dalam USD, termasuk sopir", "Daily rate in USD, driver included"), "22", t("Harga kartu mobil", "The car-card price")],
  ["car_[mobil]_desc_en", t("Kalimat kartu dalam English", "Card sentence in English"), "A comfortable MPV for a Jakarta day.", t("Teks kartu English", "English card text")],
  ["car_[mobil]_desc_id", t("Kalimat kartu dalam Bahasa Indonesia", "Card sentence in Indonesian"), "MPV nyaman untuk satu hari di Jakarta.", t("Teks kartu Indonesia", "Indonesian card text")],
])}
<p>${t(
    "Ganti [mobil] dengan avanza, ertiga, innova, fortuner, alphard, atau hiace. Simpan semua di bagian itu menulis kunci yang sama ke tab settings. Selama /car-rental bertuliskan coming soon, tamu belum melihat kartu ini. Kunci car_rental_public di Settings mengontrol halaman itu.",
    "Replace [mobil] with avanza, ertiga, innova, fortuner, alphard, or hiace. Simpan semua in that section writes the same keys to the settings tab. While /car-rental says coming soon, guests do not yet see these cards. The car_rental_public key in Settings controls that page.",
  )}</p>

<h3>4.7 Destinations</h3>
${fig("a21-destination-editor.png", "4.8", t("Editor Jakarta: foto peta, video hero, dan saklar Tampil di situs. Bali bertanda available; Bandung, Yogyakarta, dan Bromo tidak.", "The Jakarta editor: map photo, hero video, and the Tampil di situs switch. Bali is marked available; Bandung, Yogyakarta, and Bromo are not."))}
${table(H, [
  [t("Foto kartu peta", "Map card photo"), t("Upload, crop, atau URL. Sembunyikan foto bila tanpa gambar.", "Upload, crop, or a URL. Sembunyikan foto when there should be no image."), t("Foto Monas", "A Monas photo"), t("Kartu di peta beranda dan hub destinasi", "The card on the homepage map and the destination hub")],
  ["hero_video_url", t("MP4 latar halaman kota. Kosong = foto saja.", "MP4 background of the city page. Empty = photo only."), "/destinations/jakarta-hero.mp4", t("Video di atas halaman kota", "Video at the top of the city page")],
  ["hero_video_poster", t("Gambar saat video belum termuat", "Image while the video is loading"), "/hero/jakarta-evening-poster.jpg", t("Gambar jeda video", "The video placeholder")],
  ["Nama", t("Nama kota", "City name"), "Jakarta", t("Label penanda peta", "The map-marker label")],
  ["Nama (English) / deskripsi kartu", t("Kalimat kartu bahasa Inggris", "English card sentence"), "Monas, Kota Tua, and the studio.", t("Teks kartu peta", "Map-card text")],
  ["Nama (Bahasa Indonesia)", t("Nama pada bahasa Indonesia", "Name in Indonesian"), "Jakarta", t("Label saat bahasa Indonesia", "Label when the language is Indonesian")],
  ["Deskripsi (Bahasa Indonesia)", t("Kalimat kartu bahasa Indonesia", "Indonesian card sentence"), "Monas, Kota Tua, dan studio.", t("Teks kartu bahasa Indonesia", "Indonesian card text")],
  ["Judul hero", t("Judul besar halaman kota", "Large title of the city page"), "Explore Jakarta without worry", t("Judul /destination/jakarta", "The title of /destination/jakarta")],
  ["Intro hero", t("Paragraf di bawah judul", "Paragraph under the title"), "A slow day with licensed guides.", t("Teks hero", "Hero text")],
  ["Intro profil", t("Pengantar bagian profil", "Introduction of the profile section"), "Start in the capital.", t("Bagian profil kota", "The city-profile section")],
  ["Latitude / longitude / timezone", t("Koordinat dan zona waktu", "Coordinates and time zone"), "-6.2088, 106.8456, Asia/Jakarta", t("Posisi dan konteks waktu", "Position and time context")],
  [t("Fakta: Label, Value, Hint", "Fact: Label, Value, Hint"), t("Satu baris fakta. + Tambah fakta menambah baris.", "One fact row. + Tambah fakta adds a row."), "Language · Bahasa · Optional", t("Deretan fakta di halaman kota", "The fact row on the city page")],
  ["Judul / Deskripsi", t("Judul dan teks sebuah bagian profil", "Title and text of a profile section"), t("Apa yang dibawa", "What to bring"), t("Bagian di halaman kota", "A section on the city page")],
  [t("Bawaan / pack list", "Pack list"), t("Barang yang disarankan", "Suggested items"), t("Air minum, topi", "Water, a hat"), t("Daftar bawaan", "The packing list")],
  ["Link halaman (href)", t("Alamat kartu", "Card address"), "/destination/jakarta", t("Tujuan tombol kartu", "Where the card button goes")],
  [t("Teks tombol", "Button text"), t("Tulisan pada tombol kartu", "Words on the card button"), "View itinerary", t("Tombol di peta", "The button on the map")],
  ["map_x (%) / map_y (%)", t("Letak penanda pada peta, dalam persen", "Marker position on the map, in percent"), "72 / 48", t("Titik di peta Indonesia", "The dot on the map of Indonesia")],
  ["Tampil di situs", t("Mati = hilang dari peta dan daftar", "Off = gone from the map and the list"), t("Nyala", "On"), t("Kelihatan atau tidak", "Whether it is visible")],
  [t("Available untuk tamu", "Available to guests"), t("Nyala = halaman kota dibuka. Mati = coming soon.", "On = the city page opens. Off = coming soon."), t("Nyala untuk Jakarta", "On for Jakarta"), t("Bisa diklik atau bertanda coming soon", "Clickable, or marked coming soon")],
])}
<p>${t(
    "Slug terkunci setelah destinasi ada (contoh: jakarta). Isi dari Google + template mengisi profil kosong; baca dulu sebelum simpan. Urutan mengubah susunan penanda. Hapus menghapus destinasi. Simpan ke Sheet baru menulis ke situs.",
    "The slug locks after a destination exists (example: jakarta). Isi dari Google + template fills an empty profile; read it before saving. Urutan changes marker order. Hapus removes the destination. Simpan ke Sheet is what writes through to the site.",
  )}</p>

<h3>4.8 Wayang</h3>
${fig("a22-wayang-editor.png", "4.9", t("Daftar tokoh di kiri dan field tokoh yang sedang dipilih.", "The character list on the left and the fields of the character being edited."))}
${table(H, [
  ["Slug *", t("Alamat, huruf kecil dan tanda hubung. Jangan diubah setelah tautan tersebar.", "The address, lowercase and hyphens. Do not change it after links have spread."), "arjuna", "/wayang/arjuna"],
  ["Nama *", t("Nama yang dibaca tamu", "The name guests read"), "Arjuna", t("Judul kartu dan halaman", "Card and page title")],
  ["Symbol", t("Peran singkat", "A short role"), "Warrior", t("Baris di bawah nama", "The line under the name")],
  ["Description EN", t("Cerita bahasa Inggris", "The story in English"), "He is one of the Pandawa…", t("Teks halaman English", "English page text")],
  ["Description ID", t("Cerita bahasa Indonesia", "The story in Indonesian"), "Ia salah satu Pandawa…", t("Teks halaman Indonesia", "Indonesian page text")],
  ["Image URL", t("Kosong = berkas lokal. none = tanpa foto. URL boleh.", "Empty = a local file. none = no photo. A URL is allowed."), "none", t("Gambar atau tempat kosong", "The picture, or an empty place")],
  ["Sort order", t("Angka kecil tampil lebih dulu", "A smaller number appears first"), "1", t("Urutan grid /wayang", "Order of the /wayang grid")],
  ["Active (true/false)", t("false menyembunyikan tokoh", "false hides the character"), "true", t("Ada di menu wayang atau tidak", "Whether it is in the wayang menu")],
])}
<p>${t(
    "Replace / upload menyimpan foto tokoh. Exclude image menyembunyikan gambar tanpa menghapus tokoh. Download mengunduh gambar yang ada. Hapus karakter menghapus tokoh setelah konfirmasi. Karakter yang aktif juga mengisi kartu berputar di hero beranda.",
    "Replace / upload stores the character photo. Exclude image hides the picture without deleting the character. Download downloads the current image. Hapus karakter deletes the character after confirmation. Active characters also fill the rotating card on the homepage hero.",
  )}</p>

<h3>4.9 Fleet & guides</h3>
${fig("a23-fleet.png", "4.10", t("Kendaraan operasional dan pemandu. Nomor telepon pada gambar disamarkan. Ini bukan halaman sewa publik.", "Operational vehicles and guides. Phone numbers in the figure are masked. This is not the public rental page."))}
${table(H, [
  ["ID", t("Kode unik. Jangan dobel.", "A unique code. Do not duplicate it."), "shared-1", t("Pilihan Vehicle di pesanan", "The Vehicle choice on an order")],
  ["Name", t("Nama yang dibaca tim", "The name the team reads"), "Toyota Innova Reborn", t("Label di daftar armada", "The label in the fleet list")],
  ["Type", t("Jenis, pada audit terisi car", "Type; at audit it was filled as car"), "car", t("Pengelompokan internal", "Internal grouping")],
  ["Capacity", t("Jumlah kursi mobil itu", "Seat count of that car"), "6", t("Batas penumpang penugasan", "The assignment passenger limit")],
  ["active", t("true atau false", "true or false"), "true", t("Muncul di pilihan pesanan atau tidak", "Whether it appears in the order choices")],
  [t("Guide ID", "Guide ID"), t("Kode pemandu", "Guide code"), "guide-1", t("Pilihan Guide di pesanan", "The Guide choice on an order")],
  [t("Guide Name", "Guide Name"), t("Nama pemandu", "Guide name"), "Nama pemandu", t("Label penugasan", "The assignment label")],
  ["Phone", t("Telepon pemandu, untuk tim", "Guide phone, for the team"), "+62 812 0000 0000", t("Tidak dipasang di footer publik dari field ini", "Not placed in the public footer from this field")],
  [t("Guide active", "Guide active"), "true atau false", "true", t("Bisa ditugaskan atau tidak", "Whether they can be assigned")],
])}
<p>${t(
    "Simpan vehicle dan Simpan guide menulis ke Sheet. Edit memuat baris ke formulir. Hapus menghapus baris. Penugasan dilakukan di detail pesanan, bukan di halaman publik.",
    "Simpan vehicle and Simpan guide write to the Sheet. Edit loads a row into the form. Hapus deletes the row. Assignment happens on the order detail, not on a public page.",
  )}</p>

<h3>4.10 ${t("Bahasa dan mata uang", "Languages and currencies")}</h3>
${fig("a13-languages.png", "4.11", t("Bahasa aktif pada audit: English, Bahasa Indonesia, 中文 (简体), dan Italiano. English dan Indonesia bertanda native.", "Languages active at audit: English, Bahasa Indonesia, 中文 (简体), and Italiano. English and Indonesian are marked native."))}
${fig("a14-currencies.png", "4.12", t("Layar Currencies. Pola yang sama: default, centang yang aktif, panah urutan, lalu simpan.", "The Currencies screen. The same pattern: a default, ticks for what is active, order arrows, then save."))}
${table(H, [
  [t("Default untuk pengunjung baru", "Default for new visitors"), t("Bahasa atau mata uang pertama", "The first language or currency"), "English / IDR", t("Pilihan awal di header", "The initial choice in the header")],
  [t("Centang aktif", "Active tick"), t("Minimal satu harus nyala", "At least one must stay on"), t("English nyala", "English on"), t("Muncul di dropdown", "Appears in the dropdown")],
  [t("Panah atas / bawah", "Up / down arrows"), t("Urutan di dalam dropdown", "Order inside the dropdown"), "EN di atas ID", t("Urutan menu", "Menu order")],
])}
<p>${t(
    "English dan Bahasa Indonesia adalah terjemahan yang ditulis di situs. Bahasa lain dari katalog (lebih dari seratus) memakai Google Translate. Simpan bahasa atau Simpan pada mata uang menulis tab settings. Kurs yang mengubah IDR menjadi mata uang lain adalah usd_to_idr_rate di Settings, bukan daftar centang ini.",
    "English and Bahasa Indonesia are translations written into the site. Other languages from the catalogue (more than one hundred) use Google Translate. Saving languages or currencies writes the settings tab. The rate that turns IDR into another currency is usd_to_idr_rate in Settings, not this list of ticks.",
  )}</p>

<h3>4.11 Landing video</h3>
${fig("a15-hero-videos.png", "4.13", t("Dua klip hero. Urutan atas diputar lebih dulu. URL pada gambar adalah berkas video publik yang sedang dipakai.", "Two hero clips. The upper clip plays first. The URLs in the figure are the public video files currently in use."))}
${table(H, [
  ["Label", t("Nama internal dan teks aksesibilitas", "Internal name and accessibility text"), "Jakarta skyline", t("Tidak menjadi judul besar", "Does not become the large title")],
  ["URL video MP4 *", t("Wajib. Alamat berkas .mp4 yang dapat diputar peramban.", "Required. Address of an .mp4 file a browser can play."), "https://…/film.mp4", t("Latar beranda", "Homepage background")],
  ["URL poster", t("Gambar JPG atau PNG, atau path /hero/…", "A JPG or PNG, or a /hero/… path"), "/hero/jakarta-poster.jpg", t("Gambar sebelum video jalan", "The image before the video runs")],
  ["ID (unik)", t("Kode unik tiap klip", "A unique code per clip"), "jakarta-aerial", t("Identitas di dalam playlist", "Identity inside the playlist")],
])}
<p>${t(
    "Panah mengubah urutan rotasi. Hapus menyingkirkan satu klip. Minimal satu MP4 harus tersisa. + Tambah video menambah baris kosong. Pulihkan default mengembalikan daftar bawaan di layar; itu belum tersimpan sebelum Simpan playlist. Teks judul “Restore the art of slow exploration.” bukan field di layar ini.",
    "The arrows change the rotation order. Hapus removes one clip. At least one MP4 must remain. + Tambah video adds an empty row. Pulihkan default restores the built-in list on screen; it is not stored until Simpan playlist. The title “Restore the art of slow exploration.” is not a field on this screen.",
  )}</p>

<h3>4.12 Settings</h3>
${fig("a16-settings.png", "4.14", t("Settings menampilkan kunci mentah, termasuk kunci mobil yang lebih nyaman diedit di Prices.", "Settings shows the raw keys, including car keys that are more comfortable to edit in Prices."))}
<p>${t(
    "Tiap baris adalah kunci dan nilai. Simpan semua menulis tab settings. Tambah baris menambah kunci baru; jangan menambah kunci yang tidak Anda mengerti. Nilai di bawah ini adalah contoh, bukan isi produksi.",
    "Each row is a key and a value. Simpan semua writes the settings tab. Tambah baris adds a new key; do not add a key you do not understand. The values below are examples, not the production contents.",
  )}</p>
${table(
  t(["Kunci", "Fungsi", "Contoh", "Dampak"], ["Key", "Purpose", "Example", "Effect"]),
  [
    ["site_name", t("Nama situs", "Site name"), "The Grand Voyage", t("Nama di judul halaman", "Name in the page title")],
    ["studio_name", t("Nama studio", "Studio name"), "Makutharama Puppet Studio", t("Baris identitas", "The identity line")],
    ["contact_email", t("Email publik", "Public email"), "hello@makutharama.com", t("Tautan email", "The email link")],
    ["pickup_default", t("Teks jemput bawaan", "Default pickup text"), "Hotel lobby, Jakarta", t("Isian awal pemesanan", "The initial booking value")],
    ["payment_bank", t("Nama bank untuk transfer", "Bank name for the transfer"), "BCA", t("Halaman bayar", "The pay page")],
    ["payment_account_name", t("Nama pemilik rekening", "Account holder"), "Makutharama", t("Halaman bayar", "The pay page")],
    ["payment_number", t("Nomor rekening. Jangan disalin ke dokumen luar.", "Account number. Do not copy it into outside documents."), "0000000000", t("Halaman bayar", "The pay page")],
    ["shared_guests_per_day", t("Angka saran kursi shared", "Suggested shared-seat number"), "12", t("Template kapasitas", "Capacity template")],
    ["vip_cars_per_day", t("Angka saran mobil VIP", "Suggested VIP-car number"), "2", t("Template kapasitas VIP", "VIP capacity template")],
    ["usd_to_idr_rate", t("Berapa rupiah untuk satu dolar, dipakai konversi tampilan", "How many rupiah to one dollar, used for display conversion"), "16000", t("Harga dalam mata uang selain IDR", "Prices in currencies other than IDR")],
    ["currency / currency_default", t("Mata uang bawaan. Lebih aman diubah di menu Currencies.", "Default currency. Safer to change in the Currencies menu."), "IDR", t("Pilihan awal header", "Initial header choice")],
    ["currencies_enabled / currencies_order", t("Daftar dipisah tanda |. Menu Currencies mengurus ini.", "Lists separated by |. The Currencies menu manages these."), "IDR|USD", t("Isi dropdown mata uang", "Contents of the currency dropdown")],
    ["locale_default / default_locale", t("Bahasa bawaan. Lebih aman diubah di menu Languages.", "Default language. Safer to change in the Languages menu."), "en", t("Bahasa pengunjung baru", "Language for a new visitor")],
    ["locales_enabled / locales_order", t("Daftar bahasa dipisah |. Menu Languages mengurus ini.", "Language lists separated by |. The Languages menu manages these."), "en|id", t("Isi dropdown bahasa", "Contents of the language dropdown")],
    ["vip_upgrade_enabled", t("true atau false. Lebih jelas di Prices.", "true or false. Clearer in Prices."), "true", t("Opsi VIP tampil atau tidak", "Whether the VIP option shows")],
    ["vip_upgrade_usd", t("Biaya VIP dalam USD. Lebih jelas di Prices.", "VIP fee in USD. Clearer in Prices."), "40", t("Tambahan sekali per pesanan", "The once-per-order add-on")],
    ["child_price_percent", t("Cadangan persen harga anak", "Fallback child percent"), "50", t("Hanya bila tier anak kosong", "Only when the child tier is empty")],
    ["car_rental_public", t("true menampilkan armada di /car-rental. false atau kosong menahan coming soon.", "true shows the fleet on /car-rental. false or empty keeps coming soon."), "false", t("Halaman sewa mobil", "The car-rental page")],
    ["car_[mobil]_image / _usd / _desc_en / _desc_id", t("Enam mobil: alphard, avanza, ertiga, fortuner, hiace, innova. Empat kunci tiap mobil. Sunting di Prices.", "Six cars: alphard, avanza, ertiga, fortuner, hiace, innova. Four keys each. Edit them in Prices."), "/car-rental/avanza.jpg", t("Kartu mobil bila halaman dibuka", "Car cards when the page is open")],
  ],
)}

<h3>4.13 ${t("Peta admin ke halaman publik", "Admin-to-page map")}</h3>
${table(
  t(
    ["Menu", "Field", "Tindakan", "Halaman", "Bagian"],
    ["Menu", "Field", "Action", "Page", "Section"],
  ),
  [
    ["Packages", "Judul", t("Ubah", "Edit"), t("Beranda dan /journeys", "Homepage and /journeys"), t("Judul kartu", "Card title")],
    ["Packages", t("Foto", "Photo"), t("Ganti", "Replace"), "/journeys/[slug]", t("Hero tur", "Tour hero")],
    ["Packages", "Paket aktif", t("Matikan", "Turn off"), "/journeys", t("Kartu hilang", "The card disappears")],
    ["Packages", "Guest favorites", t("Nyalakan", "Turn on"), t("Beranda", "Homepage"), "Guest favorites"],
    ["Prices", "2–4 pax", t("Ubah angka", "Change the number"), t("Halaman tur", "Tour page"), t("Harga grup", "Group price")],
    ["Prices", "car_rental lewat Settings", t("Nyalakan car_rental_public", "Turn car_rental_public on"), "/car-rental", t("Coming soon menjadi daftar", "Coming soon becomes the list")],
    ["Capacity", t("Buka hari", "Open a day"), "Simpan", t("Halaman tur", "Tour page"), t("Tanggal bisa diklik", "The date becomes clickable")],
    ["Destinations", "Available", t("Nyalakan", "Turn on"), "/destination", t("Coming soon menjadi halaman", "Coming soon becomes a page")],
    ["Wayang", "Nama", t("Ubah", "Edit"), "/wayang", t("Judul tokoh", "Character title")],
    ["Landing video", "URL video MP4", t("Ganti", "Replace"), t("Beranda", "Homepage"), t("Latar hero", "Hero background")],
    ["Settings", "payment_number", t("Perbarui", "Update"), "/book/pay/…", t("Instruksi transfer", "Transfer instructions")],
    ["Settings", "usd_to_idr_rate", t("Perbarui", "Update"), t("Semua harga non-IDR", "Every non-IDR price"), t("Angka konversi", "The converted figure")],
    ["Languages", t("Centang", "Tick"), "Simpan", t("Semua halaman", "Every page"), t("Menu bahasa", "Language menu")],
    ["Reviews", "Published on site", "Apply", t("Halaman tur", "Tour page"), t("Kutipan tamu", "Guest quote")],
    ["Orders", "Status", "Save", "/orders", t("Tahap yang dilihat tamu", "The stage the guest sees")],
  ],
)}

<h2 class="kicker chapter">${t("Bab 5", "Chapter 5")}</h2>
<h2 id="c5">${t("Tutorial", "Tutorials")}</h2>
<p>${t(
    "Semua tutorial ini hanya memuat tindakan yang tombolnya ada. Jangan menguji hapus pada data sungguhan. Gambar tamu di manual ini sudah disamarkan.",
    "These tutorials only include actions whose buttons exist. Do not practise delete on live data. Guest pictures in this manual are already masked.",
  )}</p>
<h3>5.1 ${t("Memperbarui paket tur", "Update a tour package")}</h3>
<ol>
<li>${t("Masuk ke /admin/login.", "Sign in at /admin/login.")}</li>
<li>${t("Buka Packages.", "Open Packages.")}</li>
<li>${t("Pilih nama paket di kolom kiri.", "Choose the package name in the left column.")}</li>
<li>${t("Ubah field yang perlu. Harga rupiah per orang tidak di sini.", "Change the fields that need it. Per-person rupiah is not here.")}</li>
<li>${t("Klik Simpan ke Sheet.", "Click Simpan ke Sheet.")}</li>
<li>${t("Buka /journeys dan halaman paket itu. Muat ulang. Beri waktu beberapa menit bila cache masih menyimpan versi lama.", "Open /journeys and that package page. Reload. Allow a few minutes if the cache still holds the old version.")}</li>
</ol>
<h3>5.2 ${t("Menambah paket", "Add a package")}</h3>
<ol>
<li>${t("Packages → + Paket baru.", "Packages → + Paket baru.")}</li>
<li>${t("Isi judul English, deskripsi, jenis durasi, lokasi, dan foto.", "Fill the English title, description, duration type, location, and photo.")}</li>
<li>${t("Biarkan Paket aktif mati sampai Prices dan Capacity siap.", "Leave Paket aktif off until Prices and Capacity are ready.")}</li>
<li>${t("Simpan ke Sheet.", "Simpan ke Sheet.")}</li>
<li>${t("Buka Prices, pilih paket itu, isi tier, Simpan tier.", "Open Prices, select that package, fill the tiers, Simpan tier.")}</li>
<li>${t("Buka Capacity, pilih paket dan transport, buka tanggal yang dijual.", "Open Capacity, choose the package and transport, and open the dates you sell.")}</li>
<li>${t("Kembali ke Packages, nyalakan Paket aktif, simpan, lalu cek /journeys.", "Return to Packages, turn Paket aktif on, save, then check /journeys.")}</li>
</ol>
<h3>5.3 ${t("Mengganti foto", "Replace a photo")}</h3>
<ol>
<li>${t("Buka Packages, Destinations, atau Wayang.", "Open Packages, Destinations, or Wayang.")}</li>
<li>${t("Pilih rekaman.", "Select the record.")}</li>
<li>${t("Upload / replace, atau Replace / upload pada wayang.", "Upload / replace, or Replace / upload on wayang.")}</li>
<li>${t("Bila perlu, Sesuaikan crop, lalu simpan.", "If needed, Sesuaikan crop, then save.")}</li>
<li>${t("Sembunyikan foto atau Exclude image bila gambar harus hilang tanpa menghapus rekaman.", "Sembunyikan foto or Exclude image when the picture should go without deleting the record.")}</li>
</ol>
<h3>5.4 ${t("Mengubah harga", "Change a price")}</h3>
<ol>
<li>${t("Prices.", "Prices.")}</li>
<li>${t("Pilih paket.", "Choose the package.")}</li>
<li>${t("Ubah tier yang dipakai, dalam rupiah per orang.", "Change the tier that is used, in rupiah per person.")}</li>
<li>${t("Simpan tier.", "Simpan tier.")}</li>
<li>${t("Di Packages, pastikan Harga jual menunjuk tier yang ingin tampil di kartu.", "In Packages, make sure Harga jual points at the tier that should show on the card.")}</li>
<li>${t("Buka halaman tur, pilih 2 dewasa, dan cocokkan angka.", "Open the tour page, choose 2 adults, and match the figure.")}</li>
</ol>
<h3>5.5 ${t("Membuka atau menutup tanggal", "Open or close a date")}</h3>
<ol>
<li>${t("Capacity.", "Capacity.")}</li>
<li>${t("Pilih paket dan Shared atau VIP.", "Choose the package and Shared or VIP.")}</li>
<li>${t("Klik tanggal. Isi kursi per jam dan jam jemput. Simpan.", "Click the date. Fill seats per hour and pickup times. Save.")}</li>
<li>${t("Untuk menutup, buka tanggal yang sama lalu Tutup hari.", "To close, open the same date and then Tutup hari.")}</li>
<li>${t("Di halaman tur, tanggal buka bisa dipilih dan tanggal tutup tidak.", "On the tour page, an open date can be chosen and a closed date cannot.")}</li>
</ol>
<h3>5.6 ${t("Menandai pembayaran dan menugaskan tim", "Mark payment and assign the team")}</h3>
<ol>
<li>${t("Orders → Open pada pesanan.", "Orders → Open on the order.")}</li>
<li>${t("Lihat bukti pembayaran. Jangan mengandalkan nama file saja.", "Look at the payment receipt. Do not rely on the file name alone.")}</li>
<li>${t("Jika uang sudah masuk, Tandai pesanan berhasil, atau pilih confirmed lalu Save changes.", "If the money has arrived, Tandai pesanan berhasil, or choose confirmed and Save changes.")}</li>
<li>${t("Pilih Vehicle dan Guide, lalu Save changes.", "Choose Vehicle and Guide, then Save changes.")}</li>
<li>${t("Untuk batal tanpa menghapus sejarah, status cancelled, lalu simpan.", "For a cancellation that keeps history, status cancelled, then save.")}</li>
</ol>
<h3>5.7 ${t("Pesan, ulasan, destinasi, wayang, video", "Messages, reviews, destinations, wayang, video")}</h3>
<ol>
<li>${t("Pesan baru: Inquiries → baca → Mark read.", "A new message: Inquiries → read → Mark read.")}</li>
<li>${t("Ulasan: Reviews → pilih status → Apply. Published on site baru tampil sebagai ulasan yang disetujui.", "A review: Reviews → choose a status → Apply. Published on site is what appears as an approved review.")}</li>
<li>${t("Kota baru: Destinations → + Destinasi baru → isi nama, foto, href, peta → Tampil di situs. Nyalakan Available hanya jika halamannya siap.", "A new city: Destinations → + Destinasi baru → fill name, photo, href, map → Tampil di situs. Turn Available on only when the page is ready.")}</li>
<li>${t("Tokoh baru: Wayang → + Karakter baru → slug, nama, cerita, foto → Active true → Simpan.", "A new character: Wayang → + Karakter baru → slug, name, story, photo → Active true → Simpan.")}</li>
<li>${t("Video beranda: Landing video → URL MP4 → Simpan playlist → muat ulang beranda.", "Homepage video: Landing video → MP4 URL → Simpan playlist → reload the homepage.")}</li>
</ol>
<h3>5.8 ${t("Menghapus", "Delete")}</h3>
<p>${t(
    "Tombol hapus yang ada: Hapus pada paket dan destinasi, Hapus karakter, Hapus pada fleet, dan Delete order permanently. Semua meminta kesungguhan karena datanya hilang dari Sheet. Tidak ada tong sampah di dalam panel.",
    "Delete buttons that exist: Hapus on a package and a destination, Hapus karakter, Hapus on the fleet, and Delete order permanently. All of them deserve care because the data leaves the Sheet. There is no trash inside the panel.",
  )}</p>

<h2 class="kicker chapter">${t("Bab 6", "Chapter 6")}</h2>
<h2 id="c6">${t("Arsitektur", "Architecture")}</h2>
<p>${t(
    "Alur ini sesuai dengan yang diverifikasi pada 6 Desember 2026, bukan diagram umum.",
    "This flow matches what was verified on 6 December 2026, not a generic diagram.",
  )}</p>
<h3>6.1 ${t("Membaca dan menulis isi", "Reading and writing content")}</h3>
${flow([
  t("Administrator", "Administrator"),
  t("Admin Panel di /admin", "Admin Panel at /admin"),
  t("Aplikasi di Vercel menulis Google Spreadsheet", "The application on Vercel writes the Google Spreadsheet"),
  t("Spreadsheet “[Database] Makutharama Travel Website”", "Spreadsheet “[Database] Makutharama Travel Website”"),
  t("Situs publik membaca sheet yang sama", "The public site reads the same sheet"),
  t("Pengunjung di www.makutharamatravel.com", "The visitor at www.makutharamatravel.com"),
])}
<p>${t(
    "Pemeriksaan kesehatan sheet di /api/health/sheets menjawab ok pada audit. Overview menampilkan pesanan dan pesan yang benar-benar ada, jadi jalur baca dan tulis terpakai, bukan hanya tersambung kosong. Spreadsheet yang disebut dalam operasi sistem:",
    "The sheet health check at /api/health/sheets answered ok at audit. Overview showed orders and messages that really exist, so the read and write path is in use, not merely an empty connection. The spreadsheet named in system operations:",
  )}</p>
<p>https://docs.google.com/spreadsheets/d/1sheUT3_wG13XWlEXeVhMKYl6ZiHMgtG8-aaCZGpof2U/edit</p>
<p>${t(
    "Jangan menaruh kata sandi admin atau kunci layanan di dalam sheet. Mengedit sel secara langsung mungkin, tetapi Admin Panel adalah cara yang menjaga header kolom. Tab yang disebut layar admin: packages, package_price_tiers, orders, order_lines, inquiries, settings, availability, ditambah data destinasi, characters, vehicles, guides, dan guest_feedback.",
    "Do not put the admin password or a service key inside the sheet. Editing a cell directly is possible, but the Admin Panel is the way that keeps column headers intact. Tabs named by the admin screens: packages, package_price_tiers, orders, order_lines, inquiries, settings, availability, plus destination data, characters, vehicles, guides, and guest_feedback.",
  )}</p>
<h3>6.2 ${t("Email", "Email")}</h3>
${flow([
  t("Formulir kontak, ulasan, pesanan, atau bukti bayar", "Contact form, review, order, or payment receipt"),
  t("Aplikasi menyusun surat", "The application composes the message"),
  t("Resend (https://resend.com/)", "Resend (https://resend.com/)"),
  t("Email tamu dan salinan studio", "The guest’s email and the studio copy"),
])}
<p>${t(
    "Aplikasi memakai Resend bila kunci layanan dan alamat pengirim terpasang di server. Kegagalan surat tidak menggagalkan simpan ke Sheet: pesan kontak tetap muncul di Inquiries meskipun surat tidak terkirim. Audit ini tidak mengirim surat percobaan, jadi terkirimnya email produksi tidak dinyatakan berhasil. Yang terverifikasi adalah formulir tersimpan (dua inquiries belum dibaca) dan jalur kode menuju Resend.",
    "The application uses Resend when a service key and a from-address are set on the server. A mail failure does not cancel the save to the Sheet: a contact message still appears in Inquiries even if the letter was not sent. This audit did not send a test letter, so production email delivery is not declared successful. What is verified is that the form is stored (two unread inquiries) and that the code path leads to Resend.",
  )}</p>
<p>${t(
    "Surat yang dirancang sistem: salinan formulir kontak, ulasan tamu, pesanan diterima, hasil pembayaran, dan bukti transfer. Alamat Gmail tidak dapat dipakai sebagai pengirim di Resend. Pengirim harus domain yang sudah diverifikasi di Resend, misalnya alamat pada makutharama.com.",
    "Letters the system is built to send: a copy of the contact form, a guest review, order received, a payment result, and a transfer receipt. A Gmail address cannot be the sender on Resend. The sender must be a domain already verified at Resend, for example an address on makutharama.com.",
  )}</p>
<h3>6.3 ${t("Apa yang terjadi saat Simpan", "What happens on Save")}</h3>
<ol>
<li>${t("Panel mengirim perubahan ke aplikasi.", "The panel sends the change to the application.")}</li>
<li>${t("Aplikasi menulis baris di spreadsheet.", "The application writes the row in the spreadsheet.")}</li>
<li>${t("Situs publik membaca sheet pada permintaan berikutnya.", "The public site reads the sheet on a later request.")}</li>
<li>${t("Vercel dapat menyajikan salinan yang masih hangat. Pada audit, beranda yang diambil membawa header cache Vercel. Karena itu perubahan tidak selalu terlihat pada refresh pertama.", "Vercel can serve a copy that is still warm. At audit, the homepage response carried a Vercel cache header. A change is therefore not always visible on the first refresh.")}</li>
</ol>

<h2 class="kicker chapter">${t("Bab 7", "Chapter 7")}</h2>
<h2 id="c7">${t("Deployment dan pemeliharaan", "Deployment and maintenance")}</h2>
${table(
  t(["Pemeriksaan", "Hasil pada 6 Desember 2026"], ["Check", "Result on 6 December 2026"]),
  [
    [t("Situs produksi", "Production website"), "https://www.makutharamatravel.com/ — HTTP 200"],
    [t("Admin Panel", "Admin Panel"), t("Masuk berhasil di /admin", "Sign-in succeeded at /admin")],
    [t("Basis data", "Database"), t("Health sheet ok, dan Overview menampilkan pesanan sungguhan", "Sheet health ok, and Overview showed real orders")],
    [t("Email", "Email"), t("Jalur Resend ada. Surat percobaan tidak dikirim.", "The Resend path exists. A test letter was not sent.")],
    [t("Server aplikasi", "Application server"), t("Header jawaban: Server Vercel. IP domain 216.198.79.1.", "Response header: Server Vercel. Domain IP 216.198.79.1.")],
    ["Hostinger hPanel", t("Tautan panel tidak dibuka. Tanpa sesi, alamat itu menjawab 403. Tidak ada pengaturan yang diubah.", "The panel link was not opened. Without a session that address answered 403. No setting was changed.")],
  ],
)}
<p>${t(
    "Catatan operasi yang menyertai pekerjaan ini menunjuk Hostinger hPanel sebagai konsol domain: https://hpanel.hostinger.com/domain/makutharamatravel.com/domain-overview . Aplikasi yang menjawab pengunjung, menurut header HTTP, berjalan di Vercel. Keduanya dicatat sebagaimana adanya. Panduan ini tidak mengajari klik di dalam hPanel karena panel itu tidak dimasuki.",
    "The operations note supplied with this work points to Hostinger hPanel as the domain console: https://hpanel.hostinger.com/domain/makutharamatravel.com/domain-overview . The application that answers visitors, according to the HTTP header, runs on Vercel. Both facts are recorded as they are. This guide does not teach clicks inside hPanel because that panel was not entered.",
  )}</p>
<h3>${t("Setelah mengubah isi", "After changing content")}</h3>
<ol>
<li>${t("Simpan di admin dan tunggu pesan sukses.", "Save in admin and wait for the success message.")}</li>
<li>${t("Buka halaman publik yang disebut tabel Bab 4.", "Open the public page named in the Chapter 4 table.")}</li>
<li>${t("Muat ulang. Bila versi lama masih ada, coba jendela pribadi dan tunggu beberapa menit.", "Reload. If the old version remains, try a private window and wait a few minutes.")}</li>
<li>${t("Untuk harga, ulangi pilihan tamu yang sama (jumlah dewasa dan anak) karena tier berubah menurut rombongan.", "For a price, repeat the same guest choice (adults and children) because the tier changes with the party.")}</li>
<li>${t("Untuk tanggal, pastikan paket dan transport yang sama dengan yang dibuka di Capacity.", "For a date, use the same package and transport you opened in Capacity.")}</li>
</ol>
<h3>${t("Cadangan", "Backups")}</h3>
<p>${t(
    "Spreadsheet adalah cadangan yang hidup. Sebelum hapus massal, unduh salinan dari Google Sheets (File → Download) atau pakai Export data pada Orders untuk CSV dan Excel. Panel tidak punya tombol cadangkan semuanya. Hosting tidak diubah dari panduan ini, dan tidak ada langkah unggah berkas ke Hostinger.",
    "The spreadsheet is the living backup. Before a large delete, download a copy from Google Sheets (File → Download) or use Export data on Orders for CSV and Excel. The panel has no button that backs up everything. Hosting was not changed from this guide, and there is no step for uploading files to Hostinger.",
  )}</p>
<h3>${t("Daftar periksa setelah rilis", "Checklist after a release")}</h3>
<ul>
<li>${t("Beranda terbuka dan video hero berputar atau menampilkan poster.", "The homepage opens and the hero video plays or shows its poster.")}</li>
<li>${t("/journeys menampilkan paket aktif.", "/journeys shows active packages.")}</li>
<li>${t("Satu halaman tur menghitung harga dan menolak tanggal yang tutup.", "One tour page calculates a price and refuses a closed date.")}</li>
<li>${t("/admin terbuka hanya setelah kata sandi.", "/admin opens only after the password.")}</li>
<li>${t("/api/health/sheets menjawab ok.", "/api/health/sheets answers ok.")}</li>
<li>${t("/contact masih menulis ke Inquiries.", "/contact still writes to Inquiries.")}</li>
<li>${t("/car-rental sesuai dengan car_rental_public: coming soon atau daftar mobil.", "/car-rental matches car_rental_public: coming soon, or the vehicle list.")}</li>
</ul>

<h2 class="kicker chapter">${t("Bab 8", "Chapter 8")}</h2>
<h2 id="c8">${t("Gangguan dan pertanyaan", "Trouble and questions")}</h2>
<h3>${t("Mengapa perubahan belum muncul?", "Why has a change not appeared?")}</h3>
<p>${t(
    "Pastikan tombol simpan pada menu itu yang ditekan, bukan hanya mengetik. Lalu muat ulang halaman yang benar. Situs produksi berada di belakang cache Vercel, dan sebuah salinan beranda yang diambil saat audit sudah berumur lama. Tunggu beberapa menit atau buka jendela pribadi. Harga kartu juga tergantung tier yang dipilih di Packages, bukan hanya angka di Prices.",
    "Make sure you pressed the save button on that menu, not only typed. Then reload the correct page. The production site sits behind Vercel’s cache, and a homepage copy fetched during the audit was already old. Wait a few minutes or open a private window. A card price also depends on the tier selected in Packages, not only the number in Prices.",
  )}</p>
<h3>${t("Mengapa gambar gagal?", "Why did an image fail?")}</h3>
<p>${t(
    "Pakai JPEG, PNG, atau WebP. Unggah lewat tombol Upload, atau tempel URL https yang benar-benar membuka gambar. Path /journeys/… dan /wayang/… adalah berkas situs, bukan berkas di komputer Anda. none pada wayang sengaja menghilangkan foto. Sembunyikan foto melakukan hal yang sama pada paket dan destinasi.",
    "Use JPEG, PNG, or WebP. Upload with the Upload button, or paste an https URL that really opens an image. Paths such as /journeys/… and /wayang/… are site files, not files on your computer. none on a wayang character deliberately removes the photo. Sembunyikan foto does the same for a package and a destination.",
  )}</p>
<h3>${t("Mengapa tidak bisa masuk?", "Why can I not sign in?")}</h3>
<p>${t(
    "Gunakan https://www.makutharamatravel.com/admin/login. Kata sandi harus sama persis dengan ADMIN_PASSWORD di server, termasuk huruf besar. Panduan ini tidak dapat memberitahu nilainya. Jika layar mengatakan admin belum dikonfigurasi, variabel itu kosong dan hanya pengelola server yang dapat mengisinya.",
    "Use https://www.makutharamatravel.com/admin/login. The password must match ADMIN_PASSWORD on the server exactly, including capitals. This guide cannot tell you the value. If the screen says admin is not configured, that variable is empty and only the server owner can fill it.",
  )}</p>
<h3>${t("Mengapa email tidak sampai?", "Why did the email not arrive?")}</h3>
<p>${t(
    "Cek Inquiries atau Reviews lebih dulu. Jika barisnya ada, data aman dan yang gagal adalah surat. Resend menolak pengirim @gmail.com. Domain pengirim harus terverifikasi di Resend. Surat percobaan tidak dikirim saat panduan ini disusun, jadi kegagalan surat produksi tetap mungkin ada meskipun Sheet sehat.",
    "Check Inquiries or Reviews first. If the row is there, the data is safe and the letter is what failed. Resend rejects a @gmail.com sender. The sending domain must be verified at Resend. No test letter was sent while this guide was written, so a production mail failure can still exist even when the Sheet is healthy.",
  )}</p>
<h3>${t("Mengapa tanggal tidak bisa dipesan?", "Why can a date not be booked?")}</h3>
<p>${t(
    "Capacity untuk paket dan transport itu belum dibuka, atau kursinya 0. Hari bertuliskan Tutup tidak punya baris. VIP dan Shared adalah kalender yang berbeda. Mengubah tanggal pesanan yang sudah ada juga ditolak bila kursi tidak cukup.",
    "Capacity for that package and transport is not open, or the seats are 0. A day that reads Tutup has no row. VIP and Shared are different calendars. Changing the date of an existing order is also refused when seats are short.",
  )}</p>
<h3>${t("Mengapa harga di kartu berbeda dengan yang saya ketik?", "Why is the card price different from what I typed?")}</h3>
<p>${t(
    "Kartu menampilkan satu tier yang dipilih di Packages. Checkout menghitung tier dari jumlah dewasa dan anak. Anak memakai harga flat. Mata uang selain IDR melewati usd_to_idr_rate. Angka di Settings untuk vip dan mobil tidak mengganti harga tur.",
    "The card shows the one tier selected in Packages. Checkout calculates the tier from the number of adults and children. A child uses the flat price. A currency other than IDR passes through usd_to_idr_rate. The VIP and car numbers in Settings do not replace the tour price.",
  )}</p>
<h3>${t("Di mana saya mengubah About atau Inspiration?", "Where do I edit About or Inspiration?")}</h3>
<p>${t(
    "Pada panel produksi yang diaudit, tidak ada menunya. Halaman publiknya ada. Alamat admin yang dicoba mengembalikan 404. Jangan mengarang langkah di spreadsheet untuk halaman itu dari panduan ini.",
    "On the production panel that was audited, there is no menu for them. The public pages exist. The admin addresses that were tried returned 404. Do not invent a spreadsheet procedure for those pages from this guide.",
  )}</p>
<h3>${t("Bagaimana memastikan simpan berhasil?", "How do I know a save worked?")}</h3>
<p>${t(
    "Layar menulis kalimat seperti tersimpan ke Sheet, atau “Saved to Google Sheets” pada pesanan. Jika muncul gagal, jangan menutup tab; periksa jaringan lalu coba lagi. Setelah sukses, buka halaman publik yang dipetakan di Bab 4.",
    "The screen writes a sentence such as saved to the Sheet, or “Saved to Google Sheets” on an order. If it says failed, do not close the tab; check the network and try again. After success, open the public page mapped in Chapter 4.",
  )}</p>

<h2 class="kicker chapter">${t("Lampiran", "Appendix")}</h2>
<h2 id="c9">${t("Acuan", "Reference")}</h2>
<h3>${t("Alamat", "Addresses")}</h3>
${table(
  t(["Nama", "Alamat"], ["Name", "Address"]),
  [
    [t("Beranda", "Homepage"), "https://www.makutharamatravel.com/"],
    [t("Paket", "Packages"), "/journeys"],
    [t("Detail tur", "Tour detail"), "/journeys/[slug]"],
    [t("Destinasi", "Destinations"), "/destination dan /destination/[slug]"],
    ["Wayang", "/wayang dan /wayang/[slug]"],
    ["Inspiration", "/inspiration"],
    ["About", "/about"],
    ["Contact", "/contact"],
    [t("Lacak", "Lookup"), "/orders"],
    [t("Ulasan", "Review"), "/feedback"],
    [t("Sewa mobil", "Car rental"), "/car-rental"],
    ["Admin", "/admin/login"],
  ],
)}
<h3>${t("Istilah", "Terms")}</h3>
<dl class="gloss">
<dt>Slug</dt><dd>${t("Bagian akhir alamat, misalnya jakarta-half-day. Menggantinya memutus tautan lama.", "The last part of an address, for example jakarta-half-day. Changing it breaks the old link.")}</dd>
<dt>Tier</dt><dd>${t("Harga per orang menurut ukuran rombongan.", "The per-person price according to party size.")}</dd>
<dt>Shared / VIP</dt><dd>${t("Dua jenis transport dengan kapasitas terpisah.", "Two transport types with separate capacity.")}</dd>
<dt>Available</dt><dd>${t("Destinasi yang halamannya boleh dibuka tamu.", "A destination whose page guests may open.")}</dd>
<dt>Sheet</dt><dd>${t("Google Spreadsheet yang menjadi basis data.", "The Google Spreadsheet that is the database.")}</dd>
<dt>Resend</dt><dd>${t("Layanan yang mengirim email transaksional.", "The service that sends transactional email.")}</dd>
<dt>ADMIN_PASSWORD</dt><dd>${t("Nama variabel kata sandi admin. Nilainya tidak dicetak di panduan ini.", "The name of the admin password variable. Its value is not printed in this guide.")}</dd>
</dl>
<h3>${t("Riwayat revisi", "Revision history")}</h3>
${table(
  t(["Edisi", "Tanggal", "Catatan"], ["Edition", "Date", "Note"]),
  [["1.0", t("6 Desember 2026", "6 December 2026"), t("Audit pertama terhadap situs produksi dan Admin Panel yang sedang tayang.", "First audit of the production site and the Admin Panel that was online.")]],
)}
<p class="muted">${t(
    "Gambar tamu, email, telepon, dan nomor rekening disamarkan. Tangkapan layar lain diambil dari www.makutharamatravel.com pada tanggal edisi ini.",
    "Guest pictures, email addresses, phone numbers, and account numbers are masked. The other screenshots were taken from www.makutharamatravel.com on the date of this edition.",
  )}</p>
`;
}
