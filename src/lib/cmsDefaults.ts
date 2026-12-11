export interface CmsContent {
  branding: {
    siteName: string;
    siteNameEn: string;
    tagline: string;
    taglineEn: string;
    logoUrl: string;
    primaryColor: string;
    deepColor: string;
    whatsapp: string;
    email: string;
    address: string;
    apkUrl: string;
    regNo: string;
    supportHours: string;
  };
  hero: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    highlights: string[];
    primaryCtaText: string;
    secondaryCtaText: string;
    videoCtaText: string;
    videoUrl: string;
    heroImageUrl: string;
    showLivePreview: boolean;
  };
  metrics: Array<{
    id: string;
    value: string;
    label: string;
    sublabel: string;
    icon: string;
  }>;
  quickModules: Array<{
    id: string;
    title: string;
    subtitle: string;
    icon: string;
    accent: string;
  }>;
  solutions: Array<{
    id: string;
    title: string;
    description: string;
    icon: string;
    badge: string;
    imageUrl: string;
  }>;
  features: Array<{
    id: string;
    category: string;
    title: string;
    description: string;
    icon: string;
  }>;
  mobileApp: {
    title: string;
    subtitle: string;
    description: string;
    imageUrl: string;
    apkUrl: string;
    bullets: string[];
  };
  pricing: Array<{
    id: string;
    name: string;
    price: string;
    period: string;
    memberLimit: string;
    popular: boolean;
    features: string[];
    ctaText: string;
  }>;
  clients: Array<{
    id: string;
    name: string;
    location: string;
    membersCount: string;
    logoUrl: string;
  }>;
  testimonials: Array<{
    id: string;
    name: string;
    role: string;
    organization: string;
    quote: string;
    avatarUrl: string;
    rating: number;
  }>;
  faqs: Array<{
    id: string;
    question: string;
    answer: string;
  }>;
  footer: {
    aboutText: string;
    copyright: string;
    facebookUrl: string;
    youtubeUrl: string;
    privacyText: string;
    termsText: string;
  };
}

export const DEFAULT_CMS: CmsContent = {
  branding: {
    siteName: 'শাপলা সমবায় সমিতি লিঃ',
    siteNameEn: 'SomityPro Core ERP',
    tagline: 'সমবায় সমিতি ও ক্ষুদ্রঋণের ডিজিটাল কোর ব্যাংকিং সমাধান',
    taglineEn: 'Smart Digital Core Banking for Microcredit & Cooperatives',
    logoUrl: '',
    primaryColor: '#059669',
    deepColor: '#063228',
    whatsapp: '01963841630',
    email: 'support@somitypro.com',
    address: 'রূপসী কমপ্লেক্স, প্রধান সড়ক, টাঙ্গাইল সদর, বাংলাদেশ',
    apkUrl: '#mobile-app',
    regNo: 'রেজি নং: সমবায়-২০২৬/রূপসী-০১',
    supportHours: 'সাপোর্ট (9AM - 9PM)',
  },
  hero: {
    titlePrefix: 'সমবায় সমিতির জন্য',
    titleHighlight: 'স্মার্ট ডিজিটাল ব্যবস্থাপনা সমাধান',
    subtitle:
      'সঞ্চয়, ঋণ, DPS, FDR, শেয়ার, বিনিয়োগ, একাউন্টস ও সদস্য ব্যবস্থাপনা থেকে শুরু করে সম্পূর্ণ ক্ষুদ্রঋণ ও সমবায় সমিতি পরিচালনা এখন আরও সহজ, স্বচ্ছ ও নির্ভুল।',
    highlights: [
      'সহজ ও বাংলা-ইংরেজি ব্যবহারবান্ধব',
      '১০০% নির্ভুল অটোমেটিক হিসাব ও লেজার',
      '২৪/৭ ক্লাউড সাপোর্ট ও অটো ব্যাকআপ',
      'ফিল্ড কালেকশন ও থার্মাল রসিদ প্রিন্ট',
    ],
    primaryCtaText: 'লাইভ ডেমো দেখুন',
    secondaryCtaText: 'অ্যান্ড্রয়েড অ্যাপ ডাউনলোড',
    videoCtaText: 'ভিডিও টিউটোরিয়াল দেখুন',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    heroImageUrl: '/images/office-hero.jpg',
    showLivePreview: true,
  },
  metrics: [
    { id: 'm1', value: '২,৫০০+', label: 'সমবায় সমিতি', sublabel: 'সারা বাংলাদেশে সক্রিয়', icon: 'Building2' },
    { id: 'm2', value: '১,২৫,০০০+', label: 'নিবন্ধিত সদস্য', sublabel: 'ডিজিটাল পাসবই যুক্ত', icon: 'Users' },
    { id: 'm3', value: '৳ ৮৫০+ কোটি', label: 'মোট লেনদেন', sublabel: 'নিরাপদ ও নির্ভুল হিসাব', icon: 'Wallet' },
    { id: 'm4', value: '৯৯.৯%', label: 'ক্লাউড আপটাইম', sublabel: 'দৈনিক অটোমেটিক ব্যাকআপ', icon: 'ShieldCheck' },
  ],
  quickModules: [
    { id: 'q1', title: 'সদস্য ব্যবস্থাপনা', subtitle: 'সদস্য প্রোফাইল, KYC ও পাসবই', icon: 'Users', accent: '#2563eb' },
    { id: 'q2', title: 'সঞ্চয় ব্যবস্থাপনা', subtitle: 'দৈনিক/মাসিক সঞ্চয় ও লভ্যাংশ', icon: 'PiggyBank', accent: '#059669' },
    { id: 'q3', title: 'DPS ও FDR', subtitle: 'স্কিম, কিস্তি, ম্যাচিউরিটি ও মুনাফা', icon: 'Landmark', accent: '#0d9488' },
    { id: 'q4', title: 'ঋণ ও কিস্তি আদায়', subtitle: 'অনুমোদন, শিডিউল, PAR ও জরিমানা', icon: 'HandCoins', accent: '#d97706' },
    { id: 'q5', title: 'রিপোর্ট ও ব্যালেন্স শিট', subtitle: 'দৈনিক ক্যাশ, লাভ-ক্ষতি ও লেজার', icon: 'BarChart3', accent: '#7c3aed' },
    { id: 'q6', title: 'SMS ও ওয়েবসাইট CMS', subtitle: 'অটো SMS ও সম্পূর্ণ সাইট কন্ট্রোল', icon: 'Bell', accent: '#e11d48' },
  ],
  solutions: [
    {
      id: 's1',
      title: 'সম্পূর্ণ মাইক্রোক্রেডিট ও ঋণ ব্যবস্থাপনা',
      description: 'আবেদন, যাচাই, অনুমোদন, বিতরণ, জামিনদার, স্ট্যাম্প হিসাব, অটো কিস্তি শিডিউল, আগাম পরিশোধ, রিশিডিউল এবং PAR রিস্ক অ্যানালাইসিস।',
      icon: 'HandCoins',
      badge: 'কোর মডিউল',
      imageUrl: '/images/office-hero.jpg',
    },
    {
      id: 's2',
      title: 'সঞ্চয়, DPS, FDR ও শেয়ার মূলধন',
      description: 'একাধিক সঞ্চয় ও DPS/FDR স্কিম, অটোমেটিক লভ্যাংশ বণ্টন, শেয়ার সার্টিফিকেট ইস্যু এবং সদস্যের তাৎক্ষণিক পাসবই স্টেটমেন্ট।',
      icon: 'PiggyBank',
      badge: 'ডিপোজিট সুইট',
      imageUrl: '/images/mobile-showcase.jpg',
    },
    {
      id: 's3',
      title: 'পূর্ণাঙ্গ একাউন্টস, ব্যাংক ও অডিট রিপোর্ট',
      description: 'জমা-খরচ ভাউচার, প্রারম্ভিক ও সমাপনী ক্যাশ, ব্যাংক রিকনসিলিয়েশন, ট্রায়াল ব্যালেন্স, লাভ-ক্ষতি ও ব্যালেন্স শিট ১ ক্লিকে প্রিন্ট ও এক্সেল।',
      icon: 'FileSpreadsheet',
      badge: 'একাউন্টস',
      imageUrl: '/images/office-hero.jpg',
    },
    {
      id: 's4',
      title: 'বীমা তহবিল, বিনিয়োগ ও স্টোর ম্যানেজমেন্ট',
      description: 'নিরাপত্তা/বীমা তহবিল থেকে ঋণ মওকুফ, যৌথ প্রকল্পে বিনিয়োগের লাভ হিসাব, এবং পাসবই ও রেভিনিউ স্ট্যাম্পের স্টক নিয়ন্ত্রণ।',
      icon: 'ShieldCheck',
      badge: 'অ্যাডভান্সড',
      imageUrl: '/images/mobile-showcase.jpg',
    },
  ],
  features: [
    { id: 'f1', category: 'অপারেশন', title: 'মাল্টি-ব্রাঞ্চ ও কেন্দ্র ব্যবস্থাপনা', description: 'অসংখ্য শাখা ও কেন্দ্র তৈরি করে মাঠকর্মী অনুযায়ী দৈনিক কালেকশন শীট পরিচালনা।', icon: 'MapPin' },
    { id: 'f2', category: 'অপারেশন', title: 'স্মার্ট বাল্ক কালেকশন এন্ট্রি', description: 'এক ক্লিকে পুরো কেন্দ্রের সঞ্চয় ও ঋণের কিস্তি এক স্ক্রিনেই আদায় ও রসিদ প্রিন্ট।', icon: 'Zap' },
    { id: 'f3', category: 'রিস্ক', title: 'বকেয়া অ্যালার্ট ও স্বয়ংক্রিয় লেট ফি', description: 'মেয়াদোত্তীর্ণ কিস্তি স্বয়ংক্রিয়ভাবে চিহ্নিত করে PAR রিপোর্ট ও জরিমানা হিসাব।', icon: 'AlertTriangle' },
    { id: 'f4', category: 'নিরাপত্তা', title: 'রোল-ভিত্তিক পারমিশন ও অডিট লগ', description: 'এডমিন, ম্যানেজার, একাউন্ট্যান্ট ও মাঠকর্মীর জন্য আলাদা অনুমতি ও লেনদেন এডিট সময়সীমা।', icon: 'Lock' },
    { id: 'f5', category: 'রিপোর্ট', title: '৩০+ রেডিমেড রিপোর্ট ও এক্সেল এক্সপোর্ট', description: 'বাংলা ফন্ট সাপোর্টসহ PDF প্রিন্ট এবং UTF-8 এক্সেল ডাউনলোড সুবিধা।', icon: 'Printer' },
    { id: 'f6', category: 'CMS', title: 'সম্পূর্ণ ওয়েবসাইট অ্যাডমিন CMS', description: 'কোড ছাড়াই অ্যাডমিন প্যানেল থেকে ওয়েবসাইটের প্রতিটি লেখা, ছবি, প্যাকেজ ও নোটিশ আপলোড করুন।', icon: 'Sliders' },
  ],
  mobileApp: {
    title: 'মাঠকর্মীদের জন্য স্মার্ট মোবাইল কালেকশন ও থার্মাল প্রিন্টার',
    subtitle: 'অনলাইন ও অফলাইন — মাঠ থেকেই সরাসরি রসিদ ও SMS',
    description:
      'মাঠকর্মীরা মোবাইল থেকেই সদস্যদের সঞ্চয়, ঋণের কিস্তি ও DPS আদায় করে তাৎক্ষণিক ব্লুটুথ থার্মাল প্রিন্টারে রসিদ দিতে পারবেন। ইন্টারনেট পাওয়ার সাথে সাথে ক্লাউডে স্বয়ংক্রিয়ভাবে ডেটা সিঙ্ক হয়ে যাবে।',
    imageUrl: '/images/mobile-showcase.jpg',
    apkUrl: '/app/collections/sheet',
    bullets: [
      'ব্লুটুথ ৮০মিমি থার্মাল প্রিন্টারে বাংলা রসিদ প্রিন্ট',
      'আদায়ের সাথে সাথে সদস্যের মোবাইলে অটো SMS নোটিফিকেশন',
      'মাঠকর্মীর দৈনিক টার্গেট, উপস্থিতি ও GPS/KPI রিপোর্ট',
      'কেন্দ্রভিত্তিক প্রিন্টযোগ্য কালেকশন শীট ও বাল্ক এন্ট্রি',
    ],
  },
  pricing: [
    {
      id: 'p1',
      name: 'স্টার্টার',
      price: '২৯৯',
      period: 'মাসিক',
      memberLimit: '৫০০ সদস্য পর্যন্ত',
      popular: false,
      features: ['১টি শাখা ও ১০টি কেন্দ্র', 'সদস্য, সঞ্চয় ও ঋণ মডিউল', 'দৈনিক কালেকশন রিপোর্ট', 'ক্লাউড ব্যাকআপ ও সাপোর্ট'],
      ctaText: 'শুরু করুন',
    },
    {
      id: 'p2',
      name: 'স্ট্যান্ডার্ড',
      price: '৯৯৯',
      period: 'মাসিক',
      memberLimit: '২,৫০০ সদস্য পর্যন্ত',
      popular: true,
      features: ['৩টি শাখা ও আনলিমিটেড কেন্দ্র', 'সঞ্চয়, ঋণ, DPS, FDR ও শেয়ার', 'পূর্ণাঙ্গ একাউন্টস ও ব্যালেন্স শিট', 'SMS গেটওয়ে ও থার্মাল প্রিন্ট', 'ডাইনামিক ওয়েবসাইট CMS'],
      ctaText: 'সবচেয়ে জনপ্রিয়',
    },
    {
      id: 'p3',
      name: 'প্রফেশনাল',
      price: '১,৯৯৯',
      period: 'মাসিক',
      memberLimit: '৭,৫০০ সদস্য পর্যন্ত',
      popular: false,
      features: ['১০টি শাখা ও মাল্টি-স্টাফ রোল', 'সকল ২৩টি মডিউল (বিনিয়োগ, বীমা, স্টোর)', 'PAR রিস্ক ও স্টাফ KPI রিপোর্ট', 'অফলাইন ফিল্ড কালেকশন ও রসিদ', 'প্রায়োরিটি WhatsApp ও ফোন সাপোর্ট'],
      ctaText: 'নিবন্ধন করুন',
    },
    {
      id: 'p4',
      name: 'এন্টারপ্রাইজ',
      price: '৪,৯৯৯',
      period: 'মাসিক',
      memberLimit: '২০,০০০+ সদস্য (আনলিমিটেড)',
      popular: false,
      features: ['আনলিমিটেড শাখা, স্টাফ ও সদস্য', 'কাস্টম ডোমেইন ও ব্র্যান্ডিং', 'ডেডিকেটেড ডেটাবেজ ও অডিট লগ', '২৪/৭ ডেডিকেটেড ইঞ্জিনিয়ার সাপোর্ট', 'কাস্টম API ও SMS ইন্টিগ্রেশন'],
      ctaText: 'যোগাযোগ করুন',
    },
  ],
  clients: [
    { id: 'c1', name: 'শাপলা সমবায় সমিতি লিঃ', location: 'টাঙ্গাইল', membersCount: '১,২৪০+ সদস্য', logoUrl: '' },
    { id: 'c2', name: 'পদ্মা ক্ষুদ্রঋণ ও সঞ্চয় সমিতি', location: 'রাজশাহী', membersCount: '৩,৫০০+ সদস্য', logoUrl: '' },
    { id: 'c3', name: 'সবুজ বাংলা মাল্টিপারপাস কো-অপারেটিভ', location: 'কুমিল্লা', membersCount: '২,১৮০+ সদস্য', logoUrl: '' },
    { id: 'c4', name: 'উত্তরা অগ্রণী সঞ্চয় ও ঋণদান সমিতি', location: 'ঢাকা', membersCount: '৪,৯০০+ সদস্য', logoUrl: '' },
  ],
  testimonials: [
    {
      id: 't1',
      name: 'মোঃ রফিকুল ইসলাম',
      role: 'সভাপতি',
      organization: 'শাপলা সমবায় সমিতি লিঃ',
      quote: 'আগে মাস শেষে হিসাব মেলাতে ৩-৪ দিন লাগত। এখন প্রতিদিনের কালেকশন, বকেয়া কিস্তি আর ব্যালেন্স শিট এক ক্লিকেই পাওয়া যায়।',
      avatarUrl: '',
      rating: 5,
    },
    {
      id: 't2',
      name: 'সালমা খাতুন',
      role: 'শাখা ব্যবস্থাপক',
      organization: 'পদ্মা সঞ্চয় ও ঋণদান সমিতি',
      quote: 'মাঠকর্মীরা স্মার্ট কালেকশন শিট দিয়ে আদায় করেন আর সদস্যরা সাথে সাথে রসিদ ও SMS পান। এতে সদস্যদের আস্থা বহুগুণ বেড়েছে।',
      avatarUrl: '',
      rating: 5,
    },
    {
      id: 't3',
      name: 'মোঃ জাহিদ হোসেন',
      role: 'হিসাবরক্ষক',
      organization: 'সবুজ বাংলা মাল্টিপারপাস',
      quote: 'DPS, FDR, শেয়ার লভ্যাংশ আর ব্যাংক হিসাব এক সফটওয়্যারে থাকায় অডিট রিপোর্ট তৈরি করা এখন পানির মতো সহজ।',
      avatarUrl: '',
      rating: 5,
    },
  ],
  faqs: [
    {
      id: 'fq1',
      question: 'ডেমো অ্যাকাউন্ট দিয়ে কি সব মডিউল পরীক্ষা করা যাবে?',
      answer: 'হ্যাঁ! লগইন পেজে ইউজারনেম `demo` এবং পাসওয়ার্ড `123456` দিয়ে প্রবেশ করলে ২৩টি মডিউল ও ওয়েবসাইট CMS অ্যাডমিন প্যানেল সম্পূর্ণ লাইভ ব্যবহার করতে পারবেন।',
    },
    {
      id: 'fq2',
      question: 'অ্যাডমিন প্যানেল থেকে কি ওয়েবসাইটের ছবি ও লেখা বদলানো যাবে?',
      answer: 'অবশ্যই। অ্যাডমিন প্যানেলের "ওয়েবসাইট CMS" মডিউল থেকে হিরো ব্যানার, লোগো, স্ট্যাটস, প্যাকেজ, ফিচার, টেস্টিমোনিয়াল, নোটিশ ও ছবি আপলোড করে সাথে সাথেই লাইভ ওয়েবসাইট আপডেট করা যায়।',
    },
    {
      id: 'fq3',
      question: 'আমাদের ডেটা কি নিরাপদ ও ব্যাকআপ থাকে?',
      answer: 'হ্যাঁ, সম্পূর্ণ ডেটা ক্লাউড PostgreSQL ডেটাবেজে এনক্রিপ্টেড অবস্থায় সংরক্ষিত থাকে এবং যেকোনো সময় এক্সেল (CSV) ফরম্যাটে ব্যাকআপ ডাউনলোড করা যায়।',
    },
  ],
  footer: {
    aboutText:
      'বাংলাদেশের সমবায় সমিতি, মাল্টিপারপাস ও ক্ষুদ্রঋণ প্রতিষ্ঠানের জন্য তৈরি আধুনিক, নিরাপদ ও সম্পূর্ণ বাংলা-ইংরেজি কোর ব্যাংকিং ও ওয়েবসাইট ম্যানেজমেন্ট প্ল্যাটফর্ম।',
    copyright: '© ২০২৬ শাপলা সমবায় সমিতি লিঃ / SomityPro ERP — সর্বস্বত্ব সংরক্ষিত।',
    facebookUrl: 'https://facebook.com',
    youtubeUrl: 'https://youtube.com',
    privacyText: 'আমরা সকল সদস্যের ব্যক্তিগত তথ্য ও আর্থিক লেনদেন সর্বোচ্চ গোপনীয়তা ও SSL নিরাপত্তার সাথে সংরক্ষণ করি।',
    termsText: 'সমবায় সমিতি বিধিমালা ও প্রতিষ্ঠানের অভ্যন্তরীণ নীতিমালা অনুযায়ী সকল সঞ্চয়, ঋণ, DPS, FDR ও শেয়ার লেনদেন পরিচালিত হবে।',
  },
};

export const DEFAULT_SOCIETY_SETTINGS = {
  orgNameBn: 'শাপলা সমবায় সমিতি লিঃ',
  orgNameEn: 'Shapla Cooperative Society Ltd.',
  subtitleBn: 'ডিজিটাল কোর ব্যাংকিং সিস্টেম',
  regNo: 'রেজি নং: সমবায়-২০২৬/রূপসী-০১',
  orgType: 'ক্ষুদ্রঋণ ও সঞ্চয় সমবায় সমিতি',
  phone: '01963841630',
  email: 'info@shaplasomity.com',
  website: 'https://somitypro.com',
  address: 'রূপসী কমপ্লেক্স, প্রধান সড়ক, টাঙ্গাইল সদর',
  logoUrl: '',
  sealUrl: '',
  brandPrimary: '#059669',
  brandDeep: '#083c30',
  transactionsEnabled: true,
  twoFactorEnabled: false,
  smsApiKey: 'DEMO-SMS-KEY-2026',
  smsSenderId: 'SHAPLA-PRO',
  smsBalance: 1640,
  lateFeeEnabled: true,
  lateFeeGraceDays: 5,
  lateFeeRatePercent: 2,
  lateFeeFixedAmount: 50,
  generalRules:
    '১. প্রতি মাসের ১ থেকে ৩০ তারিখের মধ্যে নিয়মিত সঞ্চয় ও ঋণের কিস্তি পরিশোধ করতে হবে।\n২. সকল লেনদেনের বিপরীতে ডিজিটাল রসিদ সংগ্রহ করা বাধ্যতামূলক।\n৩. সদস্যপদ বাতিলের পূর্বে সকল বকেয়া ঋণ পরিশোধ করতে হবে।',
  savingsWithdrawRules:
    '১. সাধারণ সঞ্চয় উত্তোলনের জন্য কমপক্ষে ৩ দিন পূর্বে আবেদন করতে হবে।\n২. চলমান ঋণ থাকলে মোট ঋণের ২০% জামানত হিসেবে সঞ্চয় স্থিতি রাখতে হবে।\n৩. পাসবই ও এনআইডি যাচাই সাপেক্ষে নগদ বা ব্যাংক চেকের মাধ্যমে টাকা প্রদান করা হবে।',
  loanRules:
    '১. ঋণ আবেদনের জন্য কমপক্ষে ১ মাস নিয়মিত সঞ্চয় সদস্য হতে হবে।\n২. ঋণের সাথে কমপক্ষে একজন সচল জামিনদার এবং নির্ধারিত রেভিনিউ স্ট্যাম্প জমা দিতে হবে।\n৩. পরপর ৩ কিস্তি খেলাপি হলে বিধি মোতাবেক বিলম্ব ফি ও আইনি ব্যবস্থা প্রযোজ্য হবে।',
};
