// Turkish UI strings. Add other languages as sibling files with the same shape.
// Copy rule: minimum words, maximum meaning. One idea per line.
export const tr = {
  intro: [
    { title: 'Ara', body: 'Yaz, çek ya da söyle.' },
    { title: 'Bul', body: 'Hangi dükkanda olduğunu gör.' },
    { title: 'Git', body: 'Yol tarifi al, ürünü al.' },
  ],
  common: { close: 'Kapat', ok: 'Tamam', soon: 'Yakında.', retry: 'Tekrar dene' },

  introNext: 'İleri',
  introSkip: 'Geç',

  welcome: {
    title: 'Fiziksel dünya,\naranabilir.',
    signUp: 'Başla',
    signIn: 'Hesabım var',
  },

  auth: {
    signInTitle: 'Giriş',
    signUpTitle: 'Hesap oluştur',
    email: 'E-posta',
    password: 'Şifre',
    fullName: 'Adın',
    passwordHint: 'En az 6 karakter',
    roleCustomer: 'Ürün arıyorum',
    roleMerchant: 'Dükkanım var',
    submitSignIn: 'Giriş yap',
    submitSignUp: 'Oluştur',
    haveAccount: 'Hesabım var',
    noAccount: 'Yeni hesap',
    checkEmail: 'E-postana gelen bağlantıyla hesabını doğrula, sonra giriş yap.',
    errors: {
      emailInvalid: 'Geçerli bir e-posta yaz.',
      passwordShort: 'En az 6 karakter.',
      nameMissing: 'Adını yaz.',
      invalidCredentials: 'E-posta veya şifre hatalı.',
      emailNotConfirmed: 'Önce e-postanı doğrula.',
      alreadyRegistered: 'Bu e-posta zaten kayıtlı.',
      network: 'Bağlantı yok. Tekrar dene.',
      generic: 'Bir sorun oldu. Tekrar dene.',
    },
  },

  setup: {
    title: 'Kurulum gerekli',
    body: 'mobile/.env dosyasına Supabase adresini ve anahtarını ekle, uygulamayı yeniden başlat.',
  },

  customer: {
    searchTitle: 'Yakınında\nne arıyorsun?',
    searchField: 'Ürün adı veya kodu',
    photoSearch: 'Fotoğrafla ara',
    voiceSearch: 'Sesle ara',
    exampleLabel: 'Örnek arama',
    resultsLabel: 'Yakınındaki sonuçlar',
    newSearch: 'Yeni arama',
    callShop: 'Telefonla ara',
    message: 'Mesaj',
    why: 'Neden bu sırada?',
    camera: 'Fotoğrafla bul',
    cameraSub: 'Çek, tanıyalım.',
    gallery: 'Galeriden seç',
    identifying: 'Tanınıyor…',
    photoPending: 'Fotoğrafla tanıma henüz açılmadı.',
    photoTooLarge: 'Fotoğraf çok büyük. Biraz uzaktan çek.',
    photoNoMatch: 'Ürünü tanıyamadık. Adını yazmayı dene.',
    // Recognition confidence: words, never a percentage. Not a stock signal.
    recognition: { high: 'Tanıma: güçlü', medium: 'Tanıma: orta', low: 'Tanıma: zayıf', unknown: 'Tanıma: belirsiz' },
    voice: 'Sesle',
    listening: 'Dinliyorum',
    voiceDenied: 'Mikrofon izni gerekli.',
    voiceEmpty: 'Duyamadım. Tekrar dene.',
    voicePending: 'Sesle arama henüz açılmadı.',
    ask: 'Var mı? Sor',
    asked: 'Soruldu',
    askClosed: 'Bu dükkân soru almıyor.',
    search: 'Ara',
    // Rotate through the search field placeholder; also offered as one-tap chips.
    examples: ['608ZZ rulman', 'M8 paslanmaz cıvata', 'USB-C şarj kablosu', 'Arduino Uno R3'],
    searching: 'Dükkanlara bakılıyor…',
    noResults: 'Yakında bulamadık.',
    backendPending: 'Arama altyapısı henüz hazır değil.',
    comingSoon: 'Yakında.',
    notVerified: 'Stok doğrulanmadı.',
    directions: 'Yol tarifi',
    call: 'Ara',
    demo: 'Demo verisi',
    price: (p: number, currency: string | null) =>
      `${p.toLocaleString('tr-TR')} ${!currency || currency === 'TRY' ? '₺' : currency}`,
    away: (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`),
    checkedAt: (d: string) => `Son kontrol ${new Date(d).toLocaleDateString('tr-TR')}`,
  },

  // Spec §9: post-visit question. 1 = found, 0 = not found; "Gitmedim" records nothing.
  feedback: {
    question: 'Buldun mu?',
    why: 'Ne oldu?',
    yes: 'Evet, buldum',
    no: 'Hayır',
    skip: 'Gitmedim',
    send: 'Gönder',
    thanks: 'Teşekkürler. Sonuçlar senin sayende daha doğru.',
    reasons: {
      out_of_stock: 'Tükenmiş',
      not_sold_here: 'Satmıyorlar',
      different_product: 'Farklı ürün',
      closed: 'Kapalıydı',
      other: 'Diğer',
    },
  },

  // Spec §5: availability is never implied. Each state has its own words.
  availability: {
    verified_current: 'Doğrulandı',
    customer_reported: 'Müşteri bildirdi',
    catalog_listed: 'Katalogda',
    ai_likely: 'Olası',
    stale: 'Eski bilgi',
    unavailable: 'Yok',
  },

  messages: {
    title: 'Mesajlar',
    empty: 'Henüz mesaj yok. Bir sonuçta «Mesaj»a dokun.',
    emptyMerchant: 'Henüz mesaj yok. Müşteri yazınca burada.',
    placeholder: 'Mesaj yaz',
    send: 'Gönder',
    you: 'Sen: ',
    closed: 'Demo dükkân mesaj almıyor.',
    limit: 'Çok fazla mesaj. Biraz sonra dene.',
    start: 'İlk mesajı sen yaz.',
  },

  // Badge legend: what each availability state promises (and what it doesn't).
  legend: {
    title: 'Rozetler ne demek?',
    open: 'Rozetler',
    rows: {
      verified_current: 'Dükkân son kontrolde onayladı.',
      customer_reported: 'Bir müşteri orada gördü.',
      catalog_listed: 'Dükkânın listesinde var. Stok teyitli değil.',
      ai_likely: 'Tahmin. Gitmeden sor.',
      stale: 'Bilgi eski. Değişmiş olabilir.',
      unavailable: 'Dükkân şu an yok dedi.',
    },
  },

  // First-run tips. Seen once; always reachable again from Yardım.
  tips: {
    customer: 'Yaz, çek ya da söyle. Rozet, bilginin ne kadar kesin olduğunu gösterir.',
    merchant: 'Ürünü söyle, rafa eklensin. Müşteri sorunca tek dokunuşla yanıtla.',
  },

  // "Sorduklarım": the shop's answer to "Var mı? Sor" comes back here.
  asked: {
    title: 'Sorduklarım',
    status: {
      pending: 'Bekliyor',
      yes: 'Var',
      not_now: 'Şu an yok',
      dont_sell: 'Satmıyor',
      later: 'Sonra bakacak',
      expired: 'Yanıt gelmedi',
    } as Record<string, string>,
    empty: 'Henüz sormadın. Sonuçta «Var mı? Sor»a dokun.',
  },

  // Merchant onboarding checklist. Real counts only.
  checklist: {
    title: 'İlk adımlar',
    progress: (done: number, total: number) => `${done}/${total}`,
    shop: 'Dükkânını ekle',
    product: 'İlk ürünü rafa ekle',
    reply: 'Bir talebi yanıtla',
    done: 'Hazırsın. Müşteriler seni görüyor.',
  },

  help: {
    title: 'Yardım',
    customer: [
      { q: 'Sonuç neden «Olası»?', a: 'Dükkân henüz onaylamadı. Gitmeden «Var mı? Sor».' },
      { q: '«Buldun mu?» neden soruluyor?', a: 'Cevabın sıralamayı herkes için düzeltir.' },
      { q: 'Konumum ne için?', a: 'Yakındaki dükkânları sıralamak için. Yalnız yaklaşık konum saklanır.' },
      { q: '«Demo verisi» ne?', a: 'Örnek dükkânlar. Gerçek stok değil.' },
    ],
    merchant: [
      { q: 'Ürün nasıl eklerim?', a: '«Sesle ürün ekle»ye dokun, «6204 rulman, 4 tane, 180 lira» de.' },
      { q: 'Talep ne?', a: 'Yakındaki bir müşteri ürün arıyor. Tek dokunuşla yanıtla.' },
      { q: 'Müşteri ne görür?', a: 'Dükkân adı, konumu, telefonu ve ürünün durumu.' },
    ],
    contact: 'Bize yaz',
    placeholder: 'Ne oldu? Kısaca yaz.',
    send: 'Gönder',
    sent: 'Aldık. Teşekkürler.',
    tooLong: 'En çok 1000 karakter.',
  },

  business: {
    title: 'Dükkânım',
    addVoiceMain: 'Sesle ürün ekle',
    incoming: 'Gelen talepler',
    seeAll: 'Tümü',
    greeting: (name: string) => (name ? `Merhaba ${name}` : 'Merhaba'),
    addByPhoto: 'Fotoğrafla ekle',
    addByVoice: 'Sesle ekle',
    requests: 'Talepler',
    shopInfo: 'Dükkanım',
    comingSoon: 'Yakında.',
  },

  // Merchant add-by-photo / add-by-voice. AI proposes, merchant confirms.
  scan: {
    tapToTalk: 'Dokun, söyle',
    listening: 'Dinliyorum · bitince dokun',
    voiceExample: '“6204 rulman, 4 tane, 180 lira”',
    takePhoto: 'Fotoğraf çek',
    gallery: 'Galeriden seç',
    which: 'Hangisi?',
    name: 'Ürün',
    quantity: 'Adet',
    price: 'Fiyat (₺)',
    quantityInvalid: 'Adet yaz.',
    confirm: 'Rafa ekle',
    retry: 'Baştan',
    added: 'Rafta. Müşteriler artık görüyor.',
    again: 'Bir tane daha',
    noShop: 'Önce dükkânını ekle.',
    noMatch: 'Tanıyamadık. Tekrar dene.',
    pending: 'Tanıma henüz açılmadı.',
  },

  shop: {
    title: 'Dükkânım',
    name: 'Dükkân adı',
    nameMissing: 'Dükkân adını yaz.',
    useLocation: 'Konumumu kullan',
    locationSet: 'Konum alındı',
    locationFailed: 'Konum alınamadı. Adresi yaz, oradan bulalım.',
    locationNeeded: 'Dükkânın haritada olmalı. Konumunu kullan ya da adres yaz.',
    address: 'Adres',
    addressHint: 'OSTİM, 1234. Cadde No: 5',
    phone: 'Telefon',
    save: 'Kaydet',
    setupCta: 'Dükkânını ekle',
    setupSub: 'Müşteriler seni bulsun.',
    backendPending: 'Dükkân kaydı veritabanı kurulunca açılacak.',
  },

  requests: {
    title: 'Talepler',
    lead: 'Yakınında bir müşteri arıyor',
    ask: 'Sende var mı?',
    answers: { yes: 'Var', not_now: 'Şu an yok', dont_sell: 'Satmıyorum', later: 'Sonra' },
    empty: 'Şimdilik talep yok.',
    backendPending: 'Talepler veritabanı kurulunca gelecek.',
  },

  value: {
    // Esnafa Vision'ın getirdiği değer (son 14 gün). Only real counts, never estimates.
    line: (directions: number, contacts: number, requests: number) =>
      `14 gün: ${directions} yol tarifi · ${contacts} arama · ${requests} talep`,
  },

  account: {
    role: { customer: 'Müşteri', merchant: 'İşletme' },
    asked: 'Sorduklarım',
    help: 'Yardım',
    signOut: 'Çıkış yap',
    close: 'Kapat',
  },
};

export type Strings = typeof tr;
