// Turkish UI strings. Add other languages as sibling files with the same shape.
// Copy rule: minimum words, maximum meaning. One idea per line.
export const tr = {
  intro: [
    { title: 'Ara', body: 'Yaz, çek ya da söyle.' },
    { title: 'Bul', body: 'Hangi dükkanda olduğunu gör.' },
    { title: 'Git', body: 'Yol tarifi al, ürünü al.' },
  ],
  introNext: 'İleri',
  introSkip: 'Geç',

  welcome: {
    title: 'Fiziksel dünya,\naranabilir.',
    signUp: 'Başla',
    signIn: 'Hesabım var',
  },

  auth: {
    signInTitle: 'Giriş',
    signInSubtitle: 'Yakınındaki dükkânlarda ürün bul.',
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
    searchTitle: 'Ne arıyorsun?',
    camera: 'Fotoğrafla bul',
    cameraSub: 'Çek, tanıyalım.',
    voice: 'Sesle',
    search: 'Ara',
    // Rotate through the search field placeholder; also offered as one-tap chips.
    examples: ['608ZZ rulman', 'M8 paslanmaz cıvata', 'USB-C şarj kablosu', 'Arduino Uno R3'],
    searching: 'Dükkanlara bakılıyor…',
    noResults: 'Yakında bulamadık.',
    backendPending: 'Arama altyapısı henüz hazır değil.',
    comingSoon: 'Yakında.',
    notVerified: 'Stok doğrulanmadı.',
    away: (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`),
    checkedAt: (d: string) => `Son kontrol ${new Date(d).toLocaleDateString('tr-TR')}`,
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

  business: {
    greeting: (name: string) => (name ? `Merhaba ${name}` : 'Merhaba'),
    addByPhoto: 'Fotoğrafla ekle',
    addByVoice: 'Sesle ekle',
    requests: 'Talepler',
    shopInfo: 'Dükkanım',
    comingSoon: 'Yakında.',
  },

  account: {
    role: { customer: 'Müşteri', merchant: 'İşletme' },
    signOut: 'Çıkış yap',
    close: 'Kapat',
  },
};

export type Strings = typeof tr;
