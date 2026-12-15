let initializeApp, getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut, updateProfile, GoogleAuthProvider, signInWithPopup, reload;
let getFirestore, doc, getDoc, setDoc, deleteDoc, collection, addDoc, serverTimestamp;
let firebaseApp = null;
let auth = null;
let db = null;
let firebaseReadyPromise = null;

const firebaseConfig = {
  apiKey: 'AIzaSyDh_ysbKrC_4EbE1WhnsWBU97jMwW2-yYs',
  authDomain: 'gymbuddy-83bed.firebaseapp.com',
  projectId: 'gymbuddy-83bed',
  storageBucket: 'gymbuddy-83bed.firebasestorage.app',
  messagingSenderId: '669457604514',
  appId: '1:669457604514:android:f6b9b5c7da52b6bb9d34b5'
};

async function ensureFirebaseReady() {
  if (auth && db) return true;
  if (firebaseReadyPromise) return firebaseReadyPromise;
  firebaseReadyPromise = (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js')
    ]);

    initializeApp = appMod.initializeApp;
    getAuth = authMod.getAuth;
    onAuthStateChanged = authMod.onAuthStateChanged;
    createUserWithEmailAndPassword = authMod.createUserWithEmailAndPassword;
    signInWithEmailAndPassword = authMod.signInWithEmailAndPassword;
    sendPasswordResetEmail = authMod.sendPasswordResetEmail;
    sendEmailVerification = authMod.sendEmailVerification;
    signOut = authMod.signOut;
    updateProfile = authMod.updateProfile;
    GoogleAuthProvider = authMod.GoogleAuthProvider;
    signInWithPopup = authMod.signInWithPopup;
    reload = authMod.reload;

    getFirestore = fsMod.getFirestore;
    doc = fsMod.doc;
    getDoc = fsMod.getDoc;
    setDoc = fsMod.setDoc;
    deleteDoc = fsMod.deleteDoc;
    collection = fsMod.collection;
    addDoc = fsMod.addDoc;
    serverTimestamp = fsMod.serverTimestamp;

    firebaseApp = initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    auth.languageCode = 'tr';
    db = getFirestore(firebaseApp);
    return true;
  })().catch(err => {
    console.error('Firebase yüklenemedi:', err);
    firebaseReadyPromise = null;
    throw err;
  });
  return firebaseReadyPromise;
}

function firebaseNotReadyMessage() {
  showToast('Bağlantı hazırlanıyor. Birkaç saniye sonra tekrar dene.', true);
}

const $app = document.getElementById('app');

const state = {
  user: null,
  userProfile: null,
  page: localStorage.getItem('gymbuddy_pwa_page') || 'home',
  authMode: 'login',
  routine: null,
  selectedDayIndex: null,
  workoutDayIndex: null,
  workoutStartedAt: null,
  elapsed: 0,
  workoutTimer: null,
  calendar: { selectedDate: new Date().toISOString().slice(0, 10), monthOffset: 0, expanded: false },
  exerciseFilter: { query: '', region: 'Tümü', subRegion: 'Tümü' },
  programEditMode: false,
  themeAccent: localStorage.getItem('gymbuddy_web_accent') || 'gold',
  ui: {
    profileCalorieExpanded: false,
    profileThemeExpanded: false,
    profileSavedExpanded: false,
    profileFeedbackExpanded: false,
    discoverProgramsExpanded: false,
    discoverRecipesExpanded: false,
    discoverCalorieExpanded: false
  },
  wizard: {
    mode: 'home',
    step: 1,
    days: 'Haftada 3 Gün',
    hypertrophy: true,
    strength: false,
    fatLoss: false,
    female: false,
    beginner: true,
    customDays: 3
  },
  calorie: {
    gender: 'male',
    age: 21,
    height: 175,
    weight: 80,
    waist: '',
    neck: '',
    hip: '',
    activity: 1,
    training: 1,
    goal: 0,
    result: null
  }
};

const PART_RULES = [
  ['Üst Göğüs', ['Incline', 'Low-to-High']],
  ['Orta Göğüs', ['Bench Press', 'Machine Chest Press', 'Dumbbell Bench Press', 'Pec Deck', 'Cable Crossover', 'Chest Fly', 'Fly Machine', 'Chest Press']],
  ['Alt Göğüs', ['Dips', 'High-to-Low']],
  ['Kanat', ['Lat Pulldown', 'Pull Up', 'Machine Pulldown', 'Cable Pullover', 'Pullover']],
  ['Orta Sırt', ['Seated Cable Row', 'Cable Row', 'T-Bar Row', 'T Bar Row', 'Chest Supported Machine Row', 'Chest Supported T Bar Row', 'Barbell Row', 'Wide Grip Row', 'Plate Loaded Wide Grip Row']],
  ['Alt Sırt', ['Back Extension', 'Romanian Deadlift', 'Deadlift']],
  ['Ön Omuz', ['Overhead Press', 'Shoulder Press']],
  ['Yan Omuz', ['Lateral Raise']],
  ['Arka Omuz', ['Face Pull', 'Reverse Pec Deck', 'Reverse Fly', 'Rear Delt']],
  ['Ön Bacak', ['Squat', 'Leg Press', 'Hack Squat', 'Leg Extension', 'Bulgarian', 'Step Up']],
  ['Arka Bacak', ['Leg Curl']],
  ['Glute', ['Hip Thrust', 'Kickback', 'Hip Abduction']],
  ['Calf', ['Calf']],
  ['Biceps', ['Curl']],
  ['Triceps', ['Triceps', 'Pushdown', 'Rope Pushdown', 'Skull Crusher', 'Overhead Extension']],
  ['Core', ['Crunch', 'Plank', 'Knee Raise', 'Ab Rollout', 'Mountain Climbers']],
  ['Kardiyo', ['Koşu', 'Treadmill', 'Eliptik', 'Bisiklet', 'Stairmaster']]
];

const PART_TO_REGION = {
  'Üst Göğüs': 'Göğüs', 'Orta Göğüs': 'Göğüs', 'Alt Göğüs': 'Göğüs',
  'Kanat': 'Sırt', 'Orta Sırt': 'Sırt', 'Alt Sırt': 'Sırt',
  'Ön Omuz': 'Omuz', 'Yan Omuz': 'Omuz', 'Arka Omuz': 'Omuz',
  'Ön Bacak': 'Bacak', 'Arka Bacak': 'Bacak', 'Glute': 'Bacak', 'Calf': 'Bacak',
  'Biceps': 'Kol', 'Triceps': 'Kol', 'Core': 'Karın', 'Kardiyo': 'Kardiyo'
};

const EXERCISE_LIBRARY = [
  {
    "id": "bench-press",
    "name": "Bench Press",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Bench+Press+tutorial",
    "description": "Göğüs, triceps ve ön omuzu birlikte çalıştıran temel serbest ağırlık güç hareketidir."
  },
  {
    "id": "dumbbell-bench-press",
    "name": "Dumbbell Bench Press",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Bench+Press+tutorial",
    "description": "Dumbbell ile yapılan bench press, daha geniş hareket açıklığı ve sağ-sol denge sağlar."
  },
  {
    "id": "incline-bench-press",
    "name": "Incline Bench Press",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Incline+Bench+Press+tutorial",
    "description": "Üst göğüs gelişimi için en temel barbell press hareketlerinden biridir."
  },
  {
    "id": "incline-dumbbell-press",
    "name": "Incline Dumbbell Press",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Incline+Dumbbell+Press+tutorial",
    "description": "Üst göğüste daha geniş hareket açıklığı ve sağ-sol denge sağlayan etkili dumbbell press hareketidir."
  },
  {
    "id": "incline-chest-press-machine",
    "name": "Incline Chest Press Machine",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Incline+Chest+Press+Machine+tutorial",
    "description": "Makine desteğiyle üst göğse güvenli ve kontrollü yük bindiren press varyasyonudur."
  },
  {
    "id": "smith-machine-incline-bench-press",
    "name": "Smith Machine Incline Bench Press",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Incline+Bench+Press+tutorial",
    "description": "Smith makinesinde üst göğüs odaklı, daha stabil bir incline press varyasyonudur."
  },
  {
    "id": "machine-chest-press",
    "name": "Machine Chest Press",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Chest+Press+tutorial",
    "description": "Denge ihtiyacını azaltarak göğüs kasına güvenli şekilde odaklanmayı sağlar."
  },
  {
    "id": "decline-chest-press-machine",
    "name": "Decline Chest Press Machine",
    "region": "Göğüs",
    "subRegion": "Alt Göğüs",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Decline+Chest+Press+Machine+tutorial",
    "description": "Alt göğüs hattına makine desteğiyle kontrollü yük bindiren press hareketidir."
  },
  {
    "id": "pec-deck-fly",
    "name": "Pec Deck Fly",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Pec+Deck+Fly+tutorial",
    "description": "Göğüs kasını izole eden, hareket hattı sabit olduğu için güvenli ve etkili bir fly hareketidir."
  },
  {
    "id": "cable-crossover",
    "name": "Cable Crossover",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Crossover+tutorial",
    "description": "Kabloyla göğüste sürekli gerilim oluşturan, açıya göre alt/orta/üst göğse kaydırılabilen izolasyon hareketidir."
  },
  {
    "id": "low-to-high-cable-fly",
    "name": "Low-to-High Cable Fly",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Low-to-High+Cable+Fly+tutorial",
    "description": "Aşağıdan yukarıya kablo çekişiyle üst göğüste sürekli gerilim oluşturur."
  },
  {
    "id": "high-to-low-cable-fly",
    "name": "High-to-Low Cable Fly",
    "region": "Göğüs",
    "subRegion": "Alt Göğüs",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=High-to-Low+Cable+Fly+tutorial",
    "description": "Yukarıdan aşağıya kablo çekişiyle alt göğüs hattını vurgulayan fly varyasyonudur."
  },
  {
    "id": "push-up",
    "name": "Push Up",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Push+Up+tutorial",
    "description": "Vücut ağırlığıyla göğüs, triceps ve core kaslarını birlikte çalıştıran temel harekettir."
  },
  {
    "id": "decline-push-up",
    "name": "Decline Push Up",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Decline+Push+Up+tutorial",
    "description": "Ayaklar yükseltilerek yapılan, üst göğüs ve omuz yükünü artıran şınav varyasyonudur."
  },
  {
    "id": "deficit-push-up",
    "name": "Deficit Push Up",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Deficit+Push+Up+tutorial",
    "description": "Eller yükseltilerek daha derin esneme sağlayan şınav varyasyonudur."
  },
  {
    "id": "knee-push-up",
    "name": "Knee Push Up",
    "region": "Göğüs",
    "subRegion": "Orta Göğüs",
    "difficulty": "Kolay",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Knee+Push+Up+tutorial",
    "description": "Yeni başlayanlar için şınav formunu öğrenmeye uygun daha kolay varyasyondur."
  },
  {
    "id": "dips",
    "name": "Dips",
    "region": "Göğüs",
    "subRegion": "Alt Göğüs",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Dips+tutorial",
    "description": "Öne eğilerek yapıldığında alt göğüs ve triceps için çok etkili vücut ağırlığı hareketidir."
  },
  {
    "id": "weighted-dips",
    "name": "Weighted Dips",
    "region": "Göğüs",
    "subRegion": "Alt Göğüs",
    "difficulty": "Çok Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Weighted+Dips+tutorial",
    "description": "Dips hareketinin ağırlık eklenmiş, ileri seviye güç ve hipertrofi varyasyonudur."
  },
  {
    "id": "barbell-row",
    "name": "Barbell Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Row+tutorial",
    "description": "Sırt kalınlığı ve arka zincir stabilitesi için temel serbest ağırlık çekiş hareketidir."
  },
  {
    "id": "wide-grip-barbell-row",
    "name": "Wide Grip Barbell Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Wide+Grip+Barbell+Row+tutorial",
    "description": "Geniş tutuşla üst sırt ve arka omuz hattını daha fazla vurgulayan row varyasyonudur."
  },
  {
    "id": "seated-cable-row",
    "name": "Seated Cable Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Seated+Cable+Row+tutorial",
    "description": "Kabloyla sırta kalınlık katan, formu öğrenmesi kolay temel row hareketidir."
  },
  {
    "id": "wide-grip-seated-cable-row",
    "name": "Wide Grip Seated Cable Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Wide+Grip+Seated+Cable+Row+tutorial",
    "description": "Geniş tutuşla üst sırt ve arka omuz vurgusunu artıran cable row varyasyonudur."
  },
  {
    "id": "single-arm-seated-cable-row",
    "name": "Single Arm Seated Cable Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Seated+Cable+Row+tutorial",
    "description": "Tek taraflı yapılarak sağ-sol sırt dengesini geliştirmeye yardımcı olur."
  },
  {
    "id": "chest-supported-wide-grip-row",
    "name": "Chest Supported Wide Grip Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Chest+Supported+Wide+Grip+Row+tutorial",
    "description": "Göğüs destekli yapı sayesinde beli koruyup üst sırtı hedefler."
  },
  {
    "id": "chest-supported-t-bar-row",
    "name": "Chest Supported T Bar Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Chest+Supported+T+Bar+Row+tutorial",
    "description": "Bel yükünü azaltarak ağır girilebilen, sırt kalınlığı için güçlü bir T-bar row varyasyonudur."
  },
  {
    "id": "t-bar-row",
    "name": "T-Bar Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=T-Bar+Row+tutorial",
    "description": "Sırt kalınlığı için klasik ve ağır yüklenmeye uygun row hareketidir."
  },
  {
    "id": "chest-supported-dumbbell-row",
    "name": "Chest Supported Dumbbell Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Chest+Supported+Dumbbell+Row+tutorial",
    "description": "Sehpaya göğüs desteğiyle yapılan, bel yükünü azaltan dumbbell row varyasyonudur."
  },
  {
    "id": "chest-supported-machine-row",
    "name": "Chest Supported Machine Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Chest+Supported+Machine+Row+tutorial",
    "description": "Makine desteğiyle üst ve orta sırtı güvenli şekilde çalıştırır."
  },
  {
    "id": "single-arm-dumbbell-row",
    "name": "Single Arm Dumbbell Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Dumbbell+Row+tutorial",
    "description": "Tek kol dumbbell çekişiyle lat ve orta sırt bağlantısını güçlendirir."
  },
  {
    "id": "single-arm-machine-row",
    "name": "Single Arm Machine Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Machine+Row+tutorial",
    "description": "Makinede tek taraflı çekiş yaparak sağ-sol dengeyi düzeltmeye yardımcı olur."
  },
  {
    "id": "dumbbell-bent-over-row",
    "name": "Dumbbell Bent Over Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Bent+Over+Row+tutorial",
    "description": "Dumbbell ile öne eğilerek yapılan, sırt kalınlığını geliştiren serbest ağırlık row hareketidir."
  },
  {
    "id": "inverted-row",
    "name": "Inverted Row",
    "region": "Sırt",
    "subRegion": "Orta Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Inverted+Row+tutorial",
    "description": "Vücut ağırlığıyla yapılan, sırt ve core stabilitesini birlikte geliştiren çekiş hareketidir."
  },
  {
    "id": "pull-up",
    "name": "Pull Up",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Pull+Up+tutorial",
    "description": "Sırt genişliği ve üst vücut kuvveti için en etkili vücut ağırlığı çekişlerinden biridir."
  },
  {
    "id": "weighted-pull-up",
    "name": "Weighted Pull Up",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Çok Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Weighted+Pull+Up+tutorial",
    "description": "Pull up hareketinin ağırlıklı, ileri seviye güç ve sırt genişliği varyasyonudur."
  },
  {
    "id": "chin-up",
    "name": "Chin Up",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Chin+Up+tutorial",
    "description": "Supine tutuşla yapılan, sırtla birlikte biceps katkısını da artıran çekiş hareketidir."
  },
  {
    "id": "weighted-chin-up",
    "name": "Weighted Chin Up",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Çok Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Weighted+Chin+Up+tutorial",
    "description": "Chin up hareketinin ağırlıklı, ileri seviye kuvvet varyasyonudur."
  },
  {
    "id": "machine-assisted-pull-up",
    "name": "Machine Assisted Pull Up",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Assisted+Pull+Up+tutorial",
    "description": "Barfiks gücü henüz yeterli olmayanlar için kontrollü destek sağlayan makine varyasyonudur."
  },
  {
    "id": "lat-pulldown-wide-grip",
    "name": "Lat Pulldown Wide Grip",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Lat+Pulldown+Wide+Grip+tutorial",
    "description": "Geniş tutuşla kanat kaslarını hedefleyen temel pulldown hareketidir."
  },
  {
    "id": "lat-pulldown-narrow-grip",
    "name": "Lat Pulldown Narrow Grip",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Lat+Pulldown+Narrow+Grip+tutorial",
    "description": "Dar tutuşla lat kaslarını daha derin hareket açıklığında çalıştırır."
  },
  {
    "id": "lat-pulldown-supinated",
    "name": "Lat Pulldown Supinated",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Lat+Pulldown+Supinated+tutorial",
    "description": "Ters tutuşla yapılan, lat ve biceps katkısını artıran pulldown varyasyonudur."
  },
  {
    "id": "lat-pulldown",
    "name": "Lat Pulldown",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Lat+Pulldown+tutorial",
    "description": "Sırtı V şeklinde genişletmek için en yaygın kullanılan temel kablo çekiş hareketidir."
  },
  {
    "id": "machine-pulldown",
    "name": "Machine Pulldown",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Pulldown+tutorial",
    "description": "Makinede daha stabil ve kontrollü lat çekişi yapmayı sağlar."
  },
  {
    "id": "cable-pullover",
    "name": "Cable Pullover",
    "region": "Sırt",
    "subRegion": "Kanat",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Pullover+tutorial",
    "description": "Dirsek bükmeden yapılan, biceps katkısını azaltıp lat kasına odaklanan etkili kanat izolasyonudur."
  },
  {
    "id": "rack-pull",
    "name": "Rack Pull",
    "region": "Sırt",
    "subRegion": "Alt Sırt",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Rack+Pull+tutorial",
    "description": "Deadliftin kısaltılmış hareket açıklığıyla yapılan, sırt ve trap yükünü artıran varyasyonudur."
  },
  {
    "id": "conventional-deadlift",
    "name": "Conventional Deadlift",
    "region": "Sırt",
    "subRegion": "Alt Sırt",
    "difficulty": "Çok Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Conventional+Deadlift+tutorial",
    "description": "Tüm arka zinciri çalıştıran güçlü fakat teknik gerektiren temel kaldırış hareketidir."
  },
  {
    "id": "machine-back-extension",
    "name": "Machine Back Extension",
    "region": "Sırt",
    "subRegion": "Alt Sırt",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Back+Extension+tutorial",
    "description": "Alt sırt ve arka zinciri kontrollü şekilde güçlendiren extension hareketidir."
  },
  {
    "id": "good-morning",
    "name": "Good Morning",
    "region": "Sırt",
    "subRegion": "Alt Sırt",
    "difficulty": "Yüksek",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Good+Morning+tutorial",
    "description": "Kalça menteşesi paternini geliştiren, teknik hassasiyet isteyen arka zincir hareketidir."
  },
  {
    "id": "barbell-overhead-press",
    "name": "Barbell Overhead Press",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Overhead+Press+tutorial",
    "description": "Omuz, triceps ve core kuvvetini birlikte geliştiren temel dikey itiş hareketidir."
  },
  {
    "id": "dumbbell-overhead-press",
    "name": "Dumbbell Overhead Press",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Overhead+Press+tutorial",
    "description": "Dumbbell ile daha doğal hareket açısı sunan dikey omuz press hareketidir."
  },
  {
    "id": "seated-dumbbell-shoulder-press",
    "name": "Seated Dumbbell Shoulder Press",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Seated+Dumbbell+Shoulder+Press+tutorial",
    "description": "Oturarak yapılan, denge yükünü azaltıp omuz kasına odaklanan dumbbell press hareketidir."
  },
  {
    "id": "machine-overhead-press",
    "name": "Machine Overhead Press",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Overhead+Press+tutorial",
    "description": "Makine desteğiyle güvenli ve kontrollü omuz press yapmayı sağlar."
  },
  {
    "id": "smith-machine-overhead-press",
    "name": "Smith Machine Overhead Press",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Overhead+Press+tutorial",
    "description": "Smith makinesinde sabit hatla yapılan kontrollü omuz press varyasyonudur."
  },
  {
    "id": "pike-push-up",
    "name": "Pike Push Up",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Pike+Push+Up+tutorial",
    "description": "Vücut ağırlığıyla omuz press paternini çalıştıran etkili hareketlerden biridir."
  },
  {
    "id": "arnold-press",
    "name": "Arnold Press",
    "region": "Omuz",
    "subRegion": "Omuz Press",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Arnold+Press+tutorial",
    "description": "Dönüşlü press hareketiyle ön ve yan omuz katkısını artırır."
  },
  {
    "id": "dumbbell-lateral-raise",
    "name": "Dumbbell Lateral Raise",
    "region": "Omuz",
    "subRegion": "Yan Omuz",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Lateral+Raise+tutorial",
    "description": "Yan omuz genişliği için en temel ve etkili izolasyon hareketlerinden biridir."
  },
  {
    "id": "cable-lateral-raise",
    "name": "Cable Lateral Raise",
    "region": "Omuz",
    "subRegion": "Yan Omuz",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Lateral+Raise+tutorial",
    "description": "Kablo sayesinde yan omuzda hareket boyunca sürekli gerilim sağlar."
  },
  {
    "id": "machine-lateral-raise",
    "name": "Machine Lateral Raise",
    "region": "Omuz",
    "subRegion": "Yan Omuz",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Lateral+Raise+tutorial",
    "description": "Makine desteğiyle yan omzu izole etmeyi kolaylaştırır."
  },
  {
    "id": "chest-supported-dumbbell-lateral-raise",
    "name": "Chest Supported Dumbbell Lateral Raise",
    "region": "Omuz",
    "subRegion": "Yan Omuz",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Chest+Supported+Dumbbell+Lateral+Raise+tutorial",
    "description": "Göğüs destekli yapısıyla momentum kullanımını azaltıp yan omzu hedefler."
  },
  {
    "id": "reverse-pec-deck-fly",
    "name": "Reverse Pec Deck Fly",
    "region": "Omuz",
    "subRegion": "Arka Omuz",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Reverse+Pec+Deck+Fly+tutorial",
    "description": "Arka omuzları makinede güvenli ve izole çalıştıran temel hareketlerden biridir."
  },
  {
    "id": "dumbbell-reverse-fly",
    "name": "Dumbbell Reverse Fly",
    "region": "Omuz",
    "subRegion": "Arka Omuz",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Reverse+Fly+tutorial",
    "description": "Dumbbell ile arka omuz ve üst sırt hattını çalıştıran izolasyon hareketidir."
  },
  {
    "id": "cable-reverse-fly",
    "name": "Cable Reverse Fly",
    "region": "Omuz",
    "subRegion": "Arka Omuz",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Reverse+Fly+tutorial",
    "description": "Kabloyla arka omuzda sürekli gerilim sağlayan fly varyasyonudur."
  },
  {
    "id": "cable-face-pull",
    "name": "Cable Face Pull",
    "region": "Omuz",
    "subRegion": "Arka Omuz",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Face+Pull+tutorial",
    "description": "Arka omuz, rotator cuff ve üst sırt sağlığı için çok değerli bir kablo çekiş hareketidir."
  },
  {
    "id": "seated-cable-face-pull",
    "name": "Seated Cable Face Pull",
    "region": "Omuz",
    "subRegion": "Arka Omuz",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Seated+Cable+Face+Pull+tutorial",
    "description": "Oturarak yapılan face pull varyasyonu, üst sırt ve arka omuz kontrolünü artırır."
  },
  {
    "id": "dumbbell-front-raise",
    "name": "Dumbbell Front Raise",
    "region": "Omuz",
    "subRegion": "Ön Omuz",
    "difficulty": "Kolay",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Front+Raise+tutorial",
    "description": "Ön omuzu izole eder; press hareketleri fazla olan programlarda dikkatli kullanılmalıdır."
  },
  {
    "id": "dumbbell-upright-row",
    "name": "Dumbbell Upright Row",
    "region": "Omuz",
    "subRegion": "Yan Omuz",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Upright+Row+tutorial",
    "description": "Yan omuz ve trap katkısı olan, omuz konforuna dikkat edilmesi gereken çekiş hareketidir."
  },
  {
    "id": "cable-upright-row",
    "name": "Cable Upright Row",
    "region": "Omuz",
    "subRegion": "Yan Omuz",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Upright+Row+tutorial",
    "description": "Kabloyla yapılan upright row varyasyonu; kontrollü açı ve hafif yükle uygulanmalıdır."
  },
  {
    "id": "ez-bar-curl",
    "name": "EZ Bar Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=EZ+Bar+Curl+tutorial",
    "description": "EZ bar ile bileği daha konforlu tutarak biceps kasını etkili çalıştırır."
  },
  {
    "id": "barbell-curl",
    "name": "Barbell Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Curl+tutorial",
    "description": "Biceps kuvveti ve kütlesi için klasik serbest ağırlık curl hareketidir."
  },
  {
    "id": "dumbbell-biceps-curl",
    "name": "Dumbbell Biceps Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Biceps+Curl+tutorial",
    "description": "Dumbbell ile sağ-sol kol dengesini geliştiren temel curl hareketidir."
  },
  {
    "id": "alternating-dumbbell-curl",
    "name": "Alternating Dumbbell Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Alternating+Dumbbell+Curl+tutorial",
    "description": "Kolları sırayla çalıştırarak form kontrolünü kolaylaştırır."
  },
  {
    "id": "dumbbell-hammer-curl",
    "name": "Dumbbell Hammer Curl",
    "region": "Biceps",
    "subRegion": "Hammer / Brachialis",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Hammer+Curl+tutorial",
    "description": "Brachialis ve brachioradialis hattını güçlendirerek kol kalınlığına katkı sağlar."
  },
  {
    "id": "dumbbell-incline-curl",
    "name": "Dumbbell Incline Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Incline+Curl+tutorial",
    "description": "Omuz gerideyken yapılan, biceps uzun başını iyi esneten etkili curl varyasyonudur."
  },
  {
    "id": "cable-face-away-curl",
    "name": "Cable Face Away Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Face+Away+Curl+tutorial",
    "description": "Kabloyla yapılan, biceps uzun başında yüksek gerilim oluşturan curl varyasyonudur."
  },
  {
    "id": "cable-rope-curl",
    "name": "Cable Rope Curl",
    "region": "Biceps",
    "subRegion": "Hammer / Brachialis",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Rope+Curl+tutorial",
    "description": "İp ile yapılan cable curl, bilek konforu ve sürekli gerilim sağlar."
  },
  {
    "id": "reverse-curl",
    "name": "Reverse Curl",
    "region": "Biceps",
    "subRegion": "Ön Kol",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Reverse+Curl+tutorial",
    "description": "Ön kol ve brachialis hattını hedefleyen ters tutuş curl hareketidir."
  },
  {
    "id": "zottman-curl",
    "name": "Zottman Curl",
    "region": "Biceps",
    "subRegion": "Ön Kol",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Zottman+Curl+tutorial",
    "description": "Curl ve ters eksantrik fazı birleştirerek biceps ve ön kolu birlikte çalıştırır."
  },
  {
    "id": "preacher-curl",
    "name": "Preacher Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Preacher+Curl+tutorial",
    "description": "Kolun sabitlenmesi sayesinde biceps izolasyonunu artırır."
  },
  {
    "id": "preacher-curl-machine",
    "name": "Preacher Curl Machine",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Preacher+Curl+Machine+tutorial",
    "description": "Makinede sabit hatla biceps izolasyonunu güvenli hale getirir."
  },
  {
    "id": "single-arm-dumbbell-preacher-curl",
    "name": "Single Arm Dumbbell Preacher Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Dumbbell+Preacher+Curl+tutorial",
    "description": "Tek taraflı preacher curl, sağ-sol biceps dengesini geliştirmeye yardımcı olur."
  },
  {
    "id": "machine-biceps-curl",
    "name": "Machine Biceps Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Biceps+Curl+tutorial",
    "description": "Makine desteğiyle biceps kasını güvenli ve kontrollü izole eder."
  },
  {
    "id": "spider-curl",
    "name": "Spider Curl",
    "region": "Biceps",
    "subRegion": "Biceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Spider+Curl+tutorial",
    "description": "Göğüs destekli pozisyonda momentum kullanımını azaltan biceps izolasyonudur."
  },
  {
    "id": "wrist-curl",
    "name": "Wrist Curl",
    "region": "Biceps",
    "subRegion": "Ön Kol",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Wrist+Curl+tutorial",
    "description": "Ön kol fleksörlerini hedefleyen basit ve etkili izolasyon hareketidir."
  },
  {
    "id": "triceps-pushdown",
    "name": "Triceps Pushdown",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Triceps+Pushdown+tutorial",
    "description": "Triceps için en temel ve güvenli kablo izolasyon hareketlerinden biridir."
  },
  {
    "id": "rope-pushdown",
    "name": "Rope Pushdown",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Rope+Pushdown+tutorial",
    "description": "İp ile yapılan pushdown, hareket sonunda dışa açma sayesinde triceps sıkışmasını artırır."
  },
  {
    "id": "single-arm-supinated-pushdown",
    "name": "Single Arm Supinated Pushdown",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Supinated+Pushdown+tutorial",
    "description": "Ters tutuş tek kol pushdown, triceps kontrolünü ve sağ-sol dengeyi geliştirir."
  },
  {
    "id": "cable-overhead-extension",
    "name": "Cable Overhead Extension",
    "region": "Triceps",
    "subRegion": "Uzun Baş Triceps",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Overhead+Extension+tutorial",
    "description": "Baş üstü pozisyon triceps uzun başını iyi esneterek etkili çalıştırır."
  },
  {
    "id": "single-arm-cable-overhead-extension",
    "name": "Single Arm Cable Overhead Extension",
    "region": "Triceps",
    "subRegion": "Uzun Baş Triceps",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Cable+Overhead+Extension+tutorial",
    "description": "Tek taraflı baş üstü kablo extension ile triceps dengesini geliştirir."
  },
  {
    "id": "dumbbell-overhead-extension",
    "name": "Dumbbell Overhead Extension",
    "region": "Triceps",
    "subRegion": "Uzun Baş Triceps",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Overhead+Extension+tutorial",
    "description": "Dumbbell ile triceps uzun başını esneterek çalıştıran klasik extension hareketidir."
  },
  {
    "id": "single-arm-dumbbell-overhead-extension",
    "name": "Single Arm Dumbbell Overhead Extension",
    "region": "Triceps",
    "subRegion": "Uzun Baş Triceps",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Dumbbell+Overhead+Extension+tutorial",
    "description": "Tek kol dumbbell extension, sağ-sol triceps farklarını azaltmaya yardımcı olur."
  },
  {
    "id": "dumbbell-skull-crusher",
    "name": "Dumbbell Skull Crusher",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Skull+Crusher+tutorial",
    "description": "Dumbbell ile yapılan skull crusher, triceps izolasyonu için etkili fakat kontrollü yapılmalıdır."
  },
  {
    "id": "ez-bar-skull-crusher",
    "name": "EZ Bar Skull Crusher",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=EZ+Bar+Skull+Crusher+tutorial",
    "description": "EZ bar ile yapılan skull crusher, triceps kütlesi için klasik izolasyon hareketidir."
  },
  {
    "id": "bench-dips",
    "name": "Bench Dips",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Bench+Dips+tutorial",
    "description": "Sehpa desteğiyle yapılan triceps odaklı vücut ağırlığı itiş hareketidir."
  },
  {
    "id": "close-grip-bench-press",
    "name": "Close Grip Bench Press",
    "region": "Triceps",
    "subRegion": "Triceps Genel",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Close+Grip+Bench+Press+tutorial",
    "description": "Dar tutuş bench press, triceps kuvveti için ağır yüklenmeye uygun bileşik harekettir."
  },
  {
    "id": "squat",
    "name": "Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Squat+tutorial",
    "description": "Ön bacak, kalça ve core kuvvetini birlikte geliştiren temel alt vücut hareketidir."
  },
  {
    "id": "barbell-squat",
    "name": "Barbell Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Squat+tutorial",
    "description": "Barbell ile yapılan klasik squat, alt vücut kuvvetinin ana hareketlerinden biridir."
  },
  {
    "id": "low-bar-squat",
    "name": "Low Bar Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Low+Bar+Squat+tutorial",
    "description": "Barın daha aşağı konumlandığı, kalça ve arka zincir katkısını artıran squat varyasyonudur."
  },
  {
    "id": "pause-low-bar-squat",
    "name": "Pause Low Bar Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Pause+Low+Bar+Squat+tutorial",
    "description": "Alt pozisyonda bekleyerek güç çıkışını ve kontrolü geliştiren low bar squat varyasyonudur."
  },
  {
    "id": "pause-back-squat",
    "name": "Pause Back Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Pause+Back+Squat+tutorial",
    "description": "Dipte duraksama ile form, kontrol ve patlayıcı çıkışı geliştiren squat varyasyonudur."
  },
  {
    "id": "pause-above-parallel-squat",
    "name": "Pause Above Parallel Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Pause+Above+Parallel+Squat+tutorial",
    "description": "Paralel üstünde duraksama ile zayıf noktayı güçlendirmeye yönelik özel squat varyasyonudur."
  },
  {
    "id": "barbell-front-squat",
    "name": "Barbell Front Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Front+Squat+tutorial",
    "description": "Daha dik gövdeyle quad vurgusunu artıran güçlü bir squat varyasyonudur."
  },
  {
    "id": "smith-machine-squat",
    "name": "Smith Machine Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Squat+tutorial",
    "description": "Smith makinesinde kontrollü hatla yapılan squat varyasyonudur."
  },
  {
    "id": "hack-squat",
    "name": "Hack Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Hack+Squat+tutorial",
    "description": "Quad odaklı, stabil ve ağır yüklenmeye uygun makine bacak hareketidir."
  },
  {
    "id": "goblet-squat",
    "name": "Goblet Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Goblet+Squat+tutorial",
    "description": "Dumbbell/kettlebell ile yapılan, squat formunu öğrenmek için de uygun temel harekettir."
  },
  {
    "id": "heels-elevated-goblet-squat",
    "name": "Heels Elevated Goblet Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Heels+Elevated+Goblet+Squat+tutorial",
    "description": "Topuk yükseltilerek quad vurgusunu artıran goblet squat varyasyonudur."
  },
  {
    "id": "air-squat",
    "name": "Air Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Kolay",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Air+Squat+tutorial",
    "description": "Vücut ağırlığıyla squat formunu öğrenmek ve ısınmak için kullanılır."
  },
  {
    "id": "jump-squat",
    "name": "Jump Squat",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Jump+Squat+tutorial",
    "description": "Patlayıcı güç ve kondisyon odaklı vücut ağırlığı squat varyasyonudur."
  },
  {
    "id": "leg-press",
    "name": "Leg Press",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Leg+Press+tutorial",
    "description": "Bacak kaslarına stabil ve kontrollü şekilde yüksek yük bindirmeyi sağlar."
  },
  {
    "id": "leg-extension",
    "name": "Leg Extension",
    "region": "Bacak",
    "subRegion": "Ön Bacak (Quad)",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Leg+Extension+tutorial",
    "description": "Quadriceps kasını izole eden en temel ve güvenli makine hareketlerinden biridir."
  },
  {
    "id": "bulgarian-split-squat",
    "name": "Bulgarian Split Squat",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Bulgarian+Split+Squat+tutorial",
    "description": "Tek taraflı bacak kuvveti, denge ve kalça/quad gelişimi için çok etkili harekettir."
  },
  {
    "id": "front-foot-elevated-split-squat",
    "name": "Front Foot Elevated Split Squat",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Front+Foot+Elevated+Split+Squat+tutorial",
    "description": "Ön ayağı yükselterek hareket açıklığını artıran split squat varyasyonudur."
  },
  {
    "id": "dumbbell-split-squat",
    "name": "Dumbbell Split Squat",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Split+Squat+tutorial",
    "description": "Dumbbell ile yapılan tek taraflı bacak kuvveti hareketidir."
  },
  {
    "id": "bodyweight-split-squat",
    "name": "Bodyweight Split Squat",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Kolay",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Bodyweight+Split+Squat+tutorial",
    "description": "Tek taraflı squat paternini öğrenmek için uygun vücut ağırlığı varyasyonudur."
  },
  {
    "id": "dumbbell-assisted-split-squat",
    "name": "Dumbbell Assisted Split Squat",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Kolay",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Assisted+Split+Squat+tutorial",
    "description": "Denge desteğiyle yapılan, yeni başlayanlara uygun split squat varyasyonudur."
  },
  {
    "id": "lateral-split-squat",
    "name": "Lateral Split Squat",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Lateral+Split+Squat+tutorial",
    "description": "Yana açılan hareket hattıyla iç bacak, quad ve kalça kontrolünü geliştirir."
  },
  {
    "id": "dumbbell-front-lunge",
    "name": "Dumbbell Front Lunge",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Front+Lunge+tutorial",
    "description": "Öne adımlama ile quad ve kalça kuvvetini geliştiren lunge varyasyonudur."
  },
  {
    "id": "back-stepping-lunge",
    "name": "Back Stepping Lunge",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Back+Stepping+Lunge+tutorial",
    "description": "Geri adımlama sayesinde diz yükünü daha kontrollü tutan lunge varyasyonudur."
  },
  {
    "id": "dumbbell-back-stepping-lunge",
    "name": "Dumbbell Back Stepping Lunge",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Back+Stepping+Lunge+tutorial",
    "description": "Dumbbell ile yapılan geri adım lunge, tek taraflı kuvveti artırır."
  },
  {
    "id": "dumbbell-step-up",
    "name": "Dumbbell Step Up",
    "region": "Bacak",
    "subRegion": "Tek Taraflı Bacak",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Step+Up+tutorial",
    "description": "Yüksek kutuya adım atarak quad ve kalçayı birlikte çalıştırır."
  },
  {
    "id": "barbell-stiff-leg-deadlift",
    "name": "Barbell Stiff Leg Deadlift",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Stiff+Leg+Deadlift+tutorial",
    "description": "Arka bacak ve kalça esnemesini artıran teknik kontrollü deadlift varyasyonudur."
  },
  {
    "id": "dumbbell-romanian-deadlift",
    "name": "Dumbbell Romanian Deadlift",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Romanian+Deadlift+tutorial",
    "description": "Dumbbell ile arka bacak ve kalça odaklı hip hinge hareketidir."
  },
  {
    "id": "barbell-romanian-deadlift",
    "name": "Barbell Romanian Deadlift",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Romanian+Deadlift+tutorial",
    "description": "Arka bacak ve kalçayı güçlü şekilde çalıştıran temel hip hinge hareketidir."
  },
  {
    "id": "trap-bar-deadlift",
    "name": "Trap Bar Deadlift",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Trap+Bar+Deadlift+tutorial",
    "description": "Trap bar ile daha dik gövde pozisyonunda yapılan kuvvetli deadlift varyasyonudur."
  },
  {
    "id": "barbell-sumo-deadlift",
    "name": "Barbell Sumo Deadlift",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Sumo+Deadlift+tutorial",
    "description": "Geniş duruşla kalça, iç bacak ve arka zincir katkısını artıran deadlift varyasyonudur."
  },
  {
    "id": "seated-leg-curl",
    "name": "Seated Leg Curl",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Seated+Leg+Curl+tutorial",
    "description": "Oturarak yapılan leg curl, hamstringleri makinede güvenli şekilde izole eder."
  },
  {
    "id": "lying-leg-curl",
    "name": "Lying Leg Curl",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Lying+Leg+Curl+tutorial",
    "description": "Yatarak yapılan leg curl, arka bacak izolasyonu için klasik makine hareketidir."
  },
  {
    "id": "dumbbell-lying-leg-curl",
    "name": "Dumbbell Lying Leg Curl",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Lying+Leg+Curl+tutorial",
    "description": "Dumbbell ile yapılan yatarak leg curl, ekipman azlığında iyi bir hamstring alternatifidir."
  },
  {
    "id": "ghd-back-extension",
    "name": "GHD Back Extension",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=GHD+Back+Extension+tutorial",
    "description": "GHD üzerinde arka zincir ve bel/hamstring kontrolünü geliştiren extension hareketidir."
  },
  {
    "id": "ghd-dumbbell-back-extension",
    "name": "GHD Dumbbell Back Extension",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=GHD+Dumbbell+Back+Extension+tutorial",
    "description": "Dumbbell eklenmiş GHD extension, arka zincir yükünü artırır."
  },
  {
    "id": "ghd-barbell-back-extension",
    "name": "GHD Barbell Back Extension",
    "region": "Bacak",
    "subRegion": "Arka Bacak (Hamstring)",
    "difficulty": "Çok Yüksek",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=GHD+Barbell+Back+Extension+tutorial",
    "description": "Barbell yüklemeli GHD extension ileri seviye ve teknik dikkat isteyen varyasyondur."
  },
  {
    "id": "45-back-focused-extension",
    "name": "45 Back Focused Extension",
    "region": "Sırt",
    "subRegion": "Alt Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=45+Back+Focused+Extension+tutorial",
    "description": "45 derece sehpada bel ve erector spinae odaklı extension varyasyonudur."
  },
  {
    "id": "45-dumbbell-back-focused-extension",
    "name": "45 Dumbbell Back Focused Extension",
    "region": "Sırt",
    "subRegion": "Alt Sırt",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=45+Dumbbell+Back+Focused+Extension+tutorial",
    "description": "Dumbbell eklenmiş 45 derece back extension, alt sırt yükünü artırır."
  },
  {
    "id": "45-dumbbell-glute-focused-extension",
    "name": "45 Dumbbell Glute Focused Extension",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=45+Dumbbell+Glute+Focused+Extension+tutorial",
    "description": "45 derece sehpada kalça odaklı yapılan, glute aktivasyonu yüksek extension varyasyonudur."
  },
  {
    "id": "glute-focused-ghd-dumbbell-back-extension",
    "name": "Glute Focused GHD Dumbbell Back Extension",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Glute+Focused+GHD+Dumbbell+Back+Extension+tutorial",
    "description": "GHD üzerinde kalça odaklı yapılan dumbbell extension varyasyonudur."
  },
  {
    "id": "hip-thruster",
    "name": "Hip Thruster",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Hip+Thruster+tutorial",
    "description": "Kalça kuvveti ve hacmi için en etkili itiş paternlerinden biridir."
  },
  {
    "id": "barbell-hip-thrust",
    "name": "Barbell Hip Thrust",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Hip+Thrust+tutorial",
    "description": "Barbell ile yapılan hip thrust, kalça gelişimi için ana hareketlerden biridir."
  },
  {
    "id": "smith-machine-hip-thrust",
    "name": "Smith Machine Hip Thrust",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Hip+Thrust+tutorial",
    "description": "Smith makinesinde daha stabil ve kontrollü hip thrust yapmayı sağlar."
  },
  {
    "id": "glute-bridge",
    "name": "Glute Bridge",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Glute+Bridge+tutorial",
    "description": "Yerde yapılan, kalça aktivasyonu ve hip thrust hazırlığı için etkili harekettir."
  },
  {
    "id": "barbell-glute-bridge",
    "name": "Barbell Glute Bridge",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Glute+Bridge+tutorial",
    "description": "Barbell eklenerek yüklenebilen kalça köprüsü varyasyonudur."
  },
  {
    "id": "dumbbell-glute-bridge",
    "name": "Dumbbell Glute Bridge",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Glute+Bridge+tutorial",
    "description": "Dumbbell ile ev/az ekipman koşullarında uygulanabilen glute bridge varyasyonudur."
  },
  {
    "id": "single-leg-glute-bridge",
    "name": "Single Leg Glute Bridge",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Leg+Glute+Bridge+tutorial",
    "description": "Tek bacakla yapılan glute bridge, sağ-sol kalça dengesini geliştirir."
  },
  {
    "id": "glute-kickback",
    "name": "Glute Kickback",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Glute+Kickback+tutorial",
    "description": "Kalçayı geriye doğru iterek glute maximus kasını izole eder."
  },
  {
    "id": "machine-glute-kickback",
    "name": "Machine Glute Kickback",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Glute+Kickback+tutorial",
    "description": "Makinede kalçayı kontrollü ve güvenli şekilde izole eden kickback varyasyonudur."
  },
  {
    "id": "cable-kickback",
    "name": "Cable Kickback",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Kickback+tutorial",
    "description": "Kablo istasyonunda kalçaya sürekli gerilim veren etkili izolasyon hareketidir."
  },
  {
    "id": "machine-seated-hip-abduction",
    "name": "Machine Seated Hip Abduction",
    "region": "Kalça / Glute",
    "subRegion": "Yan Kalça / Abduction",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Seated+Hip+Abduction+tutorial",
    "description": "Dış kalça/yan kalçayı güvenli şekilde izole eden temel makine hareketidir."
  },
  {
    "id": "machine-seated-hip-adduction",
    "name": "Machine Seated Hip Adduction",
    "region": "Kalça / Glute",
    "subRegion": "İç Bacak / Adduction",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Seated+Hip+Adduction+tutorial",
    "description": "İç bacak kaslarını makinede kontrollü şekilde çalıştırır."
  },
  {
    "id": "standing-machine-hip-adduction",
    "name": "Standing Machine Hip Adduction",
    "region": "Kalça / Glute",
    "subRegion": "İç Bacak / Adduction",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Standing+Machine+Hip+Adduction+tutorial",
    "description": "Ayakta yapılan makine hip adduction, iç bacak kontrolünü geliştirir."
  },
  {
    "id": "45-dumbbell-single-leg-glute-focused-extension",
    "name": "45 Dumbbell Single Leg Glute Focused Extension",
    "region": "Kalça / Glute",
    "subRegion": "Glute Max / Ana Kalça",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=45+Dumbbell+Single+Leg+Glute+Focused+Extension+tutorial",
    "description": "Tek bacak kalça odaklı extension, sağ-sol kalça dengesini geliştirmeye yardımcı olur."
  },
  {
    "id": "cable-hip-abduction",
    "name": "Cable Hip Abduction",
    "region": "Kalça / Glute",
    "subRegion": "Yan Kalça / Abduction",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Hip+Abduction+tutorial",
    "description": "Kabloyla bacağı yana açarak yan kalçayı sürekli gerilim altında çalıştırır."
  },
  {
    "id": "lateral-band-walk",
    "name": "Lateral Band Walk",
    "region": "Kalça / Glute",
    "subRegion": "Yan Kalça / Abduction",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Lateral+Band+Walk+tutorial",
    "description": "Bantla yana yürüyüş, glute medius aktivasyonu için iyi bir ısınma/destek hareketidir."
  },
  {
    "id": "smith-machine-calf-raise",
    "name": "Smith Machine Calf Raise",
    "region": "Bacak",
    "subRegion": "Calf",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Calf+Raise+tutorial",
    "description": "Smith makinesinde baldır kaslarını kontrollü şekilde çalıştırır."
  },
  {
    "id": "single-leg-calf-raise",
    "name": "Single Leg Calf Raise",
    "region": "Bacak",
    "subRegion": "Calf",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Leg+Calf+Raise+tutorial",
    "description": "Tek bacakla yapılan calf raise, sağ-sol baldır dengesini geliştirir."
  },
  {
    "id": "single-arm-dumbbell-calf-raise",
    "name": "Single Arm Dumbbell Calf Raise",
    "region": "Bacak",
    "subRegion": "Calf",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Single+Arm+Dumbbell+Calf+Raise+tutorial",
    "description": "Dumbbell ile tek taraflı baldır çalışması yapmayı sağlar."
  },
  {
    "id": "leg-press-machine-calf-raise",
    "name": "Leg Press Machine Calf Raise",
    "region": "Bacak",
    "subRegion": "Calf",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Leg+Press+Machine+Calf+Raise+tutorial",
    "description": "Leg press makinesinde baldır kaslarını güvenli şekilde yüklemeye uygundur."
  },
  {
    "id": "seated-calf-raise",
    "name": "Seated Calf Raise",
    "region": "Bacak",
    "subRegion": "Calf",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Seated+Calf+Raise+tutorial",
    "description": "Oturarak yapılan calf raise, özellikle soleus kasını hedefler."
  },
  {
    "id": "standing-calf-raise",
    "name": "Standing Calf Raise",
    "region": "Bacak",
    "subRegion": "Calf",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Standing+Calf+Raise+tutorial",
    "description": "Ayakta yapılan klasik baldır hareketidir."
  },
  {
    "id": "hanging-knee-raise",
    "name": "Hanging Knee Raise",
    "region": "Karın / Core",
    "subRegion": "Alt Karın",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Hanging+Knee+Raise+tutorial",
    "description": "Bara asılarak dizleri kaldırma, alt karın ve core kontrolünü güçlü çalıştırır."
  },
  {
    "id": "lying-leg-raise",
    "name": "Lying Leg Raise",
    "region": "Karın / Core",
    "subRegion": "Alt Karın",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Lying+Leg+Raise+tutorial",
    "description": "Yerde bacak kaldırma hareketiyle alt karın hattını çalıştırır."
  },
  {
    "id": "reverse-crunch",
    "name": "Reverse Crunch",
    "region": "Karın / Core",
    "subRegion": "Alt Karın",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Reverse+Crunch+tutorial",
    "description": "Kalçayı yerden kaldırarak alt karın kaslarını hedefleyen güvenli core hareketidir."
  },
  {
    "id": "flutter-kicks",
    "name": "Flutter Kicks",
    "region": "Karın / Core",
    "subRegion": "Alt Karın",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Flutter+Kicks+tutorial",
    "description": "Alt karın dayanıklılığı ve hip flexor kontrolünü artıran dinamik harekettir."
  },
  {
    "id": "dual-leg-liftover",
    "name": "Dual Leg Liftover",
    "region": "Karın / Core",
    "subRegion": "Hip Flexor / Alt Karın",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dual+Leg+Liftover+tutorial",
    "description": "Bacakları kontrollü kaldırıp indirerek alt karın ve hip flexorları çalıştırır."
  },
  {
    "id": "crunch",
    "name": "Crunch",
    "region": "Karın / Core",
    "subRegion": "Üst Karın",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Crunch+tutorial",
    "description": "Üst karın kaslarını hedefleyen temel vücut ağırlığı hareketidir."
  },
  {
    "id": "rope-crunch",
    "name": "Rope Crunch",
    "region": "Karın / Core",
    "subRegion": "Üst Karın",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Rope+Crunch+tutorial",
    "description": "Kablo/rope ile karın kaslarına ağırlık ekleyerek hipertrofi odaklı çalışmayı sağlar."
  },
  {
    "id": "cable-crunch",
    "name": "Cable Crunch",
    "region": "Karın / Core",
    "subRegion": "Üst Karın",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Crunch+tutorial",
    "description": "Kablo istasyonunda ağırlıklı karın çalışması için temel hareketlerden biridir."
  },
  {
    "id": "sit-up",
    "name": "Sit Up",
    "region": "Karın / Core",
    "subRegion": "Üst Karın",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Sit+Up+tutorial",
    "description": "Daha geniş hareket açıklığıyla yapılan klasik mekik varyasyonudur."
  },
  {
    "id": "dragon-fly-situps",
    "name": "Dragon Fly Situps",
    "region": "Karın / Core",
    "subRegion": "Core Stabilizasyon",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dragon+Fly+Situps+tutorial",
    "description": "Core kontrolü ve karın kuvveti için ileri seviye dinamik hareketlerden biridir."
  },
  {
    "id": "ab-rollout",
    "name": "Ab Rollout",
    "region": "Karın / Core",
    "subRegion": "Core Stabilizasyon",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Ab+Rollout+tutorial",
    "description": "Karın ve core stabilizasyonu için en etkili hareketlerden biridir."
  },
  {
    "id": "plank",
    "name": "Plank",
    "region": "Karın / Core",
    "subRegion": "Core Stabilizasyon",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Plank+tutorial",
    "description": "Tüm core bölgesini statik olarak güçlendiren temel stabilizasyon hareketidir."
  },
  {
    "id": "hollow-hold",
    "name": "Hollow Hold",
    "region": "Karın / Core",
    "subRegion": "Core Stabilizasyon",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Hollow+Hold+tutorial",
    "description": "Jimnastik temelli core stabilizasyonunu geliştiren etkili izometrik harekettir."
  },
  {
    "id": "l-sit",
    "name": "L-Sit",
    "region": "Karın / Core",
    "subRegion": "Core Stabilizasyon",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=L-Sit+tutorial",
    "description": "Karın, hip flexor ve üst vücut stabilitesini birlikte zorlayan ileri seviye harekettir."
  },
  {
    "id": "alternating-v-ups",
    "name": "Alternating V-Ups",
    "region": "Karın / Core",
    "subRegion": "Üst Karın",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Alternating+V-Ups+tutorial",
    "description": "Dinamik karın sıkışmasıyla üst ve alt karını birlikte çalıştırır."
  },
  {
    "id": "mountain-climbers",
    "name": "Mountain Climbers",
    "region": "Karın / Core",
    "subRegion": "Core Stabilizasyon",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Mountain+Climbers+tutorial",
    "description": "Core ve kondisyonu birlikte çalıştıran dinamik vücut ağırlığı hareketidir."
  },
  {
    "id": "side-plank",
    "name": "Side Plank",
    "region": "Karın / Core",
    "subRegion": "Yan Karın (Oblik)",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Side+Plank+tutorial",
    "description": "Yan karın ve core stabilitesini güçlendiren temel izometrik harekettir."
  },
  {
    "id": "side-plank-rotation",
    "name": "Side Plank Rotation",
    "region": "Karın / Core",
    "subRegion": "Yan Karın (Oblik)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Side+Plank+Rotation+tutorial",
    "description": "Side plank pozisyonunda rotasyon ekleyerek oblikleri daha dinamik çalıştırır."
  },
  {
    "id": "feet-elevated-side-plank",
    "name": "Feet Elevated Side Plank",
    "region": "Karın / Core",
    "subRegion": "Yan Karın (Oblik)",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Feet+Elevated+Side+Plank+tutorial",
    "description": "Ayak yükseltilerek yapılan, yan core stabilitesini zorlaştıran varyasyondur."
  },
  {
    "id": "cable-side-bend",
    "name": "Cable Side Bend",
    "region": "Karın / Core",
    "subRegion": "Yan Karın (Oblik)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Cable+Side+Bend+tutorial",
    "description": "Kabloyla yan karın kaslarına kontrollü direnç verir."
  },
  {
    "id": "standing-wood-chopper",
    "name": "Standing Wood Chopper",
    "region": "Karın / Core",
    "subRegion": "Yan Karın (Oblik)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Standing+Wood+Chopper+tutorial",
    "description": "Rotasyonel core kuvvetini geliştiren fonksiyonel kablo hareketidir."
  },
  {
    "id": "russian-twist",
    "name": "Russian Twist",
    "region": "Karın / Core",
    "subRegion": "Yan Karın (Oblik)",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Russian+Twist+tutorial",
    "description": "Rotasyonel karın çalışması için yaygın kullanılan dinamik harekettir."
  },
  {
    "id": "smith-machine-shrug",
    "name": "Smith Machine Shrug",
    "region": "Trap",
    "subRegion": "Trap",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Shrug+tutorial",
    "description": "Smith makinesinde kontrollü trap çalışması sağlar."
  },
  {
    "id": "trap-bar-shrug",
    "name": "Trap Bar Shrug",
    "region": "Trap",
    "subRegion": "Trap",
    "difficulty": "Orta",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Trap+Bar+Shrug+tutorial",
    "description": "Trap bar ile doğal tutuşta ağır shrug yapmaya uygun güçlü bir trap hareketidir."
  },
  {
    "id": "dumbbell-shrug",
    "name": "Dumbbell Shrug",
    "region": "Trap",
    "subRegion": "Trap",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Dumbbell+Shrug+tutorial",
    "description": "Dumbbell ile yapılan klasik trapez izolasyon hareketidir."
  },
  {
    "id": "barbell-snatch-grip-shrug",
    "name": "Barbell Snatch Grip Shrug",
    "region": "Trap",
    "subRegion": "Trap",
    "difficulty": "Yüksek",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Snatch+Grip+Shrug+tutorial",
    "description": "Geniş tutuşla üst trapezi ve üst sırtı güçlü çalıştıran shrug varyasyonudur."
  },
  {
    "id": "neck-extension",
    "name": "Neck Extension",
    "region": "Boyun",
    "subRegion": "Boyun",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Neck+Extension+tutorial",
    "description": "Boyun arka tarafını kontrollü şekilde güçlendiren dikkatli uygulanması gereken harekettir."
  },
  {
    "id": "neck-curl",
    "name": "Neck Curl",
    "region": "Boyun",
    "subRegion": "Boyun",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Neck+Curl+tutorial",
    "description": "Boyun ön tarafını kontrollü şekilde çalıştıran, düşük yükle başlanması gereken harekettir."
  },
  {
    "id": "neck-curl-plate",
    "name": "Neck Curl Plate",
    "region": "Boyun",
    "subRegion": "Boyun",
    "difficulty": "Orta",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Neck+Curl+Plate+tutorial",
    "description": "Plate ile yapılan neck curl; boyun hareketlerinde çok kontrollü yüklenilmelidir."
  },
  {
    "id": "neck-curl-harness",
    "name": "Neck Curl Harness",
    "region": "Boyun",
    "subRegion": "Boyun",
    "difficulty": "Yüksek",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Neck+Curl+Harness+tutorial",
    "description": "Harness ile boyun çalışması ileri seviye kontrol gerektiren özel bir varyasyondur."
  },
  {
    "id": "neck-rotation",
    "name": "Neck Rotation",
    "region": "Boyun",
    "subRegion": "Boyun",
    "difficulty": "Kolay",
    "stars": 3,
    "videoUrl": "https://www.youtube.com/results?search_query=Neck+Rotation+tutorial",
    "description": "Boyun rotasyon kontrolünü artıran hafif ve kontrollü hareket olarak uygulanmalıdır."
  },
  {
    "id": "barbell-hold",
    "name": "Barbell Hold",
    "region": "Kavrama",
    "subRegion": "Kavrama",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Barbell+Hold+tutorial",
    "description": "Ağır barı tutarak kavrama kuvvetini ve ön kol dayanıklılığını geliştirir."
  },
  {
    "id": "plate-hold",
    "name": "Plate Hold",
    "region": "Kavrama",
    "subRegion": "Kavrama",
    "difficulty": "Orta",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Plate+Hold+tutorial",
    "description": "Plakaları sıkıştırarak tutma, parmak ve kavrama gücünü artırır."
  },
  {
    "id": "ko-u-band-treadmill",
    "name": "Koşu Bandı (Treadmill)",
    "region": "Kardiyo",
    "subRegion": "Kardiyo",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Koşu+Bandı+(Treadmill)+tutorial",
    "description": "Hız ve eğim ayarıyla yağ yakımı ve kondisyon için temel kardiyo ekipmanıdır."
  },
  {
    "id": "eliptik-bisiklet-elliptical",
    "name": "Eliptik Bisiklet (Elliptical)",
    "region": "Kardiyo",
    "subRegion": "Kardiyo",
    "difficulty": "Kolay",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Eliptik+Bisiklet+(Elliptical)+tutorial",
    "description": "Dizlere daha az darbe bindirerek tüm vücut kardiyosu sağlar."
  },
  {
    "id": "kondisyon-bisikleti",
    "name": "Kondisyon Bisikleti",
    "region": "Kardiyo",
    "subRegion": "Kardiyo",
    "difficulty": "Kolay",
    "stars": 4,
    "videoUrl": "https://www.youtube.com/results?search_query=Kondisyon+Bisikleti+tutorial",
    "description": "Oturarak yapılabilen, diz dostu ve sürdürülebilir kardiyo alternatifi sunar."
  },
  {
    "id": "merdiven-makinesi-stairmaster",
    "name": "Merdiven Makinesi (Stairmaster)",
    "region": "Kardiyo",
    "subRegion": "Kardiyo",
    "difficulty": "Yüksek",
    "stars": 5,
    "videoUrl": "https://www.youtube.com/results?search_query=Merdiven+Makinesi+(Stairmaster)+tutorial",
    "description": "Kalça ve bacakları yoğun çalıştırırken yüksek kalori harcatan kardiyo makinesidir."
  },
  {
    "id": "smith-machine-low-incline-press",
    "name": "Smith Machine Low Incline Press",
    "region": "Göğüs",
    "subRegion": "Üst Göğüs",
    "difficulty": "",
    "stars": 0,
    "videoUrl": "https://www.youtube.com/results?search_query=Smith+Machine+Low+Incline+Press+tutorial",
    "description": "Smith makinesinde düşük incline açıyla yapılan, üst göğüs odaklı kontrollü press hareketidir."
  },
  {
    "id": "machine-hammer-curl",
    "name": "Machine Hammer Curl",
    "region": "Biceps",
    "subRegion": "Hammer / Brachialis",
    "difficulty": "",
    "stars": 0,
    "videoUrl": "https://www.youtube.com/results?search_query=Machine+Hammer+Curl+tutorial",
    "description": "Makine desteğiyle hammer tutuş curl yaparak brachialis ve ön kol hattını kontrollü çalıştırır."
  },
];
const EXERCISE_BANK = EXERCISE_LIBRARY.map(item => item.name);

const RECIPE_LIST = [
  { id: 'tavuk-bowl', title: 'Yüksek Proteinli Tavuk Bowl', desc: 'Tavuk göğsü, pirinç, yoğurt, yeşillik. Antrenman sonrası için pratik.', kcal: 620, protein: 48, detail: 'Kas kazanımı veya yoğun antrenman günleri için dengeli karbonhidrat + protein kombinasyonu.' },
  { id: 'yulaf-whey', title: 'Yulaf + Whey Kasesi', desc: 'Yulaf, süt, muz, whey veya yoğurt. Hızlı kahvaltı alternatifi.', kcal: 540, protein: 35, detail: 'Sabah veya antrenman öncesi hızlı hazırlanır. Whey yoksa süzme yoğurtla yapılabilir.' },
  { id: 'ton-makarna', title: 'Ton Balıklı Makarna', desc: 'Makarna, ton balığı, mısır, yoğurtlu sos. Kalori artırmak isteyenlere.', kcal: 710, protein: 42, detail: 'Bulk döneminde pratik ve ekonomik bir öğün. Sosu yoğurt + baharatla hafifletebilirsin.' },
  { id: 'fit-omlet', title: 'Fit Omlet', desc: 'Yumurta, lor peyniri, sebze. Düşük maliyetli protein.', kcal: 430, protein: 32, detail: 'Daha düşük kalorili günlerde sebze miktarını artırıp yağ miktarını azaltabilirsin.' }
];

const EXAMPLE_PROGRAMS = [
  { id: 'fullbody3', title: '3 Gün Full Body', desc: 'Yeni başlayanlar için haftada 3 gün dengeli tüm vücut.', level: 'Başlangıç', days: 3, detail: 'Her antrenmanda tüm vücut çalışır. Temel hareketleri öğrenmek ve düzen oturtmak için ideal.' },
  { id: 'ppl', title: 'Push Pull Legs', desc: 'Haftada 3 veya 6 gün uygulanabilir klasik split.', level: 'Orta', days: 3, detail: 'İtiş, çekiş ve bacak günleriyle kas gruplarını daha net ayırır. Pull günü son düzenlediğimiz sırt odaklı akışa göre gelir.' },
  { id: 'guray-hypertrophy-max', title: "Guray's Hypertrophy Max", desc: '5 günlük yüksek yoğunluklu hipertrofi planı; göğüs/sırt odaklı üst vücut hacmi.', level: 'İleri', days: 5, detail: 'Görseldeki programa göre aktarıldı; uygulama kütüphanesindeki karşılıklarla senkronize edildi. Örn. Chest Fly Machine → Pec Deck Fly, Cable Row → Seated Cable Row. Standing Calf Raise Cumartesi gününe eklendi.' },
  { id: 'upperlower', title: 'Upper Lower', desc: 'Haftada 4 gün üst/alt bölge odaklı düzen.', level: 'Orta', days: 4, detail: 'Üst ve alt vücut günlerini ayırarak toparlanmayı ve hacmi dengeler.' },
  { id: 'fatloss', title: 'Yağ Yakımı Destekli', desc: 'Ağırlık + kısa kardiyo eklemeleriyle kondisyon odaklı.', level: 'Genel', days: 3, detail: 'Ağırlık antrenmanı korunurken program sonlarına kısa kardiyo eklenir.' }
];

function tr(value) { return String(value || '').toLocaleLowerCase('tr-TR'); }
function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
function normalizeUsername(value = '') { return tr(value.trim()).replace(/[^a-z0-9_.]/g, ''); }
function deepCopy(value) { return JSON.parse(JSON.stringify(value)); }
function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function parseDateKey(key) {
  const [y, m, d] = String(key || todayKey()).split('-').map(Number);
  return new Date(y || new Date().getFullYear(), (m || 1) - 1, d || 1);
}
function storageKey(name) { return `gymbuddy_web_${state.user?.uid || 'guest'}_${name}`; }

function savedProgramsKey() { return storageKey('saved_programs'); }
function readSavedPrograms() {
  try { return JSON.parse(localStorage.getItem(savedProgramsKey()) || '[]'); } catch { return []; }
}
function writeSavedPrograms(items) {
  localStorage.setItem(savedProgramsKey(), JSON.stringify(items));
}
function routineSummaryName(routine = state.routine) {
  const days = routine?.days || [];
  if (!days.length) return 'Boş Program';
  return days.map(d => d.name).slice(0, 3).join(' / ') + (days.length > 3 ? ` +${days.length - 3}` : '');
}
function saveCurrentProgramSnapshot() {
  if (!state.routine?.days?.length) { showToast('Kaydedilecek program yok.', true); return; }
  const defaultName = routineSummaryName();
  const title = (prompt('Kaydedilecek program adı:', defaultName) || defaultName).trim();
  const items = readSavedPrograms();
  items.unshift({ id: uid(), title, days: JSON.parse(JSON.stringify(state.routine.days)), savedAt: new Date().toISOString() });
  writeSavedPrograms(items.slice(0, 20));
  showToast('Program profile kaydedildi.');
  render();
}
async function useSavedProgram(id) {
  const item = readSavedPrograms().find(p => p.id === id);
  if (!item) return;
  if (!confirm(`${item.title} aktif program olsun mu?`)) return;
  await saveRoutine({ days: JSON.parse(JSON.stringify(item.days)) });
  setPage('program');
  showToast('Kaydedilen program aktif edildi.');
}
function deleteSavedProgram(id) {
  writeSavedPrograms(readSavedPrograms().filter(p => p.id !== id));
  showToast('Kaydedilen program silindi.');
  render();
}
function routineShareText() {
  const days = state.routine?.days || [];
  if (!days.length) return 'Gym Buddy programım boş.';
  return `Gym Buddy Programım\n\n` + days.map((day, index) => {
    const exercises = flattenExercises(day).map(e => `- ${e.name}${e.detail ? ` (${e.detail})` : ''}`).join('\n');
    return `${index + 1}. ${day.name}\n${exercises || '- Hareket yok'}`;
  }).join('\n\n');
}
async function shareCurrentRoutine() {
  if (!state.routine?.days?.length) { showToast('Paylaşılacak program yok.', true); return; }
  const text = routineShareText();
  try {
    if (navigator.share) await navigator.share({ title: 'Gym Buddy Programım', text });
    else { await navigator.clipboard.writeText(text); showToast('Program panoya kopyalandı.'); }
  } catch (err) {
    try { await navigator.clipboard.writeText(text); showToast('Program panoya kopyalandı.'); } catch { showToast('Paylaşım yapılamadı.', true); }
  }
}
function savedProgramsHtml() {
  const items = readSavedPrograms();
  const expanded = !!state.ui.profileSavedExpanded;
  const body = !items.length
    ? `<p>Programım ekranındaki kaydet ikonuyla rutinlerini burada saklayabilirsin.</p>`
    : `${items.map(item => `<div class="saved-program-row"><div><strong>${escapeHtml(item.title)}</strong><span>${item.days?.length || 0} gün • ${new Date(item.savedAt).toLocaleDateString('tr-TR')}</span></div><div class="row"><button class="btn small" data-use-saved-program="${escapeHtml(item.id)}">Aç</button><button class="btn small danger" data-delete-saved-program="${escapeHtml(item.id)}">Sil</button></div></div>`).join('')}`;
  return `<div class="card stack saved-programs-card collapsible-card profile-control-card">
    <div class="profile-menu-row"><h3>Kaydettiğim Programlar</h3><button class="btn small secondary" id="toggleProfileSaved">${expanded ? 'KAPAT' : 'AÇ'}</button></div>
    ${expanded ? body : ''}
  </div>`;
}

const ACCENT_THEMES = {
  gold: { label: 'Gym Buddy Sarı', color: '#f5b82e', soft: '#332a14', rgb: '245,184,46', bg: '#000000', card: '#1c1c1e', card2: '#252528', cardEnd: '#151517', input: '#111114', text: '#ffffff', muted: '#9a9aa0', line: '#343437', shadow: 'rgba(0,0,0,.35)', shell: 'radial-gradient(circle at top, #17130a 0, #000 34%)', topbar: 'linear-gradient(180deg, rgba(0,0,0,.94), rgba(0,0,0,.68), rgba(0,0,0,0))' },
  blue: { label: 'Enerji Mavisi', color: '#4da3ff', soft: '#10243a', rgb: '77,163,255', bg: '#000000', card: '#1b1f27', card2: '#252b36', cardEnd: '#131820', input: '#111721', text: '#ffffff', muted: '#a5acb8', line: '#303847', shadow: 'rgba(0,0,0,.35)', shell: 'radial-gradient(circle at top, #071727 0, #000 36%)', topbar: 'linear-gradient(180deg, rgba(0,0,0,.94), rgba(0,0,0,.68), rgba(0,0,0,0))' },
  green: { label: 'Fit Yeşil', color: '#49d17d', soft: '#12331f', rgb: '73,209,125', bg: '#000000', card: '#18211b', card2: '#212d25', cardEnd: '#111713', input: '#101713', text: '#ffffff', muted: '#a2ada6', line: '#2e3a32', shadow: 'rgba(0,0,0,.35)', shell: 'radial-gradient(circle at top, #071a0d 0, #000 36%)', topbar: 'linear-gradient(180deg, rgba(0,0,0,.94), rgba(0,0,0,.68), rgba(0,0,0,0))' },
  purple: { label: 'Mor', color: '#b884ff', soft: '#271a3d', rgb: '184,132,255', bg: '#000000', card: '#211b29', card2: '#2b2535', cardEnd: '#17131d', input: '#15101c', text: '#ffffff', muted: '#aaa2b8', line: '#3a3147', shadow: 'rgba(0,0,0,.35)', shell: 'radial-gradient(circle at top, #160925 0, #000 36%)', topbar: 'linear-gradient(180deg, rgba(0,0,0,.94), rgba(0,0,0,.68), rgba(0,0,0,0))' },
  red: { label: 'Kırmızı', color: '#ff6b6b', soft: '#3a1717', rgb: '255,107,107', bg: '#000000', card: '#251919', card2: '#321f1f', cardEnd: '#181111', input: '#171010', text: '#ffffff', muted: '#b6a1a1', line: '#432d2d', shadow: 'rgba(0,0,0,.35)', shell: 'radial-gradient(circle at top, #240909 0, #000 36%)', topbar: 'linear-gradient(180deg, rgba(0,0,0,.94), rgba(0,0,0,.68), rgba(0,0,0,0))' },
  white: { label: 'Beyaz Tema', color: '#f5b82e', soft: '#fff4cc', rgb: '245,184,46', bg: '#f8f9fa', card: '#ffffff', card2: '#f1f3f5', cardEnd: '#ffffff', input: '#f1f3f5', text: '#171717', muted: '#6c757d', line: '#e5e7eb', shadow: 'rgba(0,0,0,.08)', shell: 'linear-gradient(180deg, #ffffff 0%, #f8f9fa 100%)', topbar: 'linear-gradient(180deg, rgba(255,255,255,.96), rgba(255,255,255,.82), rgba(255,255,255,0))' }
};
function applyUserTheme() {
  const theme = ACCENT_THEMES[state.themeAccent] || ACCENT_THEMES.gold;
  const root = document.documentElement;
  root.style.setProperty('--accent', theme.color);
  root.style.setProperty('--accent-soft', theme.soft);
  root.style.setProperty('--accent-rgb', theme.rgb);
  root.style.setProperty('--bg', theme.bg || '#000000');
  root.style.setProperty('--card', theme.card || '#1c1c1e');
  root.style.setProperty('--card-2', theme.card2 || '#252528');
  root.style.setProperty('--card-end', theme.cardEnd || '#151517');
  root.style.setProperty('--input-bg', theme.input || '#111114');
  root.style.setProperty('--text', theme.text || '#ffffff');
  root.style.setProperty('--muted', theme.muted || '#9a9aa0');
  root.style.setProperty('--line', theme.line || '#343437');
  root.style.setProperty('--shadow', theme.shadow || 'rgba(0,0,0,.35)');
  root.style.setProperty('--shell-bg', theme.shell || 'radial-gradient(circle at top, #17130a 0, #000 34%)');
  root.style.setProperty('--topbar-bg', theme.topbar || 'linear-gradient(180deg, rgba(0,0,0,.94), rgba(0,0,0,.68), rgba(0,0,0,0))');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.color);
}
function setAccentTheme(key) {
  state.themeAccent = ACCENT_THEMES[key] ? key : 'gold';
  localStorage.setItem('gymbuddy_web_accent', state.themeAccent);
  applyUserTheme();
  render();
}
function ratingKey(type, id) { return ''; }
function ratingsStoreKey(type) { return ''; }
function readRatings(type) { return {}; }
function writeRating(type, id, value) { }
function ratingSummary(type, id) { return { avg: 0, count: 0, personal: 0 }; }
function stars(value = 0) { return ''; }


function showToast(message, isError = false) {
  document.querySelectorAll('.toast').forEach(el => el.remove());
  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'err' : ''}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}
function setPage(page) {
  state.page = page;
  localStorage.setItem('gymbuddy_pwa_page', page);
  render();
}
function setModal(html) {
  document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
  if (!html) return;
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="modalBackdrop"><div class="modal">${html}</div></div>`);
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') setModal(null);
  });
  bindModalEvents();
}

function detectPart(exerciseName) {
  const info = findExerciseInfo(exerciseName);
  if (info?.subRegion) return info.subRegion;
  const clean = tr(exerciseName);
  const found = PART_RULES.find(([, keys]) => keys.some(k => clean.includes(tr(k))));
  return found ? found[0] : 'Diğer';
}
function detectRegion(partOrExercise) {
  const info = findExerciseInfo(partOrExercise);
  if (info?.region) return info.region;
  const bySub = EXERCISE_LIBRARY.find(item => tr(item.subRegion) === tr(partOrExercise));
  if (bySub?.region) return bySub.region;
  return PART_TO_REGION[partOrExercise] || 'Diğer';
}
function defaultPrescription(name, strength = false) {
  const part = detectPart(name);
  if (part === 'Kardiyo') return name.includes('Koşu') ? '1 set x 15–25 dakika eğik yürüyüş' : '1 set x 15–25 dakika';
  const heavy = ['Bench Press', 'Squat', 'Leg Press', 'Hack Squat', 'Barbell Row', 'Barbell Romanian Deadlift', 'Pull Up', 'Barbell Overhead Press', 'Barbell Hip Thrust'];
  if (strength && heavy.some(h => name === h || name.includes(h))) return '3 set x 6–8 tekrar';
  if (['Yan Omuz', 'Arka Omuz', 'Biceps', 'Triceps', 'Core', 'Calf'].includes(part)) return '2 set x 10–12 tekrar';
  return '2 set x 8–10 tekrar';
}
function findExerciseInfo(name) {
  return EXERCISE_LIBRARY.find(item => tr(item.name) === tr(name)) || null;
}
function makeExercise(name, strength = false, includeDetail = true) {
  const info = findExerciseInfo(name);
  return {
    id: uid(),
    name,
    detail: includeDetail ? defaultPrescription(name, strength) : '',
    done: false,
    videoUrl: info?.videoUrl || '',
    description: info?.description || '',
    region: info?.region || '',
    subRegion: info?.subRegion || ''
  };
}
function buildRegionsFromExerciseNames(names, strength = false, includeDetail = true) {
  const map = new Map();
  names.forEach(name => {
    const part = detectPart(name);
    const region = detectRegion(part);
    if (!map.has(region)) map.set(region, new Map());
    const parts = map.get(region);
    if (!parts.has(part)) parts.set(part, []);
    parts.get(part).push(makeExercise(name, strength, includeDetail));
  });
  return [...map.entries()].map(([name, partsMap]) => ({
    id: uid(),
    name,
    parts: [...partsMap.entries()].map(([partName, exercises]) => ({ id: uid(), name: partName, exercises }))
  }));
}
function makeDay(name, exercises = [], strength = false, options = {}) {
  const includeDetail = options.includeDetail !== false;
  return {
    id: uid(),
    name,
    source: options.source || (includeDetail ? 'generated' : 'custom'),
    regions: buildRegionsFromExerciseNames(exercises, strength, includeDetail)
  };
}
function makeDetailedExercise(spec, strength = false, includeDetail = true) {
  const name = typeof spec === 'string' ? spec : spec.name;
  const info = findExerciseInfo(name);
  const detail = includeDetail
    ? ((typeof spec === 'object' && spec.detail) ? spec.detail : defaultPrescription(name, strength))
    : '';
  return {
    id: uid(),
    name,
    detail,
    done: false,
    videoUrl: info?.videoUrl || '',
    description: info?.description || '',
    region: info?.region || '',
    subRegion: info?.subRegion || ''
  };
}
function buildRegionsFromExerciseSpecs(specs, strength = false, includeDetail = true) {
  const map = new Map();
  specs.forEach(spec => {
    const name = typeof spec === 'string' ? spec : spec.name;
    const part = (typeof spec === 'object' && spec.part) ? spec.part : detectPart(name);
    const region = (typeof spec === 'object' && spec.region) ? spec.region : detectRegion(part);
    if (!map.has(region)) map.set(region, new Map());
    const parts = map.get(region);
    if (!parts.has(part)) parts.set(part, []);
    parts.get(part).push(makeDetailedExercise(spec, strength, includeDetail));
  });
  return [...map.entries()].map(([name, partsMap]) => ({
    id: uid(),
    name,
    parts: [...partsMap.entries()].map(([partName, exercises]) => ({ id: uid(), name: partName, exercises }))
  }));
}
function makeDetailedDay(name, specs = [], strength = false, options = {}) {
  const includeDetail = options.includeDetail !== false;
  return {
    id: uid(),
    name,
    source: options.source || (includeDetail ? 'generated' : 'custom'),
    regions: buildRegionsFromExerciseSpecs(specs, strength, includeDetail)
  };
}
function migrateRoutine(routine) {
  if (!routine || !Array.isArray(routine.days)) return null;
  let changed = false;
  const days = routine.days.map(day => {
    if (Array.isArray(day.regions)) return day;
    changed = true;
    return makeDay(day.name || 'Gün', Array.isArray(day.exercises) ? day.exercises : []);
  });
  const next = { ...routine, days };
  if (changed) saveRoutine(next);
  return next;
}
function flattenExercises(day) {
  return day?.regions?.flatMap(region => region.parts.flatMap(part => part.exercises)) || [];
}
function isCustomRoutine(routine = state.routine) {
  if (!routine) return false;
  if (routine.source === 'custom') return true;
  if (routine.source) return false;
  const days = routine.days || [];
  return days.length > 0 && days.every((day, index) => tr(day.name || '') === tr(`Gün ${index + 1}`));
}
function selectedDayUsesExerciseDetails() {
  const day = state.routine?.days?.[state.selectedDayIndex];
  return !isCustomRoutine() && day?.source !== 'custom';
}

function workoutLogKey(dateKey) { return storageKey(`workout_${dateKey}`); }
function readWorkoutLog(dateKey) {
  try { return JSON.parse(localStorage.getItem(workoutLogKey(dateKey)) || 'null'); } catch { return null; }
}
function targetKey(dateKey) { return storageKey(`target_${dateKey}`); }
function readTarget(dateKey) {
  try { return JSON.parse(localStorage.getItem(targetKey(dateKey)) || 'null'); } catch { return null; }
}
function writeTarget(dateKey, dayIndex) {
  const day = state.routine?.days?.[dayIndex];
  if (!day) return;
  localStorage.setItem(targetKey(dateKey), JSON.stringify({ date: dateKey, dayIndex, dayName: day.name }));
}
function monthBaseDate() {
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + state.calendar.monthOffset);
  return base;
}
function isFutureDate(key) {
  return key > todayKey();
}
function isPastDate(key) {
  return key < todayKey();
}
function calendarTitle(date) {
  return date.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
}
function generateCalendarCells() {
  const base = monthBaseDate();
  const year = base.getFullYear();
  const month = base.getMonth();
  const first = new Date(year, month, 1);
  const firstDay = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}
function generateWeekCells(selectedKey = todayKey()) {
  const start = startOfWeek(parseDateKey(selectedKey));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}
function weekRangeTitle(selectedKey = todayKey()) {
  const cells = generateWeekCells(selectedKey);
  const first = cells[0];
  const last = cells[6];
  const sameMonth = first.getMonth() === last.getMonth();
  const monthName = (date) => titleMonth(date.toLocaleDateString('tr-TR', { month: 'long' }));
  if (sameMonth) return `Bu hafta ${first.getDate()}-${last.getDate()} ${monthName(last)}`;
  return `Bu hafta ${first.getDate()} ${monthName(first)}-${last.getDate()} ${monthName(last)}`;
}
function profileCalorieResultSummary() {
  const r = state.calorie.result;
  if (!r) return '';
  return `<div class="result-grid"><div><span>Hedef kalori</span><strong>${r.target} kcal</strong></div><div><span>Bakım</span><strong>${r.maintenance} kcal</strong></div><div><span>Yağ oranı</span><strong>%${r.bodyFat}</strong></div><div><span>Protein</span><strong>${r.protein} g</strong></div></div>`;
}
function estimateBodyFat({ gender, age, height, weight, waist, neck, hip, activity, training }) {
  const isFemale = gender === 'female';
  const bmi = weight / Math.pow(height / 100, 2);
  const bmiBased = 1.20 * bmi + 0.23 * age - (isFemale ? 5.4 : 16.2);
  let measurementBased = null;
  if (!isFemale && waist && neck && waist > neck && height > 0) {
    measurementBased = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450;
  } else if (isFemale && waist && neck && hip && waist + hip > neck && height > 0) {
    measurementBased = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(height)) - 450;
  }
  const base = Number.isFinite(measurementBased) ? measurementBased * 0.70 + bmiBased * 0.30 : bmiBased;
  const activityAdjustment = [1.2, 0, -1.0, -1.8][Number(activity)] ?? 0;
  const trainingAdjustment = [0.8, -1.2, -2.4][Number(training)] ?? -1.2;
  const estimated = base + activityAdjustment + trainingAdjustment;
  const min = isFemale ? 12 : 6;
  const max = isFemale ? 45 : 38;
  return Math.max(min, Math.min(max, estimated));
}
function calorieCalculatorCard({ compact = false, showBack = false, scope = 'profile' } = {}) {
  const c = state.calorie;
  const isDiscover = scope === 'discover';
  const expandedKey = isDiscover ? 'discoverCalorieExpanded' : 'profileCalorieExpanded';
  const toggleId = isDiscover ? 'toggleDiscoverCalorie' : 'toggleProfileCalorie';
  const collapsed = compact && !state.ui[expandedKey];
  const headerButton = compact
    ? `<button class="btn small secondary" id="${toggleId}">${collapsed ? 'AÇ' : 'KAPAT'}</button>`
    : (showBack ? '<button class="btn small secondary" data-page="profile">Geri</button>' : '');
  if (collapsed) {
    const calorieSub = isDiscover ? '<p>Yaş, boy, kilo ve aktiviteye göre hedef kaloriyi hesapla.</p>' : '';
    const header = isDiscover
      ? `<div class="row between discover-card-head"><div><span class="discover-card-icon">🔥</span><h3>Günlük Kalori İhtiyacı</h3>${calorieSub}</div>${headerButton}</div>`
      : `<div class="profile-menu-row"><h3>Günlük Kalori İhtiyacı</h3>${headerButton}</div>`;
    return `<div class="card stack calorie-card collapsible-card ${isDiscover ? 'discover-section discover-calorie-card' : 'profile-control-card'}">
      ${header}
      ${profileCalorieResultSummary()}
    </div>`;
  }
  const calorieOpenSub = isDiscover ? '<p>Yağ oranı • yağsız kütle • hedef kalori</p>' : '';
  const openHeader = isDiscover
    ? `<div class="row between profile-card-head"><div><h2>Günlük Kalori İhtiyacı</h2>${calorieOpenSub}</div>${headerButton}</div>`
    : `<div class="profile-menu-row"><h3>Günlük Kalori İhtiyacı</h3>${headerButton}</div>`;
  return `<div class="card stack calorie-card ${isDiscover ? 'discover-section' : 'profile-control-card'}">
    ${openHeader}
    <form id="calorieForm" class="stack">
      <div class="grid2"><div class="field"><label>Cinsiyet</label><select name="gender"><option value="male" ${c.gender === 'male' ? 'selected' : ''}>Erkek</option><option value="female" ${c.gender === 'female' ? 'selected' : ''}>Kadın</option></select></div><div class="field"><label>Hedef</label><select name="goal"><option value="0" ${c.goal === 0 ? 'selected' : ''}>Kilo koruma</option><option value="-0.15" ${c.goal === -0.15 ? 'selected' : ''}>Yağ yakımı</option><option value="0.10" ${c.goal === 0.10 ? 'selected' : ''}>Kas kazanımı</option></select></div></div>
      <div class="grid3"><div class="field"><label>Yaş</label><input name="age" type="number" value="${escapeHtml(c.age)}" required /></div><div class="field"><label>Boy</label><input name="height" type="number" value="${escapeHtml(c.height)}" required /></div><div class="field"><label>Kilo</label><input name="weight" type="number" step="0.1" value="${escapeHtml(c.weight)}" required /></div></div>
      <div class="grid3"><div class="field"><label>Bel cm</label><input name="waist" type="number" step="0.1" value="${escapeHtml(c.waist)}" placeholder="Opsiyonel" /></div><div class="field"><label>Boyun cm</label><input name="neck" type="number" step="0.1" value="${escapeHtml(c.neck)}" placeholder="Opsiyonel" /></div><div class="field"><label>Kalça cm</label><input name="hip" type="number" step="0.1" value="${escapeHtml(c.hip)}" placeholder="Kadın için" /></div></div>
      <div class="grid2"><div class="field"><label>Günlük aktivite</label><select name="activity"><option value="0" ${c.activity === 0 ? 'selected' : ''}>Düşük aktif</option><option value="1" ${c.activity === 1 ? 'selected' : ''}>Orta aktif</option><option value="2" ${c.activity === 2 ? 'selected' : ''}>Aktif</option><option value="3" ${c.activity === 3 ? 'selected' : ''}>Çok aktif</option></select></div><div class="field"><label>Spor geçmişi</label><select name="training"><option value="0" ${c.training === 0 ? 'selected' : ''}>Yeni başladım</option><option value="1" ${c.training === 1 ? 'selected' : ''}>Düzenli spor yapıyorum</option><option value="2" ${c.training === 2 ? 'selected' : ''}>İleri seviye</option></select></div></div>
      <button class="btn full" type="submit">HESAPLA</button>
    </form>
    ${profileCalorieResultSummary()}
  </div>`;
}
function renderCalendarSection() {
  const expanded = !!state.calendar.expanded;
  const base = monthBaseDate();
  const selected = state.calendar.selectedDate || todayKey();
  const selectedLog = readWorkoutLog(selected);
  const selectedTarget = readTarget(selected);
  const cells = expanded ? generateCalendarCells() : generateWeekCells(selected);
  const routineDays = state.routine?.days || [];
  const week = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const selectedParts = selectedDateParts(selected);
  const status = selectedLog
    ? `<div class="calendar-status done"><strong>${escapeHtml(selectedLog.dayName || 'Antrenman')}</strong><span>${selectedLog.manual ? 'Elle kayıt' : Math.round((selectedLog.seconds || 0) / 60) + ' dk'} • ${selectedLog.doneCount || 0}/${selectedLog.totalCount || 0} tamamlandı</span></div>`
    : selectedTarget
      ? `<div class="calendar-status target"><strong>${escapeHtml(selectedTarget.dayName)}</strong><span>Bu tarih için hedef eklendi.</span></div>`
      : isFutureDate(selected)
        ? `<div class="calendar-status"><strong>Gelecek gün</strong><span>Bu güne antrenman hedefi ekleyebilirsin.</span></div>`
        : isPastDate(selected)
          ? `<div class="calendar-status"><strong>Kayıt yok</strong><span>Bu tarihe geçmiş antrenman kaydı ekleyebilirsin.</span></div>`
          : '';
  const targetSelect = isFutureDate(selected) && routineDays.length
    ? `<form id="targetForm" class="row target-form"><select name="dayIndex">${routineDays.map((d, i) => `<option value="${i}" ${selectedTarget?.dayIndex === i ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}</select><button class="btn small" type="submit">Hedef Ekle</button></form>`
    : '';
  const pastAdd = isPastDate(selected) && !selectedLog && routineDays.length
    ? `<button class="btn full secondary calendar-action" data-add-past-log="${escapeHtml(selected)}">GEÇMİŞE KAYIT EKLE</button>`
    : '';
  const titleControl = expanded
    ? `<div class="calendar-nav"><button class="icon-btn" data-cal-prev>‹</button><strong>${escapeHtml(calendarTitle(base))}</strong><button class="icon-btn" data-cal-next>›</button></div>`
    : `<div class="calendar-nav compact"><strong>${escapeHtml(weekRangeTitle(selected))}</strong></div>`;
  return `<div class="card calendar-card merged-calendar ${expanded ? 'expanded' : 'compact'}">
    <div class="calendar-hero simple-date-hero">
      <div class="calendar-hero-day plain-day">${escapeHtml(selectedParts.day)}</div>
      <div class="calendar-hero-month">${escapeHtml(selectedParts.month)}</div>
    </div>
    <div class="row between calendar-title-row"><h3>${expanded ? 'Antrenman Takvimi' : 'Bu Hafta'}</h3>${titleControl}</div>
    <div class="calendar-week">${week.map(w => `<span>${w}</span>`).join('')}</div>
    <div class="calendar-grid ${expanded ? 'month-grid' : 'week-grid'}">${cells.map(date => {
      if (!date) return '<span class="calendar-empty"></span>';
      const key = todayKey(date); const hasLog = !!readWorkoutLog(key); const hasTarget = !!readTarget(key);
      const cls = ['calendar-day', key === todayKey() ? 'today' : '', key === selected ? 'selected' : '', hasLog ? 'has-log' : '', hasTarget ? 'has-target' : ''].filter(Boolean).join(' ');
      return `<button class="${cls}" data-select-date="${key}"><span>${date.getDate()}</span>${hasLog ? '<i></i>' : hasTarget ? '<b></b>' : ''}</button>`;
    }).join('')}</div>
    <button class="btn full ghost calendar-expand-toggle" id="toggleCalendarExpand">${expanded ? 'HAFTALIK GÖRÜNÜME DÖN' : 'AY TAKVİMİNİ AÇ'}</button>
    ${status}${targetSelect}${pastAdd}
  </div>`;
}


async function loadUserProfile(user) {
  if (!user) return null;
  try {
    await ensureFirebaseReady();
    const snap = await getDoc(doc(db, 'users', user.uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.warn(err);
    return null;
  }
}
async function loadRoutine() {
  if (!state.user) { state.routine = null; return; }
  const local = localStorage.getItem(storageKey('routine'));
  if (local) {
    try { state.routine = migrateRoutine(JSON.parse(local)); } catch { state.routine = null; }
  }
  try {
    await ensureFirebaseReady();
    const snap = await getDoc(doc(db, 'users', state.user.uid, 'webData', 'routine'));
    if (snap.exists() && Array.isArray(snap.data().days)) {
      state.routine = migrateRoutine({ days: snap.data().days });
      localStorage.setItem(storageKey('routine'), JSON.stringify(state.routine));
    }
  } catch (err) {
    console.warn('Program Firestore okunamadı:', err);
  }
}
async function saveRoutine(routine = state.routine) {
  state.routine = routine;
  if (!state.user) return;
  localStorage.setItem(storageKey('routine'), JSON.stringify(routine));
  try {
    await ensureFirebaseReady();
    await setDoc(doc(db, 'users', state.user.uid, 'webData', 'routine'), {
      days: routine.days,
      updatedAt: serverTimestamp(),
      source: 'pwa'
    }, { merge: true });
  } catch (err) {
    console.warn('Program Firestore yazılamadı:', err);
    showToast('Program cihazda kaydedildi; buluta yazılamadı.', true);
  }
}
async function saveWorkoutLog(dayName, seconds, doneCount, totalCount, dateKey = todayKey(), manual = false) {
  if (!state.user) return;
  const key = dateKey || todayKey();
  const localPayload = { dayName, seconds, doneCount, totalCount, date: key, manual, updatedAt: new Date().toISOString() };
  localStorage.setItem(storageKey(`workout_${key}`), JSON.stringify(localPayload));
  try {
    await ensureFirebaseReady();
    const payload = { ...localPayload, updatedAt: serverTimestamp() };
    await setDoc(doc(db, 'users', state.user.uid, 'webData', `workout_${key}`), payload, { merge: true });
  } catch (err) { console.warn(err); }
}
async function savePastWorkoutLog(dateKey, dayIndex) {
  const day = state.routine?.days?.[dayIndex];
  if (!day) return;
  const total = flattenExercises(day).length;
  await saveWorkoutLog(day.name, 0, total, total, dateKey, true);
  showToast('Geçmiş antrenman kaydı eklendi.');
  render();
}

function buildPplRoutine() {
  const strength = state.wizard.strength && !state.wizard.hypertrophy;
  const pullHyper = ['Lat Pulldown', 'Cable Pullover', 'Seated Cable Row', 'Chest Supported T Bar Row', 'Machine Back Extension', 'Cable Face Pull', 'EZ Bar Curl', 'Dumbbell Hammer Curl'];
  const pullStrength = ['Chest Supported Machine Row', 'Barbell Row', 'Lat Pulldown', 'Cable Pullover', 'Cable Face Pull', 'EZ Bar Curl', 'Dumbbell Hammer Curl'];
  const days = [
    makeDay('Push', strength ? ['Bench Press', 'Dips', 'Machine Chest Press', 'Barbell Overhead Press', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Cable Overhead Extension'] : ['Incline Bench Press', 'Machine Chest Press', 'Dips', 'Cable Crossover', 'Machine Overhead Press', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Cable Overhead Extension'], strength),
    makeDay('Pull', strength ? pullStrength : pullHyper, strength),
    makeDay('Legs', ['Squat', 'Leg Press', 'Leg Extension', 'Seated Leg Curl', 'Barbell Romanian Deadlift', 'Seated Calf Raise', 'Rope Crunch'], strength)
  ];
  return { days };
}
function buildGurayHypertrophyMaxRoutine() {
  return { source: 'example', days: [
    makeDetailedDay('Pazartesi', [
      { name: 'Machine Chest Press', detail: '2x5-6 • RIR 1', region: 'Göğüs', part: 'Orta Göğüs' },
      { name: 'Smith Machine Low Incline Press', detail: '2x5-6 • RIR 1', region: 'Göğüs', part: 'Üst Göğüs' },
      { name: 'Pec Deck Fly', detail: '1x6-8 • Failure', region: 'Göğüs', part: 'Orta Göğüs' },
      { name: 'Machine Overhead Press', detail: '2x6-8 • RIR 1', region: 'Omuz', part: 'Ön Omuz' },
      { name: 'Dumbbell Lateral Raise', detail: '3x8-10 • Failure', region: 'Omuz', part: 'Yan Omuz' },
      { name: 'Triceps Pushdown', detail: '2x6-8 • Failure', region: 'Kol', part: 'Triceps' },
      { name: 'Cable Overhead Extension', detail: '2x8-10 • Failure', region: 'Kol', part: 'Triceps' }
    ]),
    makeDetailedDay('Salı', [
      { name: 'Lat Pulldown', detail: '2x6-8 • RIR 1-Failure', region: 'Sırt', part: 'Kanat' },
      { name: 'Chest Supported Wide Grip Row', detail: '3x6-8 • RIR 1-Failure', region: 'Sırt', part: 'Orta Sırt' },
      { name: 'Seated Cable Row', detail: '1x8-10 • Failure', region: 'Sırt', part: 'Orta Sırt' },
      { name: 'Incline Dumbbell Curl', detail: '2x6-8 • Failure', region: 'Kol', part: 'Biceps' },
      { name: 'Cable Rope Curl', detail: '2x6-8 • Failure', region: 'Kol', part: 'Biceps' },
      { name: 'Dumbbell Hammer Curl', detail: '2x8-10 • Failure • Super set', region: 'Kol', part: 'Biceps' },
      { name: 'Reverse Curl', detail: '2x8-10 • Failure • Super set', region: 'Kol', part: 'Biceps' }
    ]),
    makeDetailedDay('Çarşamba', [
      { name: 'Leg Press', detail: '2x6-8 • RIR 1-2', region: 'Bacak', part: 'Ön Bacak' },
      { name: 'Smith Machine Squat', detail: '2x6-8 • RIR 1-2', region: 'Bacak', part: 'Ön Bacak' },
      { name: 'Leg Extension', detail: '2x8-10 • Failure', region: 'Bacak', part: 'Ön Bacak' },
      { name: 'Seated Leg Curl', detail: '3x8-10 • RIR 1', region: 'Bacak', part: 'Arka Bacak' }
    ]),
    makeDetailedDay('Cuma', [
      { name: 'Machine Overhead Press', detail: '2x6-8 • RIR 1', region: 'Omuz', part: 'Ön Omuz' },
      { name: 'Dumbbell Lateral Raise', detail: '3x8-10 • Failure', region: 'Omuz', part: 'Yan Omuz' },
      { name: 'Smith Machine Low Incline Press', detail: '2x5-6 • RIR 1', region: 'Göğüs', part: 'Üst Göğüs' },
      { name: 'Pec Deck Fly', detail: '2x6-8 • Failure', region: 'Göğüs', part: 'Orta Göğüs' },
      { name: 'Cable Reverse Fly', detail: '2x8-10 • Failure', region: 'Omuz', part: 'Arka Omuz' },
      { name: 'Triceps Pushdown', detail: '2x6-8 • Failure', region: 'Kol', part: 'Triceps' },
      { name: 'Cable Overhead Extension', detail: '2x8-10 • Failure', region: 'Kol', part: 'Triceps' }
    ]),
    makeDetailedDay('Cumartesi', [
      { name: 'Chest Supported Wide Grip Row', detail: '3x6-8 • RIR 1-Failure', region: 'Sırt', part: 'Orta Sırt' },
      { name: 'Lat Pulldown', detail: '3x6-8 • RIR 1-Failure', region: 'Sırt', part: 'Kanat' },
      { name: 'Barbell Romanian Deadlift', detail: '2x5-6 • RIR 1-2', region: 'Bacak', part: 'Arka Bacak' },
      { name: 'Cable Rope Curl', detail: '2x6-8 • Failure', region: 'Kol', part: 'Biceps' },
      { name: 'Dumbbell Hammer Curl', detail: '2x8-10 • Failure • Super set', region: 'Kol', part: 'Biceps' },
      { name: 'Reverse Curl', detail: '2x8-10 • Failure • Super set', region: 'Kol', part: 'Biceps' },
      { name: 'Leg Extension', detail: '2x6-8 • Failure', region: 'Bacak', part: 'Ön Bacak' },
      { name: 'Seated Leg Curl', detail: '1x8-10 • Failure', region: 'Bacak', part: 'Arka Bacak' },
      { name: 'Standing Calf Raise', detail: '3x10', region: 'Bacak', part: 'Calf' }
    ])
  ] };
}
function buildUpperLowerRoutine() {
  const strength = state.wizard.strength && !state.wizard.hypertrophy;
  return { days: [
    makeDay('Upper 1', ['Bench Press', 'Incline Dumbbell Press', 'Lat Pulldown', 'Seated Cable Row', 'Machine Overhead Press', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'EZ Bar Curl'], strength),
    makeDay('Lower 1', ['Barbell Romanian Deadlift', 'Seated Leg Curl', 'Leg Extension', 'Leg Press', 'Machine Back Extension', 'Seated Calf Raise', 'Hanging Knee Raise'], strength),
    makeDay('Upper 2', ['Incline Bench Press', 'Chest Supported T Bar Row', 'Lat Pulldown', 'Machine Chest Press', 'Seated Dumbbell Shoulder Press', 'Cable Lateral Raise', 'Cable Face Pull', 'Rope Pushdown'], strength),
    makeDay('Lower 2', ['Squat', 'Hack Squat', 'Leg Extension', 'Lying Leg Curl', 'Bulgarian Split Squat', 'Standing Calf Raise', 'Rope Crunch'], strength)
  ] };
}
function buildFullBodyRoutine() {
  const strength = state.wizard.strength && !state.wizard.hypertrophy;
  return { days: [
    makeDay('Full Body 1', ['Barbell Romanian Deadlift', 'Leg Extension', 'Machine Chest Press', 'Cable Crossover', 'Lat Pulldown', 'Seated Cable Row', 'Machine Overhead Press', 'Dumbbell Lateral Raise', 'Machine Biceps Curl', 'Triceps Pushdown'], strength),
    makeDay('Full Body 2', ['Squat', 'Seated Leg Curl', 'Incline Dumbbell Press', 'Pec Deck Fly', 'Lat Pulldown', 'Chest Supported T Bar Row', 'Seated Dumbbell Shoulder Press', 'Dumbbell Lateral Raise', 'EZ Bar Curl', 'Rope Pushdown'], strength),
    makeDay('Full Body 3', ['Leg Press', 'Lying Leg Curl', 'Incline Bench Press', 'High-to-Low Cable Fly', 'Machine Pulldown', 'Chest Supported Machine Row', 'Cable Face Pull', 'Cable Rope Curl', 'Rope Pushdown', 'Plank'], strength)
  ] };
}
function buildRecommendedRoutine() {
  switch (state.wizard.days) {
    case 'Haftada 2 Gün': return { days: [makeDay('Full Body 1', flattenExercises(buildFullBodyRoutine().days[0]).map(e => e.name)), makeDay('Full Body 2', flattenExercises(buildFullBodyRoutine().days[1]).map(e => e.name))] };
    case 'Haftada 4 Gün': return buildUpperLowerRoutine();
    case 'Haftada 5 Gün': return { days: [...buildPplRoutine().days, makeDay('Upper', ['Bench Press', 'Chest Supported T Bar Row', 'Lat Pulldown', 'Incline Dumbbell Press', 'Seated Dumbbell Shoulder Press', 'Machine Lateral Raise', 'Machine Biceps Curl', 'Rope Pushdown']), makeDay('Lower', ['Barbell Romanian Deadlift', 'Hack Squat', 'Lying Leg Curl', 'Leg Extension', 'Dumbbell Step Up', 'Standing Calf Raise', 'Cable Crunch'])] };
    case 'Haftada 6 Gün': return { days: [...buildPplRoutine().days, makeDay('Push 2', ['Incline Bench Press', 'Machine Chest Press', 'Pec Deck Fly', 'Seated Dumbbell Shoulder Press', 'Cable Lateral Raise', 'Cable Overhead Extension', 'Rope Pushdown']), makeDay('Pull 2', ['Lat Pulldown', 'Cable Pullover', 'Seated Cable Row', 'Chest Supported Machine Row', 'Reverse Pec Deck Fly', 'Cable Face Away Curl', 'Reverse Curl']), makeDay('Legs 2', ['Squat', 'Hack Squat', 'Leg Extension', 'Lying Leg Curl', 'Bulgarian Split Squat', 'Standing Calf Raise', 'Rope Crunch'])] };
    default: return buildFullBodyRoutine();
  }
}
function buildCustomRoutine(count) { return { source: 'custom', days: Array.from({ length: count }, (_, i) => makeDay(`Gün ${i + 1}`, [], false, { source: 'custom', includeDetail: false })) }; }

function pageTitle() {
  const map = {
    home: ['Antrenman', 'Takvim'],
    program: ['Programım', 'Rutinini yönet'],
    day: [state.routine?.days?.[state.selectedDayIndex]?.name || 'Gün Detayı', 'Alt bölge ve hareket'],
    wizard: ['Sihirbaz', 'Programını oluştur'],
    discover: ['Keşfet', 'Programlar • Tarifler • Kalori'],
    calorie: ['Günlük Kalori', 'Hedefine göre ihtiyacını hesapla'],
    workout: ['Antrenman', 'Egzersiz takibi'],
    profile: ['Profil', state.user ? (state.userProfile?.username || state.user.email) : 'Giriş yap veya hesap oluştur']
  };
  return map[state.page] || map.home;
}
function appShell(content) {
  applyUserTheme();
  const [title, subtitle] = pageTitle();
  const verifyBanner = '';
  return `
    <main class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="mark"><img src="/icons/icon-192.png" alt="Gym Buddy" /></div>
          <div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p></div>
        </div>
        ${topbarActions()}
      </header>
      <section class="content">${verifyBanner}${content}</section>
      ${bottomNav()}
    </main>`;
}

function topbarActions() {
  const actions = [];
  if (state.page === 'program' && state.routine?.days?.length) {
    actions.push(`<button class="icon-btn top-action" id="saveProgramButton" title="Programı kaydet">💾</button>`);
    actions.push(`<button class="icon-btn top-action" id="shareProgramButton" title="Programı paylaş">↗</button>`);
    actions.push(`<button class="icon-btn top-action program-edit-toggle ${state.programEditMode ? 'active' : ''}" id="toggleProgramEdit" title="Programı düzenle">✎</button>`);
  }
  return `<div class="topbar-actions">${actions.join('')}</div>`;
}
function bottomNav() {

  const items = [
    ['wizard', '🪄', 'Sihirbaz'],
    ['program', '📋', 'Programım'],
    ['home', '🏋️', 'Antrenman'],
    ['discover', '✨', 'Keşfet'],
    ['profile', '👤', 'Profil']
  ];
  return `<nav class="bottom-nav">${items.map(([key, icon, label]) => `<button class="nav-item ${state.page === key ? 'active' : ''}" data-page="${key}"><span class="ico">${icon}</span><span>${label}</span></button>`).join('')}</nav>`;
}

function renderSignedOut() {
  return appShell(`
    <div class="hero card">
      <div class="logo-mark"><img src="/icons/icon-192.png" alt="Gym Buddy" /></div>
      <div><div class="badge">Gym Buddy Web PWA</div><h2>iPhone’da uygulama gibi kullan</h2><p>Safari’den aç, ana ekrana ekle, programını ve profil araçlarını web app olarak kullan.</p></div>
    </div>
    <div class="card">
      <div class="tabs"><button class="tab-btn ${state.authMode === 'login' ? 'active' : ''}" data-auth-mode="login">Giriş</button><button class="tab-btn ${state.authMode === 'register' ? 'active' : ''}" data-auth-mode="register">Hesap oluştur</button></div>
      ${state.authMode === 'login' ? loginForm() : registerForm()}
    </div>`);
}
function loginForm() {
  return `<form id="loginForm" class="stack">
    <div class="field"><label>E-posta veya kullanıcı ID</label><input name="loginId" autocomplete="username" placeholder="E-posta veya kullanıcı ID" required /></div>
    <div class="field"><label>Şifre</label><input name="password" type="password" autocomplete="current-password" placeholder="••••••••" required /></div>
    <button class="btn full" type="submit">GİRİŞ YAP</button>
    <button class="btn secondary full" type="button" id="googleLogin">Google ile giriş</button>
    <button class="btn ghost full" type="button" id="forgotPassword">Şifremi unuttum</button>
    <p class="small">Google giriş için Firebase Auth authorized domains içinde <b>gymbuddy-83bed.web.app</b> olmalı.</p>
  </form>`;
}
function registerForm() {
  return `<form id="registerForm" class="stack">
    <div class="field"><label>Kullanıcı ID</label><input name="username" autocomplete="username" placeholder="kullanici_id" minlength="3" maxlength="15" required /></div>
    <div class="field"><label>E-posta</label><input name="email" type="email" autocomplete="email" placeholder="ornek@mail.com" required /></div>
    <div class="field"><label>Şifre</label><input name="password" type="password" autocomplete="new-password" placeholder="En az 8 karakter, harf + rakam" required /></div>
    <button class="btn full" type="submit">HESAP OLUŞTUR</button>
  </form>`;
}
function validatePassword(password) { return password.length >= 8 && /[a-zA-ZğüşöçıİĞÜŞÖÇ]/.test(password) && /\d/.test(password); }
async function resolveLoginId(loginId) {
  await ensureFirebaseReady();
  const clean = loginId.trim();
  if (clean.includes('@')) return clean;
  const username = normalizeUsername(clean);
  const snap = await getDoc(doc(db, 'usernames', username));
  if (!snap.exists() || !snap.data().email) throw new Error('Bu kullanıcı ID bulunamadı.');
  return snap.data().email;
}

function titleMonth(value) {
  if (!value) return '';
  return value.charAt(0).toLocaleUpperCase('tr-TR') + value.slice(1);
}
function selectedDateParts(key) {
  const date = parseDateKey(key || todayKey());
  return {
    day: date.toLocaleDateString('tr-TR', { day: 'numeric' }),
    month: titleMonth(date.toLocaleDateString('tr-TR', { month: 'long' })),
    weekday: date.toLocaleDateString('tr-TR', { weekday: 'long' })
  };
}
function renderHome() {
  const routine = state.routine;
  const hasRoutine = !!routine?.days?.length;
  return appShell(`
    ${renderCalendarSection()}
    <div class="card start-workout-card">
      <h3>Antrenmanı Başlat</h3>
      <div class="spacer"></div>
      ${hasRoutine ? `<button class="btn full" id="openWorkoutDayPicker">Antrenmanı Başlat</button>` : `<button class="btn full" data-page="wizard">PROGRAM OLUŞTUR</button>`}
    </div>
  `);
}
function renderProgram() {
  const routine = state.routine;
  if (!routine?.days?.length) return appShell(`<div class="card"><h2>Programın yok</h2><p>Yeni program oluşturmak için sihirbazı kullan.</p><div class="spacer"></div><button class="btn full" data-page="wizard">PROGRAM OLUŞTUR</button></div>`);
  const editPanel = state.programEditMode
    ? `<div class="card edit-mode-card compact-edit-panel"><h3>Düzenleme modu</h3><p>Gün adını değiştirebilir, günleri tek tek silebilir ve gün sırasını oklarla düzenleyebilirsin.</p></div>`
    : '';
  const addDayCard = state.programEditMode
    ? `<button class="add-day-card" id="addRoutineDay"><span>＋</span><strong>Gün Ekle</strong><small>Rutine yeni boş gün ekle</small></button>`
    : '';
  const clearProgramCard = state.programEditMode
    ? `<button class="delete-program-card" id="clearRoutine"><span>−</span><strong>Programı Sil</strong><small>Tüm rutini kaldır</small></button>`
    : '';
  return appShell(`
    ${editPanel}
    ${routine.days.map((day, index) => dayCard(day, index)).join('')}
    ${addDayCard}
    ${clearProgramCard}
  `);
}
function dayCard(day, index) {
  const isEditing = state.programEditMode;
  if (isEditing) {
    const total = state.routine.days.length;
    const up = index > 0 ? `<button class="move-btn" data-move-day="up" data-dayindex="${index}" title="Yukarı taşı">↑</button>` : '';
    const down = index < total - 1 ? `<button class="move-btn" data-move-day="down" data-dayindex="${index}" title="Aşağı taşı">↓</button>` : '';
    return `<div class="day-edit-card-v26">
      <button class="day-remove-v26" data-remove-day="${index}" title="Bu günü sil">−</button>
      <div class="day-edit-main-v26"><div class="day-number">${index + 1}</div><div class="day-main"><strong>${escapeHtml(day.name)}</strong><span>${flattenExercises(day).length} hareket</span></div><button class="icon-btn rename-v26" data-rename-day="${index}" title="Gün adını değiştir">✎</button></div>
      <div class="day-reorder-v26">${up}${down}</div>
    </div>`;
  }
  return `<div class="day-card"><button class="day-open" data-open-day="${index}"><div class="day-number">${index + 1}</div><div class="day-main"><strong>${escapeHtml(day.name)}</strong><span>${flattenExercises(day).length} hareket</span></div></button><div class="chev">›</div></div>`;
}
function renderDayDetail() {
  const day = state.routine?.days?.[state.selectedDayIndex];
  if (!day) return appShell(`<div class="card"><h3>Gün bulunamadı</h3><button class="btn full" data-page="program">Programıma dön</button></div>`);
  return appShell(`
    <div class="card"><div class="row between"><div><h2>${escapeHtml(day.name)}</h2><p>${flattenExercises(day).length} hareket • Hazır kütüphaneden seç, videoya git, sırayı oklarla düzenle.</p></div><button class="btn small secondary" data-page="program">Geri</button></div><div class="spacer"></div><div class="grid2 detail-primary-actions"><button class="btn full" id="openAddExercise">Kütüphaneden Hareket Ekle</button><button class="btn full secondary" data-rename-day="${state.selectedDayIndex}">Gün Adını Değiştir</button></div></div>
    ${day.regions.map((region, rIndex) => regionBlock(region, rIndex, day.regions.length)).join('')}
  `);
}
function moveButtons(kind, index, total, attrs = '') {
  return `<div class="move-buttons">${index > 0 ? `<button class="move-btn" data-move-${kind}="up" ${attrs}>↑</button>` : ''}${index < total - 1 ? `<button class="move-btn" data-move-${kind}="down" ${attrs}>↓</button>` : ''}</div>`;
}
function regionBlock(region, rIndex, totalRegions) {
  return `<div class="region-card"><div class="row between"><div><h3>${escapeHtml(region.name)}</h3><p>${region.parts.reduce((s, p) => s + p.exercises.length, 0)} hareket</p></div>${moveButtons('region', rIndex, totalRegions, `data-rindex="${rIndex}"`)}</div>${region.parts.map((part, pIndex) => partBlock(part, rIndex, pIndex, region.parts.length)).join('')}</div>`;
}
function partBlock(part, rIndex, pIndex, totalParts) {
  return `<div class="part-card"><div class="row between"><div><strong>${escapeHtml(part.name)}</strong><span>${part.exercises.length} hareket</span></div>${moveButtons('part', pIndex, totalParts, `data-rindex="${rIndex}" data-pindex="${pIndex}"`)}</div><div>${part.exercises.map((ex, eIndex) => exerciseRow(ex, rIndex, pIndex, eIndex, part.exercises.length)).join('')}</div></div>`;
}
function exerciseRow(ex, rIndex, pIndex, eIndex, total) {
  const detailHtml = ex.detail ? `<span>${escapeHtml(ex.detail)}</span>` : '';
  return `<div class="exercise"><div><strong>${escapeHtml(ex.name)}</strong>${detailHtml}</div><div class="exercise-actions"><button class="icon-btn" data-exercise-info="${escapeHtml(ex.name)}" title="Bilgi">ⓘ</button>${moveButtons('exercise', eIndex, total, `data-rindex="${rIndex}" data-pindex="${pIndex}" data-eindex="${eIndex}"`)}<button class="icon-btn danger" data-delete-exercise data-rindex="${rIndex}" data-pindex="${pIndex}" data-eindex="${eIndex}">×</button></div></div>`;
}
function renderWizard() {
  if (state.wizard.mode === 'custom') return appShell(renderCustomWizard());
  if (state.wizard.mode === 'recommended') return appShell(renderRecommendedWizard());
  return appShell(`
    <div class="entry-card" id="wizardRecommended"><div class="shade"></div><div class="entry-copy"><div class="badge">Önerilen</div><h2>Program Oluşturma Sihirbazı</h2><p>Hedefini, seviyeni ve gün sayını seç; dengeli bir rutin oluşturalım.</p></div><div class="entry-arrow">›</div></div>
    <div class="entry-card alt" id="wizardCustom"><div class="shade"></div><div class="entry-copy"><div class="badge">Boş Şablon</div><h2>Kendin Oluştur</h2><p>Sadece gün sayısını seç. Boş rutin Programım’a eklensin.</p></div><div class="entry-arrow">›</div></div>
  `);
}
function renderCustomWizard() {
  return `<div class="card"><div class="row between"><div><h2>Kaç günlük bir rutin?</h2><p>Eski aynı isimli gün kayıtları temizlenip boş şablon oluşturulur.</p></div><button class="btn small secondary" id="wizardHome">Geri</button></div></div><div class="card stack">${[2,3,4,5,6].map(n => `<button class="option ${state.wizard.customDays === n ? 'active' : ''}" data-custom-days="${n}">${n} Günlük Rutin</button>`).join('')}<button class="btn full" id="createCustomRoutine">BOŞ PROGRAMI OLUŞTUR</button></div>`;
}
function renderRecommendedWizard() {
  const step = state.wizard.step;
  const maxStep = state.wizard.days === 'Haftada 3 Gün' ? 4 : 3;
  const header = `<div class="card"><div class="row between"><div><h2>${stepTitle(step)}</h2><p>ADIM ${step} / ${maxStep}</p></div><button class="btn small secondary" id="wizardBack">Geri</button></div></div>`;
  let body = '';
  if (step === 1) body = ['Haftada 2 Gün', 'Haftada 3 Gün', 'Haftada 4 Gün', 'Haftada 5 Gün', 'Haftada 6 Gün'].map(v => optionButton(v, state.wizard.days === v, 'wizard-days')).join('');
  if (step === 2) body = [['hypertrophy','Hipertrofi','Kas kütlesini büyütmek'],['strength','Güç Artışı','Ağırlıkları artırmak'],['fatLoss','Yağ Yakımı','Kardiyo destekli rutin']].map(([key,t,d]) => optionButton(t, state.wizard[key], 'wizard-goal', key, d)).join('');
  if (step === 3) body = optionButton('Erkek', !state.wizard.female, 'wizard-gender', 'male') + optionButton('Kadın', state.wizard.female, 'wizard-gender', 'female');
  if (step === 4) body = optionButton('Başlangıç Seviyesi', state.wizard.beginner, 'wizard-level', 'beginner', '3 gün Full Body') + optionButton('Tecrübeliyim', !state.wizard.beginner, 'wizard-level', 'experienced', 'Full + Upper + Lower');
  const nextText = step >= maxStep ? 'PROGRAMI OLUŞTUR' : 'İLERİ';
  return `${header}<div class="card stack">${body}<button class="btn full" id="wizardNext">${nextText}</button></div>`;
}
function stepTitle(step) { return ['','Antrenman Sıklığı','Ana Hedefin','Cinsiyetin','Tecrübe Seviyesi'][step] || 'Sihirbaz'; }
function optionButton(title, active, type, value = title, desc = '') { return `<button class="option ${active ? 'active' : ''}" data-${type}="${escapeHtml(value)}"><strong>${escapeHtml(title)}</strong>${desc ? `<span>${escapeHtml(desc)}</span>` : ''}</button>`; }

function renderDiscover() {
  return appShell(`
    <div class="discover-grid">
      ${renderDiscoverSection('program', 'Örnek Programlar', 'Hazır antrenman programlarını incele ve tek dokunuşla rutinine ekle.', state.ui.discoverProgramsExpanded)}
      ${renderDiscoverSection('recipe', 'Tarifler', 'Protein ve kalori hedefini destekleyen tarifleri incele.', state.ui.discoverRecipesExpanded)}
      ${calorieCalculatorCard({ compact: true, scope: 'discover' })}
    </div>
  `);
}
function renderDiscoverSection(type, title, desc, expanded) {
  const items = rankedItems(type);
  const shown = expanded ? items : [];
  const toggleId = type === 'program' ? 'toggleDiscoverPrograms' : 'toggleDiscoverRecipes';
  const icon = type === 'program' ? '🏋️' : '🍽️';
  return `<div class="card collapsible-card discover-section ${type === 'program' ? 'discover-program-card' : 'discover-recipe-card'}">
    <div class="row between discover-card-head"><div><span class="discover-card-icon">${icon}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(desc)}</p></div><button class="btn small secondary" id="${toggleId}">${expanded ? 'KAPAT' : 'AÇ'}</button></div>
    ${expanded ? `<div class="spacer"></div>${shown.map(item => type === 'program' ? programDiscoverRow(item) : recipeDiscoverRow(item)).join('')}` : ''}
  </div>`;
}

function rankedItems(type) {
  const source = type === 'program' ? EXAMPLE_PROGRAMS : RECIPE_LIST;
  return source.slice().sort((a, b) => a.title.localeCompare(b.title, 'tr-TR'));
}
function ratingText(summary) {
  return '';
}
function programDiscoverRow(item) {
  return `<button class="ranking-row compact-ranking" data-open-program-info="${escapeHtml(item.id)}"><div><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.level)} • ${item.days} gün</small></div><b>İncele</b></button>`;
}
function recipeDiscoverRow(item) {
  return `<button class="ranking-row compact-ranking" data-open-recipe-info="${escapeHtml(item.id)}"><div><strong>${escapeHtml(item.title)}</strong><small>${item.kcal} kcal • ${item.protein}g protein</small></div><b>İncele</b></button>`;
}

function renderCalorie() {
  return appShell(calorieCalculatorCard({ showBack: true }));
}
function renderWorkout() {
  const day = state.routine?.days?.[state.workoutDayIndex];
  if (!day) return appShell(`<div class="card"><h3>Antrenman yok</h3><button class="btn full" data-page="home">Ana ekrana dön</button></div>`);
  const exercises = flattenExercises(day);
  const done = exercises.filter(e => e.done).length;
  const grouped = (day.regions || []).map(region => {
    const partHtml = (region.parts || []).map(part => {
      const rows = (part.exercises || []).map(ex => `<label class="check-row workout-check-row ${ex.done ? 'is-done' : ''}"><input type="checkbox" data-workout-check="${ex.id}" ${ex.done ? 'checked' : ''} /><span><strong>${escapeHtml(ex.name)}</strong>${ex.detail ? `<small>${escapeHtml(ex.detail)}</small>` : ''}</span></label>`).join('');
      if (!rows) return '';
      return `<div class="workout-part"><h4>${escapeHtml(part.name)}</h4>${rows}</div>`;
    }).join('');
    if (!partHtml) return '';
    return `<div class="card workout-region-card"><div class="workout-region-head"><h3>${escapeHtml(region.name)}</h3><span>${region.parts.reduce((sum, p) => sum + (p.exercises?.length || 0), 0)} hareket</span></div>${partHtml}</div>`;
  }).join('');
  return appShell(`
    <div class="card workout-summary-card">
      <div><h2>${escapeHtml(day.name)}</h2><p><span id="workoutTimerText">${formatSeconds(state.elapsed)}</span> • <span id="workoutDoneText">${done}/${exercises.length}</span> tamamlandı</p></div>
    </div>
    ${grouped || '<div class="card"><p>Bu günde hareket yok.</p></div>'}
    <div class="card finish-workout-card"><button class="btn full danger" id="finishWorkout">İDMANI BİTİR</button></div>
  `);
}
function formatSeconds(seconds) { const m = Math.floor(seconds / 60).toString().padStart(2, '0'); const s = Math.floor(seconds % 60).toString().padStart(2, '0'); return `${m}:${s}`; }
function updateWorkoutHeader() {
  const timer = document.getElementById('workoutTimerText');
  if (timer) timer.textContent = formatSeconds(state.elapsed);
  const day = state.routine?.days?.[state.workoutDayIndex];
  const doneText = document.getElementById('workoutDoneText');
  if (day && doneText) {
    const exercises = flattenExercises(day);
    const done = exercises.filter(e => e.done).length;
    doneText.textContent = `${done}/${exercises.length}`;
  }
}
function startTimer() {
  clearInterval(state.workoutTimer);
  state.workoutTimer = setInterval(() => {
    if (state.page === 'workout' && state.workoutStartedAt) {
      state.elapsed = Math.floor((Date.now() - state.workoutStartedAt) / 1000);
      updateWorkoutHeader();
    }
  }, 1000);
}

function renderProfile() {
  const user = state.user;
  if (!user) return renderSignedOut();
  const profile = state.userProfile || {};
  const photo = localStorage.getItem(storageKey('profile_photo'));
  const displayName = profile.username || user.displayName || 'Gym Buddy';
  const themeButtons = Object.entries(ACCENT_THEMES).map(([key, theme]) => `<button class="theme-dot ${state.themeAccent === key ? 'active' : ''}" style="--dot:${theme.color}" data-theme-accent="${key}" title="${escapeHtml(theme.label)}" aria-label="${escapeHtml(theme.label)}"></button>`).join('');
  const themeExpanded = !!state.ui.profileThemeExpanded;
  const feedbackExpanded = !!state.ui.profileFeedbackExpanded;
  return appShell(`
    <div class="profile-card card profile-card-vertical">
      <label class="avatar-picker"><input id="profilePhotoInput" type="file" accept="image/*" hidden /><span class="avatar">${photo ? `<img src="${photo}" alt="Profil" />` : escapeHtml((displayName || user.email || 'GB').slice(0, 2).toUpperCase())}</span><em>Fotoğraf değiştir</em></label>
      <div class="profile-info-centered"><div class="badge ok">PWA hesabı aktif</div><div class="profile-name-row"><h2>${escapeHtml(displayName)}</h2><button class="icon-btn" id="openProfileNameEdit" title="Profil ismini düzenle">✎</button></div><p>${escapeHtml(user.email)}</p></div>
    </div>
    <div class="card stack collapsible-card profile-control-card"><div class="profile-menu-row"><h3>Renk Teması</h3><button class="btn small secondary" id="toggleProfileTheme">${themeExpanded ? 'KAPAT' : 'AÇ'}</button></div>${themeExpanded ? `<div class="theme-row theme-dots-only">${themeButtons}</div>` : ''}</div>
    ${savedProgramsHtml()}
    <div class="card stack collapsible-card profile-control-card"><div class="profile-menu-row"><h3>Öneri Gönder</h3><button class="btn small secondary" id="toggleProfileFeedback">${feedbackExpanded ? 'KAPAT' : 'AÇ'}</button></div>${feedbackExpanded ? `<form id="feedbackForm" class="stack"><div class="field"><label>Konu</label><input name="subject" placeholder="Kısa başlık" required /></div><div class="field"><label>İçerik</label><textarea name="message" rows="4" placeholder="Ne geliştirelim?" required></textarea></div><button class="btn full" type="submit">GÖNDER</button></form>` : ''}</div>
    <button class="btn full danger" id="logout">ÇIKIŞ YAP</button>
  `);
}
function render() {
  if (!state.user && state.page !== 'profile') state.page = 'profile';
  if (!state.user) { $app.innerHTML = renderSignedOut(); bindEvents(); return; }
  const pages = { home: renderHome, program: renderProgram, day: renderDayDetail, wizard: renderWizard, discover: renderDiscover, calorie: renderCalorie, workout: renderWorkout, profile: renderProfile };
  $app.innerHTML = (pages[state.page] || renderHome)();
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => setPage(btn.dataset.page)));
  document.querySelectorAll('[data-auth-mode]').forEach(btn => btn.addEventListener('click', () => { state.authMode = btn.dataset.authMode; render(); }));

  document.getElementById('loginForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await ensureFirebaseReady();
      const email = await resolveLoginId(form.get('loginId').toString());
      const cred = await signInWithEmailAndPassword(auth, email, form.get('password').toString());
    } catch (err) { showToast(err.message || 'Giriş başarısız.', true); }
  });
  document.getElementById('registerForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = normalizeUsername(form.get('username').toString());
    const email = form.get('email').toString().trim();
    const password = form.get('password').toString();
    if (username.length < 3) return showToast('Kullanıcı ID en az 3 karakter olmalı.', true);
    if (username.length > 15) return showToast('Kullanıcı ID en fazla 15 karakter olmalı.', true);
    if (!validatePassword(password)) return showToast('Şifre en az 8 karakter, 1 harf ve 1 rakam içermeli.', true);
    try {
      await ensureFirebaseReady();
      const usernameRef = doc(db, 'usernames', username);
      if ((await getDoc(usernameRef)).exists()) throw new Error('Bu kullanıcı ID alınmış.');
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: username });
      await setDoc(usernameRef, { email, uid: cred.user.uid, username, emailVerified: false, createdAt: serverTimestamp() });
      await setDoc(doc(db, 'users', cred.user.uid), { email, username, createdAt: serverTimestamp() }, { merge: true });
      showToast('Hesap oluşturuldu. Web app için mail doğrulama gönderilmedi.');
    } catch (err) { showToast(err.message || 'Hesap oluşturulamadı.', true); }
  });
  document.getElementById('googleLogin')?.addEventListener('click', async () => {
    try { await ensureFirebaseReady(); await signInWithPopup(auth, new GoogleAuthProvider()); } catch (err) { showToast(err.message || 'Google giriş başarısız.', true); }
  });
  document.getElementById('forgotPassword')?.addEventListener('click', async () => {
    const value = prompt('E-posta veya kullanıcı ID yaz:'); if (!value) return;
    try { await ensureFirebaseReady(); const email = await resolveLoginId(value); await sendPasswordResetEmail(auth, email); showToast('Şifre sıfırlama maili gönderildi.'); } catch (err) { showToast(err.message || 'Mail gönderilemedi.', true); }
  });

  document.getElementById('wizardRecommended')?.addEventListener('click', () => { state.wizard.mode = 'recommended'; state.wizard.step = 1; render(); });
  document.getElementById('wizardCustom')?.addEventListener('click', () => { state.wizard.mode = 'custom'; render(); });
  document.getElementById('wizardHome')?.addEventListener('click', () => { state.wizard.mode = 'home'; render(); });
  document.getElementById('wizardBack')?.addEventListener('click', () => { if (state.wizard.step > 1) state.wizard.step--; else state.wizard.mode = 'home'; render(); });
  document.querySelectorAll('[data-custom-days]').forEach(btn => btn.addEventListener('click', () => { state.wizard.customDays = Number(btn.dataset.customDays); render(); }));
  document.getElementById('createCustomRoutine')?.addEventListener('click', async () => { await saveRoutine(buildCustomRoutine(state.wizard.customDays)); state.wizard.mode = 'home'; setPage('program'); showToast('Boş şablon oluşturuldu.'); });
  document.querySelectorAll('[data-wizard-days]').forEach(btn => btn.addEventListener('click', () => { state.wizard.days = btn.dataset.wizardDays; render(); }));
  document.querySelectorAll('[data-wizard-goal]').forEach(btn => btn.addEventListener('click', () => { const key = btn.dataset.wizardGoal; state.wizard[key] = !state.wizard[key]; render(); }));
  document.querySelectorAll('[data-wizard-gender]').forEach(btn => btn.addEventListener('click', () => { state.wizard.female = btn.dataset.wizardGender === 'female'; render(); }));
  document.querySelectorAll('[data-wizard-level]').forEach(btn => btn.addEventListener('click', () => { state.wizard.beginner = btn.dataset.wizardLevel === 'beginner'; render(); }));
  document.getElementById('wizardNext')?.addEventListener('click', async () => {
    if (state.wizard.step === 2 && !state.wizard.hypertrophy && !state.wizard.strength && !state.wizard.fatLoss) return showToast('En az bir hedef seç.', true);
    const maxStep = state.wizard.days === 'Haftada 3 Gün' ? 4 : 3;
    if (state.wizard.step < maxStep) { state.wizard.step++; render(); return; }
    await saveRoutine(buildRecommendedRoutine()); state.wizard.mode = 'home'; state.wizard.step = 1; setPage('program'); showToast('Program oluşturuldu.');
  });

  document.querySelectorAll('[data-open-day]').forEach(btn => btn.addEventListener('click', () => { state.selectedDayIndex = Number(btn.dataset.openDay); setPage('day'); }));
  document.getElementById('toggleProgramEdit')?.addEventListener('click', () => { state.programEditMode = !state.programEditMode; render(); });
  document.getElementById('saveProgramButton')?.addEventListener('click', () => saveCurrentProgramSnapshot());
  document.getElementById('shareProgramButton')?.addEventListener('click', () => shareCurrentRoutine());
  document.querySelectorAll('[data-rename-day]').forEach(btn => btn.addEventListener('click', event => { event.stopPropagation(); openRenameDayModal(Number(btn.dataset.renameDay)); }));
  document.querySelectorAll('[data-cal-prev]').forEach(btn => btn.addEventListener('click', () => { state.calendar.monthOffset--; render(); }));
  document.querySelectorAll('[data-cal-next]').forEach(btn => btn.addEventListener('click', () => { state.calendar.monthOffset++; render(); }));
  document.querySelectorAll('[data-select-date]').forEach(btn => btn.addEventListener('click', () => { state.calendar.selectedDate = btn.dataset.selectDate; render(); }));
  document.getElementById('targetForm')?.addEventListener('submit', event => { event.preventDefault(); const dayIndex = Number(new FormData(event.currentTarget).get('dayIndex')); writeTarget(state.calendar.selectedDate, dayIndex); showToast('Hedef eklendi.'); render(); });
  document.getElementById('startSelectedWorkout')?.addEventListener('click', event => { startWorkout(Number(event.currentTarget.dataset.dayIndex || 0)); });
  document.getElementById('clearRoutine')?.addEventListener('click', async () => { if (!confirm('Program silinsin mi?')) return; await saveRoutine({ days: [] }); render(); });
  document.getElementById('addRoutineDay')?.addEventListener('click', async () => { await addRoutineDay(); });
  document.querySelectorAll('[data-remove-day]').forEach(btn => btn.addEventListener('click', async (event) => { event.stopPropagation(); await removeRoutineDayAt(Number(btn.dataset.removeDay)); }));
  document.getElementById('openAddExercise')?.addEventListener('click', () => openAddExerciseModal());
  document.getElementById('openWorkoutDayPicker')?.addEventListener('click', () => openWorkoutDayPickerModal({ mode: 'start' }));
  document.querySelectorAll('[data-add-past-log]').forEach(btn => btn.addEventListener('click', () => openWorkoutDayPickerModal({ mode: 'past', dateKey: btn.dataset.addPastLog })));
  bindMoveButtons();

  document.querySelectorAll('[data-open-program-info]').forEach(btn => btn.addEventListener('click', () => openProgramInfoModal(btn.dataset.openProgramInfo)));
  document.querySelectorAll('[data-open-recipe-info]').forEach(btn => btn.addEventListener('click', () => openRecipeInfoModal(btn.dataset.openRecipeInfo)));
  document.querySelectorAll('[data-theme-accent]').forEach(btn => btn.addEventListener('click', () => setAccentTheme(btn.dataset.themeAccent)));

  document.getElementById('toggleProfileCalorie')?.addEventListener('click', () => { state.ui.profileCalorieExpanded = !state.ui.profileCalorieExpanded; render(); });
  document.getElementById('toggleProfileTheme')?.addEventListener('click', () => { state.ui.profileThemeExpanded = !state.ui.profileThemeExpanded; render(); });
  document.getElementById('toggleProfileSaved')?.addEventListener('click', () => { state.ui.profileSavedExpanded = !state.ui.profileSavedExpanded; render(); });
  document.getElementById('toggleProfileFeedback')?.addEventListener('click', () => { state.ui.profileFeedbackExpanded = !state.ui.profileFeedbackExpanded; render(); });
  document.getElementById('toggleDiscoverPrograms')?.addEventListener('click', () => { state.ui.discoverProgramsExpanded = !state.ui.discoverProgramsExpanded; render(); });
  document.getElementById('toggleDiscoverRecipes')?.addEventListener('click', () => { state.ui.discoverRecipesExpanded = !state.ui.discoverRecipesExpanded; render(); });
  document.getElementById('toggleDiscoverCalorie')?.addEventListener('click', () => { state.ui.discoverCalorieExpanded = !state.ui.discoverCalorieExpanded; render(); });
  document.getElementById('toggleCalendarExpand')?.addEventListener('click', () => { state.calendar.expanded = !state.calendar.expanded; render(); });

  document.getElementById('calorieForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const gender = form.get('gender').toString();
    const age = Number(form.get('age'));
    const height = Number(form.get('height'));
    const weight = Number(form.get('weight'));
    const waist = form.get('waist') ? Number(form.get('waist')) : null;
    const neck = form.get('neck') ? Number(form.get('neck')) : null;
    const hip = form.get('hip') ? Number(form.get('hip')) : null;
    const activity = Number(form.get('activity'));
    const training = Number(form.get('training'));
    const goal = Number(form.get('goal'));
    if (!age || !height || !weight || age < 12 || age > 90 || height < 120 || height > 230 || weight < 35 || weight > 250) return showToast('Yaş, boy ve kilo için gerçekçi değer gir.', true);
    const bodyFat = estimateBodyFat({ gender, age, height, weight, waist, neck, hip, activity, training });
    const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
    const activityMultiplier = [1.35, 1.50, 1.68, 1.82][activity] ?? 1.50;
    const trainingBonus = [0, 0.04, 0.07][training] ?? 0.04;
    const maintenance = Math.round(bmr * (activityMultiplier + trainingBonus));
    const target = Math.round(maintenance * (1 + goal));
    const leanMass = weight * (1 - bodyFat / 100);
    const protein = Math.round(weight * (goal < 0 ? 2.0 : 1.8));
    state.calorie = { gender, age, height, weight, waist: waist || '', neck: neck || '', hip: hip || '', activity, training, goal, result: { maintenance, target, bodyFat: bodyFat.toFixed(1), leanMass: leanMass.toFixed(1), protein } };
    localStorage.setItem(storageKey('calorie'), JSON.stringify(state.calorie));
    render();
  });

  document.getElementById('startWorkout')?.addEventListener('click', event => { startWorkout(Number(event.currentTarget.dataset.dayIndex || 0)); });
  document.querySelectorAll('[data-workout-check]').forEach(box => box.addEventListener('change', () => {
    const day = state.routine.days[state.workoutDayIndex];
    const ex = flattenExercises(day).find(item => item.id === box.dataset.workoutCheck);
    if (ex) ex.done = box.checked;
    box.closest('.workout-check-row')?.classList.toggle('is-done', box.checked);
    saveRoutine(state.routine);
    updateWorkoutHeader();
  }));
  document.getElementById('finishWorkout')?.addEventListener('click', async () => {
    const day = state.routine.days[state.workoutDayIndex]; const exs = flattenExercises(day); const done = exs.filter(e => e.done).length;
    await saveWorkoutLog(day.name, state.elapsed, done, exs.length); exs.forEach(e => { e.done = false; }); await saveRoutine(state.routine); clearInterval(state.workoutTimer); state.workoutStartedAt = null; state.elapsed = 0; setPage('home'); showToast('Antrenman kaydedildi.');
  });

  document.getElementById('reloadUser')?.addEventListener('click', async () => { try { await ensureFirebaseReady(); await reload(auth.currentUser); state.user = auth.currentUser; showToast('Durum yenilendi.'); render(); } catch { showToast('Yenilenemedi.', true); } });
  document.getElementById('logout')?.addEventListener('click', async () => { if (!confirm('Çıkış yapmak istediğine emin misin?')) return; try { await ensureFirebaseReady(); await signOut(auth); } catch { firebaseNotReadyMessage(); } });
  document.getElementById('profilePhotoInput')?.addEventListener('change', event => handleProfilePhoto(event.target.files?.[0]));
  document.getElementById('openProfileNameEdit')?.addEventListener('click', () => openProfileNameModal());
  document.querySelectorAll('[data-use-saved-program]').forEach(btn => btn.addEventListener('click', () => useSavedProgram(btn.dataset.useSavedProgram)));
  document.querySelectorAll('[data-delete-saved-program]').forEach(btn => btn.addEventListener('click', () => deleteSavedProgram(btn.dataset.deleteSavedProgram)));
  document.getElementById('profileNameForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const username = normalizeUsername(new FormData(event.currentTarget).get('username').toString());
    if (username.length < 3) return showToast('Profil ismi en az 3 karakter olmalı.', true);
    if (username.length > 15) return showToast('Profil ismi en fazla 15 karakter olmalı.', true);
    try { await updateUsername(username); showToast('Profil ismi güncellendi.'); setModal(null); render(); } catch (err) { showToast(err.message || 'Profil ismi güncellenemedi.', true); }
  });
  document.getElementById('feedbackForm')?.addEventListener('submit', async event => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try {
      await ensureFirebaseReady();
      await addDoc(collection(db, 'feedback'), { subject: form.get('subject').toString(), message: form.get('message').toString(), uid: state.user.uid, email: state.user.email, source: 'pwa', createdAt: serverTimestamp() });
      event.currentTarget.reset();
      showToast('Öneri gönderildi.');
    } catch { showToast('Öneri gönderilemedi.', true); }
  });
}

async function addRoutineDay() {
  if (!state.routine) state.routine = { days: [] };
  const nextNumber = (state.routine.days?.length || 0) + 1;
  state.routine.days.push(makeDay(`Gün ${nextNumber}`, [], false, { source: isCustomRoutine() ? 'custom' : 'generated', includeDetail: !isCustomRoutine() }));
  await saveRoutine(state.routine);
  showToast(`Gün ${nextNumber} eklendi.`);
  render();
}
async function removeLastRoutineDay() {
  const days = state.routine?.days || [];
  if (days.length <= 1) return showToast('Programda en az 1 gün kalmalı.', true);
  const last = days[days.length - 1];
  if (!confirm(`${last.name} silinsin mi?`)) return;
  days.pop();
  if (state.selectedDayIndex != null && state.selectedDayIndex >= days.length) state.selectedDayIndex = days.length - 1;
  await saveRoutine(state.routine);
  showToast('Son gün silindi.');
  render();
}
async function removeRoutineDayAt(index) {
  const days = state.routine?.days || [];
  if (days.length <= 1) return showToast('Programda en az 1 gün kalmalı.', true);
  if (index < 0 || index >= days.length) return;
  const day = days[index];
  if (!confirm(`${day.name} silinsin mi?`)) return;
  days.splice(index, 1);
  if (state.selectedDayIndex != null) {
    if (state.selectedDayIndex === index) state.selectedDayIndex = null;
    else if (state.selectedDayIndex > index) state.selectedDayIndex -= 1;
  }
  await saveRoutine(state.routine);
  showToast(`${day.name} silindi.`);
  render();
}
function bindMoveButtons() {
  document.querySelectorAll('[data-exercise-info]').forEach(btn => btn.addEventListener('click', () => openExerciseInfoModal(btn.dataset.exerciseInfo)));
  document.querySelectorAll('[data-move-day]').forEach(btn => btn.addEventListener('click', async (event) => {
    event.stopPropagation();
    const list = state.routine.days; moveItem(list, Number(btn.dataset.dayindex), btn.dataset.moveDay); await saveRoutine(state.routine); render();
  }));
  document.querySelectorAll('[data-move-region]').forEach(btn => btn.addEventListener('click', async () => {
    const list = state.routine.days[state.selectedDayIndex].regions; moveItem(list, Number(btn.dataset.rindex), btn.dataset.moveRegion); await saveRoutine(state.routine); render();
  }));
  document.querySelectorAll('[data-move-part]').forEach(btn => btn.addEventListener('click', async () => {
    const list = state.routine.days[state.selectedDayIndex].regions[Number(btn.dataset.rindex)].parts; moveItem(list, Number(btn.dataset.pindex), btn.dataset.movePart); await saveRoutine(state.routine); render();
  }));
  document.querySelectorAll('[data-move-exercise]').forEach(btn => btn.addEventListener('click', async () => {
    const list = state.routine.days[state.selectedDayIndex].regions[Number(btn.dataset.rindex)].parts[Number(btn.dataset.pindex)].exercises; moveItem(list, Number(btn.dataset.eindex), btn.dataset.moveExercise); await saveRoutine(state.routine); render();
  }));
  document.querySelectorAll('[data-delete-exercise]').forEach(btn => btn.addEventListener('click', async () => {
    const part = state.routine.days[state.selectedDayIndex].regions[Number(btn.dataset.rindex)].parts[Number(btn.dataset.pindex)]; part.exercises.splice(Number(btn.dataset.eindex), 1); cleanupEmpty(); await saveRoutine(state.routine); render();
  }));
}
function moveItem(list, index, dir) {
  const target = dir === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= list.length) return;
  const [item] = list.splice(index, 1); list.splice(target, 0, item);
}
function cleanupEmpty() {
  const day = state.routine.days[state.selectedDayIndex];
  day.regions.forEach(region => { region.parts = region.parts.filter(part => part.exercises.length > 0); });
  day.regions = day.regions.filter(region => region.parts.length > 0);
}
function startWorkout(index) { state.workoutDayIndex = index; state.workoutStartedAt = Date.now(); state.elapsed = 0; setPage('workout'); startTimer(); }
function openWorkoutDayPickerModal({ mode = 'start', dateKey = todayKey() } = {}) {
  const days = state.routine?.days || [];
  if (!days.length) { showToast('Önce program oluşturmalısın.', true); return; }
  const title = mode === 'past' ? 'Geçmişe Kayıt Ekle' : 'Antrenman Günü Seç';
  const desc = mode === 'past' ? `${dateKey} tarihine hangi günü yaptığını ekle.` : 'Hangi program gününü yapacağını seç; sonra sayaç başlar.';
  setModal(`<h2>${escapeHtml(title)}</h2><p>${escapeHtml(desc)}</p><div class="day-picker-list">${days.map((day, i) => `<button class="ranking-row" data-pick-workout-day="${i}" data-picker-mode="${mode}" data-picker-date="${escapeHtml(dateKey)}"><div><strong>${escapeHtml(day.name)}</strong><span>${flattenExercises(day).length} hareket</span></div><b>Seç</b></button>`).join('')}</div><button class="btn full secondary" type="button" id="closeModal">Kapat</button>`);
}
function exerciseLibraryFiltersHtml() {
  const regions = ['Tümü', ...new Set(EXERCISE_LIBRARY.map(e => e.region))];
  const subRegions = ['Tümü', ...new Set(EXERCISE_LIBRARY
    .filter(e => state.exerciseFilter.region === 'Tümü' || e.region === state.exerciseFilter.region)
    .map(e => e.subRegion))];
  return `<form id="exerciseFilterForm" class="exercise-filter"><input id="exerciseSearch" name="query" placeholder="Hareket ara: Lat Pulldown, Row..." value="${escapeHtml(state.exerciseFilter.query)}" /><div class="grid2"><select id="exerciseRegionFilter" name="region">${regions.map(r => `<option ${state.exerciseFilter.region === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}</select><select id="exerciseSubRegionFilter" name="subRegion">${subRegions.map(d => `<option ${state.exerciseFilter.subRegion === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}</select></div><button class="btn full secondary" type="submit">FİLTRELE</button></form>`;
}
function filteredExercises() {
  const q = tr(state.exerciseFilter.query);
  return EXERCISE_LIBRARY.filter(ex => {
    const matchesQuery = !q || [ex.name, ex.region, ex.subRegion, ex.description].some(v => tr(v).includes(q));
    const matchesRegion = state.exerciseFilter.region === 'Tümü' || ex.region === state.exerciseFilter.region;
    const matchesSubRegion = state.exerciseFilter.subRegion === 'Tümü' || ex.subRegion === state.exerciseFilter.subRegion;
    return matchesQuery && matchesRegion && matchesSubRegion;
  }).sort((a, b) => a.region.localeCompare(b.region, 'tr-TR') || a.subRegion.localeCompare(b.subRegion, 'tr-TR') || a.name.localeCompare(b.name, 'tr-TR'));
}
function openAddExerciseModal() {
  const list = filteredExercises().slice(0, 80);
  const showDetailInput = selectedDayUsesExerciseDetails();
  const customNote = showDetailInput ? '' : '<p class="small manual-note">Kendin Oluştur rutinlerinde set/tekrar alt başlığı eklenmez.</p>';
  const detailInput = showDetailInput ? '<div class="field"><label>Set/Tekrar</label><input name="detail" placeholder="2 set x 8–10 tekrar" /></div>' : '<input type="hidden" name="detail" value="" />';
  setModal(`<div class="modal-head sticky-modal-head"><button class="modal-back-btn" type="button" data-close-modal>‹ Geri</button><div><h2>Hareket Kütüphanesi</h2><p>Alt bölgeye göre filtrele; hareket detayını aç, YouTube bağlantısına git ve programa ekle.</p></div></div>${exerciseLibraryFiltersHtml()}<div class="exercise-library-list">${list.map(ex => exerciseLibraryCard(ex)).join('') || '<p class="small">Sonuç yok.</p>'}</div><details class="manual-add"><summary>Özel hareket ekle</summary>${customNote}<form id="addExerciseForm" class="stack"><div class="field"><label>Hareket</label><input name="exercise" placeholder="Özel hareket adı" required /></div><div class="grid2"><div class="field"><label>Bölge</label><input name="region" placeholder="Bölge" /></div><div class="field"><label>Alt Bölge</label><input name="part" placeholder="Alt bölge" /></div></div>${detailInput}<button class="btn full" type="submit">ÖZEL HAREKETİ EKLE</button></form></details><button class="btn full secondary" type="button" id="closeModal">Kapat</button>`);
}
function exerciseLibraryCard(ex) {
  return `<div class="library-card"><div><strong>${escapeHtml(ex.name)}</strong><span>${escapeHtml(ex.region)} • ${escapeHtml(ex.subRegion)}</span><p>${escapeHtml(ex.description)}</p></div><div class="library-actions"><button class="btn small" data-add-library-exercise="${escapeHtml(ex.name)}">Ekle</button><button class="btn small secondary" data-open-library-info="${escapeHtml(ex.name)}">Bilgi</button><a class="btn small ghost" href="${escapeHtml(ex.videoUrl)}" target="_blank" rel="noopener">YouTube</a></div></div>`;
}
async function addExerciseToSelectedDayFromInfo(info, detailOverride = '') {
  const day = state.routine.days[state.selectedDayIndex];
  let region = day.regions.find(r => r.name === info.region); if (!region) { region = { id: uid(), name: info.region, parts: [] }; day.regions.push(region); }
  let part = region.parts.find(p => p.name === info.subRegion); if (!part) { part = { id: uid(), name: info.subRegion, exercises: [] }; region.parts.push(part); }
  part.exercises.push({ id: uid(), name: info.name, detail: selectedDayUsesExerciseDetails() ? (detailOverride || defaultPrescription(info.name, state.wizard.strength)) : '', done: false, videoUrl: info.videoUrl, description: info.description, region: info.region, subRegion: info.subRegion });
  await saveRoutine(state.routine); setModal(null); render(); showToast('Hareket eklendi.');
}
function openExerciseInfoModal(name) {
  const info = findExerciseInfo(name); if (!info) return;
  setModal(`<h2>${escapeHtml(info.name)}</h2><div class="info-grid"><div><span>Bölge</span><strong>${escapeHtml(info.region)}</strong></div><div><span>Alt bölge</span><strong>${escapeHtml(info.subRegion)}</strong></div></div><p>${escapeHtml(info.description)}</p><a class="btn full" href="${escapeHtml(info.videoUrl)}" target="_blank" rel="noopener">YOUTUBE'DA İZLE</a><button class="btn full secondary" type="button" id="closeModal">Kapat</button>`);
}

function buildExampleRoutineById(id) {
  if (id === 'guray-hypertrophy-max') return buildGurayHypertrophyMaxRoutine();
  if (id === 'ppl') return buildPplRoutine();
  if (id === 'upperlower') return buildUpperLowerRoutine();
  if (id === 'fatloss') {
    const routine = buildFullBodyRoutine();
    routine.days.forEach(day => day.regions.push(...buildRegionsFromExerciseNames(['Koşu Bandı (Treadmill)'], false)));
    return routine;
  }
  return buildFullBodyRoutine();
}
function openProgramInfoModal(id) {
  const item = EXAMPLE_PROGRAMS.find(p => p.id === id); if (!item) return;
  setModal(`<h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.detail)}</p><div class="info-grid"><div><span>Seviye</span><strong>${escapeHtml(item.level)}</strong></div><div><span>Gün</span><strong>${item.days}</strong></div></div><button class="btn full" data-use-program="${item.id}">PROGRAMI KULLAN</button><button class="btn full secondary" type="button" id="closeModal">Kapat</button>`);
}
function openRecipeInfoModal(id) {
  const item = RECIPE_LIST.find(r => r.id === id); if (!item) return;
  setModal(`<h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.detail)}</p><div class="info-grid"><div><span>Kalori</span><strong>${item.kcal}</strong></div><div><span>Protein</span><strong>${item.protein}g</strong></div></div><button class="btn full secondary" type="button" id="closeModal">Kapat</button>`);
}
function openRenameDayModal(index) {
  const day = state.routine?.days?.[index]; if (!day) return;
  setModal(`<h2>Gün Adını Değiştir</h2><p>Örn: Push, Pull, Full Body 1 veya kendi gün adın.</p><form id="renameDayForm" class="stack"><input type="hidden" name="index" value="${index}" /><div class="field"><label>Gün adı</label><input name="dayName" value="${escapeHtml(day.name)}" required maxlength="32" /></div><button class="btn full" type="submit">KAYDET</button><button class="btn full secondary" type="button" id="closeModal">İptal</button></form>`);
}
function openProfileNameModal() {
  const current = state.userProfile?.username || state.user?.displayName || '';
  setModal(`<h2>Profil İsmini Değiştir</h2><p>En fazla 15 karakter. Profilinde ve girişte kullanıcı ID olarak görünür.</p><form id="profileNameForm" class="stack"><div class="field"><label>Kullanıcı ID / Profil adı</label><input name="username" value="${escapeHtml(current)}" minlength="3" maxlength="15" required /></div><button class="btn full" type="submit">KAYDET</button><button class="btn full secondary" type="button" id="closeModal">İptal</button></form>`);
}
async function updateUsername(username) {
  if (!state.user) throw new Error('Önce giriş yapmalısın.');
  if (username.length > 15) throw new Error('Profil ismi en fazla 15 karakter olmalı.');
  const current = normalizeUsername(state.userProfile?.username || state.user.displayName || '');
  if (username === current) return;
  await ensureFirebaseReady();
  const usernameRef = doc(db, 'usernames', username);
  const taken = await getDoc(usernameRef);
  if (taken.exists() && taken.data().uid !== state.user.uid) throw new Error('Bu kullanıcı ID alınmış.');
  await updateProfile(state.user, { displayName: username });
  await setDoc(doc(db, 'users', state.user.uid), { username, email: state.user.email, updatedAt: serverTimestamp() }, { merge: true });
  await setDoc(usernameRef, { username, email: state.user.email, uid: state.user.uid, emailVerified: state.user.emailVerified, updatedAt: serverTimestamp() }, { merge: true });
  if (current && current !== username) {
    try {
      const oldRef = doc(db, 'usernames', current);
      const oldSnap = await getDoc(oldRef);
      if (oldSnap.exists() && oldSnap.data().uid === state.user.uid) await deleteDoc(oldRef);
    } catch (err) { console.warn('Eski kullanıcı ID silinemedi:', err); }
  }
  state.userProfile = { ...(state.userProfile || {}), username };
}

function bindModalEvents() {
  document.getElementById('closeModal')?.addEventListener('click', () => setModal(null));
  document.querySelectorAll('[data-close-modal]').forEach(btn => btn.addEventListener('click', () => setModal(null)));
  document.querySelectorAll('[data-pick-workout-day]').forEach(btn => btn.addEventListener('click', async () => { const index = Number(btn.dataset.pickWorkoutDay); const mode = btn.dataset.pickerMode; const dateKey = btn.dataset.pickerDate || todayKey(); setModal(null); if (mode === 'past') await savePastWorkoutLog(dateKey, index); else startWorkout(index); }));
  document.getElementById('exerciseFilterForm')?.addEventListener('submit', event => { event.preventDefault(); const form = new FormData(event.currentTarget); state.exerciseFilter.query = form.get('query').toString(); const previousRegion = state.exerciseFilter.region; state.exerciseFilter.region = form.get('region').toString(); state.exerciseFilter.subRegion = form.get('subRegion')?.toString() || 'Tümü'; if (previousRegion !== state.exerciseFilter.region) state.exerciseFilter.subRegion = 'Tümü'; openAddExerciseModal(); });
  document.getElementById('exerciseRegionFilter')?.addEventListener('change', event => { state.exerciseFilter.region = event.target.value; state.exerciseFilter.subRegion = 'Tümü'; openAddExerciseModal(); });
  document.getElementById('exerciseSubRegionFilter')?.addEventListener('change', event => { state.exerciseFilter.subRegion = event.target.value; openAddExerciseModal(); });
  document.querySelectorAll('[data-add-library-exercise]').forEach(btn => btn.addEventListener('click', async () => { const info = findExerciseInfo(btn.dataset.addLibraryExercise); if (info) await addExerciseToSelectedDayFromInfo(info); }));
  document.querySelectorAll('[data-open-library-info]').forEach(btn => btn.addEventListener('click', () => openExerciseInfoModal(btn.dataset.openLibraryInfo)));
  document.getElementById('renameDayForm')?.addEventListener('submit', async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const index = Number(form.get('index')); const name = form.get('dayName').toString().trim(); if (!name) return; state.routine.days[index].name = name; await saveRoutine(state.routine); setModal(null); render(); showToast('Gün adı güncellendi.'); });
  document.getElementById('profileNameForm')?.addEventListener('submit', async event => { event.preventDefault(); const username = normalizeUsername(new FormData(event.currentTarget).get('username').toString()); if (username.length < 3) return showToast('Profil ismi en az 3 karakter olmalı.', true);
    if (username.length > 15) return showToast('Profil ismi en fazla 15 karakter olmalı.', true); try { await updateUsername(username); showToast('Profil ismi güncellendi.'); setModal(null); render(); } catch (err) { showToast(err.message || 'Profil ismi güncellenemedi.', true); } });
  document.querySelectorAll('[data-use-program]').forEach(btn => btn.addEventListener('click', async () => { const item = EXAMPLE_PROGRAMS.find(p => p.id === btn.dataset.useProgram); await saveRoutine(buildExampleRoutineById(btn.dataset.useProgram)); setModal(null); setPage('program'); showToast(`${item?.title || 'Program'} eklendi.`); }));
  document.getElementById('addExerciseForm')?.addEventListener('submit', async event => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const name = form.get('exercise').toString().trim(); if (!name) return;
    const partName = form.get('part').toString().trim() || detectPart(name);
    const regionName = form.get('region').toString().trim() || detectRegion(name) || detectRegion(partName);
    const detail = selectedDayUsesExerciseDetails() ? (form.get('detail').toString().trim() || defaultPrescription(name, state.wizard.strength)) : '';
    const day = state.routine.days[state.selectedDayIndex];
    let region = day.regions.find(r => r.name === regionName); if (!region) { region = { id: uid(), name: regionName, parts: [] }; day.regions.push(region); }
    let part = region.parts.find(p => p.name === partName); if (!part) { part = { id: uid(), name: partName, exercises: [] }; region.parts.push(part); }
    part.exercises.push({ id: uid(), name, detail, done: false, region: regionName, subRegion: partName });
    await saveRoutine(state.routine); setModal(null); render(); showToast('Hareket eklendi.');
  });
}
function handleProfilePhoto(file) {
  if (!file || !state.user) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 320; const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size; const ctx = canvas.getContext('2d');
      const min = Math.min(img.width, img.height); const sx = (img.width - min) / 2; const sy = (img.height - min) / 2;
      ctx.beginPath(); ctx.arc(size/2, size/2, size/2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
      localStorage.setItem(storageKey('profile_photo'), canvas.toDataURL('image/jpeg', 0.82)); render(); showToast('Profil fotoğrafı güncellendi.');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}


/* ========================================================================
   V30 — Android uyumlu program verisi, oturum kayıtları ve paylaşım linkleri
   Bu katman mevcut V29 ekranlarını yeniden yazmadan, gerekli fonksiyonları
   geriye uyumlu biçimde genişletir.
   ======================================================================== */

const GYMBUDDY_DATA_SCHEMA_VERSION = 2;
const SHARED_PROGRAM_SCHEMA_VERSION = 1;
const SHARED_PROGRAM_COLLECTION = 'sharedPrograms';
const SHARED_PROGRAM_PATH_MATCH = location.pathname.match(/^\/p\/([^/?#]+)/i);

state.sharedProgramId = SHARED_PROGRAM_PATH_MATCH ? decodeURIComponent(SHARED_PROGRAM_PATH_MATCH[1]) : '';
state.sharedProgram = null;
state.sharedProgramStatus = state.sharedProgramId ? 'idle' : 'none';
state.sharedProgramError = '';
state.sharedShowingAuth = false;
state.workoutSession = null;
state.programSaveTimer = null;

function normalizePlanToken(value = '') {
  return String(value || '').trim().replace(/\s+/g, ' ').replace(/-/g, '–');
}

function parseExercisePlan(detail = '') {
  const raw = String(detail || '').trim();
  if (!raw) return { sets: '', reps: '', guidance: '' };

  let match = raw.match(/(\d+)\s*set\s*[x×]\s*([0-9]+(?:\s*[–-]\s*[0-9]+)?(?:\s*(?:tekrar|tkr|rep|dakika|dk))?)/i);
  if (!match) match = raw.match(/^\s*(\d+)\s*[x×]\s*([0-9]+(?:\s*[–-]\s*[0-9]+)?(?:\s*(?:tekrar|tkr|rep|dakika|dk))?)/i);
  if (!match) {
    const setOnly = raw.match(/(\d+)\s*set/i);
    return { sets: setOnly?.[1] || '', reps: '', guidance: raw };
  }

  const sets = normalizePlanToken(match[1]);
  const reps = normalizePlanToken(match[2])
    .replace(/\s*(tekrar|tkr|rep)$/i, '')
    .replace(/\s*(dakika)$/i, ' dk');
  const guidance = raw
    .replace(match[0], '')
    .replace(/^[\s•·|,:;\-–]+|[\s•·|,:;\-–]+$/g, '')
    .trim();
  return { sets, reps, guidance };
}

function exercisePlanText(exercise, { includeWeight = true, includeGuidance = true } = {}) {
  const sets = normalizePlanToken(exercise?.sets);
  const reps = normalizePlanToken(exercise?.reps);
  const weight = normalizePlanToken(exercise?.weight);
  const pieces = [];
  if (sets && reps) pieces.push(`${sets} set x ${reps} tekrar`);
  else if (sets) pieces.push(`${sets} set`);
  else if (reps) pieces.push(`${reps} tekrar`);
  if (includeWeight && weight) pieces.push(`${weight} kg`);
  if (includeGuidance && exercise?.guidance) pieces.push(String(exercise.guidance).trim());
  return pieces.join(' • ');
}

function normalizeExerciseV30(exercise = {}) {
  const parsed = parseExercisePlan(exercise.detail || '');
  const normalized = {
    ...exercise,
    id: exercise.id || uid(),
    name: String(exercise.name || 'Hareket').trim() || 'Hareket',
    sets: normalizePlanToken(exercise.sets || parsed.sets),
    reps: normalizePlanToken(exercise.reps || parsed.reps),
    weight: normalizePlanToken(exercise.weight || ''),
    guidance: String(exercise.guidance ?? parsed.guidance ?? '').trim(),
    done: false
  };
  normalized.detail = exercisePlanText(normalized, { includeWeight: false, includeGuidance: true });
  return normalized;
}

function normalizeDayV30(day = {}, index = 0) {
  const regions = Array.isArray(day.regions)
    ? day.regions.map(region => ({
        ...region,
        id: region.id || uid(),
        name: String(region.name || 'Diğer'),
        parts: Array.isArray(region.parts)
          ? region.parts.map(part => ({
              ...part,
              id: part.id || uid(),
              name: String(part.name || 'Diğer'),
              exercises: Array.isArray(part.exercises)
                ? part.exercises.map(normalizeExerciseV30)
                : []
            }))
          : []
      }))
    : buildRegionsFromExerciseNames(Array.isArray(day.exercises) ? day.exercises : []);

  return {
    ...day,
    id: day.id || uid(),
    name: String(day.name || `Gün ${index + 1}`),
    note: String(day.note || ''),
    source: day.source || 'generated',
    regions
  };
}

function normalizeRoutineV30(routine) {
  if (!routine || !Array.isArray(routine.days)) return null;
  return {
    ...routine,
    schemaVersion: GYMBUDDY_DATA_SCHEMA_VERSION,
    id: routine.id || uid(),
    title: String(routine.title || '').trim(),
    days: routine.days.map(normalizeDayV30)
  };
}

migrateRoutine = function migrateRoutineV30(routine) {
  return normalizeRoutineV30(routine);
};

const makeExerciseV29 = makeExercise;
makeExercise = function makeExerciseV30(name, strength = false, includeDetail = true) {
  return normalizeExerciseV30(makeExerciseV29(name, strength, includeDetail));
};

const makeDetailedExerciseV29 = makeDetailedExercise;
makeDetailedExercise = function makeDetailedExerciseV30(spec, strength = false, includeDetail = true) {
  return normalizeExerciseV30(makeDetailedExerciseV29(spec, strength, includeDetail));
};

const makeDayV29 = makeDay;
makeDay = function makeDayV30(name, exercises = [], strength = false, options = {}) {
  return normalizeDayV30(makeDayV29(name, exercises, strength, options));
};

const makeDetailedDayV29 = makeDetailedDay;
makeDetailedDay = function makeDetailedDayV30(name, specs = [], strength = false, options = {}) {
  return normalizeDayV30(makeDetailedDayV29(name, specs, strength, options));
};

function activeWorkoutSessionKey() { return storageKey('active_workout_session'); }
function readActiveWorkoutSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(activeWorkoutSessionKey()) || 'null');
    return raw && raw.schemaVersion === 1 ? raw : null;
  } catch { return null; }
}
function persistWorkoutSession() {
  if (!state.user || !state.workoutSession) return;
  localStorage.setItem(activeWorkoutSessionKey(), JSON.stringify(state.workoutSession));
}
function clearWorkoutSession() {
  if (state.user) localStorage.removeItem(activeWorkoutSessionKey());
  state.workoutSession = null;
  state.workoutStartedAt = null;
  state.workoutDayIndex = null;
  state.elapsed = 0;
  clearInterval(state.workoutTimer);
}
function sessionExerciseById(exerciseId) {
  return state.workoutSession?.exercises?.find(item => item.exerciseId === exerciseId) || null;
}
function buildWorkoutSession(day, dayIndex) {
  return {
    schemaVersion: 1,
    id: uid(),
    date: todayKey(),
    dayIndex,
    dayId: day.id,
    dayName: day.name,
    startedAt: Date.now(),
    note: '',
    exercises: flattenExercises(day).map(ex => ({
      exerciseId: ex.id,
      name: ex.name,
      sets: ex.sets || '',
      reps: ex.reps || '',
      weight: ex.weight || '',
      done: false
    }))
  };
}

loadRoutine = async function loadRoutineV30() {
  if (!state.user) {
    state.routine = null;
    state.workoutSession = null;
    return;
  }
  try {
    const local = localStorage.getItem(storageKey('routine'));
    state.routine = local ? normalizeRoutineV30(JSON.parse(local)) : { schemaVersion: GYMBUDDY_DATA_SCHEMA_VERSION, id: uid(), title: '', days: [] };
  } catch {
    state.routine = { schemaVersion: GYMBUDDY_DATA_SCHEMA_VERSION, id: uid(), title: '', days: [] };
  }
  localStorage.setItem(storageKey('routine'), JSON.stringify(state.routine));

  state.workoutSession = readActiveWorkoutSession();
  if (state.workoutSession) {
    state.workoutDayIndex = Number(state.workoutSession.dayIndex);
    state.workoutStartedAt = Number(state.workoutSession.startedAt) || Date.now();
    state.elapsed = Math.max(0, Math.floor((Date.now() - state.workoutStartedAt) / 1000));
  }
};

saveRoutine = async function saveRoutineV30(routine = state.routine) {
  const normalized = normalizeRoutineV30(routine) || { schemaVersion: GYMBUDDY_DATA_SCHEMA_VERSION, id: uid(), title: '', days: [] };
  state.routine = normalized;
  if (!state.user) return;
  localStorage.setItem(storageKey('routine'), JSON.stringify(normalized));
};

saveWorkoutLog = async function saveWorkoutLogV30(dayName, seconds, doneCount, totalCount, dateKey = todayKey(), manual = false, details = {}) {
  if (!state.user) return;
  const key = dateKey || todayKey();
  const payload = {
    schemaVersion: 2,
    dayName,
    seconds: Number(seconds) || 0,
    doneCount: Number(doneCount) || 0,
    totalCount: Number(totalCount) || 0,
    date: key,
    manual: !!manual,
    note: String(details.note || ''),
    exercises: Array.isArray(details.exercises) ? details.exercises.map(item => ({
      name: String(item.name || ''),
      sets: String(item.sets || ''),
      reps: String(item.reps || ''),
      weight: String(item.weight || ''),
      done: item.done !== false
    })) : [],
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(workoutLogKey(key), JSON.stringify(payload));
};

savePastWorkoutLog = async function savePastWorkoutLogV30(dateKey, dayIndex) {
  const day = state.routine?.days?.[dayIndex];
  if (!day) return;
  const exercises = flattenExercises(day).map(ex => ({
    name: ex.name,
    sets: ex.sets || '',
    reps: ex.reps || '',
    weight: ex.weight || '',
    done: true
  }));
  await saveWorkoutLog(day.name, 0, exercises.length, exercises.length, dateKey, true, { exercises, note: '' });
  showToast('Geçmiş antrenman kaydı eklendi.');
  render();
};

function uniqueSavedProgramTitle(title, items, excludeId = '') {
  const clean = String(title || 'Program').trim() || 'Program';
  const used = new Set(items.filter(item => item.id !== excludeId).map(item => tr(item.title)));
  if (!used.has(tr(clean))) return clean;
  let suffix = 2;
  while (used.has(tr(`${clean} (${suffix})`))) suffix += 1;
  return `${clean} (${suffix})`;
}

const readSavedProgramsV29 = readSavedPrograms;
readSavedPrograms = function readSavedProgramsV30() {
  const raw = readSavedProgramsV29();
  if (!Array.isArray(raw)) return [];
  return raw.map(item => ({
    ...item,
    title: String(item.title || 'Program'),
    routine: normalizeRoutineV30(item.routine || { title: item.title || '', days: item.days || [] }),
    days: undefined
  }));
};

saveCurrentProgramSnapshot = function saveCurrentProgramSnapshotV30() {
  if (!state.routine?.days?.length) { showToast('Kaydedilecek program yok.', true); return; }
  const items = readSavedPrograms();
  const defaultName = state.routine.title || routineSummaryName();
  const requested = (prompt('Kaydedilecek program adı:', defaultName) || '').trim();
  if (!requested) return;
  const duplicate = items.find(item => tr(item.title) === tr(requested));
  if (duplicate && !confirm(`${requested} adlı kayıt güncellensin mi?`)) {
    showToast('Program adı benzersiz olmalı.', true);
    return;
  }
  const routine = normalizeRoutineV30(deepCopy(state.routine));
  routine.title = requested;
  state.routine.title = requested;
  const entry = {
    id: duplicate?.id || uid(),
    title: requested,
    routine,
    shareId: duplicate?.shareId || '',
    savedAt: new Date().toISOString()
  };
  const next = items.filter(item => item.id !== entry.id);
  next.unshift(entry);
  writeSavedPrograms(next.slice(0, 30));
  saveRoutine(state.routine);
  showToast(duplicate ? 'Kayıtlı program güncellendi.' : 'Program profile kaydedildi.');
  render();
};

useSavedProgram = async function useSavedProgramV30(id) {
  const item = readSavedPrograms().find(program => program.id === id);
  if (!item) return;
  if (!confirm(`${item.title} aktif program olsun mu?`)) return;
  const routine = normalizeRoutineV30(deepCopy(item.routine));
  routine.title = item.title;
  await saveRoutine(routine);
  setPage('program');
  showToast('Kaydedilen program aktif edildi.');
};

savedProgramsHtml = function savedProgramsHtmlV30() {
  const items = readSavedPrograms();
  const expanded = !!state.ui.profileSavedExpanded;
  const body = !items.length
    ? `<p>Programım ekranındaki kaydet ikonuyla rutinlerini burada saklayabilirsin.</p>`
    : items.map(item => `<div class="saved-program-row"><div><strong>${escapeHtml(item.title)}</strong><span>${item.routine?.days?.length || 0} gün • ${new Date(item.savedAt).toLocaleDateString('tr-TR')}</span></div><div class="row"><button class="btn small" data-use-saved-program="${escapeHtml(item.id)}">Aç</button><button class="btn small danger" data-delete-saved-program="${escapeHtml(item.id)}">Sil</button></div></div>`).join('');
  return `<div class="card stack saved-programs-card collapsible-card profile-control-card">
    <div class="profile-menu-row"><h3>Kaydettiğim Programlar</h3><button class="btn small secondary" id="toggleProfileSaved">${expanded ? 'KAPAT' : 'AÇ'}</button></div>
    ${expanded ? body : ''}
  </div>`;
};

function sharedPlanText(exercise) {
  return exercisePlanText(exercise, { includeWeight: false, includeGuidance: false });
}
function encodeSharedValue(value) { return encodeURIComponent(String(value || '')); }
function buildSharedDayPayload(day, order) {
  const exercises = flattenExercises(day);
  return {
    displayName: day.name,
    order,
    exercises: exercises.map(ex => ex.name),
    details: exercises.map(ex => `${ex.name}::${sharedPlanText(ex)}`).join('||'),
    inputs: exercises.map(ex => [ex.name, ex.sets || '', ex.reps || '', '', ''].map(encodeSharedValue).join('::')).join('||')
  };
}

routineShareText = function routineShareTextV30(routine = state.routine) {
  const days = routine?.days || [];
  if (!days.length) return 'GymBuddy programı boş.';
  const title = routine.title || routineSummaryName(routine);
  return `${title}\n\n` + days.map((day, index) => {
    const exercises = flattenExercises(day).map(ex => {
      const plan = sharedPlanText(ex);
      return `- ${ex.name}${plan ? ` — ${plan}` : ''}`;
    }).join('\n');
    return `${index + 1}. ${day.name}\n${exercises || '- Hareket yok'}`;
  }).join('\n\n') + '\n\nBu program GymBuddy ile paylaşıldı.';
};

async function copyTextV30(value) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const input = document.createElement('textarea');
  input.value = value;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  const ok = document.execCommand('copy');
  input.remove();
  if (!ok) throw new Error('Kopyalama desteklenmiyor.');
}

shareCurrentRoutine = async function shareCurrentRoutineV30() {
  if (!state.routine?.days?.length) { showToast('Paylaşılacak program yok.', true); return; }
  if (!state.user) {
    state.page = 'profile';
    render();
    showToast('Bağlantı oluşturmak için giriş yapmalısın.', true);
    return;
  }
  try {
    await ensureFirebaseReady();
    const name = String(state.routine.title || routineSummaryName()).slice(0, 100);
    const ownerName = String(state.userProfile?.userId || state.userProfile?.username || state.user.displayName || 'GymBuddy kullanıcısı').slice(0, 100);
    const days = state.routine.days.map(buildSharedDayPayload);
    const result = await addDoc(collection(db, SHARED_PROGRAM_COLLECTION), {
      schemaVersion: SHARED_PROGRAM_SCHEMA_VERSION,
      name,
      ownerUid: state.user.uid,
      ownerName,
      dayCount: days.length,
      days,
      createdAt: serverTimestamp()
    });
    const url = `${location.origin}/p/${result.id}`;
    const text = routineShareText();
    setModal(`<h2>Program bağlantısı hazır</h2><p>Bu bağlantı Android uygulamasında veya GymBuddy PWA'da aynı program önizlemesini açar.</p><div class="share-link-box">${escapeHtml(url)}</div><button class="btn full" id="copyCreatedShareLink" data-share-url="${escapeHtml(url)}">BAĞLANTIYI KOPYALA</button><button class="btn full secondary" id="nativeShareCreatedLink" data-share-url="${escapeHtml(url)}" data-share-text="${escapeHtml(text)}">PAYLAŞ</button><button class="btn full ghost" type="button" id="closeModal">Kapat</button>`);
  } catch (err) {
    console.error('Program bağlantısı oluşturulamadı:', err);
    showToast(err.message || 'Program bağlantısı oluşturulamadı.', true);
  }
};

function safeDecodeShared(value) {
  try { return decodeURIComponent(String(value || '')); } catch { return String(value || ''); }
}
function parseSharedInputs(raw) {
  const map = new Map();
  String(raw || '').split('||').filter(Boolean).forEach(entry => {
    const parts = entry.split('::').map(safeDecodeShared);
    if (parts[0]) map.set(parts[0], { sets: parts[1] || '', reps: parts[2] || '' });
  });
  return map;
}
function parseSharedDetails(raw) {
  const map = new Map();
  String(raw || '').split('||').filter(Boolean).forEach(entry => {
    const index = entry.indexOf('::');
    if (index > -1) map.set(entry.slice(0, index), entry.slice(index + 2));
  });
  return map;
}
function sharedDocumentToRoutine(data = {}) {
  const rawDays = Array.isArray(data.days) ? data.days.slice() : [];
  rawDays.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const days = rawDays.map((sharedDay, dayIndex) => {
    const inputMap = parseSharedInputs(sharedDay.inputs);
    const detailMap = parseSharedDetails(sharedDay.details);
    const specs = (Array.isArray(sharedDay.exercises) ? sharedDay.exercises : []).map(name => ({ name, detail: detailMap.get(name) || '' }));
    const day = makeDetailedDay(sharedDay.displayName || `Gün ${dayIndex + 1}`, specs, false, { source: 'shared' });
    flattenExercises(day).forEach(ex => {
      const input = inputMap.get(ex.name) || {};
      const parsed = parseExercisePlan(detailMap.get(ex.name) || ex.detail);
      ex.sets = input.sets || parsed.sets || ex.sets || '';
      ex.reps = input.reps || parsed.reps || ex.reps || '';
      ex.weight = '';
      ex.guidance = parsed.guidance || ex.guidance || '';
      ex.detail = exercisePlanText(ex, { includeWeight: false, includeGuidance: true });
    });
    day.note = '';
    return day;
  });
  return normalizeRoutineV30({
    schemaVersion: GYMBUDDY_DATA_SCHEMA_VERSION,
    id: uid(),
    title: String(data.name || 'Paylaşılan GymBuddy Programı'),
    source: 'shared',
    days
  });
}

async function ensureSharedProgramLoaded() {
  if (!state.sharedProgramId || ['loading', 'loaded', 'error'].includes(state.sharedProgramStatus)) return;
  state.sharedProgramStatus = 'loading';
  try {
    await ensureFirebaseReady();
    const snapshot = await getDoc(doc(db, SHARED_PROGRAM_COLLECTION, state.sharedProgramId));
    if (!snapshot.exists()) throw new Error('Bu paylaşım kaldırılmış veya bağlantı hatalı olabilir.');
    const data = snapshot.data();
    if (Number(data.schemaVersion || 1) !== SHARED_PROGRAM_SCHEMA_VERSION) throw new Error('Bu program biçimi henüz desteklenmiyor.');
    const routine = sharedDocumentToRoutine(data);
    if (!routine.days.length) throw new Error('Paylaşılan programda görüntülenecek gün bulunmuyor.');
    state.sharedProgram = {
      shareId: state.sharedProgramId,
      name: String(data.name || routine.title),
      ownerName: String(data.ownerName || 'GymBuddy kullanıcısı'),
      routine
    };
    state.sharedProgramStatus = 'loaded';
    document.title = `${state.sharedProgram.name} • GymBuddy`;
  } catch (err) {
    state.sharedProgramStatus = 'error';
    state.sharedProgramError = err.message || 'Program yüklenemedi.';
  }
  render();
}

function sharedProgramDaysHtml(routine) {
  return routine.days.map((day, index) => `<div class="shared-day-card"><div class="shared-day-head"><span>${index + 1}</span><div><strong>${escapeHtml(day.name)}</strong><small>${flattenExercises(day).length} hareket</small></div></div><div class="shared-exercise-list">${flattenExercises(day).map(ex => `<div><strong>${escapeHtml(ex.name)}</strong><span>${escapeHtml(sharedPlanText(ex) || 'Set ve tekrar belirtilmemiş')}</span></div>`).join('') || '<p>Hareket eklenmemiş.</p>'}</div></div>`).join('');
}

function renderSharedProgram() {
  if (state.sharedProgramStatus === 'error') {
    return appShell(`<div class="card shared-hero"><div class="badge">PAYLAŞILAN PROGRAM</div><h2>Program açılamadı</h2><p>${escapeHtml(state.sharedProgramError)}</p><button class="btn full secondary" id="retrySharedProgram">TEKRAR DENE</button></div>`);
  }
  if (state.sharedProgramStatus !== 'loaded' || !state.sharedProgram) {
    return appShell(`<div class="card shared-hero"><div class="badge">PAYLAŞILAN PROGRAM</div><h2>Program yükleniyor</h2><p>Günler ve hareketler Firestore'dan alınıyor…</p><div class="shared-loading"></div></div>`);
  }
  const shared = state.sharedProgram;
  const authActions = state.user
    ? `<div class="grid2 shared-main-actions"><button class="btn full" id="saveSharedProgram">PROGRAMI KAYDET</button><button class="btn full secondary" id="activateSharedProgram">AKTİF OLARAK KULLAN</button></div>`
    : `<button class="btn full" id="loginForSharedProgram">KAYDETMEK İÇİN GİRİŞ YAP</button>`;
  return appShell(`
    <div class="card shared-hero"><div class="badge">GYMBUDDY • PAYLAŞILAN PROGRAM</div><h2>${escapeHtml(shared.name)}</h2><p>${escapeHtml(shared.ownerName)} tarafından paylaşıldı • ${shared.routine.days.length} gün</p>${authActions}<div class="grid2 shared-secondary-actions"><a class="btn full ghost" href="gymbuddy://program/${encodeURIComponent(shared.shareId)}">GYMBUDDY'DE AÇ</a><button class="btn full ghost" id="copySharedProgramText">METNİ KOPYALA</button></div></div>
    ${sharedProgramDaysHtml(shared.routine)}
    <div class="card privacy-card"><strong>Gizlilik</strong><p>Bu bağlantıda yalnızca program adı, günler, hareketler, set ve tekrarlar bulunur. Kilo ve kişisel notlar paylaşılmaz.</p></div>
  `);
}

async function saveSharedProgramToLibrary() {
  const shared = state.sharedProgram;
  if (!shared || !state.user) return;
  const items = readSavedPrograms();
  if (items.some(item => item.shareId === shared.shareId)) {
    showToast('Bu paylaşım daha önce kaydedilmiş.');
    return;
  }
  const title = uniqueSavedProgramTitle(shared.name, items);
  const routine = normalizeRoutineV30(deepCopy(shared.routine));
  routine.title = title;
  items.unshift({ id: uid(), title, routine, shareId: shared.shareId, savedAt: new Date().toISOString() });
  writeSavedPrograms(items.slice(0, 30));
  showToast(`${title} kayıtlı programlara eklendi.`);
}

async function activateSharedProgramV30() {
  const shared = state.sharedProgram;
  if (!shared || !state.user) return;
  const routine = normalizeRoutineV30(deepCopy(shared.routine));
  routine.title = shared.name;
  await saveRoutine(routine);
  history.replaceState({}, '', '/');
  state.sharedProgramId = '';
  state.sharedProgram = null;
  state.sharedProgramStatus = 'none';
  state.page = 'program';
  render();
  showToast(`${routine.title} aktif program yapıldı.`);
}

// Mevcut içerikleri koruyarak Android'deki son tarifleri ekle.
[
  {
    id: 'proteinli-muzlu-shake', title: 'Proteinli Muzlu Shake', desc: 'Muz, süt, whey, yulaf ve fıstık ezmesiyle pratik içecek.', kcal: 450, protein: 35, duration: '5 dk',
    ingredients: ['1 büyük muz', '300 ml yarım yağlı süt', '1 ölçek (30 g) whey', '3 yemek kaşığı yulaf', '1 tatlı kaşığı fıstık ezmesi', 'İsteğe bağlı buz ve tarçın'],
    preparation: 'Tüm malzemeleri blenderda 45–60 saniye pürüzsüz olana kadar karıştır. Daha koyu kıvam için sütü azaltabilir, daha ferah içim için buz ekleyebilirsin.',
    detail: 'Antrenman sonrasında veya hızlı kahvaltıda kullanılabilecek yüksek proteinli shake.'
  },
  {
    id: 'yulafli-protein-pankek', title: 'Yulaflı Protein Pankek', desc: 'Muz, yumurta, yulaf ve whey ile proteinli pankek.', kcal: 540, protein: 44, duration: '15 dk',
    ingredients: ['1 orta boy muz', '2 yumurta', '40 g yulaf', '1 ölçek whey', '50 ml süt', '1 çay kaşığı kabartma tozu', 'Tarçın'],
    preparation: 'Malzemeleri blenderda karıştır. Orta-düşük ateşte küçük pankekler hâlinde pişir; yüzeyde kabarcıklar oluşunca çevir.',
    detail: 'Kahvaltı veya antrenman öncesi için dengeli protein ve karbonhidrat seçeneği.'
  },
  {
    id: 'cikolatali-protein-puding', title: 'Çikolatalı Protein Puding', desc: 'Yoğurt, whey ve kakao ile pişirmeden hazırlanan tatlı.', kcal: 310, protein: 45, duration: '5 dk',
    ingredients: ['200 g süzme yoğurt veya skyr', '1 ölçek çikolatalı whey', '1 yemek kaşığı kakao', '60–80 ml süt', 'Bir tutam tuz', 'İsteğe bağlı meyve'],
    preparation: 'Yoğurt, whey, kakao ve sütün yarısını karıştır. Kıvam için kalan sütü azar azar ekle ve 10–15 dakika buzdolabında beklet.',
    detail: 'Tatlı ihtiyacını yüksek proteinle karşılayan pratik bir alternatif.'
  },
  {
    id: 'yogurtlu-protein-bowl', title: 'Yoğurtlu Protein Bowl', desc: 'Yoğurt, whey, yulaf, meyve ve fıstık ezmesi.', kcal: 500, protein: 50, duration: '5 dk',
    ingredients: ['250 g yüksek proteinli yoğurt', '25 g whey', '30 g yulaf', '100 g meyve', '10 g fıstık ezmesi', 'Tarçın'],
    preparation: 'Yoğurt ve whey’i topaksız karıştır. Yulafı ekleyip kısa süre beklet; meyve, fıstık ezmesi ve tarçınla tamamla.',
    detail: 'Kahvaltı veya ara öğün için yüksek proteinli, kolay kişiselleştirilen bowl.'
  }
].forEach(recipe => {
  if (!RECIPE_LIST.some(item => item.id === recipe.id)) RECIPE_LIST.push(recipe);
});

[
  { id: 'baslangic-5x5', title: 'Başlangıç 5x5', desc: 'Temel hareketlerle kuvvet ve teknik geliştiren 3 günlük plan.', level: 'Başlangıç', days: 3, detail: 'Squat, press, row ve deadlift merkezli sade bir güç başlangıç programı.' },
  { id: 'guc-4-gun', title: 'Güç Antrenmanı • 4 Gün', desc: 'Üst ve alt vücut güç günlerini ayıran 4 günlük plan.', level: 'Orta', days: 4, detail: 'Ana hareketlerde düşük tekrar, yardımcılarda kontrollü hacim kullanır.' },
  { id: 'kardiyo-severler', title: 'Kardiyo Severler', desc: 'Kondisyon, core ve kısa kuvvet dokunuşlarını birleştiren plan.', level: 'Genel', days: 3, detail: 'Koşu bandı, bisiklet, eliptik ve core egzersizleriyle kondisyon odaklıdır.' },
  { id: 'kalca-odakli-bacak-2', title: 'Kalça Odaklı Bacak • 2 Gün', desc: 'Kalça ve arka bacak gelişimine öncelik veren iki günlük plan.', level: 'Orta', days: 2, detail: 'Hip thrust, RDL, split squat ve abduction hareketlerini dengeler.' }
].forEach(program => {
  if (!EXAMPLE_PROGRAMS.some(item => item.id === program.id)) EXAMPLE_PROGRAMS.push(program);
});

function buildStarting5x5Routine() {
  return normalizeRoutineV30({ title: 'Başlangıç 5x5', source: 'example', days: [
    makeDetailedDay('Gün A', [
      { name: 'Squat', detail: '5x5' }, { name: 'Bench Press', detail: '5x5' }, { name: 'Barbell Row', detail: '5x5' }
    ]),
    makeDetailedDay('Gün B', [
      { name: 'Squat', detail: '5x5' }, { name: 'Barbell Overhead Press', detail: '5x5' }, { name: 'Deadlift', detail: '1x5' }
    ]),
    makeDetailedDay('Gün A 2', [
      { name: 'Squat', detail: '5x5' }, { name: 'Bench Press', detail: '5x5' }, { name: 'Barbell Row', detail: '5x5' }
    ])
  ] });
}
function buildStrength4Routine() {
  return normalizeRoutineV30({ title: 'Güç Antrenmanı • 4 Gün', source: 'example', days: [
    makeDetailedDay('Upper Güç 1', [{ name: 'Bench Press', detail: '4x4–6' }, { name: 'Barbell Row', detail: '4x4–6' }, { name: 'Barbell Overhead Press', detail: '3x5–6' }, { name: 'Lat Pulldown', detail: '3x6–8' }]),
    makeDetailedDay('Lower Güç 1', [{ name: 'Squat', detail: '4x4–6' }, { name: 'Barbell Romanian Deadlift', detail: '3x5–6' }, { name: 'Leg Press', detail: '3x6–8' }, { name: 'Standing Calf Raise', detail: '3x8–10' }]),
    makeDetailedDay('Upper Güç 2', [{ name: 'Incline Bench Press', detail: '4x5–6' }, { name: 'Chest Supported Machine Row', detail: '4x5–6' }, { name: 'Machine Overhead Press', detail: '3x6–8' }, { name: 'Pull Up', detail: '3x6–8' }]),
    makeDetailedDay('Lower Güç 2', [{ name: 'Deadlift', detail: '3x3–5' }, { name: 'Hack Squat', detail: '3x6–8' }, { name: 'Seated Leg Curl', detail: '3x6–8' }, { name: 'Seated Calf Raise', detail: '3x8–10' }])
  ] });
}
function buildCardioLoversRoutine() {
  return normalizeRoutineV30({ title: 'Kardiyo Severler', source: 'example', days: [
    makeDetailedDay('Interval + Core', [{ name: 'Koşu Bandı (Treadmill)', detail: '1x20 dk • Interval' }, { name: 'Mountain Climber', detail: '3x30' }, { name: 'Plank', detail: '3x45' }]),
    makeDetailedDay('Düşük Darbe', [{ name: 'Eliptik Bisiklet (Elliptical)', detail: '1x30 dk' }, { name: 'Kondisyon Bisikleti', detail: '1x15 dk' }, { name: 'Rope Crunch', detail: '3x12' }]),
    makeDetailedDay('Merdiven + Full Body', [{ name: 'Merdiven Makinesi (Stairmaster)', detail: '1x20 dk' }, { name: 'Goblet Squat', detail: '3x12' }, { name: 'Push Up', detail: '3x10–15' }])
  ] });
}
function buildGlute2Routine() {
  return normalizeRoutineV30({ title: 'Kalça Odaklı Bacak • 2 Gün', source: 'example', days: [
    makeDetailedDay('Glute Güç', [{ name: 'Barbell Hip Thrust', detail: '4x6–8' }, { name: 'Barbell Romanian Deadlift', detail: '3x8–10' }, { name: 'Bulgarian Split Squat', detail: '3x8–10' }, { name: 'Hip Abduction Machine', detail: '3x12–15' }]),
    makeDetailedDay('Glute Hacim', [{ name: 'Leg Press', detail: '4x10–12' }, { name: 'Dumbbell Step Up', detail: '3x10–12' }, { name: 'Cable Glute Kickback', detail: '3x12–15' }, { name: 'Seated Leg Curl', detail: '3x10–12' }])
  ] });
}

const buildExampleRoutineByIdV29 = buildExampleRoutineById;
buildExampleRoutineById = function buildExampleRoutineByIdV30(id) {
  if (id === 'baslangic-5x5') return buildStarting5x5Routine();
  if (id === 'guc-4-gun') return buildStrength4Routine();
  if (id === 'kardiyo-severler') return buildCardioLoversRoutine();
  if (id === 'kalca-odakli-bacak-2') return buildGlute2Routine();
  const routine = normalizeRoutineV30(buildExampleRoutineByIdV29(id));
  const item = EXAMPLE_PROGRAMS.find(program => program.id === id);
  if (routine && item) routine.title = item.title;
  return routine;
};

openRecipeInfoModal = function openRecipeInfoModalV30(id) {
  const item = RECIPE_LIST.find(recipe => recipe.id === id);
  if (!item) return;
  const ingredients = Array.isArray(item.ingredients)
    ? `<div class="recipe-section"><h3>Malzemeler</h3><ul>${item.ingredients.map(value => `<li>${escapeHtml(value)}</li>`).join('')}</ul></div>`
    : '';
  const preparation = item.preparation
    ? `<div class="recipe-section"><h3>Hazırlanış</h3><p>${escapeHtml(item.preparation)}</p></div>`
    : '';
  setModal(`<h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.detail || item.desc || '')}</p><div class="info-grid"><div><span>Kalori</span><strong>${item.kcal} kcal</strong></div><div><span>Protein</span><strong>${item.protein}g</strong></div>${item.duration ? `<div><span>Süre</span><strong>${escapeHtml(item.duration)}</strong></div>` : ''}</div>${ingredients}${preparation}<button class="btn full secondary" type="button" id="closeModal">Kapat</button>`);
};

exerciseRow = function exerciseRowV30(ex, rIndex, pIndex, eIndex, total) {
  const plan = exercisePlanText(ex, { includeWeight: true, includeGuidance: true });
  return `<div class="exercise exercise-v30"><div class="exercise-v30-main"><div><strong>${escapeHtml(ex.name)}</strong>${plan ? `<span>${escapeHtml(plan)}</span>` : '<span>Set, tekrar ve kilo ekleyebilirsin.</span>'}</div><div class="exercise-actions"><button class="icon-btn" data-exercise-info="${escapeHtml(ex.name)}" title="Bilgi">ⓘ</button>${moveButtons('exercise', eIndex, total, `data-rindex="${rIndex}" data-pindex="${pIndex}" data-eindex="${eIndex}"`)}<button class="icon-btn danger" data-delete-exercise data-rindex="${rIndex}" data-pindex="${pIndex}" data-eindex="${eIndex}">×</button></div></div><div class="exercise-plan-grid"><label><span>Set</span><input inputmode="numeric" maxlength="3" value="${escapeHtml(ex.sets || '')}" data-program-field="sets" data-exercise-id="${escapeHtml(ex.id)}" placeholder="3" /></label><label><span>Tekrar / Süre</span><input maxlength="16" value="${escapeHtml(ex.reps || '')}" data-program-field="reps" data-exercise-id="${escapeHtml(ex.id)}" placeholder="8–10" /></label><label><span>Kilo (kg)</span><input inputmode="decimal" maxlength="8" value="${escapeHtml(ex.weight || '')}" data-program-field="weight" data-exercise-id="${escapeHtml(ex.id)}" placeholder="0" /></label></div></div>`;
};

renderDayDetail = function renderDayDetailV30() {
  const day = state.routine?.days?.[state.selectedDayIndex];
  if (!day) return appShell(`<div class="card"><h3>Gün bulunamadı</h3><button class="btn full" data-page="program">Programıma dön</button></div>`);
  return appShell(`
    <div class="card"><div class="row between"><div><h2>${escapeHtml(day.name)}</h2><p>${flattenExercises(day).length} hareket • Set, tekrar ve kilo değerleri cihazında saklanır.</p></div><button class="btn small secondary" data-page="program">Geri</button></div><div class="spacer"></div><div class="grid2 detail-primary-actions"><button class="btn full" id="openAddExercise">Kütüphaneden Hareket Ekle</button><button class="btn full secondary" data-rename-day="${state.selectedDayIndex}">Gün Adını Değiştir</button></div></div>
    ${day.regions.map((region, rIndex) => regionBlock(region, rIndex, day.regions.length)).join('')}
    <div class="card day-note-card"><h3>Program Notu</h3><p>Bu not yalnızca bu program gününde kalır ve paylaşım bağlantısına eklenmez.</p><textarea id="programDayNote" rows="4" maxlength="1200" placeholder="Bu gün için tempo, sıra veya kişisel hatırlatma…">${escapeHtml(day.note || '')}</textarea><small id="programDayNoteStatus">Değişiklikler otomatik kaydedilir.</small></div>
  `);
};

function renderWorkoutExerciseRow(ex, sessionItem) {
  return `<div class="workout-exercise-v30 ${sessionItem?.done ? 'is-done' : ''}" data-session-exercise-row="${escapeHtml(ex.id)}"><div class="row between"><label class="workout-check-v30"><input type="checkbox" data-session-check="${escapeHtml(ex.id)}" ${sessionItem?.done ? 'checked' : ''} /><span><strong>${escapeHtml(ex.name)}</strong><small>${escapeHtml(exercisePlanText(ex, { includeWeight: true, includeGuidance: true }) || 'Plan girilmemiş')}</small></span></label><button class="icon-btn" type="button" data-exercise-info="${escapeHtml(ex.name)}" title="Bilgi">ⓘ</button></div><div class="exercise-plan-grid workout-plan-grid"><label><span>Set</span><input maxlength="3" inputmode="numeric" data-session-field="sets" data-exercise-id="${escapeHtml(ex.id)}" value="${escapeHtml(sessionItem?.sets || '')}" /></label><label><span>Tekrar / Süre</span><input maxlength="16" data-session-field="reps" data-exercise-id="${escapeHtml(ex.id)}" value="${escapeHtml(sessionItem?.reps || '')}" /></label><label><span>Kilo (kg)</span><input maxlength="8" inputmode="decimal" data-session-field="weight" data-exercise-id="${escapeHtml(ex.id)}" value="${escapeHtml(sessionItem?.weight || '')}" /></label></div></div>`;
}

renderWorkout = function renderWorkoutV30() {
  const day = state.routine?.days?.[state.workoutDayIndex];
  const session = state.workoutSession;
  if (!day || !session) return appShell(`<div class="card"><h3>Aktif antrenman yok</h3><button class="btn full" data-page="home">Ana ekrana dön</button></div>`);
  const exercises = flattenExercises(day);
  const done = session.exercises.filter(item => item.done).length;
  const grouped = (day.regions || []).map(region => {
    const parts = (region.parts || []).map(part => {
      const rows = (part.exercises || []).map(ex => renderWorkoutExerciseRow(ex, sessionExerciseById(ex.id))).join('');
      return rows ? `<div class="workout-part"><h4>${escapeHtml(part.name)}</h4>${rows}</div>` : '';
    }).join('');
    return parts ? `<div class="card workout-region-card"><div class="workout-region-head"><h3>${escapeHtml(region.name)}</h3><span>${region.parts.reduce((sum, part) => sum + (part.exercises?.length || 0), 0)} hareket</span></div>${parts}</div>` : '';
  }).join('');
  return appShell(`
    <div class="card workout-summary-card"><div><h2>${escapeHtml(day.name)}</h2><p><span id="workoutTimerText">${formatSeconds(state.elapsed)}</span> • <span id="workoutDoneText">${done}/${exercises.length}</span> tamamlandı</p></div></div>
    ${grouped || '<div class="card"><p>Bu günde hareket yok.</p></div>'}
    <div class="card workout-note-card"><h3>Antrenman Notu</h3><p>Yalnızca bugün yapılan antrenmanın kaydında tutulur.</p><textarea id="workoutSessionNote" rows="4" maxlength="1500" placeholder="Bugünkü enerji, ağrı, performans veya genel not…">${escapeHtml(session.note || '')}</textarea></div>
    <div class="card finish-workout-card"><button class="btn full danger" id="finishWorkoutV30">İDMANI BİTİR</button></div>
  `);
};

startWorkout = function startWorkoutV30(index) {
  const day = state.routine?.days?.[index];
  if (!day) return;
  if (state.workoutSession && !confirm('Devam eden antrenman kapatılıp yeni antrenman başlatılsın mı?')) return;
  state.workoutDayIndex = index;
  state.workoutSession = buildWorkoutSession(day, index);
  state.workoutStartedAt = state.workoutSession.startedAt;
  state.elapsed = 0;
  persistWorkoutSession();
  setPage('workout');
  startTimer();
};

startTimer = function startTimerV30() {
  clearInterval(state.workoutTimer);
  if (!state.workoutSession) return;
  state.workoutTimer = setInterval(() => {
    if (state.page === 'workout' && state.workoutSession) {
      state.elapsed = Math.max(0, Math.floor((Date.now() - Number(state.workoutSession.startedAt || Date.now())) / 1000));
      updateWorkoutHeader();
    }
  }, 1000);
};

const renderHomeV29 = renderHome;
renderHome = function renderHomeV30() {
  if (!state.workoutSession) return renderHomeV29();
  const day = state.routine?.days?.[state.workoutSession.dayIndex];
  return appShell(`${renderCalendarSection()}<div class="card start-workout-card active-session-card"><div class="badge ok">DEVAM EDEN ANTRENMAN</div><h3>${escapeHtml(day?.name || state.workoutSession.dayName)}</h3><p>${formatSeconds(Math.max(0, Math.floor((Date.now() - state.workoutSession.startedAt) / 1000)))} • ${state.workoutSession.exercises.filter(item => item.done).length}/${state.workoutSession.exercises.length} tamamlandı</p><div class="spacer"></div><button class="btn full" id="continueWorkoutV30">ANTRENMANA DEVAM ET</button></div>`);
};

const pageTitleV29 = pageTitle;
pageTitle = function pageTitleV30() {
  if (state.sharedProgramId && !state.sharedShowingAuth) return ['Paylaşılan Program', 'Önizle • Kaydet • Kullan'];
  return pageTitleV29();
};
const bottomNavV29 = bottomNav;
bottomNav = function bottomNavV30() {
  if (state.sharedProgramId && !state.sharedShowingAuth) return '';
  return bottomNavV29();
};

registerForm = function registerFormV30() {
  return `<form id="registerFormV30" class="stack"><div class="field"><label>Kullanıcı ID</label><input name="username" autocomplete="username" placeholder="kullanici_id" minlength="3" maxlength="15" required /></div><div class="field"><label>E-posta</label><input name="email" type="email" autocomplete="email" placeholder="ornek@mail.com" required /></div><div class="field"><label>Şifre</label><input name="password" type="password" autocomplete="new-password" placeholder="En az 8 karakter, harf + rakam" required /></div><button class="btn full" type="submit">HESAP OLUŞTUR</button><p class="small">Hesap oluşturulduktan sonra e-posta doğrulama bağlantısı gönderilir.</p></form>`;
};

const loadUserProfileV29 = loadUserProfile;
loadUserProfile = async function loadUserProfileV30(user) {
  const profile = await loadUserProfileV29(user);
  if (profile && user.emailVerified && profile.emailVerified === false) {
    try {
      await setDoc(doc(db, 'users', user.uid), { emailVerified: true }, { merge: true });
      const username = profile.userIdLower || normalizeUsername(profile.userId || user.displayName || '');
      if (username) await setDoc(doc(db, 'usernames', username), { emailVerified: true }, { merge: true });
      return { ...profile, emailVerified: true };
    } catch (err) { console.warn('E-posta doğrulama durumu eşitlenemedi:', err); }
  }
  return profile;
};

renderProfile = function renderProfileV30() {
  const user = state.user;
  if (!user) return renderSignedOut();
  const profile = state.userProfile || {};
  const photo = localStorage.getItem(storageKey('profile_photo'));
  const displayName = profile.userId || profile.username || user.displayName || 'GymBuddy';
  const themeButtons = Object.entries(ACCENT_THEMES).map(([key, theme]) => `<button class="theme-dot ${state.themeAccent === key ? 'active' : ''}" style="--dot:${theme.color}" data-theme-accent="${key}" title="${escapeHtml(theme.label)}" aria-label="${escapeHtml(theme.label)}"></button>`).join('');
  const themeExpanded = !!state.ui.profileThemeExpanded;
  const feedbackExpanded = !!state.ui.profileFeedbackExpanded;
  const verifyBadge = user.emailVerified ? '<div class="badge ok">E-posta onaylı</div>' : '<div class="badge">E-posta onayı bekleniyor</div>';
  return appShell(`
    <div class="profile-card card profile-card-vertical"><label class="avatar-picker"><input id="profilePhotoInput" type="file" accept="image/*" hidden /><span class="avatar">${photo ? `<img src="${photo}" alt="Profil" />` : escapeHtml((displayName || user.email || 'GB').slice(0, 2).toUpperCase())}</span><em>Fotoğraf değiştir</em></label><div class="profile-info-centered">${verifyBadge}<div class="profile-name-row"><h2>${escapeHtml(displayName)}</h2></div><p>${escapeHtml(user.email)}</p><small>Kullanıcı ID güvenlik nedeniyle sonradan değiştirilemez.</small>${!user.emailVerified ? '<button class="btn small secondary" id="reloadUser">ONAYI KONTROL ET</button>' : ''}</div></div>
    <div class="card stack collapsible-card profile-control-card"><div class="profile-menu-row"><h3>Renk Teması</h3><button class="btn small secondary" id="toggleProfileTheme">${themeExpanded ? 'KAPAT' : 'AÇ'}</button></div>${themeExpanded ? `<div class="theme-row theme-dots-only">${themeButtons}</div>` : ''}</div>
    ${savedProgramsHtml()}
    <div class="card stack collapsible-card profile-control-card"><div class="profile-menu-row"><h3>Öneri Gönder</h3><button class="btn small secondary" id="toggleProfileFeedback">${feedbackExpanded ? 'KAPAT' : 'AÇ'}</button></div>${feedbackExpanded ? `<form id="feedbackFormV30" class="stack"><div class="field"><label>Konu</label><input name="subject" maxlength="120" placeholder="Kısa başlık" required /></div><div class="field"><label>İçerik</label><textarea name="body" maxlength="5000" rows="4" placeholder="Ne geliştirelim?" required></textarea></div><button class="btn full" type="submit">GÖNDER</button></form>` : ''}</div>
    <button class="btn full danger" id="logout">ÇIKIŞ YAP</button>
  `);
};

const bindModalEventsV29 = bindModalEvents;
bindModalEvents = function bindModalEventsV30() {
  bindModalEventsV29();
  document.getElementById('copyCreatedShareLink')?.addEventListener('click', async event => {
    try { await copyTextV30(event.currentTarget.dataset.shareUrl); showToast('Bağlantı kopyalandı.'); } catch { showToast('Bağlantı kopyalanamadı.', true); }
  });
  document.getElementById('nativeShareCreatedLink')?.addEventListener('click', async event => {
    const url = event.currentTarget.dataset.shareUrl;
    const text = event.currentTarget.dataset.shareText;
    try {
      if (navigator.share) await navigator.share({ title: 'GymBuddy Programı', text, url });
      else { await copyTextV30(url); showToast('Bağlantı kopyalandı.'); }
    } catch (err) { if (err?.name !== 'AbortError') showToast('Paylaşım açılamadı.', true); }
  });
};

const bindEventsV29 = bindEvents;
bindEvents = function bindEventsV30() {
  bindEventsV29();

  document.getElementById('registerFormV30')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = normalizeUsername(form.get('username').toString());
    const email = form.get('email').toString().trim();
    const password = form.get('password').toString();
    if (username.length < 3 || username.length > 15) return showToast('Kullanıcı ID 3–15 karakter olmalı.', true);
    if (!validatePassword(password)) return showToast('Şifre en az 8 karakter, 1 harf ve 1 rakam içermeli.', true);
    try {
      await ensureFirebaseReady();
      const usernameRef = doc(db, 'usernames', username);
      if ((await getDoc(usernameRef)).exists()) throw new Error('Bu kullanıcı ID alınmış.');
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: username });
      const profileData = {
        uid: credential.user.uid,
        email,
        userId: username,
        userIdLower: username,
        emailVerified: false,
        createdAt: Date.now()
      };
      await setDoc(doc(db, 'users', credential.user.uid), profileData);
      await setDoc(usernameRef, profileData);
      await sendEmailVerification(credential.user);
      state.userProfile = profileData;
      showToast('Hesap oluşturuldu. E-posta doğrulama bağlantısı gönderildi.');
    } catch (err) {
      console.error('Hesap oluşturma hatası:', err);
      showToast(err.message || 'Hesap oluşturulamadı.', true);
    }
  });

  document.querySelectorAll('[data-program-field]').forEach(input => input.addEventListener('change', async event => {
    const day = state.routine?.days?.[state.selectedDayIndex];
    const exercise = flattenExercises(day).find(item => item.id === event.currentTarget.dataset.exerciseId);
    if (!exercise) return;
    const field = event.currentTarget.dataset.programField;
    exercise[field] = normalizePlanToken(event.currentTarget.value);
    exercise.detail = exercisePlanText(exercise, { includeWeight: false, includeGuidance: true });
    await saveRoutine(state.routine);
    render();
  }));

  document.getElementById('programDayNote')?.addEventListener('input', event => {
    const day = state.routine?.days?.[state.selectedDayIndex];
    if (!day) return;
    day.note = event.currentTarget.value;
    clearTimeout(state.programSaveTimer);
    state.programSaveTimer = setTimeout(async () => {
      await saveRoutine(state.routine);
      const status = document.getElementById('programDayNoteStatus');
      if (status) status.textContent = 'Kaydedildi.';
    }, 350);
  });

  document.querySelectorAll('[data-session-check]').forEach(input => input.addEventListener('change', event => {
    const item = sessionExerciseById(event.currentTarget.dataset.sessionCheck);
    if (!item) return;
    item.done = event.currentTarget.checked;
    event.currentTarget.closest('[data-session-exercise-row]')?.classList.toggle('is-done', item.done);
    persistWorkoutSession();
    updateWorkoutHeader();
  }));

  document.querySelectorAll('[data-session-field]').forEach(input => input.addEventListener('change', event => {
    const item = sessionExerciseById(event.currentTarget.dataset.exerciseId);
    if (!item) return;
    item[event.currentTarget.dataset.sessionField] = normalizePlanToken(event.currentTarget.value);
    persistWorkoutSession();
  }));

  document.getElementById('workoutSessionNote')?.addEventListener('input', event => {
    if (!state.workoutSession) return;
    state.workoutSession.note = event.currentTarget.value;
    persistWorkoutSession();
  });

  document.getElementById('finishWorkoutV30')?.addEventListener('click', async () => {
    const session = state.workoutSession;
    if (!session) return;
    const done = session.exercises.filter(item => item.done).length;
    await saveWorkoutLog(session.dayName, state.elapsed, done, session.exercises.length, session.date, false, {
      note: session.note,
      exercises: session.exercises
    });
    const summary = { ...session, seconds: state.elapsed, doneCount: done };
    clearWorkoutSession();
    state.page = 'home';
    localStorage.setItem('gymbuddy_pwa_page', 'home');
    render();
    setModal(`<div class="workout-finish-summary"><div class="badge ok">ANTRENMAN TAMAMLANDI</div><h2>${escapeHtml(summary.dayName)}</h2><div class="info-grid"><div><span>Süre</span><strong>${formatSeconds(summary.seconds)}</strong></div><div><span>Tamamlanan</span><strong>${summary.doneCount}/${summary.exercises.length}</strong></div></div>${summary.note ? `<div class="summary-note"><strong>Not</strong><p>${escapeHtml(summary.note)}</p></div>` : ''}<button class="btn full" id="closeModal">ANA EKRANA DÖN</button></div>`);
  });

  document.getElementById('continueWorkoutV30')?.addEventListener('click', () => {
    state.workoutDayIndex = Number(state.workoutSession?.dayIndex || 0);
    setPage('workout');
    startTimer();
  });

  document.getElementById('loginForSharedProgram')?.addEventListener('click', () => {
    state.sharedShowingAuth = true;
    state.page = 'profile';
    render();
  });
  document.getElementById('saveSharedProgram')?.addEventListener('click', () => saveSharedProgramToLibrary());
  document.getElementById('activateSharedProgram')?.addEventListener('click', () => activateSharedProgramV30());
  document.getElementById('copySharedProgramText')?.addEventListener('click', async () => {
    try { await copyTextV30(routineShareText(state.sharedProgram?.routine)); showToast('Program metni kopyalandı.'); } catch { showToast('Metin kopyalanamadı.', true); }
  });
  document.getElementById('retrySharedProgram')?.addEventListener('click', () => {
    state.sharedProgramStatus = 'idle';
    state.sharedProgramError = '';
    render();
  });

  document.getElementById('feedbackFormV30')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await ensureFirebaseReady();
      await addDoc(collection(db, 'feedback'), {
        subject: form.get('subject').toString().trim(),
        body: form.get('body').toString().trim(),
        userId: String(state.userProfile?.userId || state.user?.displayName || ''),
        email: String(state.user?.email || ''),
        uid: state.user?.uid || 'guest',
        platform: 'Web',
        app: 'GymBuddy',
        createdAt: serverTimestamp()
      });
      event.currentTarget.reset();
      showToast('Öneri gönderildi.');
    } catch (err) {
      console.error('Geri bildirim gönderilemedi:', err);
      showToast('Öneri gönderilemedi.', true);
    }
  });
};

const renderV29 = render;
render = function renderV30() {
  if (state.user && state.sharedShowingAuth) state.sharedShowingAuth = false;
  if (state.sharedProgramId && !state.sharedShowingAuth) {
    $app.innerHTML = renderSharedProgram();
    bindEvents();
    ensureSharedProgramLoaded();
    return;
  }
  renderV29();
  if (state.page === 'workout' && state.workoutSession) startTimer();
};

const openGuestShellV29 = openGuestShell;
openGuestShell = function openGuestShellV30() {
  if (state.sharedProgramId) {
    if (bootResolved) return;
    bootResolved = true;
    state.user = null;
    state.userProfile = null;
    state.page = 'shared';
    render();
    return;
  }
  openGuestShellV29();
};



/* =========================================================
   V31 — TAKVİM KAYIT / HEDEF / DETAY GÖRÜNTÜLEME
   ========================================================= */

function calendarDateLabelV31(dateKey) {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function calendarExerciseRowsV31(exercises = [], { showWeight = false } = {}) {
  if (!Array.isArray(exercises) || exercises.length === 0) {
    return '<p class="calendar-empty-detail">Bu kayıtta hareket ayrıntısı bulunmuyor.</p>';
  }

  return `<div class="calendar-exercise-detail-list">${exercises.map((exercise, index) => {
    const sets = String(exercise.sets || '').trim();
    const reps = String(exercise.reps || '').trim();
    const weight = String(exercise.weight || '').trim();

    const plan = [
      sets ? `${sets} set` : '',
      reps ? `${reps} tekrar` : '',
      showWeight && weight ? `${weight} kg` : ''
    ].filter(Boolean).join(' • ');

    return `<div class="calendar-exercise-detail-row">
      <span class="calendar-exercise-index">${index + 1}</span>
      <div>
        <strong>${escapeHtml(exercise.name || 'Hareket')}</strong>
        <small>${escapeHtml(plan || 'Set/tekrar bilgisi yok')}</small>
      </div>
      ${exercise.done === false ? '<b class="calendar-not-done">Eksik</b>' : '<b class="calendar-done-mark">✓</b>'}
    </div>`;
  }).join('')}</div>`;
}

function targetExercisesV31(target, routineDays) {
  if (Array.isArray(target?.exercises) && target.exercises.length) {
    return target.exercises;
  }

  const day =
    routineDays?.[Number(target?.dayIndex)] ||
    routineDays?.find(item => item.name === target?.dayName);

  return day
    ? flattenExercises(day).map(exercise => ({
        name: exercise.name,
        sets: exercise.sets || '',
        reps: exercise.reps || '',
        done: true
      }))
    : [];
}

function renderCalendarSelectedDetailsV31(selected, selectedLog, selectedTarget, routineDays) {
  if (selectedLog) {
    const minuteText = selectedLog.manual
      ? 'Elle eklendi'
      : `${Math.max(0, Math.round((Number(selectedLog.seconds) || 0) / 60))} dk`;

    return `<section class="calendar-selected-detail calendar-selected-log">
      <div class="row between calendar-selected-detail-head">
        <div>
          <span class="calendar-detail-label">YAPILAN ANTRENMAN</span>
          <h4>${escapeHtml(selectedLog.dayName || 'Antrenman')}</h4>
          <p>${escapeHtml(calendarDateLabelV31(selected))}</p>
        </div>
        <span class="calendar-detail-badge done">KAYITLI</span>
      </div>

      <div class="calendar-detail-stats">
        <div><span>Süre</span><strong>${escapeHtml(minuteText)}</strong></div>
        <div><span>Tamamlanan</span><strong>${Number(selectedLog.doneCount) || 0}/${Number(selectedLog.totalCount) || 0}</strong></div>
      </div>

      <div class="calendar-detail-note">
        <span>ANTRENMAN NOTU</span>
        <p>${selectedLog.note
          ? escapeHtml(selectedLog.note)
          : 'Bu antrenmana not eklenmemiş.'}</p>
      </div>

      ${calendarExerciseRowsV31(selectedLog.exercises || [], { showWeight: true })}
    </section>`;
  }

  if (selectedTarget) {
    const exercises = targetExercisesV31(selectedTarget, routineDays);

    return `<section class="calendar-selected-detail calendar-selected-target">
      <div class="row between calendar-selected-detail-head">
        <div>
          <span class="calendar-detail-label">PLANLANAN ANTRENMAN</span>
          <h4>${escapeHtml(selectedTarget.dayName || 'Program günü')}</h4>
          <p>${escapeHtml(calendarDateLabelV31(selected))}</p>
        </div>
        <span class="calendar-detail-badge target">HEDEF</span>
      </div>

      ${calendarExerciseRowsV31(exercises, { showWeight: false })}

      <button
        class="btn full danger calendar-remove-target"
        type="button"
        data-remove-calendar-target="${escapeHtml(selected)}"
      >
        HEDEFİ SİL
      </button>
    </section>`;
  }

  return '';
}

writeTarget = function writeTargetV31(dateKey, dayIndex) {
  const day = state.routine?.days?.[dayIndex];
  if (!day) return;

  const exercises = flattenExercises(day).map(exercise => ({
    name: String(exercise.name || ''),
    sets: String(exercise.sets || ''),
    reps: String(exercise.reps || ''),
    done: true
  }));

  localStorage.setItem(
    targetKey(dateKey),
    JSON.stringify({
      schemaVersion: 2,
      date: dateKey,
      dayIndex,
      dayName: day.name,
      exercises,
      updatedAt: new Date().toISOString()
    })
  );
};

function shiftCalendarMonthV31(delta) {
  state.calendar.monthOffset += Number(delta) || 0;

  const base = monthBaseDate();
  const selectedDay = Math.max(
    1,
    Math.min(
      parseDateKey(state.calendar.selectedDate || todayKey()).getDate(),
      new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()
    )
  );

  state.calendar.selectedDate = todayKey(
    new Date(base.getFullYear(), base.getMonth(), selectedDay)
  );

  render();
}

renderCalendarSection = function renderCalendarSectionV31() {
  const expanded = !!state.calendar.expanded;
  const base = monthBaseDate();
  const selected = state.calendar.selectedDate || todayKey();
  const selectedLog = readWorkoutLog(selected);
  const selectedTarget = readTarget(selected);
  const cells = expanded
    ? generateCalendarCells()
    : generateWeekCells(selected);

  const routineDays = state.routine?.days || [];
  const week = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const selectedParts = selectedDateParts(selected);

  const status = selectedLog
    ? `<div class="calendar-status done">
        <strong>${escapeHtml(selectedLog.dayName || 'Antrenman')}</strong>
        <span>Kaydı ve notu aşağıda görüntüleyebilirsin.</span>
      </div>`
    : selectedTarget
      ? `<div class="calendar-status target">
          <strong>${escapeHtml(selectedTarget.dayName || 'Program günü')}</strong>
          <span>Bu tarih için antrenman hedefi bulunuyor.</span>
        </div>`
      : isFutureDate(selected)
        ? `<div class="calendar-status">
            <strong>Gelecek gün</strong>
            <span>Aşağıdan program gününü seçip hedef ekleyebilirsin.</span>
          </div>`
        : isPastDate(selected)
          ? `<div class="calendar-status">
              <strong>Kayıt yok</strong>
              <span>Bu tarihe yaptığın programı ve isteğe bağlı notunu ekleyebilirsin.</span>
            </div>`
          : `<div class="calendar-status">
              <strong>Bugün</strong>
              <span>Antrenmanı başlattığında tamamlanan kayıt burada görünecek.</span>
            </div>`;

  const targetSelect = isFutureDate(selected) && routineDays.length
    ? `<form id="targetForm" class="calendar-target-form">
        <div class="field">
          <label>Bu tarihte yapılacak program</label>
          <select name="dayIndex">
            ${routineDays.map((day, index) => `
              <option
                value="${index}"
                ${Number(selectedTarget?.dayIndex) === index ? 'selected' : ''}
              >
                ${escapeHtml(day.name)}
              </option>
            `).join('')}
          </select>
        </div>
        <button class="btn full" type="submit">
          ${selectedTarget ? 'HEDEFİ GÜNCELLE' : 'HEDEF EKLE'}
        </button>
      </form>`
    : '';

  const pastAdd = isPastDate(selected) && !selectedLog && routineDays.length
    ? `<button
        class="btn full secondary calendar-action"
        data-add-past-log="${escapeHtml(selected)}"
        type="button"
      >
        GEÇMİŞE ANTRENMAN KAYDI EKLE
      </button>`
    : '';

  const missingRoutine = (isFutureDate(selected) || isPastDate(selected)) && !routineDays.length
    ? `<div class="calendar-missing-routine">
        <p>Hedef veya geçmiş kayıt eklemek için önce bir program oluşturmalısın.</p>
        <button class="btn full secondary" data-page="wizard" type="button">
          PROGRAM OLUŞTUR
        </button>
      </div>`
    : '';

  const titleControl = expanded
    ? `<div class="calendar-nav">
        <button class="icon-btn" data-calendar-shift-v31="-1" type="button">‹</button>
        <strong>${escapeHtml(calendarTitle(base))}</strong>
        <button class="icon-btn" data-calendar-shift-v31="1" type="button">›</button>
      </div>`
    : `<div class="calendar-nav compact">
        <strong>${escapeHtml(weekRangeTitle(selected))}</strong>
      </div>`;

  return `<div class="card calendar-card merged-calendar ${expanded ? 'expanded' : 'compact'}">
    <div class="calendar-hero simple-date-hero">
      <div class="calendar-hero-day plain-day">${escapeHtml(selectedParts.day)}</div>
      <div class="calendar-hero-month">${escapeHtml(selectedParts.month)}</div>
    </div>

    <div class="row between calendar-title-row">
      <h3>${expanded ? 'Antrenman Takvimi' : 'Bu Hafta'}</h3>
      ${titleControl}
    </div>

    <div class="calendar-week">
      ${week.map(day => `<span>${day}</span>`).join('')}
    </div>

    <div class="calendar-grid ${expanded ? 'month-grid' : 'week-grid'}">
      ${cells.map(date => {
        if (!date) return '<span class="calendar-empty"></span>';

        const key = todayKey(date);
        const hasLog = !!readWorkoutLog(key);
        const hasTarget = !!readTarget(key);

        const classes = [
          'calendar-day',
          key === todayKey() ? 'today' : '',
          key === selected ? 'selected' : '',
          hasLog ? 'has-log' : '',
          hasTarget ? 'has-target' : ''
        ].filter(Boolean).join(' ');

        return `<button
          class="${classes}"
          data-select-date="${key}"
          type="button"
          aria-label="${escapeHtml(calendarDateLabelV31(key))}"
        >
          <span>${date.getDate()}</span>
          ${hasLog ? '<i></i>' : hasTarget ? '<b></b>' : ''}
        </button>`;
      }).join('')}
    </div>

    <button
      class="btn full ghost calendar-expand-toggle"
      id="toggleCalendarExpand"
      type="button"
    >
      ${expanded ? 'HAFTALIK GÖRÜNÜME DÖN' : 'AY TAKVİMİNİ AÇ'}
    </button>

    ${status}
    ${targetSelect}
    ${pastAdd}
    ${missingRoutine}
    ${renderCalendarSelectedDetailsV31(
      selected,
      selectedLog,
      selectedTarget,
      routineDays
    )}
  </div>`;
};

savePastWorkoutLog = async function savePastWorkoutLogV31(
  dateKey,
  dayIndex,
  note = ''
) {
  const day = state.routine?.days?.[dayIndex];
  if (!day) return;

  const exercises = flattenExercises(day).map(exercise => ({
    name: exercise.name,
    sets: exercise.sets || '',
    reps: exercise.reps || '',
    weight: exercise.weight || '',
    done: true
  }));

  await saveWorkoutLog(
    day.name,
    0,
    exercises.length,
    exercises.length,
    dateKey,
    true,
    {
      exercises,
      note: String(note || '').trim()
    }
  );

  state.calendar.selectedDate = dateKey;
  showToast('Geçmiş antrenman kaydı eklendi.');
  render();
};

function openPastWorkoutNoteModalV31(dateKey, dayIndex) {
  const day = state.routine?.days?.[dayIndex];
  if (!day) return;

  const exercises = flattenExercises(day).map(exercise => ({
    name: exercise.name,
    sets: exercise.sets || '',
    reps: exercise.reps || '',
    weight: exercise.weight || '',
    done: true
  }));

  setModal(`<div class="modal-head">
      <div>
        <h2>Geçmiş Antrenmanı Kaydet</h2>
        <p>${escapeHtml(calendarDateLabelV31(dateKey))} • ${escapeHtml(day.name)}</p>
      </div>
    </div>

    ${calendarExerciseRowsV31(exercises, { showWeight: true })}

    <form id="pastWorkoutLogFormV31" class="stack">
      <input type="hidden" name="dateKey" value="${escapeHtml(dateKey)}" />
      <input type="hidden" name="dayIndex" value="${dayIndex}" />

      <div class="field">
        <label>Antrenman notu — isteğe bağlı</label>
        <textarea
          name="note"
          rows="4"
          maxlength="1500"
          placeholder="O günkü performans, ağrı, enerji veya kısa bir hatırlatma…"
        ></textarea>
      </div>

      <button class="btn full" type="submit">
        KAYDI EKLE
      </button>

      <button class="btn full secondary" type="button" id="closeModal">
        İptal
      </button>
    </form>`);
}

const openWorkoutDayPickerModalV30CalendarBase = openWorkoutDayPickerModal;
openWorkoutDayPickerModal = function openWorkoutDayPickerModalV31({
  mode = 'start',
  dateKey = todayKey()
} = {}) {
  if (mode !== 'past') {
    openWorkoutDayPickerModalV30CalendarBase({ mode, dateKey });
    return;
  }

  const days = state.routine?.days || [];
  if (!days.length) {
    showToast('Önce program oluşturmalısın.', true);
    return;
  }

  setModal(`<h2>Geçmişe Kayıt Ekle</h2>
    <p>${escapeHtml(calendarDateLabelV31(dateKey))} tarihinde hangi program gününü yaptın?</p>

    <div class="day-picker-list">
      ${days.map((day, index) => `
        <button
          class="ranking-row"
          type="button"
          data-pick-past-workout-day-v31="${index}"
          data-picker-date="${escapeHtml(dateKey)}"
        >
          <div>
            <strong>${escapeHtml(day.name)}</strong>
            <span>${flattenExercises(day).length} hareket</span>
          </div>
          <b>Seç</b>
        </button>
      `).join('')}
    </div>

    <button class="btn full secondary" type="button" id="closeModal">
      Kapat
    </button>`);
};

const bindModalEventsV30CalendarBase = bindModalEvents;
bindModalEvents = function bindModalEventsV31() {
  bindModalEventsV30CalendarBase();

  document
    .querySelectorAll('[data-pick-past-workout-day-v31]')
    .forEach(button => button.addEventListener('click', () => {
      const dayIndex = Number(button.dataset.pickPastWorkoutDayV31);
      const dateKey = button.dataset.pickerDate || todayKey();
      openPastWorkoutNoteModalV31(dateKey, dayIndex);
    }));

  document
    .getElementById('pastWorkoutLogFormV31')
    ?.addEventListener('submit', async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);
      const dateKey = String(form.get('dateKey') || todayKey());
      const dayIndex = Number(form.get('dayIndex'));
      const note = String(form.get('note') || '');

      setModal(null);
      await savePastWorkoutLog(dateKey, dayIndex, note);
    });
};

const bindEventsV30CalendarBase = bindEvents;
bindEvents = function bindEventsV31() {
  bindEventsV30CalendarBase();

  document
    .querySelectorAll('[data-calendar-shift-v31]')
    .forEach(button => button.addEventListener('click', () => {
      shiftCalendarMonthV31(Number(button.dataset.calendarShiftV31));
    }));

  document
    .querySelectorAll('[data-remove-calendar-target]')
    .forEach(button => button.addEventListener('click', () => {
      const dateKey = button.dataset.removeCalendarTarget;
      if (!dateKey) return;

      localStorage.removeItem(targetKey(dateKey));
      showToast('Antrenman hedefi silindi.');
      render();
    }));
};


let bootResolved = false;

function openGuestShell() {
  if (bootResolved) return;
  bootResolved = true;
  state.user = null;
  state.userProfile = null;
  state.routine = null;
  state.page = 'profile';
  try { render(); } catch (err) {
    console.error('Misafir ekranı açılamadı:', err);
    $app.innerHTML = '<div class="boot"><div class="logo-mark"><img src="/icons/icon-192.png?v=31" alt="Gym Buddy" /></div><h1>Gym Buddy</h1><p>Sayfa açılamadı. Safari’den yenilemeyi dene.</p><button class="primary" onclick="location.reload()">Yenile</button></div>';
  }
}

// V29: Calf hareketleri Bacak > Calf alt bölgesine taşındı; diğer uygulama akışlarına dokunulmadı.
setTimeout(() => {
  if (!bootResolved && $app && $app.querySelector('.boot')) openGuestShell();
}, 1800);

ensureFirebaseReady().then(() => {
  onAuthStateChanged(auth, async user => {
    bootResolved = true;
    state.user = user;
    if (user) {
      try {
        state.userProfile = await loadUserProfile(user);
        await loadRoutine();
        try { const savedCalorie = JSON.parse(localStorage.getItem(storageKey('calorie')) || 'null'); if (savedCalorie) state.calorie = { ...state.calorie, ...savedCalorie }; } catch {}
        if (!state.routine) await saveRoutine({ days: [] });
        if (state.page === 'profile') state.page = 'home';
      } catch (err) {
        console.warn('Oturum verisi yüklenemedi, yerel ekran açılıyor:', err);
        state.userProfile = state.userProfile || { username: user.displayName || '' };
        state.routine = state.routine || { days: [] };
        if (!state.page || state.page === 'profile') state.page = 'home';
      }
    } else {
      state.userProfile = null; state.routine = null; state.page = 'profile';
    }
    try { render(); } catch (err) {
      console.error('Render hatası:', err);
      $app.innerHTML = renderSignedOut();
      bindEvents();
    }
  });
}).catch(err => {
  console.warn('Firebase başlangıcı gecikti/başarısız:', err);
  openGuestShell();
  showToast('Bağlantı gecikti. İnternet gelince tekrar dene.', true);
});

try { applyUserTheme(); } catch (err) { console.warn('Tema uygulanamadı:', err); }

// V28: Service worker kapalı. iOS cache sorunu temizlenene kadar SW kaydetmiyoruz.
