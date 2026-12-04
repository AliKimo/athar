import type { CrashCauseKey, Language } from '../game/types';

export interface Translations {
  brandTitle: string;
  brandSubtitle: string;
  philosophy: string;
  play: string;
  challengesAndValues: string;
  appearanceAndSettings: string;
  quickTraining: string;
  missions: string;
  dailyChallenges: string;
  achievements: string;
  customize: string;
  cosmeticsShop: string;
  environments: string;
  stats: string;
  settings: string;
  close: string;
  back: string;
  controlsHintDesktop: string;
  controlsHintMobile: string;
  valuesBalance: string;
  valuesEarnedLabel: string;
  thisRunBalance: string;
  multiplierFirstRunHint: string;
  multiplierUpLabel: string;
  distance: string;
  metersUnit: string;
  multiplier: string;
  bestMultiplierLabel: string;
  streak: string;
  streakBrokenNote: string;
  pause: string;
  resume: string;
  restart: string;
  newRun: string;
  mainMenu: string;
  pausedTitle: string;
  go: string;
  gameOverTitle: string;
  newRecord: string;
  bestScore: string;
  positiveGatesLabel: string;
  positiveChoices: string;
  negativeChoices: string;
  obstaclesAvoided: string;
  collisions: string;
  longestStreak: string;
  stageReached: string;
  newAchievements: string;
  completedMissions: string;
  unlockedEnvironments: string;
  reflectionPositive: string;
  reflectionBalanced: string;
  reflectionEncourage: string;
  disclaimerNote: string;
  masterVolume: string;
  sfxVolume: string;
  musicVolume: string;
  muteAll: string;
  languageLabel: string;
  touchOverlayLabel: string;
  graphicsQuality: string;
  qualityAuto: string;
  qualityHigh: string;
  qualityBalanced: string;
  accessibilityTitle: string;
  largeText: string;
  highContrast: string;
  reduceCameraShake: string;
  slowTrainingSpeed: string;
  replayTutorial: string;
  resetProgress: string;
  resetConfirm: string;
  cancel: string;
  chooseCharacter: string;
  outfitStyle: string;
  outfitTee: string;
  outfitJacket: string;
  outfitHoodie: string;
  outfitVest: string;
  primaryColor: string;
  accentColor: string;
  pantsColor: string;
  shoeColor: string;
  shirtLabel: string;
  pantsLabel: string;
  shoeLabel: string;
  accessoryColorLabel: string;
  backpack: string;
  backpackNone: string;
  backpackSlim: string;
  backpackSport: string;
  headgear: string;
  headgearNone: string;
  headgearImma: string;
  headgearTagia: string;
  headgearSunglasses: string;
  headgearHeadband: string;
  headgearMedicalGlasses: string;
  headgearLowCap: string;
  headgearRoundShades: string;
  headgearCap: string;
  headgearHood: string;
  tabCharacter: string;
  tabOutfit: string;
  tabAccessory: string;
  tabColors: string;
  suggestedValuesFor: string;
  saveAppearance: string;
  resetAppearance: string;
  previewFront: string;
  previewSide: string;
  previewRear: string;
  rearViewNotice: string;
  selected: string;
  select: string;
  locked: string;
  completed: string;
  inProgress: string;
  totalRuns: string;
  totalDistance: string;
  bestDistance: string;
  bestValuesRun: string;
  bestStreak: string;
  positiveRatio: string;
  unlockedTitles: string;
  noTitlesYet: string;
  jump: string;
  slide: string;
  left: string;
  right: string;
  hoverboard: string;
  hoverboardHint: string;
  dailyReward: string;
  claimReward: string;
  claimChallenge: string;
  claimedToday: string;
  claimed: string;
  dayLabel: string;
  unlockWithValues: string;
  equip: string;
  equipped: string;
  notEnoughValues: string;
  cosmeticOnlyHint: string;
  shopOutfits: string;
  shopColors: string;
  shopHoverboards: string;
  permanentMultiplier: string;
  activeMissionsTitle: string;
  missionMultiplierHint: string;
  secondChanceTitle: string;
  answerQuizRevive: string;
  use25ValuesRevive: string;
  endRun: string;
  continueRun: string;
  viewSummary: string;
  quizExplanationLabel: string;
  quizCorrectRevive: string;
  quizWrongFinish: string;
  reviveProtectionNote: string;
  topValueChosen: string;
  suggestedNextValue: string;
  chaserWarning: string;
  chaserWarningDanger: string;
  chaserLabel: string;
  vehicleIncoming: string;
  laneLeft: string;
  laneCenter: string;
  laneRight: string;
  flipStyleFront: string;
  flipStyleBack: string;
  streakMilestoneTitle: string;
  boardsCount: string;
  // Crash cause descriptions
  crashBarrier: string;
  crashCrate: string;
  crashVehicle: string;
  crashOverhead: string;
  crashGap: string;
  crashStumble: string;
  // Interactive tutorial prompts
  tutorialTitle: string;
  tutorialLane: string;
  tutorialJump: string;
  tutorialSlide: string;
  tutorialGate: string;
  skipTutorial: string;
  // In-Game Store (Skill Upgrades, Gear & Hoverboard Skins)
  storeTitle: string;
  storeTabSkills: string;
  storeTabGear: string;
  storeTabBoards: string;
  storeBalanceHint: string;
  levelLabel: string;
  maxLevelLabel: string;
  upgradeBtn: string;
  buyBtn: string;
  ownedStockLabel: string;
  secondsShort: string;
  headstartBtn: string;
  headstartActiveLabel: string;
  useReviveTicketBtn: string;
  reviveTicketNote: string;
}

const AR: Translations = {
  brandTitle: 'أثر',
  brandSubtitle: 'ATHAR',
  philosophy: 'كل خيار بتسويهو بسيب أثر، خلي خطواتك تشهد على قيمك السمحة',
  play: 'أطلع في المشوار',
  challengesAndValues: 'المنافسات والقيم',
  appearanceAndSettings: 'الشكل والضبط',
  quickTraining: 'تمرين سريع',
  missions: 'المهام',
  dailyChallenges: 'التحديات اليومية',
  achievements: 'الإنجازات',
  customize: 'تظبيط الشخصية',
  cosmeticsShop: 'المظاهر والأزياء',
  environments: 'مناطق السودان',
  stats: 'الإحصائيات',
  settings: 'الضبط',
  close: 'إغلاق',
  back: 'رجوع',
  controlsHintDesktop: 'الأسهم أو WASD للحركة والقفز والانزلاق · Esc للإيقاف',
  controlsHintMobile: 'جر يمين أو شمال للسِكك، لي فوق عشان تنط، ولي تحت عشان تتزحلق',
  valuesBalance: 'رصيد القيم',
  valuesEarnedLabel: 'رصيد القيم الإنت كسبتها',
  thisRunBalance: 'رصيد هذه الجولة',
  multiplierFirstRunHint: 'سلسلة القيم ترفع المضاعف وتزيد رصيد القيم في كل خطوة!',
  multiplierUpLabel: 'ارتفاع المضاعف!',
  distance: 'المشوار',
  metersUnit: 'م',
  multiplier: 'المضاعف',
  bestMultiplierLabel: 'أعلى مضاعف',
  streak: 'سلسلة القيم',
  streakBrokenNote: 'توقفت سلسلة القيم — حافظ على تركيزك',
  pause: 'إيقاف مؤقت',
  resume: 'متابعة الجري',
  restart: 'إعادة الجولة',
  newRun: 'مشوار جديد',
  mainMenu: 'الصفحة الرئيسية',
  pausedTitle: 'الجولة متوقفة مؤقتاً',
  go: 'انطلق!',
  gameOverTitle: 'خلاصة المشوار',
  newRecord: 'رقم قياسي جديد',
  bestScore: 'أحسن نتيجة',
  positiveGatesLabel: 'القيم السمحة الملمومة',
  positiveChoices: 'القيم الصحيحة',
  negativeChoices: 'خيارات غير مفضلة',
  obstaclesAvoided: 'العقبات المتجاوزة',
  collisions: 'الاصطدامات',
  longestStreak: 'أطول سلسلة قيم',
  stageReached: 'المرحلة',
  newAchievements: 'إنجازات جديدة محققة',
  completedMissions: 'مهام مكتملة',
  unlockedEnvironments: 'مناطق سودانية جديدة مفتوحة',
  reflectionPositive: 'أثر طيب وخطى ثابتة! استمر في بناء سلسلة القيم النبيلة.',
  reflectionBalanced: 'جولة موفقة، ومع تركيز أكبر سيزداد رصيد القيم في الجولة القادمة.',
  reflectionEncourage: 'كل جولة فرصة جديدة للتعلم واختيار القيم الإيجابية.',
  disclaimerNote: 'رصيد القيم آلية تعليمية ترفيهية لتحفيز السلوك الإيجابي وليست تقييماً دينياً.',
  masterVolume: 'الصوت الأساسي',
  sfxVolume: 'المؤثرات الصوتية',
  musicVolume: 'الموسيقى الهادئة',
  muteAll: 'قفل الأصوات',
  languageLabel: 'اللغة',
  touchOverlayLabel: 'أزرار التحكم في الشاشة',
  graphicsQuality: 'جودة الصورة',
  qualityAuto: 'براها',
  qualityHigh: 'عالية',
  qualityBalanced: 'وسط',
  accessibilityTitle: 'سهولة الاستخدام والراحة',
  largeText: 'تكبير الكتابة',
  highContrast: 'توضيح الألوان',
  reduceCameraShake: 'تخفيف هزة الكاميرا',
  slowTrainingSpeed: 'تقليل السرعة للتدريب',
  replayTutorial: 'نعيد التدريب السريع',
  resetProgress: 'البداية من جديد',
  resetConfirm: 'تأكيد المسح',
  cancel: 'إلغاء',
  chooseCharacter: 'اختر الشخصية',
  outfitStyle: 'نمط الزي',
  outfitTee: 'جلابية',
  outfitJacket: 'عالله',
  outfitHoodie: 'بنطال مع فنيلة سادة',
  outfitVest: 'جلابية وسديري',
  primaryColor: 'اللون الأساسي',
  accentColor: 'لون التفاصيل',
  pantsColor: 'لون البنطال',
  shoeColor: 'لون الحذاء',
  shirtLabel: 'اللبس الفوقاني',
  pantsLabel: 'البنطلون',
  shoeLabel: 'الجزمة',
  accessoryColorLabel: 'الإضافات',
  backpack: 'حقيبة الظهر',
  backpackNone: 'بدون حقيبة',
  backpackSlim: 'حقيبة خفيفة',
  backpackSport: 'حقيبة رياضية',
  headgear: 'الإكسسوارات وغطاء الرأس',
  headgearNone: 'بدون إكسسوار',
  headgearImma: 'عمامة سودانية',
  headgearTagia: 'طاقية سودانية',
  headgearSunglasses: 'نظارات شمسية',
  headgearHeadband: 'ربطة رأس سوداء',
  headgearMedicalGlasses: 'نظارات طبية',
  headgearLowCap: 'كاب لقدام',
  headgearRoundShades: 'نظارات مدورة',
  headgearCap: 'قبعة رياضية',
  headgearHood: 'غطاء مرفوع',
  tabCharacter: 'الشخصية',
  tabOutfit: 'اللبس',
  tabAccessory: 'الإضافات',
  tabColors: 'الألوان',
  suggestedValuesFor: 'القيم المقترحة لـ',
  saveAppearance: 'حفظ الشكل',
  resetAppearance: 'إعادة تظبيط زي ما كان',
  previewFront: 'أمام',
  previewSide: 'جانب',
  previewRear: 'رجوع',
  rearViewNotice: 'معاينة ثلاثية الأبعاد مباشرة',
  selected: 'مُفعّل',
  select: 'اختيار',
  locked: 'مغلق',
  completed: 'مكتمل',
  inProgress: 'قيد التنفيذ',
  totalRuns: 'عدد الجولات',
  totalDistance: 'إجمالي المسافة',
  bestDistance: 'أبعد مسافة',
  bestValuesRun: 'أفضل رصيد قيم في جولة',
  bestStreak: 'أطول سلسلة قيم',
  positiveRatio: 'نسبة القيم الصحيحة',
  unlockedTitles: 'الألقاب المكتسبة',
  noTitlesYet: 'أكمل الإنجازات لفتح الألقاب التشجيعية',
  jump: 'قفز',
  slide: 'انزلاق',
  left: 'يسار',
  right: 'يمين',
  hoverboard: 'لوح التزحلق',
  hoverboardHint: 'نقرتان أو H',
  dailyReward: 'مكافأة الدخول اليومي',
  claimReward: 'استلام المكافأة',
  claimChallenge: 'استلام',
  claimedToday: 'تم الاستلام اليوم',
  claimed: 'تم الاستلام',
  dayLabel: 'اليوم',
  unlockWithValues: 'فتح',
  equip: 'تجهيز',
  equipped: 'مُجهّز',
  notEnoughValues: 'رصيد القيم غير كافٍ',
  cosmeticOnlyHint: 'اجمع النقاط الرباعية ورموز القيم لشراء الأزياء والمظاهر من رصيد القيم',
  shopOutfits: 'الأزياء المميزة',
  shopColors: 'الألوان والأطقم',
  shopHoverboards: 'ألواح التزلج',
  permanentMultiplier: 'المضاعف الدائم',
  activeMissionsTitle: 'المهام النشطة',
  missionMultiplierHint: 'إكمال كل مهمة يرفع المضاعف الدائم +0.2× ويضيف إلى رصيد القيم',
  secondChanceTitle: 'فرصة للإحياء',
  answerQuizRevive: 'أجب عن سؤال قيمة للإحياء',
  use25ValuesRevive: 'استخدم 25 من رصيد القيم',
  endRun: 'إنهاء الجولة',
  continueRun: 'متابعة الجري',
  viewSummary: 'عرض الملخص',
  quizExplanationLabel: 'التوضيح',
  quizCorrectRevive: 'إجابة صحيحة! يمكنك الآن متابعة الجري بحماية مؤقتة.',
  quizWrongFinish: 'إجابة غير صحيحة — تعلّمنا فائدة جميلة للجولة القادمة.',
  reviveProtectionNote: 'تمنحك العودة حماية مؤقتة لمدة ثانيتين لإكمال المسار بأمان',
  topValueChosen: 'أكتر قيمة اخترتها',
  suggestedNextValue: 'قيمة مقترحة للجولة القادمة',
  chaserWarning: 'الغفلة تقترب منك! اجمع رموز القيم للابتعاد',
  chaserWarningDanger: 'تحذير! الغفلة ملاصقة لك — اصطدام آخر وستخسر!',
  chaserLabel: 'المطارد',
  vehicleIncoming: 'مركبة قادمة!',
  laneLeft: 'يسار',
  laneCenter: 'الوسط',
  laneRight: 'يمين',
  flipStyleFront: '+أسلوب · شقلبة',
  flipStyleBack: '+أسلوب · شقلبة خلفية',
  streakMilestoneTitle: 'سلسلة قيم رائعة!',
  boardsCount: 'ألواح',
  crashBarrier: 'اصطدام بحاجز على الطريق',
  crashCrate: 'اصطدام بصندوق خشبي',
  crashVehicle: 'يا حليلك، ما قدرت تتفادى وسيلة المواصلات في وقتها المناسب!',
  crashOverhead: 'لم تنزلق أسفل العائق المرتفع',
  crashGap: 'سقوط في حفرة الطريق',
  crashStumble: 'أدركتك الغفلة بعد 3 اصطدامات جانبية',
  tutorialTitle: 'التدريب السريع',
  tutorialLane: 'اسحب يميناً أو يساراً لتغيير المسار',
  tutorialJump: 'ممتاز! الآن اسحب للأعلى للقفز',
  tutorialSlide: 'رائع! الآن اسحب للأسفل للانزلاق',
  tutorialGate: 'ممتاز! اجمع رمز القيمة المضيء لكسب رصيد القيم وتفعيل قدرتها',
  skipTutorial: 'تخطي التدريب',
  storeTitle: 'المحل',
  storeTabSkills: 'تطوير مهاراتك',
  storeTabGear: 'العدّة واللوح',
  storeTabBoards: 'تصاميم الزلاجة',
  storeBalanceHint: 'شغّل رصيد القيم عشان تطوّر مهاراتك وتجهّز العدّة واللوح',
  levelLabel: 'درجة',
  maxLevelLabel: 'أعلى شيء',
  upgradeBtn: 'تطوير',
  buyBtn: 'اشتري',
  ownedStockLabel: 'الموجود',
  secondsShort: 'ث',
  headstartBtn: 'قومة صاروخية',
  headstartActiveLabel: 'قومة صاروخية!',
  useReviveTicketBtn: 'استخدام تذكرة محاولة تانية',
  reviveTicketNote: 'من غير سؤال ولا يخصموا من رصيدك',
};

const EN: Translations = {
  brandTitle: 'أثر',
  brandSubtitle: 'ATHAR',
  philosophy: 'Every choice leaves an impact (أثر)',
  play: 'Start Running',
  challengesAndValues: 'Challenges & Values',
  appearanceAndSettings: 'Style & Settings',
  quickTraining: 'Quick Training',
  missions: 'Missions',
  dailyChallenges: 'Daily Challenges',
  achievements: 'Achievements',
  customize: 'Customize Runner',
  cosmeticsShop: 'Outfits & Colors',
  environments: 'Sudan Regions',
  stats: 'Statistics',
  settings: 'Settings',
  close: 'Close',
  back: 'Back',
  controlsHintDesktop: 'Arrows / WASD Move, Jump & Slide · Esc Pause',
  controlsHintMobile: 'Swipe Left/Right for lanes · Up to Jump · Down to Slide',
  valuesBalance: 'Values Balance',
  valuesEarnedLabel: 'Values Earned',
  thisRunBalance: "This Run's Balance",
  multiplierFirstRunHint: 'Building a Values Streak raises your multiplier for bigger rewards!',
  multiplierUpLabel: 'Multiplier Up!',
  distance: 'Distance',
  metersUnit: 'm',
  multiplier: 'Multiplier',
  bestMultiplierLabel: 'Best Multiplier',
  streak: 'Values Streak',
  streakBrokenNote: 'Values streak reset — stay focused',
  pause: 'Pause',
  resume: 'Resume Run',
  restart: 'Restart Run',
  newRun: 'New Run',
  mainMenu: 'Main Menu',
  pausedTitle: 'Run Paused',
  go: 'GO!',
  gameOverTitle: 'Run Summary',
  newRecord: 'New Personal Best',
  bestScore: 'Best Run',
  positiveGatesLabel: 'Correct Value Gates',
  positiveChoices: 'Positive Values',
  negativeChoices: 'Off-Path Gates',
  obstaclesAvoided: 'Obstacles Cleared',
  collisions: 'Collisions',
  longestStreak: 'Longest Values Streak',
  stageReached: 'Stage',
  newAchievements: 'New Achievements',
  completedMissions: 'Missions Completed',
  unlockedEnvironments: 'New Sudan Regions Unlocked',
  reflectionPositive: 'A noble trail of positive choices! Keep building your values streak.',
  reflectionBalanced: 'A solid run — steady focus will grow your Values Balance next run.',
  reflectionEncourage: 'Every run is a fresh chance to learn and choose positive values.',
  disclaimerNote: 'Values Balance is an educational game mechanic for positive habits, not religious judgment.',
  masterVolume: 'Master Volume',
  sfxVolume: 'Sound Effects',
  musicVolume: 'Calm Music',
  muteAll: 'Mute Audio',
  languageLabel: 'Language',
  touchOverlayLabel: 'On-Screen Touch Buttons',
  graphicsQuality: 'Graphics Quality',
  qualityAuto: 'Auto',
  qualityHigh: 'High',
  qualityBalanced: 'Balanced',
  accessibilityTitle: 'Accessibility & Comfort',
  largeText: 'Larger Text',
  highContrast: 'High Contrast',
  reduceCameraShake: 'Reduce Camera Shake',
  slowTrainingSpeed: 'Slower Training Pace',
  replayTutorial: 'Replay Quick Training',
  resetProgress: 'Reset Progress',
  resetConfirm: 'Confirm Reset',
  cancel: 'Cancel',
  chooseCharacter: 'Choose Runner',
  outfitStyle: 'Outfit Style',
  outfitTee: 'Jalabiya',
  outfitJacket: 'Alallah',
  outfitHoodie: 'Pants & Plain Tee',
  outfitVest: 'Jalabiya & Sadiriya',
  primaryColor: 'Primary Color',
  accentColor: 'Trim Accent',
  pantsColor: 'Trousers',
  shoeColor: 'Running Shoes',
  shirtLabel: 'Top',
  pantsLabel: 'Pants',
  shoeLabel: 'Shoes',
  accessoryColorLabel: 'Accessory',
  backpack: 'Backpack',
  backpackNone: 'None',
  backpackSlim: 'Slim Pack',
  backpackSport: 'Sport Pack',
  headgear: 'Headwear & Accessories',
  headgearNone: 'No Accessory',
  headgearImma: 'Sudanese Imma',
  headgearTagia: 'Sudanese Tagia',
  headgearSunglasses: 'Sunglasses',
  headgearHeadband: 'Black Headband',
  headgearMedicalGlasses: 'Opaque Glasses',
  headgearLowCap: 'Low Baseball Cap',
  headgearRoundShades: 'Round Black Shades',
  headgearCap: 'Sport Cap',
  headgearHood: 'Raised Hood',
  tabCharacter: 'Character',
  tabOutfit: 'Outfit',
  tabAccessory: 'Accessory',
  tabColors: 'Colors',
  suggestedValuesFor: 'Suggested values for',
  saveAppearance: 'Save Look',
  resetAppearance: 'Reset',
  previewFront: 'Front',
  previewSide: 'Side',
  previewRear: 'Rear',
  rearViewNotice: 'Live 3D Character Preview',
  selected: 'Active',
  select: 'Select',
  locked: 'Locked',
  completed: 'Completed',
  inProgress: 'Active',
  totalRuns: 'Total Runs',
  totalDistance: 'Total Distance',
  bestDistance: 'Best Distance',
  bestValuesRun: 'Best Values Run',
  bestStreak: 'Best Streak',
  positiveRatio: 'Positive Value Rate',
  unlockedTitles: 'Unlocked Titles',
  noTitlesYet: 'Complete achievements to earn encouraging titles',
  jump: 'Jump',
  slide: 'Slide',
  left: 'Left',
  right: 'Right',
  hoverboard: 'Hoverboard',
  hoverboardHint: 'Double-tap or H',
  dailyReward: 'Daily Check-In Bonus',
  claimReward: 'Claim Bonus',
  claimChallenge: 'Claim',
  claimedToday: 'Claimed Today',
  claimed: 'Claimed',
  dayLabel: 'Day',
  unlockWithValues: 'Unlock',
  equip: 'Equip',
  equipped: 'Equipped',
  notEnoughValues: 'Not Enough Values Balance',
  cosmeticOnlyHint: 'Collect 4-sided quad points & value gates to buy outfits with Values Balance',
  shopOutfits: 'Featured Outfits',
  shopColors: 'Color Themes',
  shopHoverboards: 'Hoverboard Styles',
  permanentMultiplier: 'Permanent Multiplier',
  activeMissionsTitle: 'Active Missions',
  missionMultiplierHint: 'Each completed mission raises permanent multiplier +0.2× and adds Values Balance',
  secondChanceTitle: 'Revive Opportunity',
  answerQuizRevive: 'Answer a Values Question to Revive',
  use25ValuesRevive: 'Use 25 Values Balance',
  endRun: 'End Run',
  continueRun: 'Continue Running',
  viewSummary: 'View Summary',
  quizExplanationLabel: 'Note',
  quizCorrectRevive: 'Correct! Resume running with 2 seconds of protection.',
  quizWrongFinish: 'Not quite — a helpful takeaway for your next run.',
  reviveProtectionNote: 'Reviving grants 2 seconds of visible protection and clears nearby obstacles',
  topValueChosen: 'Top Value Chosen',
  suggestedNextValue: 'Suggested Value Next Run',
  chaserWarning: 'Heedlessness is approaching! Collect values to pull away',
  chaserWarningDanger: 'Danger! Heedlessness is right behind you — one more graze!',
  chaserLabel: 'The Pursuer',
  vehicleIncoming: 'Vehicle Ahead!',
  laneLeft: 'Left',
  laneCenter: 'Center',
  laneRight: 'Right',
  flipStyleFront: '+Style · Front Flip',
  flipStyleBack: '+Style · Back Flip',
  streakMilestoneTitle: 'Noble Values Streak!',
  boardsCount: 'Boards',
  crashBarrier: 'Hit a road barrier',
  crashCrate: 'Hit a wooden crate',
  crashVehicle: 'Did not dodge the transit vehicle in time',
  crashOverhead: 'Did not slide under the overhead barrier',
  crashGap: 'Fell into the road gap',
  crashStumble: 'Overtaken by Heedlessness after 3 side impacts',
  tutorialTitle: 'Quick Training',
  tutorialLane: 'Swipe Left or Right to switch lanes',
  tutorialJump: 'Great! Now swipe Up to jump',
  tutorialSlide: 'Nice! Now swipe Down to slide',
  tutorialGate: 'Awesome! Pass through the glowing Value Gate to earn Values Balance',
  skipTutorial: 'Skip Training',
  storeTitle: 'Store',
  storeTabSkills: 'Skill Upgrades',
  storeTabGear: 'Gear & Boosters',
  storeTabBoards: 'Board Skins',
  storeBalanceHint: 'Invest Values Balance to extend skill durations, stock run boosters, and unlock hoverboard designs',
  levelLabel: 'Level',
  maxLevelLabel: 'Max Level',
  upgradeBtn: 'Upgrade',
  buyBtn: 'Buy',
  ownedStockLabel: 'Owned',
  secondsShort: 's',
  headstartBtn: 'Headstart',
  headstartActiveLabel: 'Rocket Headstart!',
  useReviveTicketBtn: 'Use Revive Ticket',
  reviveTicketNote: 'Instant in-place revive with 8s Tawakkul Shield',
};

export function getTranslations(lang: Language): Translations {
  return lang === 'ar' ? AR : EN;
}

export function getCrashCauseLabel(
  cause: CrashCauseKey | null,
  t: Translations
): string {
  switch (cause) {
    case 'barrier':
      return t.crashBarrier;
    case 'crate':
      return t.crashCrate;
    case 'vehicle':
      return t.crashVehicle;
    case 'overhead':
      return t.crashOverhead;
    case 'gap':
      return t.crashGap;
    case 'stumble':
      return t.crashStumble;
    default:
      return t.crashBarrier;
  }
}
