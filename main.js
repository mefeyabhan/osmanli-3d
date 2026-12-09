/* ==========================================================================
   Osmanlı Sarayı - Büyük Meclis, Son 7 Padişah & Paşalar Dizilimi
   - Son 7 Padişah: II. Mahmud, Abdülmecid, Abdülaziz, V. Murad,
                    II. Abdülhamid, V. Mehmed Reşat, VI. Mehmed Vahdeddin
   - Komutanlar: Gazi Osman Paşa, Enver Paşa, Mustafa Kemal Paşa
   - Doğal Dudak & Ağız Açılma Motoru: Hassas oral yarık, diş ölçüsü,
     sıfır çene uzaması, anatomik alt dudak hareketi
   - Modüler 3D Altın Tel Gözlük: Sultan Vahdettin'e tam oturan tel çerçeve
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// --- Karakter Veritabanı (Modüler Tarihsel DNA: 1512 Yavuz Sultan Selim — 1950) ---
const CHARACTERS_DB = {
    yavuz: {
        id: 'yavuz',
        name: 'Yavuz Sultan Selim Han',
        title: '9. Osmanlı Padişahı & İlk Osmanlı Halifesi (1512 — 1520)',
        era: 'Klasik Çağ · Çaldıran, Mercidabık & Ridaniye (8 Yılda 80 Yıllık Fetih)',
        frontTex: 'models/yavuz_front.jpg',
        backTex: 'models/yavuz_back.jpg',
        realHeight: 1.76,
        imgTop: 34,
        imgHatBrim: 166,
        imgNoseY: 232,
        imgBottom: 1309,
        imgCenterX: 384,
        xScaleFix: 0.96,
        mouthY: 251,
        chinY: 286,
        // Selimî sarık+börk silüeti: yavuz_front.jpg'den ölçülen [dokuPy, yarıGenişlikPx] (tools/evren_fes_goz_report.py raporu + ölçüm)
        turbanCenterPx: 378,
        turbanProfile: [[36, 10], [40, 23], [46, 32], [52, 37], [58, 40], [64, 42], [70, 43], [76, 44], [82, 48], [88, 54], [94, 60], [100, 63], [106, 66], [112, 70], [118, 72], [124, 74], [130, 76], [136, 76], [142, 76], [148, 76], [154, 73], [160, 70], [166, 65]],
        faceXMin: 326,
        faceXMax: 442,
        headOffsetPx: 205,
        speechPitch: 0.74,
        speechRate: 0.92,
        hasGlasses: false,
        hasFullBeard: false,
        headwearType: 'selimi_turban',
        bodyMorph: { chestWidth: 1.22, waistDepth: 1.18, bellyWeight: 0.015, headWidth: 0.98, neckWidth: 0.92 },
        rageLines: [
            "Bre vezirler! Kılıcımız kınından çıkmadıkça fitne ateşi sönmez! Ya devlet başa, ya kuzgun leşe!",
            "Peki Paşa... Ordunun hazırlığı tamamsa gazamız mübarek olsun, öyle olsun!"
        ],
        lines: [
            "Cesaret insanı zafere, kararsızlık tehlikeye, korkaklık ise ölüme götürür!",
            "Biz bunca zahmeti şan ve şöhret için değil, İslam birliği ve nizam-ı âlem için çekeriz!",
            "Sina Çölü'nü aşan ordumuz önünde hiçbir güç duramaz; Mısır ve Haremeyn emanetimizdir!"
        ]
    },
    mahmud2: {
        id: 'mahmud2',
        name: 'Sultan II. Mahmud Han',
        title: '30. Osmanlı Padişahı (1808 — 1839)',
        era: 'Yenileşme & Tanzimat Hazırlığı · Topkapı / Beşiktaş',
        frontTex: 'models/mahmud2_front.jpg',
        backTex: 'models/mahmud2_back.jpg',
        realHeight: 1.74,
        imgTop: 28,
        imgHatBrim: 160,
        imgNoseY: 235,
        imgCenterX: 384,
        xScaleFix: 0.95,
        shoulderDrop: 0.072,
        mouthY: 254,
        chinY: 288,
        faceXMin: 325,
        faceXMax: 445,
        headOffsetPx: 220,
        speechPitch: 0.85,
        speechRate: 0.90,
        hasGlasses: false,
        fezScale: { heightScale: 0.94, radiusScale: 0.86, taper: 0.12 },
        bodyMorph: { chestWidth: 1.02, waistDepth: 1.02, bellyWeight: 0.01, headWidth: 0.94 },
        lines: [
            "Biz tebaamızın Müslümanını camide, Hristiyanını kilisede, Musevisini havrada fark ederiz. Aralarında başka bir fark yoktur.",
            "Fes ve modern setre ile orduyu ve devleti asrın icaplarına göre teçhiz eyledik.",
            "Devletin bekası köhne usullerin lağvedilip asr-ı hazırın feyziyle tecdit edilmesindedir."
        ]
    },
    abdulmecid: {
        id: 'abdulmecid',
        name: 'Sultan Abdülmecid Han',
        title: '31. Osmanlı Padişahı (1839 — 1861)',
        era: 'Tanzimat Devri · Dolmabahçe Sarayı Bânisi',
        frontTex: 'models/abdulmecid_front.jpg',
        backTex: 'models/abdulmecid_back.jpg',
        realHeight: 1.72,
        imgTop: 42,
        imgHatBrim: 166,
        imgNoseY: 230,
        imgCenterX: 384,
        xScaleFix: 0.95,
        shoulderDrop: 0.078,
        mouthY: 255,
        chinY: 285,
        faceXMin: 325,
        faceXMax: 445,
        headOffsetPx: 210,
        speechPitch: 0.92,
        speechRate: 0.94,
        hasGlasses: false,
        hasFullBeard: false,
        fezScale: { heightScale: 0.86, radiusScale: 0.80, taper: 0.15 },
        bodyMorph: { chestWidth: 0.91, waistDepth: 0.92, bellyWeight: 0.0, headWidth: 0.98, neckWidth: 0.80 },
        lines: [
            "Gülhane Hatt-ı Hümayunu ile tebaamızın canı, malı ve ırzı devletin mutlak teminatı altındadır.",
            "Dolmabahçe Sarayı Devlet-i Aliyye'nin ihtişamının ve cihan devleti vasfının mührüdür.",
            "Milletimin refahı ve maarifin inkişafı yegane arzumuzdur."
        ]
    },
    abdulaziz: {
        id: 'abdulaziz',
        name: 'Sultan Abdülaziz Han',
        title: '32. Osmanlı Padişahı (1861 — 1876)',
        era: 'Bahriye & Heybet Devri · Beylerbeyi / Çırağan',
        frontTex: 'models/abdulaziz_front.jpg',
        backTex: 'models/abdulaziz_back.jpg',
        realHeight: 1.82,
        imgTop: 88,
        imgHatBrim: 170,
        imgNoseY: 228,
        imgCenterX: 384,
        xScaleFix: 0.95,
        shoulderDrop: 0.048,
        mouthY: 258,
        chinY: 290,
        faceXMin: 325,
        faceXMax: 445,
        headOffsetPx: 230,
        speechPitch: 0.75,
        speechRate: 0.88,
        hasGlasses: false,
        fezScale: { heightScale: 0.84, radiusScale: 0.88, taper: 0.09 },
        bodyMorph: { chestWidth: 1.02, waistDepth: 1.18, bellyWeight: 0.02, headWidth: 1.02 },
        lines: [
            "Donanmamız cihanın üçüncü büyük bahriyesidir! Akdeniz ve Karadeniz Türk leventlerinin emrindedir!",
            "Avrupa hükümdarları bizi hürmetle karşıladı; Devlet-i Aliyye asla acze düşürülemez!",
            "Güreşte de harpte de sırtımız yere gelmez, Türk milleti hür ve heybetli yaşar!"
        ]
    },
    murad5: {
        id: 'murad5',
        name: 'Sultan V. Murad Han',
        title: '33. Osmanlı Padişahı (1876 · 93 Gün)',
        era: 'Meşrutiyet Arayışı & Çırağan Devri',
        frontTex: 'models/murad5_front.jpg',
        backTex: 'models/murad5_back.jpg',
        realHeight: 1.71,
        imgTop: 92,
        imgHatBrim: 155,
        imgNoseY: 226,
        imgCenterX: 384,
        xScaleFix: 0.95,
        shoulderDrop: 0.070,
        mouthY: 245,
        chinY: 278,
        faceXMin: 325,
        faceXMax: 445,
        headOffsetPx: 215,
        speechPitch: 0.88,
        speechRate: 0.90,
        hasGlasses: false,
        hasFullBeard: false,
        fezScale: { heightScale: 0.84, radiusScale: 0.88, taper: 0.10 },
        bodyMorph: { chestWidth: 0.96, waistDepth: 0.96, bellyWeight: 0.0, headWidth: 0.98, neckWidth: 0.82 },
        lines: [
            "Meşrutiyet ve Kanun-ı Esasi milletin saadetidir... Lâkin saray duvarları ruhumu daraltmaktadır.",
            "Çırağan Sarayı'nın pencerelerinden Boğaziçi'ne bakarken yalnız vatanın selametini düşündüm."
        ]
    },
    abdulhamid: {
        id: 'abdulhamid',
        modelSrc: 'models/abdulhamid_shape.glb',
        name: 'Sultan II. Abdülhamid Han',
        title: '34. Osmanlı Padişahı (1876 — 1909)',
        era: 'Denge Siyaseti Devri · Yıldız Sarayı',
        frontTex: 'models/abdulhamid_front.jpg',
        backTex: 'models/abdulhamid_back.jpg',
        realHeight: 1.68,
        imgTop: 103,
        imgHatBrim: 180,
        imgNoseY: 242,
        yHatBrim3D: 0.798,
        imgCenterX: 380,
        xScaleFix: 0.93,
        mouthY: 268,
        chinY: 318,
        faceXMin: 338,
        faceXMax: 428,
        headOffsetPx: 230,
        speechPitch: 0.80,
        speechRate: 0.88,
        hasGlasses: false,
        hasFullBeard: true,
        fezScale: { heightScale: 0.92, radiusScale: 0.94, taper: 0.08 },
        bodyMorph: { chestWidth: 0.92, waistDepth: 0.93, bellyWeight: 0.0, headWidth: 1.00 },
        lines: [
            "Ah Paşa... beni tahttan indirmek istiyorlar! Akabe bizim mülkümüzdür, sefire boyun eğmeyiz!",
            "33 sene bu devleti bir karış toprak vermeden, bin bir gaile içinde ayakta tuttuk!",
            "Hicaz Demiryolu ümmetin şahdamarıdır; raylar döşendikçe düşmanın yüreğine korku salınır."
        ]
    },
    resat: {
        id: 'resat',
        modelSrc: 'models/resat_shape.glb',
        name: 'Sultan V. Mehmed Reşat',
        title: '35. Osmanlı Padişahı (1909 — 1918)',
        era: 'İkinci Meşrutiyet Devri · Bâb-ı Âlî & Cihan Harbi',
        frontTex: 'models/resat_front.jpg',
        backTex: 'models/resat_back.jpg',
        realHeight: 1.72,
        imgTop: 84,
        imgHatBrim: 165,
        imgNoseY: 247,
        yHatBrim3D: 0.790,
        yNoseTip3D: 0.722,
        imgCenterX: 384,
        xScaleFix: 0.96,
        mouthY: 266,
        chinY: 365,
        faceXMin: 330,
        faceXMax: 438,
        headOffsetPx: 220,
        speechPitch: 0.72,
        speechRate: 0.86,
        hasGlasses: false,
        hasFullBeard: true,
        fezScale: { heightScale: 0.80, radiusScale: 0.88, taper: 0.08 },
        bodyMorph: { chestWidth: 1.18, waistDepth: 1.24, bellyWeight: 0.048, headWidth: 1.00, skullBackScale: 0.88 },
        lines: [
            "Devlet-i Aliyye büyük bir harb-i umuminin eşiğindedir... Meclisin reyi alınmadan bu ateşe girilmez!",
            "Cihad-ı Ekber fermanını tebliğ eyledik lâkin kalbimiz hüzün ve kederle doludur.",
            "Bâb-ı Âlî ne derse desin, bizim yegane derdimiz milletin ve saltanatın selametidir."
        ]
    },
    vahdettin: {
        id: 'vahdettin',
        modelSrc: 'models/vahdettin_shape.glb',
        name: 'Sultan VI. Mehmed Vahdeddin',
        title: '36. ve Son Osmanlı Padişahı (1918 — 1922)',
        era: 'Mütareke & Saltanatın Sonu Devri · Yıldız / Dolmabahçe',
        frontTex: 'models/vahdettin_front.jpg',
        backTex: 'models/vahdettin_back.jpg',
        realHeight: 1.70,
        imgTop: 104,
        imgHatBrim: 180,
        imgNoseY: 248,
        yHatBrim3D: 0.788,
        yNoseTip3D: 0.726,
        imgCenterX: 384,
        xScaleFix: 0.94,
        mouthY: 272,
        chinY: 316,
        faceXMin: 335,
        faceXMax: 432,
        headOffsetPx: 215,
        speechPitch: 0.76,
        speechRate: 0.88,
        hasGlasses: true,
        hasFullBeard: false,
        fezScale: { heightScale: 0.72, radiusScale: 0.84, taper: 0.08 },
        bodyMorph: { chestWidth: 0.90, waistDepth: 0.92, bellyWeight: 0.0, headWidth: 0.92, neckWidth: 0.78, skullBackScale: 0.80 },
        lines: [
            "Millet ile beraber bu büyük felaketten nasıl kurtulacağız? Memleket dört bir yandan ateş çemberinde...",
            "Saltanat ve hilafet makamı tarihin en ağır ve karanlık imtihanını vermektedir.",
            "Sulh ve selamet için her fedakarlığı göze almak mecburiyetindeyiz."
        ]
    },
    gazi_osman: {
        id: 'gazi_osman',
        name: 'Gazi Osman Paşa (Müşir)',
        title: 'Plevne Kahramanı & Hassa Müşiri (1832 — 1900)',
        era: '93 Harbi · Plevne Müdafaası',
        frontTex: 'models/gazi_osman_front.jpg',
        backTex: 'models/gazi_osman_back.jpg',
        realHeight: 1.75,
        imgTop: 87,
        imgHatBrim: 162,
        imgNoseY: 246,
        imgCenterX: 384,
        xScaleFix: 0.96,
        shoulderDrop: 0.058,
        mouthY: 262,
        chinY: 298,
        faceXMin: 330,
        faceXMax: 438,
        headOffsetPx: 220,
        speechPitch: 0.78,
        speechRate: 0.86,
        hasGlasses: false,
        fezScale: { heightScale: 0.86, radiusScale: 0.90, taper: 0.08 },
        bodyMorph: { chestWidth: 1.00, waistDepth: 1.08, bellyWeight: 0.01, headWidth: 1.00 },
        lines: [
            "Tuna nehri akmam diyor... Beş ay Plevne tabyalarında aç ve susuz düşmana göğüs gerdik, teslim olmak Türk askerine yakışmaz!",
            "Kılıcımı ancak şerefli bir cenk meydanında teslim alabilirlerdi; Çar dahi hürmetle kılıcımı iade etti.",
            "Askerimin her bir damla kanı vatan toprağına helaldir; Sultanım rahat uyusun, ordu vazife başındadır!"
        ]
    },
    enver: {
        id: 'enver',
        name: 'İsmail Enver Paşa',
        title: 'Harbiye Nazırı & Başkumandan Vekili (1914 — 1918)',
        era: 'İttihat ve Terakki · Harbiye Nezareti',
        frontTex: 'models/enver_front.jpg',
        backTex: 'models/enver_back.jpg',
        realHeight: 1.71,
        imgTop: 58,
        imgHatBrim: 153,
        imgNoseY: 206,
        imgCenterX: 387,
        xScaleFix: 0.95,
        shoulderDrop: 0.062,
        mouthY: 228,
        chinY: 274,
        faceXMin: 340,
        faceXMax: 435,
        headOffsetPx: 180,
        speechPitch: 1.04,
        speechRate: 1.02,
        hasGlasses: false,
        hasFullBeard: false,
        fezScale: { heightScale: 0.84, radiusScale: 0.94, taper: 0.04 },
        bodyMorph: { chestWidth: 0.96, waistDepth: 0.96, bellyWeight: 0.0, headWidth: 0.98, neckWidth: 0.80 },
        lines: [
            "Hünkarım! Ordularımız Kafkaslar'da, Çanakkale'de ve Sina'da son neferine kadar vatanı müdafaa edecektir!",
            "Asla ye'se kapılmayınız Sultanım! Zafer, inanan ve taarruz eden cesur milletlerindir!",
            "Devlet-i Aliyye müttefiklerimizle beraber bu harpten muzaffer çıkacaktır!"
        ]
    },
    mustafa_kemal: {
        id: 'mustafa_kemal',
        name: 'Mustafa Kemal Atatürk',
        title: 'Anafartalar Kahramanı & Türkiye Cumhuriyeti Kurucusu (1881 — 1938 / 1950 Dönemi)',
        era: 'Çanakkale, Millî Mücadele & Cumhuriyet Devri (1915 — 1950)',
        frontTex: 'models/mustafa_kemal_front.jpg',
        backTex: 'models/mustafa_kemal_back.jpg',
        realHeight: 1.74,
        imgTop: 56,
        imgHatBrim: 150,
        imgNoseY: 212,
        imgCenterX: 384,
        xScaleFix: 0.95,
        shoulderDrop: 0.062,
        mouthY: 236,
        chinY: 268,
        faceXMin: 325,
        faceXMax: 445,
        headOffsetPx: 180,
        speechPitch: 1.02,
        speechRate: 0.98,
        hasGlasses: false,
        hasFullBeard: false,
        fezScale: { heightScale: 0.78, radiusScale: 0.94, taper: 0.03 },
        bodyMorph: { chestWidth: 0.95, waistDepth: 0.96, bellyWeight: 0.0, headWidth: 0.98, neckWidth: 0.82 },
        lines: [
            "Ben size taarruz emretmiyorum, ölmeyi emrediyorum! Biz ölünceye kadar geçecek zamanda yerimize başka kuvvetler gelecektir!",
            "Hattı müdafaa yoktur, sathı müdafaa vardır. O satıh bütün vatandır!",
            "Yurtta sulh, cihanda sulh! Türkiye Cumhuriyeti ilelebet payidar kalacaktır!"
        ]
    },
    suleyman: {
        id: 'suleyman',
        modelSrc: 'models/suleyman_shape.glb',
        name: 'Kanuni Sultan Süleyman Han',
        title: '10. Osmanlı Padişahı & Muhteşem Süleyman (1494 — 1566)',
        era: 'Klasik Çağ · İmparatorluğun Zirvesi · Mohaç & Viyana',
        frontTex: 'models/suleyman_front.jpg',
        backTex: 'models/suleyman_back.jpg',
        audioSrc: 'models/suleyman_speech.mp3',
        realHeight: 1.78,
        imgTop: 47,
        imgHatBrim: 216,
        imgNoseY: 278,
        yHatBrim3D: 0.695,
        yNoseTip3D: 0.615,
        imgBottom: 1346,
        imgCenterX: 384,
        xScaleFix: 0.60,
        mouthY: 314,
        chinY: 390,
        faceXMin: 320,
        faceXMax: 448,
        headOffsetPx: 210,
        speechPitch: 0.82,
        speechRate: 0.88,
        hasGlasses: false,
        headwearType: 'turban',
        bodyMorph: { chestWidth: 1.15, waistDepth: 1.12, bellyWeight: 0.02, headWidth: 1.05 },
        rageLines: [
            "Bre Paşa! Ben ki Sultanlar sultanı Süleyman Han'ım! Divanımızda bu ne gaflet, bu ne cürettir?!",
            "Peki Paşa... Madem devletin ve ordunun selameti bunu icap ettirir, fermanımızdır, öyle olsun!"
        ],
        lines: [
            "Ben ki Sultanlar sultanı, hakanlar hakanı, hükümdarlara taç giydiren Sultan Süleyman Han'ım!",
            "Kılıcımızın ulaştığı yere onların hayalleri dahi ulaşamaz; nizam-ı âlem ve adalet üzere hükmederiz!",
            "Halk içinde muteber bir nesne yok devlet gibi, olmaya devlet cihanda bir nefes sıhhat gibi..."
        ]
    }
};

// Dizilim Sıralaması (1512 Yavuz Sultan Selim -> Kanuni -> Son 7 Padişah -> Paşalar & Atatürk = 12 Şahsiyet)
const LINEUP_ORDER = [
    { id: 'yavuz', posX: -7.2 },
    { id: 'suleyman', modelSrc: 'models/suleyman_shape.glb', posX: -6.0 },
    { id: 'mahmud2', posX: -4.8 },
    { id: 'abdulmecid', posX: -3.6 },
    { id: 'abdulaziz', posX: -2.4 },
    { id: 'murad5', posX: -1.2 },
    { id: 'abdulhamid', posX: 0.0 },
    { id: 'resat', modelSrc: 'models/resat_shape.glb', posX: 1.2 },
    { id: 'vahdettin', posX: 2.4 },
    { id: 'gazi_osman', posX: 3.6 },
    { id: 'enver', posX: 4.8 },
    { id: 'mustafa_kemal', posX: 6.0 }
];

let scene, camera, renderer, controls;
let currentMode = 'lineup';
let activeCharacters = [];
let activeSpeaker = null;
let speaking = false;
let autoSpin = false;
let glassesVisible = true;
const clock = new THREE.Clock();

// --- Taban Model Önbelleği & Önbellek Kırıcı Sürüm (Anında Yükleme & 60+ FPS) ---
const ASSET_VER = '?v=16';
let cachedBaseGLTF = null;
const texLoader = new THREE.TextureLoader();

// Paylaşımlı Hafif Temas Gölgesi (2.54 Milyon Üçgenlik ShadowMap Yükünü %100 Kaldırır!)
const sharedShadowGeo = new THREE.CircleGeometry(0.32, 24);
sharedShadowGeo.rotateX(-Math.PI / 2);
const sharedShadowMat = new THREE.MeshBasicMaterial({
    color: 0x060408,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
});

// Otomatik çözünürlük & sıfır kasma ayarı: 1.0x piksel sınırı + boşta iken GPU uyutma
const maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.0);
let lastInputTime = performance.now();
let lastRenderTime = 0;
function markSceneActive() { lastInputTime = performance.now(); }
let curPixelRatio = maxPixelRatio;
let perfAcc = 0, perfFrames = 0, perfLast = performance.now();
function adaptResolution() {
    const now = performance.now();
    perfAcc += now - perfLast;
    perfLast = now;
    perfFrames++;
    if (perfAcc < 1500) return;
    const avgMs = perfAcc / perfFrames;
    perfAcc = 0; perfFrames = 0;
    let next = curPixelRatio;
    if (avgMs > 26 && curPixelRatio > 0.55) next = Math.max(0.55, curPixelRatio - 0.2);
    else if (avgMs < 15 && curPixelRatio < maxPixelRatio) next = Math.min(maxPixelRatio, curPixelRatio + 0.1);
    if (next !== curPixelRatio) {
        curPixelRatio = next;
        renderer.setPixelRatio(curPixelRatio);
        renderer.setSize(innerWidth, innerHeight);
    }
}

const cachedModels = {};
const pendingModelCallbacks = {};
function getCharacterModel(charDef, onLoad) {
    const rawSrc = charDef.modelSrc || 'models/ottoman_base_clean.glb';
    const src = rawSrc + ASSET_VER;
    if (cachedModels[src]) {
        onLoad(cachedModels[src]);
        return;
    }
    if (pendingModelCallbacks[src]) {
        pendingModelCallbacks[src].push(onLoad);
        return;
    }
    pendingModelCallbacks[src] = [onLoad];
    const loader = new GLTFLoader();
    loader.load(
        src,
        (gltf) => {
            cachedModels[src] = gltf;
            const cbs = pendingModelCallbacks[src] || [];
            delete pendingModelCallbacks[src];
            cbs.forEach((cb) => cb(gltf));
        },
        undefined,
        (err) => {
            console.warn('Model yuklenemedi:', src, err);
            const fallbackSrc = 'models/ottoman_base_clean.glb' + ASSET_VER;
            const cbs = pendingModelCallbacks[src] || [];
            delete pendingModelCallbacks[src];
            if (cachedModels[fallbackSrc]) {
                cbs.forEach((cb) => cb(cachedModels[fallbackSrc]));
            }
        }
    );
}

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x100e14);

    camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.05, 50);
    camera.position.set(0, 2.2, 8.5);

    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default', preserveDrawingBuffer: false });
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(maxPixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = false;
    document.getElementById('webgl-container').appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 1.20, 0);
    controls.minDistance = 0.35;
    controls.maxDistance = 18.0;
    controls.addEventListener('change', markSceneActive);
    window.addEventListener('pointerdown', markSceneActive, { passive: true });
    window.addEventListener('wheel', markSceneActive, { passive: true });
    window.addEventListener('keydown', markSceneActive, { passive: true });
    window.scene = scene;
    window.renderer = renderer;
    window.camera = camera;
    window.controls = controls;
    window.focusOnCharacter = focusOnCharacter;
    window.applyMouthMovement = applyMouthMovement;
    window.activeCharacters = activeCharacters;
    window.CHARACTERS_DB = CHARACTERS_DB;

    // --- Saray Aydınlatması (Geniş Divan Meclisi) ---
    scene.add(new THREE.HemisphereLight(0xfff5ea, 0x5c4a44, 1.18));

    // Yüz ve burun altı gölge kırıcı yumuşak cephe dolgusu (Eye-level Front Fill)
    const frontFill = new THREE.DirectionalLight(0xfff2e2, 0.48);
    frontFill.position.set(0, 1.45, 5.0);
    scene.add(frontFill);

    // Ana Merkez Şamdan (sol/sağ kanat ışıklarının gücü de buna eklendi: ışık sayısı 5 -> 3, GPU fragment yükü azaldı)
    const keyLight = new THREE.DirectionalLight(0xfffaee, 2.3);
    keyLight.position.set(0, 3.5, 4.0);
    keyLight.castShadow = false;
    scene.add(keyLight);

    // Arka Kontur Işığı (Fesler ve kalpaklar için)
    const rimLight = new THREE.DirectionalLight(0xffdfa8, 1.1);
    rimLight.position.set(0, 3.5, -4.0);
    scene.add(rimLight);

    buildGrandPalaceRoom();

    // 3D Tıklama ile Karakter Seçimi (Raycaster)
    const raycaster = new THREE.Raycaster();
    const clickMouse = new THREE.Vector2();
    let pDown = { x: 0, y: 0 };
    renderer.domElement.addEventListener('pointerdown', (e) => {
        pDown = { x: e.clientX, y: e.clientY };
    });
    renderer.domElement.addEventListener('pointerup', (e) => {
        const dx = e.clientX - pDown.x;
        const dy = e.clientY - pDown.y;
        if (dx * dx + dy * dy > 36) return; // sürükleme ise tıklama sayma
        clickMouse.x = (e.clientX / innerWidth) * 2 - 1;
        clickMouse.y = -(e.clientY / innerHeight) * 2 + 1;
        raycaster.setFromCamera(clickMouse, camera);
        const meshes = activeCharacters.map(c => c.mesh).filter(Boolean);
        const hits = raycaster.intersectObjects(meshes);
        if (hits.length > 0) {
            const hitMesh = hits[0].object;
            const charObj = activeCharacters.find(c => c.mesh === hitMesh);
            if (charObj) focusOnCharacter(charObj.id);
        }
    });

    addEventListener('resize', onWindowResize);
    setupUI();
}

function onWindowResize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
}

// --- Geniş Saray Meclis Salonu & Uzun Kırmızı Halı ---
function buildGrandPalaceRoom() {
    // Büyük Parke Salon Tabanı (12 Kişilik Genişletilmiş)
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 512;
    floorCanvas.height = 512;
    const ctx = floorCanvas.getContext('2d');
    
    // Mermer deseni oluştur
    const gradient = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    gradient.addColorStop(0, '#f8f4e9');
    gradient.addColorStop(1, '#e8e0d0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    
    // Damarlar
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c0b0a0';
    for (let i = 0; i < 10; i++) {
        const x1 = Math.random() * 512;
        const y1 = Math.random() * 512;
        const x2 = Math.random() * 512;
        const y2 = Math.random() * 512;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
    
    // Hafif parlaklık efekti
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 20; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const r = Math.random() * 10 + 5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;
    
    const floorTexture = new THREE.CanvasTexture(floorCanvas);
    floorTexture.wrapS = THREE.RepeatWrapping;
    floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(8, 8);
    
    const floor = new THREE.Mesh(
        new THREE.BoxGeometry(20.0, 0.06, 9.0),
        new THREE.MeshStandardMaterial({
            map: floorTexture,
            roughness: 0.45,
            metalness: 0.22
        })
    );
    floor.position.y = -0.03;
    scene.add(floor);

    // 12 Kişilik Uzun Kırmızı Osmanlı Merasim Halısı
    const carpet = new THREE.Mesh(
        new THREE.BoxGeometry(17.2, 0.01, 3.8),
        new THREE.MeshStandardMaterial({
            color: 0x481014,
            roughness: 0.92,
            metalness: 0.02
        })
    );
    carpet.position.set(-0.6, 0.005, 0.2);
    scene.add(carpet);

    // Halı Kenarı Altın Sırma Bordür
    const border = new THREE.Mesh(
        new THREE.BoxGeometry(17.4, 0.008, 4.0),
        new THREE.MeshStandardMaterial({
            color: 0xb58c38,
            roughness: 0.5,
            metalness: 0.6
        })
    );
    border.position.set(-0.6, 0.003, 0.2);
    scene.add(border);

    // Saray Avizesi (Tavanda Zarif Altın Halka & Işıltılı Kristal Küre)
    const chandelierRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.04, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 })
    );
    chandelierRing.rotation.x = Math.PI / 2;
    chandelierRing.position.set(-0.6, 4.35, -0.4);
    scene.add(chandelierRing);
    const chandelierMaterial = new THREE.MeshBasicMaterial({
        color: 0xffe4a0,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
    });
    const chandelier = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), chandelierMaterial);
    chandelier.position.set(-0.6, 4.42, -0.4);
    scene.add(chandelier);

    // Altın Varaklı Mermer Saray Sütunları (12 Adet, 12 Şahsiyete Simetrik Dağılım)
    const columnGeometry = new THREE.CylinderGeometry(0.34, 0.34, 4.0, 14);
    const goldCapGeometry = new THREE.CylinderGeometry(0.36, 0.54, 0.65, 14);
    const marbleCanvas = document.createElement('canvas');
    marbleCanvas.width = 128;
    marbleCanvas.height = 128;
    const mCtx = marbleCanvas.getContext('2d');
    const mGrad = mCtx.createLinearGradient(0, 0, 128, 128);
    mGrad.addColorStop(0, '#f0ece4');
    mGrad.addColorStop(1, '#d2cac0');
    mCtx.fillStyle = mGrad;
    mCtx.fillRect(0, 0, 128, 128);
    mCtx.lineWidth = 1;
    mCtx.strokeStyle = '#a89f96';
    for (let i = 0; i < 8; i++) {
        mCtx.beginPath();
        mCtx.moveTo(Math.random() * 128, Math.random() * 128);
        mCtx.lineTo(Math.random() * 128, Math.random() * 128);
        mCtx.stroke();
    }
    const marbleMaterial = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(marbleCanvas) });
    const goldCapMaterial = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.85 });

    for (let i = 0; i < 12; i++) {
        const cx = -8.6 + i * 1.5;
        const column = new THREE.Mesh(columnGeometry, marbleMaterial);
        column.position.set(cx, 2.0, -2.35);
        scene.add(column);

        const cap = new THREE.Mesh(goldCapGeometry, goldCapMaterial);
        cap.position.set(cx, 3.85, -2.35);
        scene.add(cap);
    }

    // Arka Bordo-Ahşap Saray Kemer Duvarı (Lambert = Sıfır PBR Gölge Yükü)
    const archWall = new THREE.Mesh(
        new THREE.BoxGeometry(20.0, 4.5, 0.2),
        new THREE.MeshLambertMaterial({ color: 0x3a1c14 })
    );
    archWall.position.set(-0.6, 2.25, -2.85);
    scene.add(archWall);

    // Saray Meşale Alev Küreleri (PointLight OLMADAN Additive Emissive = Sıfır GPU Kasması)
    const torchMat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending
    });
    const torchGeo = new THREE.SphereGeometry(0.09, 10, 10);
    for (let i = 0; i < 8; i++) {
        const torch = new THREE.Mesh(torchGeo, torchMat);
        torch.position.set(-7.6 + i * 2.0, 2.75, -2.15);
        scene.add(torch);
    }
}

// --- Modüler 3D Murassa Padişah Sorgucu (Kanuni Sultan Süleyman) ---
function createImperialSorguc() {
    const group = new THREE.Group();
    group.name = "imperial_sorguc";

    const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        metalness: 0.92,
        roughness: 0.18
    });

    const rubyMat = new THREE.MeshStandardMaterial({
        color: 0x990015,
        metalness: 0.35,
        roughness: 0.12
    });

    // Merkez Damla Yakut Yuvası
    const dropGeo = new THREE.ConeGeometry(0.018, 0.048, 16);
    dropGeo.rotateX(Math.PI);
    const rubyDrop = new THREE.Mesh(dropGeo, rubyMat);
    group.add(rubyDrop);

    // Altın Çerçeve ve Işınlar (Sunburst Rays)
    for (let i = 0; i < 10; i++) {
        const rayGeo = new THREE.CylinderGeometry(0.0012, 0.0028, 0.042, 6);
        const ray = new THREE.Mesh(rayGeo, goldMat);
        ray.rotation.z = (i / 10) * Math.PI * 2;
        group.add(ray);
    }

    // Imperial Kara Balıkçıl Kuşu Tüyü (Black Egret Plume)
    const plumeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(0.008, 0.08, 0.010),
        new THREE.Vector3(-0.005, 0.15, 0.014),
        new THREE.Vector3(-0.015, 0.20, 0.008)
    ]);
    const plumeMat = new THREE.MeshStandardMaterial({
        color: 0x14141c,
        roughness: 0.85,
        metalness: 0.1
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(plumeCurve, 20, 0.003, 8, false), plumeMat));

    return group;
}

// --- Modüler 3D Altın Tel Gözlük ---
function createWireGlasses() {
    const group = new THREE.Group();
    group.name = "modular_wire_glasses";

    const frameMat = new THREE.MeshStandardMaterial({
        color: 0xdcb85c,
        metalness: 0.88,
        roughness: 0.20
    });

    const glassMat = new THREE.MeshStandardMaterial({
        color: 0xedf5ff,
        transparent: true,
        opacity: 0.32,
        roughness: 0.05,
        metalness: 0.12
    });

    const lensR = 0.021;
    const rimThick = 0.0016;
    const halfIpd = 0.038;

    // Sol Çerçeve & Cam
    const leftRim = new THREE.Mesh(new THREE.TorusGeometry(lensR, rimThick, 16, 36), frameMat);
    leftRim.position.x = -halfIpd;
    group.add(leftRim);

    const leftGlass = new THREE.Mesh(new THREE.CircleGeometry(lensR - rimThick, 32), glassMat);
    leftGlass.position.x = -halfIpd;
    group.add(leftGlass);

    // Sağ Çerçeve & Cam
    const rightRim = new THREE.Mesh(new THREE.TorusGeometry(lensR, rimThick, 16, 36), frameMat);
    rightRim.position.x = halfIpd;
    group.add(rightRim);

    const rightGlass = new THREE.Mesh(new THREE.CircleGeometry(lensR - rimThick, 32), glassMat);
    rightGlass.position.x = halfIpd;
    group.add(rightGlass);

    // Burun Köprüsü
    const bridgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-halfIpd + lensR, 0, 0),
        new THREE.Vector3(0, 0.004, -0.002),
        new THREE.Vector3(halfIpd - lensR, 0, 0)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 16, rimThick, 8, false), frameMat));

    // Kulak Sapları
    const templeLen = 0.18;
    const lCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-halfIpd - lensR, 0, 0),
        new THREE.Vector3(-0.082, 0.002, -0.06),
        new THREE.Vector3(-0.092, -0.005, -0.12),
        new THREE.Vector3(-0.104, -0.024, -templeLen)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(lCurve, 24, rimThick * 0.8, 8, false), frameMat));

    const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(halfIpd + lensR, 0, 0),
        new THREE.Vector3(0.078, 0.002, -0.06),
        new THREE.Vector3(0.088, -0.005, -0.12),
        new THREE.Vector3(0.098, -0.024, -templeLen)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 24, rimThick * 0.8, 8, false), frameMat));

    return group;
}

// --- Selimî Sarık + Börk: dokunun silüetinden üretilen ayrı LatheGeometry (heykel fes yerine) ---
function buildSelimiTurbanMesh(charDef, frontTex, backTex, pxPerUnit, uvMaxY, imgTop, imgHatBrim, cx, cz) {
    const xs = charDef.xScaleFix ?? 1.0;
    const yBrim = 0.776;
    const prof = charDef.turbanProfile;
    const pyToY = (py) => uvMaxY - ((py - imgTop) / (imgHatBrim - imgTop)) * (uvMaxY - yBrim);
    const pts = [];
    // alttan içeri kıvrılan dudak/alın kapanışı (boşluk/kırmızı şerit görünmez)
    pts.push(new THREE.Vector2(0.048, yBrim + 0.001));
    // alttan yukarı: (yarıçap, y)
    for (let i = prof.length - 1; i >= 0; i--) {
        const [py, hw] = prof[i];
        const rimBoost = py >= 154 ? 1.04 : 1.0;
        pts.push(new THREE.Vector2((hw * rimBoost) / (pxPerUnit * xs), pyToY(py)));
    }
    pts.push(new THREE.Vector2(0.0, pyToY(imgTop)));   // tepe kapanışı
    const geo = new THREE.LatheGeometry(pts, 40);
    geo.scale(1.0, 1.0, 1.08);                          // baş derinliği genişlikten biraz büyük
    geo.translate(cx, 0, cz);
    const p = geo.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
        const px = charDef.turbanCenterPx + (p.getX(i) - cx) * pxPerUnit * xs;
        const py = imgTop + ((uvMaxY - p.getY(i)) / (uvMaxY - yBrim)) * (imgHatBrim - imgTop);
        uv[i * 2] = px / 768.0;
        uv[i * 2 + 1] = 1.0 - py / 1376.0;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mat = makeLekesizMaterial(frontTex, backTex, charDef);
    mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'selimi_turban';
    return mesh;
}

// --- Karakter Örneği Yükleme ---
function createCharacterInstance(charDef, posX, rotY = 0, onReady) {
    const frontTex = texLoader.load(charDef.frontTex + ASSET_VER);
    const backTex = texLoader.load(charDef.backTex + ASSET_VER);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    backTex.colorSpace = THREE.SRGBColorSpace;

    getCharacterModel(charDef, (gltf) => {
        let charMesh = null;
        gltf.scene.traverse((o) => {
            if (o.isMesh && !charMesh) charMesh = o;
        });

        const geo = charMesh.geometry.clone();
        const origMaxY = 0.959007;

        // Beden Morfu (Omuz, kilo, göbek ve heybet)
        if (charDef.bodyMorph) {
            const pos = geo.attributes.position;
            const { chestWidth = 1.0, waistDepth = 1.0, bellyWeight = 0.0, headWidth = 1.0 } = charDef.bodyMorph;
            for (let i = 0; i < pos.count; i++) {
                let y = pos.getY(i);
                let x = pos.getX(i);
                let z = pos.getZ(i);

                // 1. Gövde & Bel & Göğüs Morfu (y: -0.25 .. 0.52)
                if (y > -0.25 && y < 0.52) {
                    const factor = Math.cos(((y - 0.16) / 0.36) * Math.PI * 0.5);
                    const w = Math.max(0, factor);
                    x *= (1.0 + (chestWidth - 1.0) * 0.30 * w);
                    if (z > 0.01) {
                        z += bellyWeight * w;
                        z *= (1.0 + (waistDepth - 1.0) * w);
                    } else {
                        z *= (1.0 + (waistDepth - 1.0) * 0.45 * w);
                    }
                }

                // 2. Boyun & Çene Altı & Trapez Morfu (y: 0.46 .. 0.68)
                if (y >= 0.46 && y <= 0.68) {
                    const wNeck = Math.sin(((y - 0.46) / 0.22) * Math.PI);
                    const centerHeadX = -0.0237;

                    // Çene altı gıdı ve boğaz: Gür sakalsız liderlerde Abdülhamid'in 3D sakal çıkıntısını doğal ve hafifçe düzeltir
                    if (!charDef.hasFullBeard && z > 0.02 && y >= 0.50 && y <= 0.62) {
                        const factor = Math.sin(((y - 0.50) / 0.12) * Math.PI);
                        z = z - (z - 0.02) * 0.28 * factor;
                    }

                    // Boyun genişliği (narin boyun formu):
                    if (Math.abs(x - centerHeadX) < 0.13) {
                        const neckW = charDef.bodyMorph?.neckWidth ?? 0.84;
                        x = centerHeadX + (x - centerHeadX) * (1.0 - (1.0 - neckW) * wNeck);
                    }

                    // Sırt/trapez arkasını inceltme:
                    if (z < -0.01) {
                        const effW = (headWidth * 0.65 + chestWidth * 0.35);
                        z *= (1.0 + (effW - 1.0) * 0.75 * wNeck);
                    }
                }

                // 3. Başlık & Kafa Morfu (Keskin 0.780 basamağı OLMADAN yumuşak geçiş!)
                const centerHeadX = -0.0237;
                const centerHeadZ = -0.011;

                // Abdülhamid'in sol şakaktaki 3D fes püskülü çıkıntısını (x < -0.104, y: 0.76..0.95) diğer liderlerde düzleştir
                if (!charDef.modelSrc && y > 0.76 && y < 0.95 && x < -0.104) {
                    x = -0.104 + (x + 0.104) * 0.22;
                }

                // Abdülhamid'in aşırı öne çıkık kemerli 3D burun sırtını (y: 0.68..0.76, z > 0.105)
                // sadece farklı şahsiyetlerde (!charDef.modelSrc) smoothstep ile pürüzsüz yumuşat
                if (!charDef.modelSrc && Math.abs(x - (-0.017)) < 0.042 && y > 0.680 && y < 0.765 && z > 0.105) {
                    const wy = THREE.MathUtils.smoothstep(y, 0.680, 0.718) * (1.0 - THREE.MathUtils.smoothstep(y, 0.732, 0.765));
                    const wx = 1.0 - THREE.MathUtils.smoothstep(Math.abs(x - (-0.017)), 0.008, 0.042);
                    const wNose = wy * wx;
                    z = 0.105 + (z - 0.105) * (1.0 - 0.52 * wNose);
                }

                // Düşük/eğimli omuzlu karakterlerde (ör. II. Mahmud, Abdülmecid) yüksek stambouline omuz köşelerini indirerek siyah arka plan silüetini önle
                if (!charDef.modelSrc && charDef.shoulderDrop && y > 0.36 && y < 0.65) {
                    const dxS = Math.abs(x - (-0.02));
                    if (dxS > 0.054) {
                        const sx = THREE.MathUtils.smoothstep(dxS, 0.054, 0.13);
                        const sy = THREE.MathUtils.smoothstep(y, 0.36, 0.47) * (1.0 - THREE.MathUtils.smoothstep(y, 0.60, 0.65));
                        const wS = sx * sy;
                        y -= charDef.shoulderDrop * 1.95 * wS;
                        x = -0.02 + Math.sign(x - (-0.02)) * (dxS - 0.036 * wS * THREE.MathUtils.smoothstep(y, 0.46, 0.60));
                    }
                }

                // Göz çukuru ve yanak geçişi: keskin basamak olmadan yanaktan alına (0.69..0.794) kesintisiz yumuşatma
                if (!charDef.modelSrc && z > 0.04 && y > 0.688 && y < 0.796) {
                    const centerFaceX = -0.019;
                    const dxE = Math.abs(x - centerFaceX);
                    if (dxE > 0.022 && dxE < 0.095) {
                        const wxE = THREE.MathUtils.smoothstep(dxE, 0.022, 0.038) * (1.0 - THREE.MathUtils.smoothstep(dxE, 0.068, 0.095));
                        const wyE = THREE.MathUtils.smoothstep(y, 0.688, 0.736) * (1.0 - THREE.MathUtils.smoothstep(y, 0.774, 0.796));
                        const zTargetE = 0.104 - 0.22 * Math.max(0, dxE - 0.040);
                        if (z < zTargetE) z += (zTargetE - z) * wxE * wyE * 0.76;
                    }
                }

                if (charDef.headwearType === 'selimi_turban') {
                    if (y >= 0.50) {
                        const wHead = THREE.MathUtils.smoothstep(y, 0.50, 0.68);
                        const scaleX = 1.0 + (headWidth - 1.0) * wHead;
                        x = centerHeadX + (x - centerHeadX) * scaleX;
                    }
                    // Kalıptaki heykel FES'i kökten yok et: y > 0.774 üstündeki fes geometrisini kafatası kapağına çökert.
                    // Sarık + börk ayrı bir LatheGeometry olarak (buildSelimiTurbanMesh) dokunun silüetine birebir göre eklenir.
                    if (y > 0.774) {
                        const tc = THREE.MathUtils.smoothstep(y, 0.774, 0.788);
                        const k = 1.0 - 0.58 * tc;
                        x = centerHeadX + (x - centerHeadX) * k;
                        z = centerHeadZ + (z - centerHeadZ) * k;
                        y = THREE.MathUtils.lerp(y, 0.773, tc);
                    } else if (y > 0.752) {
                        const tf = THREE.MathUtils.smoothstep(y, 0.752, 0.774);
                        x = centerHeadX + (x - centerHeadX) * (1.0 - 0.08 * tf);
                        z = centerHeadZ + (z - centerHeadZ) * (1.0 - 0.06 * tf);
                    }
                    // Kaftan eteği ve kürklü omuz heybeti (y: -0.76 .. 0.45)
                    if (y > -0.76 && y < 0.15) {
                        const wSkirt = THREE.MathUtils.smoothstep(y, -0.76, -0.58) * (1.0 - THREE.MathUtils.smoothstep(y, -0.05, 0.15));
                        x *= (1.0 + 0.22 * wSkirt);
                        z *= (1.0 + 0.18 * wSkirt);
                    }
                } else if (y >= 0.50) {
                    const wHead = THREE.MathUtils.smoothstep(y, 0.50, 0.68);
                    if (charDef.headwearType === 'turban') {
                        const scaleX = 1.0 + (headWidth - 1.0) * wHead;
                        x = centerHeadX + (x - centerHeadX) * scaleX;
                    } else {
                        const wFez = THREE.MathUtils.smoothstep(y, 0.785, 0.822);
                        const hs = charDef.fezScale?.heightScale ?? 1.0;
                        const rs = charDef.fezScale?.radiusScale ?? headWidth;
                        const taper = charDef.fezScale?.taper ?? 0.08;
                        const tTop = THREE.MathUtils.smoothstep(y, 0.805, 0.955);
                        const taperMult = 1.0 - taper * tTop;

                        // Kafa genişliğinden (headWidth) fes/kalpak genişliğine (rs * taperMult) hem X hem Z'de pürüzsüz geçiş
                        const targetXScale = THREE.MathUtils.lerp(1.0 + (headWidth - 1.0) * wHead, rs * taperMult, wFez);
                        x = centerHeadX + (x - centerHeadX) * targetXScale;
                        const targetZScale = THREE.MathUtils.lerp(1.0, rs * taperMult, wFez);
                        z = centerHeadZ + (z - centerHeadZ) * targetZScale;

                        if (y > 0.790) {
                            y = 0.790 + (y - 0.790) * hs;
                        }

                        const skullBackScale = charDef.bodyMorph?.skullBackScale ?? 1.0;
                        if (z < -0.01 && y < 0.795) {
                            z = centerHeadZ + (z - centerHeadZ) * skullBackScale;
                        }
                    }
                }
                pos.setXYZ(i, x, y, z);
            }
            pos.needsUpdate = true;
        }

        geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const uvMaxY = (charDef.headwearType === 'selimi_turban') ? origMaxY : bb.max.y;
        const meshH = uvMaxY - bb.min.y;
        const effectiveMeshH = meshH;
        const centerRefX = (bb.max.x + bb.min.x) * 0.5;
        const imgTop = charDef.imgTop ?? 80;
        const imgBottom = charDef.imgBottom ?? 1309;
        const imgHatBrim = charDef.imgHatBrim ?? 155;
        const pxPerUnit = (imgBottom - imgTop) / effectiveMeshH;

        const pos = geo.attributes.position;
        const uv = new Float32Array(pos.count * 2);
        const yHatBrim3D = (charDef.headwearType === 'selimi_turban') ? 0.776 : (charDef.yHatBrim3D ?? 0.788);
        const yNoseTip3D = charDef.yNoseTip3D ?? 0.719;
        const imgNoseY = charDef.imgNoseY ?? null;
        const useDirectLinearUV = false; // Piecewise UV kilitleme: 3D fes (y>=0.805) her zaman fes dokusuna eslenir, alina asla tasmaz

        for (let i = 0; i < pos.count; i++) {
            let x = pos.getX(i);
            let y = pos.getY(i);
            let z = pos.getZ(i);
            const px = charDef.imgCenterX + (x - centerRefX) * pxPerUnit * (charDef.xScaleFix ?? 1.0);
            let py;
            if (useDirectLinearUV) {
                py = imgTop + (uvMaxY - y) * pxPerUnit;
            } else if (y >= yHatBrim3D) {
                const tHat = (uvMaxY - y) / Math.max(0.01, uvMaxY - yHatBrim3D);
                py = imgTop + tHat * (imgHatBrim - imgTop);
            } else if (imgNoseY !== null && y >= yNoseTip3D) {
                const tUpperFace = (yHatBrim3D - y) / (yHatBrim3D - yNoseTip3D);
                py = imgHatBrim + tUpperFace * (imgNoseY - imgHatBrim);
            } else if (imgNoseY !== null) {
                const tLowerBody = (yNoseTip3D - y) / Math.max(0.01, yNoseTip3D - bb.min.y);
                py = imgNoseY + tLowerBody * (imgBottom - imgNoseY);
            } else {
                const tBody = (yHatBrim3D - y) / Math.max(0.01, yHatBrim3D - bb.min.y);
                py = imgHatBrim + tBody * (imgBottom - imgHatBrim);
            }
            uv[i * 2] = px / 768.0;
            uv[i * 2 + 1] = 1.0 - py / 1376.0;

            // UV hesaplandıktan hemen sonra A-Pose açık kolları tek döngüde gövde yanına indir
            if (Math.abs(x) > 0.135 && y < 0.42 && y > -0.22) {
                const armT = THREE.MathUtils.clamp((0.42 - y) / 0.52, 0.0, 1.0);
                const excessX = Math.abs(x) - 0.135;
                x = Math.sign(x) * (0.135 + excessX * (1.0 - 0.34 * armT));
                z += 0.018 * armT;
                pos.setXYZ(i, x, y, z);
            }
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        pos.needsUpdate = true;
        geo.computeVertexNormals();

        const mat = makeLekesizMaterial(frontTex, backTex, charDef);
        
        const model = new THREE.Group();
        const charMeshInstance = new THREE.Mesh(geo, mat);
        model.add(charMeshInstance);

        if (charDef.headwearType === 'selimi_turban' && charDef.turbanProfile) {
            model.add(buildSelimiTurbanMesh(charDef, frontTex, backTex, pxPerUnit, uvMaxY, imgTop, imgHatBrim, -0.0237, -0.0055));
        }

        // Sıfır GPU maliyetli yumuşak zemin gölgesi
        const shadowDisc = new THREE.Mesh(sharedShadowGeo, sharedShadowMat);
        shadowDisc.position.set(0, bb.min.y + 0.004, 0);
        model.add(shadowDisc);

        const s = charDef.realHeight / meshH;
        model.scale.setScalar(s);
        model.position.set(posX, -bb.min.y * s, 0);
        model.rotation.y = rotY;
        scene.add(model);

        let glassesMesh = null;
        if (charDef.hasGlasses) {
            glassesMesh = createWireGlasses();
            const hw = (charDef.bodyMorph && charDef.bodyMorph.headWidth) || 1.0;
            glassesMesh.scale.set(hw, 1.0, 1.0);
            glassesMesh.position.set(-0.020, 0.765, 0.140);
            glassesMesh.rotation.x = 0.04;
            glassesMesh.visible = glassesVisible;
            model.add(glassesMesh);
        }

        const charObj = {
            id: charDef.id,
            def: charDef,
            model: model,
            mesh: charMeshInstance,
            material: mat,
            mouthOpen: 0,
            mouthTarget: 0,
            glassesMesh: glassesMesh,
            posX: posX
        };

        if (onReady) onReady(charObj);
    });
}

// --- Doğal Dudak Açılma, 3 Kademeli Yürüme/Koşma ve 360° Yan Profil Temizleme Shader'ı ---
function makeLekesizMaterial(frontTex, backTex, charDef) {
    // PBR (MeshStandard) yerine Lambert: roughness 0.72 / metalness 0.04 zaten neredeyse mat olduğundan görüntü aynı, fragment maliyeti ~3x az
    const mat = new THREE.MeshLambertMaterial({
        map: frontTex
    });

    const eyeRowY = (charDef.imgHatBrim ?? 155) + 28.0;
    const isSuleyman = (charDef.id === 'suleyman');
    const hatBottomY = isSuleyman ? 0.735 : 0.798;
    const faceBottomY = isSuleyman ? 0.565 : 0.648;

    mat.userData.uniforms = {
        backMap: { value: backTex },
        mouthOpen: { value: 0.0 },
        uMouthCenter: { value: new THREE.Vector2(charDef.imgCenterX, charDef.mouthY) },
        uBrowCenter: { value: new THREE.Vector2(charDef.imgCenterX, eyeRowY) },
        uHatBottomY: { value: hatBottomY },
        uFaceBottomY: { value: faceBottomY },
        uWalkPhase: { value: 0.0 },
        uWalkWeight: { value: 0.0 },
        uWalkMode: { value: 0.0 },       // 0.0: Normal, 1.0: Acele, 2.0: Koşma (Run)
        uBrowFurrow: { value: 0.0 },     // 0.0 .. 1.0: Kaş çatma & celalli bakış
        uRightArmRaise: { value: 0.0 },  // 0.0 .. 1.0: Sinirlenince sağ eli/kolu kaldırma
        uTorsoPuff: { value: 0.0 }       // 0.0 .. 1.0: Göğüs kabartma / nefes
    };

    mat.onBeforeCompile = (shader) => {
        shader.uniforms.backMap = mat.userData.uniforms.backMap;
        shader.uniforms.mouthOpen = mat.userData.uniforms.mouthOpen;
        shader.uniforms.uMouthCenter = mat.userData.uniforms.uMouthCenter;
        shader.uniforms.uBrowCenter = mat.userData.uniforms.uBrowCenter;
        shader.uniforms.uHatBottomY = mat.userData.uniforms.uHatBottomY;
        shader.uniforms.uFaceBottomY = mat.userData.uniforms.uFaceBottomY;
        shader.uniforms.uWalkPhase = mat.userData.uniforms.uWalkPhase;
        shader.uniforms.uWalkWeight = mat.userData.uniforms.uWalkWeight;
        shader.uniforms.uWalkMode = mat.userData.uniforms.uWalkMode;
        shader.uniforms.uBrowFurrow = mat.userData.uniforms.uBrowFurrow;
        shader.uniforms.uRightArmRaise = mat.userData.uniforms.uRightArmRaise;
        shader.uniforms.uTorsoPuff = mat.userData.uniforms.uTorsoPuff;

        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
varying float vObjNz;
varying vec3 vObjPos;
uniform float mouthOpen;
uniform float uWalkPhase;
uniform float uWalkWeight;
uniform float uWalkMode;
uniform float uBrowFurrow;
uniform float uRightArmRaise;
uniform float uTorsoPuff;`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
vObjNz = normal.z;
vObjPos = position;

// 0) GPU ÜZERİNDE SIFIR MALİYETLİ ANATOMİK ÇENE HAREKETİ (CPU->GPU yüklemesi yok!)
if (mouthOpen > 0.002 && position.y > 0.56 && position.y < 0.675 && position.z > 0.02 && abs(position.x + 0.018) < 0.055) {
    float wJawY = sin(((position.y - 0.56) / 0.115) * 3.14159);
    float wJawX = 1.0 - clamp(abs(position.x + 0.018) / 0.055, 0.0, 1.0);
    float wJaw = wJawY * wJawX * mouthOpen;
    transformed.y -= 0.0055 * wJaw;
    transformed.z -= 0.0020 * wJaw;
}

// A) BİYOMEKANİK ÇOK EKLEMLİ YÜRÜME / KOŞMA (KALÇA + DİZ 62° + BİLEK + DİRSEK + PELVİS SALINIMI)
if (uWalkWeight > 0.001) {
    float runMix = clamp(uWalkMode * 0.5, 0.0, 1.0);
    float hipAmp = mix(0.36, 0.72, runMix);
    float maxKneeRad = mix(1.08, 1.65, runMix); // 62° (1.08 rad) yürüyüşte diz kırılması, koşuda daha derin
    float armAmp = mix(0.28, 0.78, runMix);
    float bodyBob = abs(cos(uWalkPhase)) * mix(0.014, 0.032, runMix) * uWalkWeight;
    float bodySway = sin(uWalkPhase) * mix(0.010, 0.018, runMix) * uWalkWeight;
    transformed.y += bodyBob;
    transformed.x += bodySway;

    // 1. Kalça + Diz + Ayak Bileği Gerçek Dairesel Eklem Rotasyonu (y < 0.06)
    if (position.y < 0.06) {
        float hipBlend = smoothstep(0.06, -0.08, position.y);
        float legSide = smoothstep(-0.04, 0.04, position.x) * 2.0 - 1.0; // -1 sağ, +1 sol
        float phi = uWalkPhase + (legSide < 0.0 ? 3.14159 : 0.0);
        float hipAngle = sin(phi) * hipAmp * hipBlend * uWalkWeight;

        // Kalça eklem noktası etrafında gerçek dairesel dönme (yHip = 0.04)
        float yHip = 0.04;
        float dyH = transformed.y - yHip;
        float dzH = transformed.z;
        float ch = cos(hipAngle);
        float sh = sin(hipAngle);
        transformed.y = yHip + dyH * ch - dzH * sh;
        transformed.z = dyH * sh + dzH * ch;

        // Diz eklemi (yKnee = -0.44): Salınım ve topuk kalkış fazında diz arkaya gerçekçi katlanır
        if (position.y < -0.40) {
            float kneeBlend = smoothstep(-0.40, -0.52, position.y);
            float swingFlex = max(0.0, sin(phi - 0.85)) * maxKneeRad;
            float stanceCushion = max(0.0, -sin(phi)) * 0.14;
            float kneeAngle = -(swingFlex + stanceCushion) * kneeBlend * uWalkWeight;

            // Kalça rotasyonu sonrası güncel diz pivotu
            float kneePivotY = yHip + (-0.44 - yHip) * ch;
            float kneePivotZ = (-0.44 - yHip) * sh;
            float dyK = transformed.y - kneePivotY;
            float dzK = transformed.z - kneePivotZ;
            float ck = cos(kneeAngle);
            float sk = sin(kneeAngle);
            transformed.y = kneePivotY + dyK * ck - dzK * sk;
            transformed.z = kneePivotZ + dyK * sk + dzK * ck;

            // Ayak bileği basış açısı (y < -0.82) — zemin temasında burun kalkışı
            if (position.y < -0.82) {
                float ankleBlend = smoothstep(-0.82, -0.90, position.y);
                transformed.y += max(0.0, cos(phi)) * 0.018 * ankleBlend * uWalkWeight;
            }
        }
    }
    // 2. Omuz & Dirsek Gerçek Dairesel Salınımı (y: -0.25 .. 0.46, abs(x) > 0.12)
    if (position.y > -0.25 && position.y < 0.46 && abs(position.x) > 0.12) {
        float armMask = smoothstep(0.12, 0.17, abs(position.x)) * smoothstep(0.46, 0.36, position.y);
        float armSide = sign(position.x);
        float armPhi = uWalkPhase + (armSide < 0.0 ? 0.0 : 3.14159);
        float shoulderAngle = sin(armPhi) * armAmp * armMask * uWalkWeight;

        float yShoulder = 0.40;
        float dyS = transformed.y - yShoulder;
        float dzS = transformed.z;
        float cs = cos(shoulderAngle);
        float ss = sin(shoulderAngle);
        transformed.y = yShoulder + dyS * cs - dzS * ss;
        transformed.z = dyS * ss + dzS * cs;

        // Dirsek eklemi kırılması (y < 0.14) — doğal yürüyüşte bile 18°-45° kıvrım
        if (position.y < 0.14) {
            float elbowMask = smoothstep(0.14, 0.04, position.y) * armMask;
            float elbowAngle = (mix(0.28, 0.95, runMix) + max(0.0, sin(armPhi)) * 0.32) * elbowMask * uWalkWeight;
            float elbowPivotY = yShoulder + (0.14 - yShoulder) * cs;
            float elbowPivotZ = (0.14 - yShoulder) * ss;
            float dyE = transformed.y - elbowPivotY;
            float dzE = transformed.z - elbowPivotZ;
            float ce = cos(elbowAngle);
            float se = sin(elbowAngle);
            transformed.y = elbowPivotY + dyE * ce - dzE * se;
            transformed.z = elbowPivotZ + dyE * se + dzE * ce;
        }
    }
    // 3. Omuz, Göğüs Kafesi ve Boyun Karşı-Burulması (Counter-Torso Twist)
    if (position.y > 0.05 && position.y < 0.56) {
        float torsoW = smoothstep(0.05, 0.48, position.y);
        transformed.z += sin(uWalkPhase) * sign(position.x) * mix(0.025, 0.055, runMix) * torsoW * uWalkWeight;
    }
}

// B) TAM VÜCUT CELALLENME / EL-KOL JESTİ VE GÖĞÜS KABARMA MOTORU
if (uRightArmRaise > 0.001 || uTorsoPuff > 0.001) {
    // Sağ kol ve elin hiddetle / ferman verir gibi öne ve yukarı kalkması (position.x < -0.10)
    if (position.x < -0.10 && position.y < 0.46 && position.y > -0.25) {
        float wArm = clamp((0.46 - position.y) / 0.50, 0.0, 1.0);
        float sideMask = smoothstep(-0.10, -0.15, position.x);
        float r = uRightArmRaise * wArm * sideMask;
        transformed.z += r * 0.34;
        transformed.y += r * 0.29;
        transformed.x -= r * 0.06;
    }
    // Sol elin belde/kabzada hafif gerilmesi
    if (position.x > 0.10 && position.y < 0.44 && position.y > -0.25) {
        float wArmL = clamp((0.44 - position.y) / 0.50, 0.0, 1.0) * smoothstep(0.10, 0.15, position.x);
        transformed.z += uRightArmRaise * wArmL * 0.09;
    }
    // Göğüs ve omuzların heybetle kabarması
    if (position.y > 0.08 && position.y < 0.54 && normal.z > 0.0) {
        float wChest = sin(((position.y - 0.08) / 0.46) * 3.14159);
        transformed.z += uTorsoPuff * 0.030 * wChest;
        transformed.y += uTorsoPuff * 0.016 * wChest;
    }
}`);

        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
                varying float vObjNz;
                varying vec3 vObjPos;
                uniform sampler2D backMap;
                uniform float mouthOpen;
                uniform vec2 uMouthCenter;
                uniform vec2 uBrowCenter;
                uniform float uHatBottomY;
                uniform float uFaceBottomY;
                uniform float uBrowFurrow;`)
            .replace('#include <map_fragment>', `
                vec2 uvFront = vMapUv;
                vec2 ipRaw = vec2(uvFront.x * 768.0, (1.0 - uvFront.y) * 1376.0);

                // --- GERÇEKÇİ KAŞ ÇATMA & CELALLİ BAKIŞ (uBrowFurrow) ---
                if (uBrowFurrow > 0.001 && vObjPos.z > 0.05) {
                    vec2 db = ipRaw - uBrowCenter;
                    float bxMask = 1.0 - smoothstep(10.0, 52.0, abs(db.x));
                    float byMask = 1.0 - smoothstep(4.0, 26.0, abs(db.y + 6.0));
                    float browZone = bxMask * byMask;
                    if (browZone > 0.001) {
                        float innerPull = (1.0 - smoothstep(0.0, 32.0, abs(db.x)));
                        float downShiftPx = uBrowFurrow * 7.8 * browZone * (0.45 + 0.55 * innerPull);
                        float inShiftPx = -sign(db.x) * uBrowFurrow * 4.2 * browZone * innerPull;
                        uvFront.y += downShiftPx / 1376.0;
                        uvFront.x += inShiftPx / 768.0;
                    }
                }

                vec4 fc = texture2D(map, uvFront);
                vec2 backUv = vec2(1.0 - vMapUv.x, vMapUv.y);
                vec4 bc = texture2D(backMap, backUv);
                
                // Ön yüzdeki burun altı, kaş/şapka altı ve yanak kenarlarında (vObjPos.z > 0.025) ASLA arka siyah dokuyu karıştırma!
                float fw = clamp(smoothstep(-0.18, 0.04, vObjNz) + smoothstep(0.015, 0.052, vObjPos.z), 0.0, 1.0);
                vec4 texel = mix(bc, fc, fw);

                // Kaş arası (Glabella) hiddet gölgesi / kırışıklığı
                if (uBrowFurrow > 0.01 && vObjPos.z > 0.06) {
                    vec2 db = ipRaw - uBrowCenter;
                    float glabella = (1.0 - smoothstep(0.0, 13.0, abs(db.x))) * (1.0 - smoothstep(0.0, 16.0, abs(db.y + 4.0)));
                    float crease = smoothstep(1.5, 4.5, abs(db.x)) * (1.0 - smoothstep(4.5, 8.5, abs(db.x)));
                    texel.rgb *= (1.0 - uBrowFurrow * glabella * (0.26 + 0.24 * crease));
                }

                // --- DOĞAL DUDAK AÇILMA & DİŞ IŞILTISI ---
                if (mouthOpen > 0.02 && vObjPos.z > 0.05) {
                    vec2 ip = vec2(uvFront.x * 768.0, (1.0 - uvFront.y) * 1376.0);
                    vec2 d = ip - uMouthCenter;
                    float rx = 22.0;
                    float ry = 0.4 + mouthOpen * 4.6;
                    float distSq = (d.x * d.x) / (rx * rx) + (d.y * d.y) / (ry * ry);

                    if (distSq < 1.0) {
                        float inside = 1.0 - smoothstep(0.65, 1.0, distSq);
                        vec3 mouthCavity = vec3(0.04, 0.014, 0.016);
                        float teethY = smoothstep(-ry * 0.75, -ry * 0.45, d.y) * (1.0 - smoothstep(-ry * 0.15, 0.25, d.y));
                        float teethX = 1.0 - smoothstep(6.0, 13.0, abs(d.x));
                        float teethMask = teethY * teethX * smoothstep(0.18, 0.55, mouthOpen);
                        vec3 teethColor = vec3(0.86, 0.84, 0.80);
                        vec3 mouthColor = mix(mouthCavity, teethColor, teethMask * 0.85);
                        texel.rgb = mix(texel.rgb, mouthColor, inside * fw * smoothstep(0.04, 0.28, mouthOpen));
                    }
                }

                diffuseColor *= texel;
            `);
    };
    return mat;
}

// --- Konuşma & Çene Deformasyonu (Sıfır CPU Yükü, %100 GPU Uniform) ---
function applyMouthMovement(charObj, val) {
    if (charObj && charObj.material && charObj.material.userData.uniforms) {
        charObj.material.userData.uniforms.mouthOpen.value = val;
    }
}

// --- Sahne Modu Değiştirme ---
function loadSceneMode(mode) {
    currentMode = mode;
    showLoading(true, "Meclis toplanıyor…");

    // Eski modelleri temizle
    activeCharacters.forEach((c) => {
        scene.remove(c.model);
        c.model.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) {
                if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
                else o.material.dispose();
            }
        });
    });
    activeCharacters = [];
    window.activeCharacters = activeCharacters;
    activeSpeaker = null;

    if (mode === 'lineup') {
        // 🏛️ BÜYÜK DİVAN DİZİLİMİ: Son 7 Padişah + Gazi Osman + Enver + Mustafa Kemal (10 Kişi Yan Yana!)
        let loadedCount = 0;
        const total = LINEUP_ORDER.length;

        LINEUP_ORDER.forEach((item) => {
            const def = CHARACTERS_DB[item.id];
            createCharacterInstance(def, item.posX, 0, (obj) => {
                activeCharacters.push(obj);
                loadedCount++;
                if (loadedCount === total) {
                    showLoading(false);
                    updateUIForLineup();
                    setCamera('lineup_wide');
                }
            });
        });

    } else if (mode === 'dual') {
        // İkili Meclis: Vahdettin & Enver Paşa
        let loadedCount = 0;
        const checkDone = () => {
            loadedCount++;
            if (loadedCount === 2) {
                showLoading(false);
                updateUIForDual();
                setCamera('dual');
            }
        };

        createCharacterInstance(CHARACTERS_DB.vahdettin, -0.55, 0.18, (obj) => {
            activeCharacters.push(obj);
            checkDone();
        });

        createCharacterInstance(CHARACTERS_DB.enver, 0.55, -0.18, (obj) => {
            activeCharacters.push(obj);
            checkDone();
        });

    } else {
        // Tekli Karakter İnceleme
        const charDef = CHARACTERS_DB[mode];
        createCharacterInstance(charDef, 0, 0, (obj) => {
            activeCharacters.push(obj);
            showLoading(false);
            updateUIForSingle(charDef);
            setCamera('single_face');
        });
    }
}

// --- Konuşma & Seslendirme (Stüdyo MP3 + Web Speech Fallback) ---
let currentAudio = null;
let audioCtx = null;
let speechAnalyser = null;
const speechBuf = new Uint8Array(1024);

function speakCharacter(charId, text) {
    const charObj = activeCharacters.find(c => c.id === charId);
    if (!charObj || speaking) return;

    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }

    speaking = true;
    activeSpeaker = charObj;
    charObj.maxLevel = 0;
    document.getElementById('subtitle').textContent = `${charObj.def.name}: "${text}"`;

    // Konuşan kişinin önüne kamerayı odakla
    focusOnCharacter(charId);

    const finish = () => {
        speaking = false;
        if (activeSpeaker) activeSpeaker.mouthTarget = 0;
        activeSpeaker = null;
        if (currentAudio) {
            currentAudio.pause();
            currentAudio = null;
        }
    };

    // 1. Kalın erkek nöral ses: models/voice/<id>_<replik no>.mp3 (tools/build_voices.py)
    //    Tarayıcının ince robot sesi (speechSynthesis) bilerek KULLANILMAZ.
    let lineIndex = charObj.def.lines.indexOf(text);
    if (lineIndex < 0) lineIndex = 0;
    const audioPath = `models/voice/${charId}_${lineIndex}.mp3`;
    const audio = new Audio(audioPath);
    currentAudio = audio;

    // Sesin gerçek şiddetine göre ağız açılsın (RMS lip-sync)
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        if (!speechAnalyser) {
            speechAnalyser = audioCtx.createAnalyser();
            speechAnalyser.fftSize = 1024;
            speechAnalyser.connect(audioCtx.destination);
        }
        audioCtx.createMediaElementSource(audio).connect(speechAnalyser);
    } catch (e) {
        // Web Audio yoksa ses yine çalar, ağız yedek ritimle hareket eder
    }

    audio.onended = finish;
    audio.onerror = () => {
        // Ses dosyası yoksa sessizce altyazı süresince ağız hareketi
        setTimeout(() => { if (speaking) finish(); }, text.length * 75 + 1200);
    };

    audio.play().catch(() => {
        audio.onerror();
    });
}

// --- Kamera Odaklama ---
function focusOnCharacter(charId) {
    const charObj = activeCharacters.find(c => c.id === charId);
    if (!charObj) return;
    selectedCharId = charId;

    const x = charObj.posX;
    const targetY = 1.48;
    camera.position.set(x, 1.50, 0.95);
    controls.target.set(x, targetY, 0);
    controls.update();

    updateCharacterInfoPanel(charObj.def);
}

function setCamera(mode) {
    const presets = {
        lineup_wide: { pos: [-0.6, 2.8, 17.5], target: [-0.6, 1.20, 0] },
        lineup_classical: { pos: [-6.6, 1.65, 2.4], target: [-6.6, 1.45, 0] },
        lineup_left: { pos: [-4.6, 1.7, 3.8], target: [-4.5, 1.35, 0] },
        lineup_right: { pos: [3.2, 1.7, 3.2], target: [3.0, 1.35, 0] },
        dual: { pos: [0, 1.40, 3.4], target: [0, 1.25, 0] },
        single_face: { pos: [0, 1.50, 0.78], target: [0, 1.48, 0] },
        single_body: { pos: [0, 1.05, 3.25], target: [0, 0.90, 0] }
    };
    const p = presets[mode] || presets.lineup_wide;
    camera.position.set(...p.pos);
    controls.target.set(...p.target);
    controls.update();
}

function updateCharacterInfoPanel(charDef) {
    document.getElementById('char-name').textContent = charDef.name;
    document.getElementById('char-title').textContent = charDef.title;
    document.getElementById('char-era').textContent = charDef.era;

    const speechBox = document.getElementById('speech-buttons');
    speechBox.innerHTML = '';
    charDef.lines.forEach((line) => {
        const btn = document.createElement('button');
        btn.className = 'wide';
        btn.textContent = `"${line.length > 55 ? line.slice(0, 52) + '' : line}"`;
        btn.onclick = () => speakCharacter(charDef.id, line);
        speechBox.appendChild(btn);
    });

    document.getElementById('glasses-group').style.display = charDef.hasGlasses ? 'block' : 'none';
}

function updateUIForLineup() {
    document.getElementById('char-name').textContent = "🏛️ Büyük Osmanlı Meclisi";
    document.getElementById('char-title').textContent = "Osmanlı Meclisi: Muhteşem Süleyman'dan Atatürk'e (11 Şahsiyet)";
    document.getElementById('char-era').textContent = "1520 - 1922 · Klasik Çağ & Tanzimat'tan Millî Mücadele'ye";

    // Kamera Kontrolleri
    const camBox = document.getElementById('cam-buttons');
    camBox.innerHTML = `
        <button data-cam="lineup_wide" class="active">Tüm Meclis (Panoramik)</button>
        <button data-cam="lineup_classical">Muhteşem Süleyman (Klasik Çağ)</button>
        <button data-cam="lineup_left">Tanzimat Kanadı (II. Mahmud & Abdülmecid)</button>
        <button data-cam="lineup_right">Son Devir & Paşalar (Vahdeddin & Atatürk)</button>
    `;
    camBox.querySelectorAll('button').forEach(b => {
        b.onclick = () => {
            camBox.querySelectorAll('button').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            setCamera(b.dataset.cam);
        };
    });

    // 10 Karakter Seçim / Odaklama Tablosu
    const lineupBox = document.getElementById('lineup-selector');
    if (lineupBox) {
        lineupBox.innerHTML = '';
        LINEUP_ORDER.forEach(item => {
            const def = CHARACTERS_DB[item.id];
            const btn = document.createElement('button');
            btn.className = 'lineup-btn';
            btn.textContent = def.name.replace('Sultan ', '').replace(' Han', '');
            btn.onclick = () => focusOnCharacter(def.id);
            lineupBox.appendChild(btn);
        });
    }

    updateCharacterInfoPanel(CHARACTERS_DB.abdulhamid);
    updateSelectorActive('lineup');
}

function updateUIForDual() {
    document.getElementById('char-name').textContent = "Divan-ı Hümayun Meclisi";
    document.getElementById('char-title').textContent = "Sultan Vahdettin & Harbiye Nazırı Enver Paşa";
    document.getElementById('char-era').textContent = "1918 · Cihan Harbi & Mütareke";

    const camBox = document.getElementById('cam-buttons');
    camBox.innerHTML = `
        <button data-cam="dual" class="active">İkili Meclis</button>
        <button onclick="window.focusChar('vahdettin')">Vahdettin (Yüz & Gözlük)</button>
        <button onclick="window.focusChar('enver')">Enver Paşa (Yüz & Kalpak)</button>
    `;

    const speechBox = document.getElementById('speech-buttons');
    speechBox.innerHTML = `
        <div class="speaker-tag" style="color: #f2c974; font-size: 11px; margin-top: 4px;">👑 SULTAN VAHDETTİN</div>
        <button class="wide" onclick="window.speak('vahdettin', 0)">"Millet ile beraber bu felaketten nasıl kurtulacağız?"</button>
        <button class="wide" onclick="window.speak('vahdettin', 1)">"Saltanat makamı tarihin en ağır imtihanını vermektedir."</button>
        <div class="speaker-tag" style="color: #92d492; font-size: 11px; margin-top: 8px;">⚔️ ENVER PAŞA</div>
        <button class="wide" onclick="window.speak('enver', 0)">"Hünkarım! Ordularımız son neferine kadar vatanı müdafaa edecektir!"</button>
        <button class="wide" onclick="window.speak('enver', 1)">"Asla ye'se kapılmayınız Sultanım! Zafer taarruz edenlerindir!"</button>
    `;

    document.getElementById('glasses-group').style.display = 'block';
    updateSelectorActive('dual');
}

function updateUIForSingle(charDef) {
    updateCharacterInfoPanel(charDef);

    const camBox = document.getElementById('cam-buttons');
    camBox.innerHTML = `
        <button data-cam="single_face" class="active">Yüz Detayı</button>
        <button data-cam="single_body">Tam Boy</button>
    `;
    camBox.querySelectorAll('button').forEach(b => {
        b.onclick = () => setCamera(b.dataset.cam);
    });

    updateSelectorActive(charDef.id);
}

function updateSelectorActive(id) {
    document.querySelectorAll('[data-mode]').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === id);
    });
}

function showLoading(show, text = 'Yükleniyor…') {
    let el = document.getElementById('loading');
    if (show) {
        if (!el) {
            el = document.createElement('div');
            el.id = 'loading';
            document.body.appendChild(el);
        }
        el.textContent = text;
        el.style.display = 'block';
    } else if (el) {
        el.remove();
    }
}

function setupUI() {
    window.speak = (charId, lineIndex) => {
        const def = CHARACTERS_DB[charId];
        if (def && def.lines[lineIndex]) {
            speakCharacter(charId, def.lines[lineIndex]);
        }
    };

    window.focusChar = (charId) => {
        focusOnCharacter(charId);
    };

    document.querySelectorAll('[data-mode]').forEach((b) => {
        b.addEventListener('click', () => loadSceneMode(b.dataset.mode));
    });

    const btnWalk = document.getElementById('btn-walk');
    if (btnWalk) btnWalk.addEventListener('click', () => startWalk('normal'));
    const btnBrisk = document.getElementById('btn-brisk');
    if (btnBrisk) btnBrisk.addEventListener('click', () => startWalk('brisk'));
    const btnRun = document.getElementById('btn-run');
    if (btnRun) btnRun.addEventListener('click', () => startWalk('run'));
    const btnRage = document.getElementById('btn-rage');
    if (btnRage) btnRage.addEventListener('click', () => startRageScene());
    window.startWalk = startWalk;
    window.startRageScene = startRageScene;

    const btnGlasses = document.getElementById('btn-toggle-glasses');
    if (btnGlasses) {
        btnGlasses.addEventListener('click', () => {
            glassesVisible = !glassesVisible;
            activeCharacters.forEach((c) => {
                if (c.glassesMesh) c.glassesMesh.visible = glassesVisible;
            });
            btnGlasses.textContent = glassesVisible ? '👓 3D Altın Gözlüğü Çıkar' : '👓 3D Altın Gözlüğü Tak';
        });
    }

    document.getElementById('btn-spin').addEventListener('click', () => {
        autoSpin = !autoSpin;
        controls.autoRotate = autoSpin;
        controls.autoRotateSpeed = 1.2;
        document.getElementById('btn-spin').classList.toggle('active', autoSpin);
    });
}

// --- Serbest Uçuş Kamerası (WASD + Q/E/Space + Shift) ---
const keysDown = {};
addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    keysDown[e.code] = true;
});
addEventListener('keyup', (e) => { keysDown[e.code] = false; });
addEventListener('blur', () => { for (const k in keysDown) keysDown[k] = false; });

function updateFlyCamera(dt) {
    const speed = (keysDown.ShiftLeft || keysDown.ShiftRight) ? 7.0 : 2.6;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) return;
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const move = new THREE.Vector3();
    if (keysDown.KeyW) move.add(fwd);
    if (keysDown.KeyS) move.sub(fwd);
    if (keysDown.KeyD) move.add(right);
    if (keysDown.KeyA) move.sub(right);
    if (keysDown.KeyE || keysDown.Space) move.y += 1;
    if (keysDown.KeyQ) move.y -= 1;
    if (move.lengthSq() === 0) return;
    move.normalize().multiplyScalar(speed * dt);
    camera.position.add(move);
    controls.target.add(move);
    if (camera.position.y < 0.15) {
        const d = 0.15 - camera.position.y;
        camera.position.y += d;
        controls.target.y += d;
    }
}

// --- 3 Kademeli Hareket & Koşu Analiz Sistemi (Normal Yürüyüş / Acele Yürüme / Koşma) ---
let selectedCharId = null;
const walk = { active: false, obj: null, t: 0, startMs: 0, mode: 'normal' };

function startWalk(mode = 'normal', explicitCharId = null) {
    const id = explicitCharId || selectedCharId || (activeSpeaker && activeSpeaker.id) || 'mahmud2';
    const obj = activeCharacters.find(c => c.id === id) || activeCharacters[0];
    if (!obj) return;
    walk.active = true;
    walk.obj = obj;
    walk.mode = mode;
    walk.t = 0;
    walk.startMs = performance.now();

    // Analiz için kamerayı yürüyen/koşan karakterin yan-ön çaprazına (tüm vücut, diz ve adımları tam kadrajda görecek şekilde) odakla
    const x = obj.posX;
    camera.position.set(x + 1.85, 1.18, 3.85);
    controls.target.set(x, 0.90, 1.05);
    controls.update();
    updateCharacterInfoPanel(obj.def);
}

function updateWalk() {
    if (!walk.active) return;
    const o = walk.obj;
    const m = o.model;
    const t = (performance.now() - walk.startMs) * 0.001;
    walk.t = t;

    const isRun = walk.mode === 'run';
    const isBrisk = walk.mode === 'brisk';
    const dist = isRun ? 2.25 : (isBrisk ? 1.85 : 1.40);
    const goTime = isRun ? 2.10 : (isBrisk ? 2.30 : 2.80);
    const pauseTime = isRun ? 0.80 : 1.20;
    const freq = isRun ? 7.8 : (isBrisk ? 5.4 : 3.4);
    const modeVal = isRun ? 2.0 : (isBrisk ? 1.0 : 0.0);

    const total = goTime * 2 + pauseTime + 0.6;
    let z = 0, turn = 0, stepping = false;
    if (t < goTime) {
        z = dist * THREE.MathUtils.smootherstep(t, 0, goTime);
        stepping = true;
    } else if (t < goTime + pauseTime) {
        z = dist;
        turn = Math.sin(((t - goTime) / pauseTime) * Math.PI * 2) * 0.22;
    } else if (t < goTime + pauseTime + 0.3) {
        z = dist;
        turn = Math.PI * THREE.MathUtils.smootherstep(t, goTime + pauseTime, goTime + pauseTime + 0.3);
    } else if (t < goTime * 2 + pauseTime + 0.3) {
        const k = t - (goTime + pauseTime + 0.3);
        z = dist * (1 - THREE.MathUtils.smootherstep(k, 0, goTime));
        turn = Math.PI;
        stepping = true;
    } else if (t < total) {
        turn = Math.PI * (1 - THREE.MathUtils.smootherstep(t, total - 0.3, total));
    }
    m.position.z = z;
    m.rotation.y = o.baseRotY + turn;

    const uni = o.material?.userData?.uniforms;
    if (stepping) {
        const ph = t * Math.PI * freq;
        const bobAmp = isRun ? 0.055 : (isBrisk ? 0.032 : 0.018);
        o.walkBob = isRun ? (Math.abs(Math.sin(ph)) * bobAmp - 0.02) : (-Math.abs(Math.sin(ph)) * bobAmp);
        m.rotation.z = Math.sin(ph) * (isRun ? 0.055 : (isBrisk ? 0.038 : 0.026));
        const forwardLean = isRun ? 0.13 : (isBrisk ? 0.065 : 0.018);
        m.rotation.x = (turn > 1.5 ? -forwardLean : forwardLean) + Math.abs(Math.sin(ph)) * 0.018;
        if (uni) {
            uni.uWalkPhase.value = ph;
            uni.uWalkWeight.value = 1.0;
            uni.uWalkMode.value = modeVal;
            uni.uBrowFurrow.value = isRun ? 0.65 : (isBrisk ? 0.45 : 0.0);
        }
    } else {
        o.walkBob = 0;
        m.rotation.z *= 0.8;
        m.rotation.x *= 0.8;
        if (uni) {
            uni.uWalkWeight.value *= 0.82;
            uni.uBrowFurrow.value *= 0.85;
        }
    }
    if (t >= total) {
        m.position.z = 0;
        m.rotation.set(0, o.baseRotY, 0);
        o.walkBob = 0;
        if (uni) {
            uni.uWalkWeight.value = 0.0;
            uni.uWalkMode.value = 0.0;
            uni.uBrowFurrow.value = 0.0;
        }
        walk.active = false;
        walk.obj = null;
    }
}

// --- Tam Vücut & Yüz Mimik Sahnesi: Sinirlenme (Kaş Çatma + El Kaldırma) -> Sakinleşme ("Peki Paşa...") ---
const rageScene = { active: false, obj: null, startMs: 0 };

function startRageScene(explicitCharId) {
    const id = explicitCharId || selectedCharId || 'suleyman';
    const obj = activeCharacters.find(c => c.id === id) || activeCharacters.find(c => c.id === 'suleyman') || activeCharacters[0];
    if (!obj) return;

    selectedCharId = obj.id;
    rageScene.active = true;
    rageScene.obj = obj;
    rageScene.startMs = performance.now();

    // Hem kaş çatmayı hem sağ el/kol kalkmasını net görmek için göğüs-yüz kadrajına odaklan
    const x = obj.posX;
    camera.position.set(x + 0.12, 1.44, 1.38);
    controls.target.set(x, 1.36, 0);
    controls.update();
    updateCharacterInfoPanel(obj.def);
}

function updateRageScene(tGlobal) {
    if (!rageScene.active || !rageScene.obj) return;
    const o = rageScene.obj;
    const m = o.model;
    const uni = o.material?.userData?.uniforms;
    const elapsed = (performance.now() - rageScene.startMs) * 0.001;
    const subEl = document.getElementById('subtitle');

    const angryLine = (o.def.rageLines && o.def.rageLines[0])
        || `Bre Paşa! Devlet-i Aliyye'nin divanında bu ne gaflet, bu ne cürettir?!`;
    const calmLine = (o.def.rageLines && o.def.rageLines[1])
        || `Peki Paşa... Madem devletin ve milletin selameti bunu icap ettirir, öyle olsun!`;

    if (elapsed < 3.4) {
        // AŞAMA 1: CELALLENME / ÖFKE (Kaşlar çatılır, sağ el/kol hiddetle kalkar, göğüs kabarır)
        const ramp = THREE.MathUtils.smoothstep(elapsed, 0.0, 0.45);
        if (uni) {
            uni.uBrowFurrow.value = ramp * 1.0;
            uni.uRightArmRaise.value = ramp * (0.88 + 0.12 * Math.sin(elapsed * 7.5));
            uni.uTorsoPuff.value = ramp * 1.0;
            uni.uWalkPhase.value = elapsed * 4.0;
        }
        // Baş ve gövde hiddetle hafif öne eğilir ve sarsılır
        m.rotation.x = ramp * 0.075 + Math.sin(elapsed * 9.0) * 0.012;
        m.rotation.y = o.baseRotY + Math.sin(elapsed * 5.2) * 0.045;
        o.mouthTarget = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 12.5) * Math.cos(elapsed * 5.0));
        if (subEl) subEl.textContent = `😤 ${o.def.name}: "${angryLine}"`;
    } else if (elapsed < 6.8) {
        // AŞAMA 2: SÜKÛNET & KARAR ("Peki Paşa, öyle olsun..." - Kaşlar gevşer, kol iner, baş ağır ağır onaylar)
        const k = elapsed - 3.4;
        const calmDown = 1.0 - THREE.MathUtils.smoothstep(k, 0.0, 0.85);
        if (uni) {
            uni.uBrowFurrow.value = calmDown * 0.35;
            uni.uRightArmRaise.value = calmDown;
            uni.uTorsoPuff.value = 0.25 * Math.sin(k * 2.0);
        }
        // Ağırbaşlı "Peki Paşa" baş sallaması (nod)
        m.rotation.x = Math.sin(k * 4.2) * 0.045;
        m.rotation.y = o.baseRotY - 0.03 * Math.sin(k * 1.8);
        o.mouthTarget = k < 2.8 ? (0.20 + 0.45 * Math.abs(Math.sin(k * 8.5))) : 0.0;
        if (subEl) subEl.textContent = `👑 ${o.def.name}: "${calmLine}"`;
    } else {
        if (uni) {
            uni.uBrowFurrow.value = 0.0;
            uni.uRightArmRaise.value = 0.0;
            uni.uTorsoPuff.value = 0.0;
        }
        m.rotation.set(0, o.baseRotY, 0);
        o.mouthTarget = 0.0;
        rageScene.active = false;
        rageScene.obj = null;
    }
}

// --- GTA 5 / CoD Tarzı Gerçek İskeletli (SkinnedMesh) & Mocap Yükleyici Motoru ---
const riggedMixers = [];
window.riggedCharacters = [];

window.loadRiggedGTACharacter = function (glbUrl, posX = 0, realHeight = 1.76, initialClip = null) {
    const loader = new GLTFLoader();
    loader.load(glbUrl + ASSET_VER, (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const h = Math.max(0.01, box.max.y - box.min.y);
        const scale = realHeight / h;
        model.scale.setScalar(scale);
        model.position.set(posX, -box.min.y * scale, 0.8);

        model.traverse((child) => {
            if (child.isSkinnedMesh) {
                child.frustumCulled = false; // İskelet hareketinde kırpılmayı önle
                if (child.material) {
                    child.material.roughness = child.material.roughness ?? 0.62;
                }
            }
        });
        scene.add(model);

        const mixer = new THREE.AnimationMixer(model);
        const actions = {};
        (gltf.animations || []).forEach((clip) => {
            actions[clip.name] = mixer.clipAction(clip);
        });
        let activeAction = null;
        const firstKey = initialClip && actions[initialClip] ? initialClip : Object.keys(actions)[0];
        if (firstKey) {
            activeAction = actions[firstKey];
            activeAction.play();
        }
        const entry = {
            model, mixer, actions, activeAction,
            fadeTo(clipName, fadeDuration = 0.25) {
                if (!this.actions[clipName] || this.activeAction === this.actions[clipName]) return;
                if (this.activeAction) this.activeAction.fadeOut(fadeDuration);
                this.activeAction = this.actions[clipName];
                this.activeAction.reset().fadeIn(fadeDuration).play();
            }
        };
        riggedMixers.push(mixer);
        window.riggedCharacters.push(entry);
    });
};

// --- Animasyon Döngüsü ---
const rmsBuf = new Float32Array(1024);
function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;
    const nowMs = performance.now();
    const isBusy = speaking || walk.active || rageScene.active || autoSpin || (nowMs - lastInputTime < 2000);
    if (!isBusy && (nowMs - lastRenderTime) < 85) return; // Boştayken ~12 FPS: PC'yi ve fanı yormaz
    lastRenderTime = nowMs;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    for (let i = 0; i < riggedMixers.length; i++) {
        riggedMixers[i].update(dt);
    }

    updateFlyCamera(dt);
    if (!window.freezeAnimation) {
        updateWalk(dt);
        updateRageScene(t);
    }

    if (speaking && activeSpeaker) {
        let level = -1;
        if (speechAnalyser && currentAudio && !currentAudio.paused) {
            speechAnalyser.getFloatTimeDomainData(rmsBuf);
            let s = 0;
            for (let i = 0; i < rmsBuf.length; i++) s += rmsBuf[i] * rmsBuf[i];
            level = Math.min(1, Math.sqrt(s / rmsBuf.length) * 7.0);
            activeSpeaker.maxLevel = Math.max(activeSpeaker.maxLevel || 0, level);
            // Analizör sessiz dönüyorsa (bazı tarayıcı/çıkış durumları) yedek ritme geç
            if (currentAudio.currentTime > 0.5 && activeSpeaker.maxLevel < 0.01) level = -1;
        }
        activeSpeaker.mouthTarget = level >= 0
            ? (level < 0.06 ? 0 : 0.2 + 0.8 * level)
            : 0.28 + 0.72 * Math.abs(Math.sin(t * 11.0) * Math.sin(t * 4.6 + 0.8));

        // Konuşurken doğal kaş/mimik ve hafif el jesti
        const spUni = activeSpeaker.material?.userData?.uniforms;
        if (spUni && !rageScene.active) {
            spUni.uBrowFurrow.value = 0.35 + 0.35 * Math.sin(t * 3.2);
            spUni.uRightArmRaise.value = 0.22 + 0.18 * Math.sin(t * 2.1);
            spUni.uTorsoPuff.value = 0.35 * Math.abs(Math.sin(t * 1.8));
        }
    }

    activeCharacters.forEach((charObj) => {
        const m = charObj.model;
        if (charObj.baseY === undefined) {
            charObj.baseY = m.position.y;
            charObj.baseRotY = m.rotation.y;
            charObj.phase = Math.random() * Math.PI * 2;
        }
        // Nefes alma: çok hafif dikey ve öne-arkaya salınım
        const breath = Math.sin(t * 1.6 + charObj.phase);
        m.position.y = charObj.baseY + breath * 0.0018 + (charObj.walkBob || 0);
        const isWalking = walk.active && walk.obj === charObj;
        const isRaging = rageScene.active && rageScene.obj === charObj;
        if (!isWalking && !isRaging && !window.freezeAnimation) {
            let rx = breath * 0.004;
            let ry = charObj.baseRotY;
            // Konuşurken baş/gövde jesti: hafif onaylama ve dönüş
            if (speaking && activeSpeaker === charObj) {
                rx += Math.sin(t * 2.3) * 0.016 + charObj.mouthOpen * 0.012;
                ry += Math.sin(t * 0.9) * 0.05;
            } else {
                const u = charObj.material?.userData?.uniforms;
                if (u) {
                    u.uBrowFurrow.value *= 0.9;
                    u.uRightArmRaise.value *= 0.9;
                    u.uTorsoPuff.value = 0.18 * (0.5 + 0.5 * Math.sin(t * 1.6 + charObj.phase));
                }
            }
            m.rotation.x += (rx - m.rotation.x) * 0.15;
            m.rotation.y += (ry - m.rotation.y) * 0.08;
        }

        charObj.mouthOpen += (charObj.mouthTarget - charObj.mouthOpen) * 0.38;
        if (Math.abs(charObj.mouthOpen) > 0.001 || (speaking && activeSpeaker === charObj) || isRaging) {
            applyMouthMovement(charObj, charObj.mouthOpen);
        }
    });

    controls.update();
    renderer.render(scene, camera);
    adaptResolution();
}

// --- Başlatma (tüm sabitler tanımlandıktan sonra) ---
init();
loadSceneMode('lineup');
animate();
