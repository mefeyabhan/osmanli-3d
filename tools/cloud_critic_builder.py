#!/usr/bin/env python3
"""
Evren Cloud Critic + Builder Autonomous Loop (Zero PC Load)
- Runs headless inside GitHub Actions (7 GB RAM Ubuntu) or any Linux VPS
- Captures 4 real WebGL inspection sheets per iteration:
  1) qa_12_idle_front.png  (12 characters close-up front)
  2) qa_12_idle_angle.png  (12 characters 3/4 side view)
  3) qa_12_speaking.png    (12 characters mouthOpen=0.90 speaking close-up)
  4) qa_walk_filmstrip.png (6-phase walk animation filmstrip front + side)
- Dual-Agent Loop:
  * Harsh Critic (qwen3-vl-30b + gemma-4-31b): ruthlessly inspects faces, hats, beard-mouths, walk biomechanics (<92 rejected)
  * Builder (deepseek-v4.1-flash -> fallback qwen3.8-flash-next): writes targeted JS/shader/DB patches
- Guards: node --check, 0 PointLight, 0 castShadow=true, document.hidden, 0 console/404 errors, 12/12 load
- Deploys passing upgrades straight to dakkada.com/games/osmanli/ via SFTP (isolated folder only)
"""
import os
import sys
import re
import json
import time
import base64
import shutil
import threading
import subprocess
import urllib.request
import urllib.error
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from PIL import Image, ImageDraw

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT_DIR)

def _load_env_file():
    env_p = os.path.join(ROOT_DIR, '.env')
    if os.path.exists(env_p):
        with open(env_p, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    k, v = line.split('=', 1)
                    os.environ.setdefault(k.strip(), v.strip())

_load_env_file()

EVREN_KEY = os.getenv('EVREN_API_KEY', '').strip()
EVREN_URL = os.getenv('EVREN_BASE_URL', 'https://evren-llmapi.ssyz.org.tr/v1').rstrip('/') + '/chat/completions'
BUILDER_MODELS = ['deepseek-v4.1-flash', 'qwen3.8-flash-next', 'qwen3-vl-30b']
CRITIC_PRIMARY = 'qwen3-vl-30b'
CRITIC_SECONDARY = 'gemma-4-31b'

SFTP_HOST = os.getenv('SFTP_HOST', '').strip()
SFTP_USER = os.getenv('SFTP_USER', '').strip()
SFTP_PASS = os.getenv('SFTP_PASS', '').strip()
REMOTE_DIR = os.getenv('REMOTE_DIR', '/home/dakkadac/public_html/games/osmanli').strip()

MAX_RUNTIME_MINUTES = float(os.getenv('MAX_RUNTIME_MINUTES', '310'))
MIN_PASS_SCORE = int(os.getenv('MIN_PASS_SCORE', '92'))

QA_DIR = os.path.join(ROOT_DIR, 'backups', 'cloud_qa')
os.makedirs(QA_DIR, exist_ok=True)
STATE_FILE = os.path.join(ROOT_DIR, 'autodev_state.json')
LOG_FILE = os.path.join(ROOT_DIR, 'auto_dev.log')

CHARS_12 = [
    'yavuz', 'suleyman', 'mahmud2', 'abdulmecid',
    'abdulaziz', 'murad5', 'abdulhamid', 'resat',
    'vahdettin', 'gazi_osman', 'enver', 'mustafa_kemal'
]

def now_str():
    return time.strftime('%H:%M:%S')

def log(msg, tag='BİLGİ'):
    line = f"[{now_str()}] [{tag}] {msg}"
    print(line, flush=True)
    try:
        with open(LOG_FILE, 'a', encoding='utf-8') as f:
            f.write(line + '\n')
    except Exception:
        pass

def load_state():
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                if data.get('mode') == 'cloud_critic_builder' and data.get('v') == 3:
                    return data
        except Exception:
            pass
    return {
        "v": 3,
        "status": "running",
        "mode": "cloud_critic_builder",
        "best_score": 0,
        "iteration": 0,
        "active_task_index": 0,
        "completed_tasks": [],
        "roadmap": [
            {"id": "critic_12_faces", "title": "12 Şahsiyet Yüz, Sakal-Ağız & Kavuk/Fes Kalibrasyonu (92+)", "file": "main.js"},
            {"id": "critic_walk_cycle", "title": "Yürüyüş & Koşu Film Şeridi Biyomekanik İyileştirmesi (92+)", "file": "main.js"},
            {"id": "critic_34_angle", "title": "3/4 Yan Profil, Burun & Omuz Silüet Kusursuzlaştırma (92+)", "file": "main.js"}
        ],
        "changelog": [],
        "last_critic": {}
    }

def save_state(st):
    st['last_update'] = time.time()
    with open(STATE_FILE, 'w', encoding='utf-8') as f:
        json.dump(st, f, ensure_ascii=False, indent=2)

def add_changelog(st, icon, text):
    hist = st.setdefault('changelog', [])
    hist.append({'time': now_str(), 'icon': icon, 'text': text[:160]})
    if len(hist) > 60:
        st['changelog'] = hist[-60:]

def call_evren(model, messages, max_tokens=2200, temperature=0.2):
    if not EVREN_KEY:
        return None, "EVREN_API_KEY eksik!", 30
    headers = {
        'Content-Type': 'application/json',
        'Authorization': f'Bearer {EVREN_KEY}'
    }
    payload = {
        'model': model,
        'messages': messages,
        'temperature': temperature,
        'max_tokens': max_tokens
    }
    if model in ('deepseek-v4.1-flash', 'qwen3.8-flash-next'):
        payload['reasoning_effort'] = 'low'
    body = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(EVREN_URL, data=body, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=110) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            return data['choices'][0]['message']['content'], None, 0
    except urllib.error.HTTPError as e:
        retry_after = int(e.headers.get('Retry-After', 18) or 18)
        try:
            err_body = e.read().decode('utf-8', errors='replace')
        except Exception:
            err_body = str(e)
        return None, f"HTTP {e.code}: {err_body[:160]}", retry_after
    except Exception as e:
        return None, str(e), 15

def extract_json(raw_text):
    if not raw_text:
        return None
    s = re.sub(r'<think>.*?</think>', '', raw_text, flags=re.S).strip()
    if '```json' in s:
        s = s.split('```json', 1)[1].split('```', 1)[0].strip()
    elif '```' in s:
        s = s.split('```', 1)[1].split('```', 1)[0].strip()
    try:
        return json.loads(s)
    except Exception:
        m = re.search(r'\{.*\}', s, re.S)
        if m:
            try:
                return json.loads(m.group(0))
            except Exception:
                return None
    return None

def validate_main_js():
    with open('main.js', 'r', encoding='utf-8') as f:
        src = f.read()
    # Static safety & performance checks
    if 'useDirectLinearUV = false' not in src:
        return False, "useDirectLinearUV = false kilidi bozulmuş!"
    if 'document.hidden' not in src:
        return False, "animate() içinde document.hidden GPU duraklatması silinmiş!"
    if re.search(r'new\s+THREE\.PointLight', src):
        return False, "60 FPS İHLALİ: main.js içinde new THREE.PointLight bulundu (PC kasar)!"
    if re.search(r'\.(castShadow|receiveShadow)\s*=\s*true', src):
        return False, "60 FPS İHLALİ: castShadow/receiveShadow = true bulundu!"
    bad_urls = re.findall(r'TextureLoader\([^\)]*\)\.load\([\'\"](https?://[^\'\"]+)[\'\"]', src)
    if bad_urls:
        return False, f"Harici texture URL yasak: {bad_urls[0]}"
    mono_ok, mono_msg = validate_db_monotonic(src)
    if not mono_ok:
        return False, mono_msg
    # Node syntax check
    try:
        res = subprocess.run(['node', '--check', 'main.js'], capture_output=True, text=True, timeout=15)
        if res.returncode != 0:
            return False, f"Node syntax hatası: {(res.stderr or res.stdout)[:240]}"
    except Exception as e:
        return False, f"Node check çalıştırılamadı: {e}"
    return True, "OK"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

def start_local_server(port=8090):
    handler = partial(QuietHandler, directory=ROOT_DIR)
    srv = ThreadingHTTPServer(('127.0.0.1', port), handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv

def capture_4_inspection_sheets(port=8090):
    """Renders Idle Front, Idle 3/4, Active Speaking Mouth, and 6-Frame Walk Filmstrip."""
    from playwright.sync_api import sync_playwright

    errors, failed = [], []
    tmp_shot = os.path.join(QA_DIR, '_tmp.png')
    p_front = os.path.join(QA_DIR, 'qa_12_idle_front.png')
    p_angle = os.path.join(QA_DIR, 'qa_12_idle_angle.png')
    p_speak = os.path.join(QA_DIR, 'qa_12_speaking.png')
    p_walk = os.path.join(QA_DIR, 'qa_walk_filmstrip.png')

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--no-sandbox']
            )
            try:
                page = browser.new_page(viewport={'width': 1280, 'height': 720})
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                page.on('response', lambda r: failed.append(f"{r.status}: {r.url}") if r.status >= 400 else None)

                page.goto(f'http://127.0.0.1:{port}/index.html?preview=1&t={int(time.time())}', wait_until='domcontentloaded', timeout=60000)
                page.wait_for_function("() => window.activeCharacters && window.activeCharacters.length === 12", timeout=90000)
                page.evaluate("() => { window.freezeAnimation = true; }")
                page.wait_for_timeout(150)

                if errors or failed:
                    return False, f"Runtime/404 hatası: errors={errors[:2]} failed={failed[:2]}", {}

                W, H = 300, 300
                g_front = Image.new('RGB', (4 * W, 3 * H), (14, 13, 18))
                g_angle = Image.new('RGB', (4 * W, 3 * H), (14, 13, 18))
                g_speak = Image.new('RGB', (4 * W, 3 * H), (14, 13, 18))

                for idx, cid in enumerate(CHARS_12):
                    r, c = idx // 4, idx % 4
                    # 1) Idle Front Close-Up
                    page.evaluate("""(cid) => {
                        const ch = window.activeCharacters.find(x => x.id === cid);
                        if (!ch) return;
                        window.applyMouthMovement(ch, 0.0);
                        const px = ch.model.position.x;
                        const hy = (ch.def?.realHeight || 1.74) * 0.87;
                        window.camera.position.set(px + 0.03, hy + 0.04, 0.72);
                        window.controls.target.set(px, hy - 0.02, 0.0);
                        window.controls.update();
                        window.renderer.render(window.scene, window.camera);
                    }""", cid)
                    page.screenshot(path=tmp_shot)
                    im = Image.open(tmp_shot).crop((240, 40, 1000, 680)).resize((W, H))
                    ImageDraw.Draw(im).text((8, 6), cid, fill=(255, 230, 80))
                    g_front.paste(im, (c * W, r * H))

                    # 2) Idle 3/4 Side View
                    page.evaluate("""(cid) => {
                        const ch = window.activeCharacters.find(x => x.id === cid);
                        if (!ch) return;
                        const px = ch.model.position.x;
                        const hy = (ch.def?.realHeight || 1.74) * 0.87;
                        window.camera.position.set(px + 0.48, hy + 0.04, 0.54);
                        window.controls.target.set(px, hy - 0.02, 0.02);
                        window.controls.update();
                        window.renderer.render(window.scene, window.camera);
                    }""", cid)
                    page.screenshot(path=tmp_shot)
                    im2 = Image.open(tmp_shot).crop((240, 40, 1000, 680)).resize((W, H))
                    ImageDraw.Draw(im2).text((8, 6), f"{cid} 3/4", fill=(120, 230, 255))
                    g_angle.paste(im2, (c * W, r * H))

                    # 3) Speaking Tight Mouth/Beard Close-Up
                    page.evaluate("""(cid) => {
                        const ch = window.activeCharacters.find(x => x.id === cid);
                        if (!ch) return;
                        window.applyMouthMovement(ch, 0.95);
                        const px = ch.model.position.x;
                        const hy = (ch.def?.realHeight || 1.74) * 0.845;
                        window.camera.position.set(px + 0.015, hy, 0.36);
                        window.controls.target.set(px, hy - 0.015, 0.03);
                        window.controls.update();
                        window.renderer.render(window.scene, window.camera);
                        window.applyMouthMovement(ch, 0.0);
                    }""", cid)
                    page.screenshot(path=tmp_shot)
                    im3 = Image.open(tmp_shot).crop((320, 110, 960, 610)).resize((W, H))
                    ImageDraw.Draw(im3).text((8, 6), f"{cid} SPEAK", fill=(255, 130, 130))
                    g_speak.paste(im3, (c * W, r * H))

                g_front.save(p_front)
                g_angle.save(p_angle)
                g_speak.save(p_speak)

                # 4) 6-Frame Walk Filmstrip (Row 1: abdulhamid side/3-4, Row 2: mahmud2 side/3-4)
                WW, WH = 260, 320
                g_walk = Image.new('RGB', (6 * WW, 2 * WH), (14, 13, 18))
                phases = [0.0, 1.05, 2.10, 3.14, 4.19, 5.24]
                for row_i, cid in enumerate(['abdulhamid', 'mahmud2']):
                    for col_i, ph in enumerate(phases):
                        page.evaluate("""([cid, ph]) => {
                            const ch = window.activeCharacters.find(x => x.id === cid);
                            if (!ch) return;
                            const u = ch.material?.userData?.uniforms;
                            if (u) {
                                u.uWalkWeight.value = 1.0;
                                u.uWalkMode.value = 0.0;
                                u.uWalkPhase.value = ph;
                            }
                            const px = ch.model.position.x;
                            window.camera.position.set(px + 1.45, 1.05, 1.55);
                            window.controls.target.set(px, 0.88, 0.0);
                            window.controls.update();
                            window.renderer.render(window.scene, window.camera);
                            if (u) { u.uWalkWeight.value = 0.0; u.uWalkPhase.value = 0.0; }
                        }""", [cid, ph])
                        page.screenshot(path=tmp_shot)
                        imw = Image.open(tmp_shot).crop((240, 20, 1020, 700)).resize((WW, WH))
                        ImageDraw.Draw(imw).text((8, 6), f"{cid} f{col_i+1} ph={ph:.1f}", fill=(120, 255, 150))
                        g_walk.paste(imw, (col_i * WW, row_i * WH))
                g_walk.save(p_walk)

                if os.path.exists(tmp_shot):
                    os.remove(tmp_shot)
            finally:
                browser.close()
    except Exception as e:
        return False, f"Playwright yükleme/render zaman aşımı (errors={errors[:2]}): {str(e)[:180]}", {}

    return True, "4 inspection sheets captured", {
        'front': p_front,
        'angle': p_angle,
        'speak': p_speak,
        'walk': p_walk
    }

def _b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode('utf-8')

def run_harsh_critic(sheets, iteration):
    """Harsh Art Director Critic evaluating all 12 faces, mouths, hats, shoulders, and walk filmstrip."""
    critic_prompt = f"""Sen son derece acımasız, hiçbir hatayı affetmeyen bir AAA oyun Sanat Yönetmeni (CoD / GTA kalite standartı) ve teknik denetçisisin. (Tur: #{iteration})

Önünde 4 adet canlı WebGL 3D sahne denetim görseli var:
1. Görsel (`qa_12_idle_front`): 12 karakterin ön yüz, başlık, göz, burun ve omuz yakın çekimi.
2. Görsel (`qa_12_idle_angle`): 12 karakterin 3/4 yan profil çekimi (burun çıkıntısı, kulak/şakak, şapka oturuşu, omuz kalınlığı).
3. Görsel (`qa_12_speaking`): 12 karakterin TAM KONUŞMA (`mouthOpen=0.92`) anındaki yakın çekimi!
4. Görsel (`qa_walk_filmstrip`): 2 karakterin (Abdülhamid & II. Mahmud) 6 karelik yürüyüş film şeridi.

ŞU KUSURLARI ACIMASIZCA ARA VE PUAN KIR (her kusur ciddi puan düşürür):
A) KULLANICI ÖNCELİKLİ ŞAPKA KRİZİ (`qa_12_idle_front` & `angle`):
   - `yavuz` (Yavuz Sultan Selim): Beyaz kavuğunun ALTINDA alnının üstünde kırmızı fes/börk şeridi ve kavuk alt boşluğu var! Kavuk alna sıfır oturmalı, kırmızı alt şerit/boşluk görünmemeli (`yBrim` / `turbanProfile` / `imgHatBrim` düzeltilmeli).
   - `abdulmecid` (Abdülmecid): Fes üstündeki sorguç tüyü tepeden kırpılmış/geniş kalmış ve omuz/yaka arkasında siyah arka plan üçgeni taşıyor! (`fezScale` + `shoulderDrop` + omuz kesimi düzeltilmeli).
   - `suleyman` ve diğer fesli/kalpaklılarda şapka alına tam oturmalı, çift katman/taşma olmamalı.
B) KONUŞMA HATASI (`qa_12_speaking`): Reşat dahil HERHANGİ BİR karakterde ağız deliği dudağın yerinde değil de beyaz sakalın, çenenin veya bıyığın yanlış yerinde mi açılıyor? ("sakaldan konuşuyor" hatası varsa max 65 puan ver!)
C) YÜZ & OMUZ HATASI: Göz altında siyah çürük/gölge lekesi, burun kayması veya omuzların/yakanın arkasında ceket dışına taşan siyah arka plan üçgeni/kutusu (`mahmud2`, `abdulmecid`, `murad5`, `enver`, `mustafa_kemal`) var mı?
D) YÜRÜYÜŞ FİLM ŞERİDİ (`qa_walk_filmstrip`): Bacaklar/dizler/bilekler/kollar bükülürken poligon kırılması, ayak kayması, robot gibi donukluk veya omuz yırtılması var mı?

KARAR VE BİRİM KURALI:
- KOORDİNAT BİRİMİ UYARISI: `imgTop` (15..160), `imgHatBrim` (110..240), `imgNoseY` (185..315), `mouthY` (215..345), `chinY` (245..410) **768x1376 piksel** cinsinden tam sayılardır! `yHatBrim3D` (0.66..0.84), `yNoseTip3D` (0.58..0.77) ve `shoulderDrop` (0.0..0.11) 3D metredir. ASLA `0.15` veya `0.88` gibi uydurma normalize piksel yazma!
- SADECE tüm 12 karakterin yüzü, konuşma ağzı, kavuğu/fesi, omuzu ve yürüyüşü çok doğal ve temizse `overall_score >= {MIN_PASS_SCORE}` ve `"approved": true` ver.
- En ufak aptalca bir hata bile görürsen acıma: `overall_score < {MIN_PASS_SCORE}` ve `"approved": false` ver, hatalı karakterlerin `id` isimlerini ve düzeltme yönünü net yaz.

`next_fix_target` alanı YALNIZCA şunlardan biri olsun:
- `"CHARACTERS_DB"` (mouthY, imgNoseY, imgHatBrim, imgTop, yHatBrim3D, yNoseTip3D, shoulderDrop veya turbanProfile ayarları için)
- `"buildSelimiTurbanMesh"` (Yavuz kavuk 3D şerit/boşluk ve taşması için)
- `"createCharacterInstance"` (omuz eğimi, göz-yanak yumuşatma, burun/UV geçişi için)
- `"makeLekesizMaterial"` (yürüyüş vertex shader eklem animasyonu veya ağız deliği fragment shader için)

YANITINI YALNIZCA GEÇERLİ JSON OLARAK VER:
{{
  "overall_score": 74,
  "approved": false,
  "worst_characters": [
    {{"id": "resat", "defect": "Konuşma anında ağız beyaz sakalda açılıyor, mouthY yukarı çekilmeli"}},
    {{"id": "yavuz", "defect": "Kavuğun alt kenarında alına yakın ince boşluk/çizgi var"}}
  ],
  "walk_score": 68,
  "walk_defect": "Yürüyüş sırasında omuz/bacak eklemi doğal değil...",
  "next_fix_target": "CHARACTERS_DB",
  "builder_instruction": "Geliştiriciye net, somut ve tek seferde uygulanabilir kod/koordinat düzeltme emri"
}}"""

    content = [
        {'type': 'text', 'text': critic_prompt},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['front'])}"}},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['angle'])}"}},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['speak'])}"}},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['walk'])}"}},
    ]

    reply, err, wait_s = call_evren(CRITIC_PRIMARY, [{'role': 'user', 'content': content}], max_tokens=1000, temperature=0.15)
    if err:
        return None, f"Critic ({CRITIC_PRIMARY}) API hatası: {err}", wait_s
    qa = extract_json(reply)
    if not qa:
        return None, f"Critic JSON ayrıştırılamadı: {reply[:180]}", 10

    score = int(qa.get('overall_score', 0))
    # Always cross-verify with second critic (gemma-4-31b) so a single lazy model cannot pass melted faces
    r2, err2, _ = call_evren(CRITIC_SECONDARY, [{'role': 'user', 'content': [
        {'type': 'text', 'text': "İkinci görüş sanat yönetmenisin. Şu 4 görseli (12 karakter yüz/konuşma/kavuk + yürüyüş film şeridi) acımasızca puanla. Herhangi birinde yüz erimesi/kayması, sakalda ağız, kavuk boşluğu, siyah leke veya bozuk yürüyüş var mı? YALNIZCA JSON: {\"score\": 0-100, \"approved\": true/false, \"issue\": \"...\"}" },
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['front'])}"}},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['angle'])}"}},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['speak'])}"}},
        {'type': 'image_url', 'image_url': {'url': f"data:image/png;base64,{_b64(sheets['walk'])}"}},
    ]}], max_tokens=500, temperature=0.15)
    if not err2:
        qa2 = extract_json(r2)
        if qa2:
            s2 = int(qa2.get('score', score))
            qa['overall_score'] = min(score, s2)
            if s2 < MIN_PASS_SCORE or not qa2.get('approved', False):
                qa['approved'] = False
                if qa2.get('issue'):
                    qa['builder_instruction'] = f"{qa.get('builder_instruction','')} | İkinci Denetçi ({s2}/100): {qa2.get('issue','')}"
    elif score >= MIN_PASS_SCORE:
        qa['approved'] = False

    return qa, None, 0

def extract_section(src, target_name):
    lines = src.splitlines()
    anchors = {
        'CHARACTERS_DB': ('const CHARACTERS_DB =', 'const LINEUP_ORDER ='),
        'buildSelimiTurbanMesh': ('function buildSelimiTurbanMesh', 'function createCharacterInstance'),
        'createCharacterInstance': ('function createCharacterInstance', 'function makeLekesizMaterial'),
        'makeLekesizMaterial': ('function makeLekesizMaterial', 'function applyMouthMovement'),
    }
    start_pat, end_pat = anchors.get(target_name, ('const CHARACTERS_DB =', 'const LINEUP_ORDER ='))
    s_idx, e_idx = 0, len(lines)
    for i, l in enumerate(lines):
        if start_pat in l:
            s_idx = i
            break
    for i in range(s_idx + 1, len(lines)):
        if end_pat in lines[i]:
            e_idx = i
            break
    # Cap length cleanly to cover full CHARACTERS_DB and makeLekesizMaterial
    if e_idx - s_idx > 550:
        e_idx = s_idx + 550
    text_out = '\n'.join(lines[s_idx:e_idx])
    if target_name == 'CHARACTERS_DB':
        # Strip long Turkish speech arrays so prompt shrinks from 18KB -> 3KB (prevents LLM timeout)
        text_out = re.sub(r'\n\s*(?:rageLines|lines)\s*:\s*\[.*?\]', '', text_out, flags=re.S)
    return text_out

DB_BOUNDS = {
    'imgTop': (15, 160),
    'imgHatBrim': (110, 240),
    'imgNoseY': (185, 315),
    'mouthY': (215, 345),
    'chinY': (245, 410),
    'yHatBrim3D': (0.66, 0.84),
    'yNoseTip3D': (0.58, 0.77),
    'shoulderDrop': (0.0, 0.11),
    'xScaleFix': (0.55, 1.15),
}

MAX_DELTA = {
    'imgTop': 10,
    'imgHatBrim': 10,
    'imgNoseY': 10,
    'mouthY': 10,
    'chinY': 10,
    'yHatBrim3D': 0.012,
    'yNoseTip3D': 0.012,
    'shoulderDrop': 0.015,
    'xScaleFix': 0.04,
}

PIXEL_FIELDS = {'imgTop', 'imgHatBrim', 'imgNoseY', 'mouthY', 'chinY'}

def validate_db_monotonic(js_text):
    """Rejects inverted or melted CHARACTERS_DB vertical coordinate ordering."""
    db_m = re.search(r'const CHARACTERS_DB\s*=\s*\{(.*?)\n\};', js_text, re.S)
    if not db_m:
        return False, "CHARACTERS_DB bulunamadı!"
    entries = re.findall(r'^\s*(\w+)\s*:\s*\{(.*?)\n\s*\}', db_m.group(1), re.S | re.M)
    if len(entries) < 12:
        return False, f"CHARACTERS_DB eksik karakter: {len(entries)}"
    for cid, body in entries:
        vals = {}
        for k in ('imgTop', 'imgHatBrim', 'imgNoseY', 'mouthY', 'chinY', 'yHatBrim3D', 'yNoseTip3D'):
            mm = re.search(rf'\b{k}\s*:\s*([-+]?\d+(?:\.\d+)?)', body)
            if mm:
                vals[k] = float(mm.group(1))
        if 'imgTop' in vals and 'imgHatBrim' in vals and vals['imgTop'] + 28 > vals['imgHatBrim']:
            return False, f"Anatomi kuralı ihlali ({cid}): imgTop ({vals['imgTop']}) + 28 > imgHatBrim ({vals['imgHatBrim']})"
        if 'imgHatBrim' in vals and 'imgNoseY' in vals and vals['imgHatBrim'] + 32 > vals['imgNoseY']:
            return False, f"Anatomi kuralı ihlali ({cid}): imgHatBrim ({vals['imgHatBrim']}) + 32 > imgNoseY ({vals['imgNoseY']})"
        if 'imgNoseY' in vals and 'mouthY' in vals and vals['imgNoseY'] + 12 > vals['mouthY']:
            return False, f"Anatomi kuralı ihlali ({cid}): imgNoseY ({vals['imgNoseY']}) + 12 > mouthY ({vals['mouthY']})"
        if 'mouthY' in vals and 'chinY' in vals and vals['mouthY'] + 14 > vals['chinY']:
            return False, f"Anatomi kuralı ihlali ({cid}): mouthY ({vals['mouthY']}) + 14 > chinY ({vals['chinY']})"
        if 'yHatBrim3D' in vals and 'yNoseTip3D' in vals and vals['yHatBrim3D'] < vals['yNoseTip3D'] + 0.045:
            return False, f"3D anatomi ihlali ({cid}): yHatBrim3D ({vals['yHatBrim3D']}) < yNoseTip3D ({vals['yNoseTip3D']}) + 0.045"
    return True, "OK"

def apply_db_updates(js_text, db_updates):
    """Applies numeric CHARACTERS_DB field updates reliably with strict physical range, step-delta, and monotonic guards."""
    db_m = re.search(r'(const CHARACTERS_DB\s*=\s*\{)(.*?)(\n\};)', js_text, re.S)
    if not db_m:
        return js_text, False
    db_body = db_m.group(2)
    changed = False
    for cid, fields in db_updates.items():
        if not isinstance(fields, dict):
            continue
        cm = re.search(rf'(\n\s*{re.escape(cid)}\s*:\s*\{{)(.*?)(\n\s*\}})', db_body, re.S)
        if not cm:
            continue
        block = cm.group(2)
        for k, v in fields.items():
            if not isinstance(v, (int, float)) or k not in DB_BOUNDS:
                continue
            lo, hi = DB_BOUNDS[k]
            fv = float(v)
            if not (lo <= fv <= hi):
                log(f"Halüsinasyon sınır dışı değer reddedildi: {cid}.{k}={v} (beklenen {lo}..{hi})", "UYARI")
                continue
            existing_m = re.search(rf'(\b{re.escape(k)}\s*:\s*)([-+]?\d+(?:\.\d+)?)', block)
            if existing_m:
                old_val = float(existing_m.group(2))
                md = MAX_DELTA.get(k, 10)
                if abs(fv - old_val) > md:
                    fv = old_val + (md if fv > old_val else -md)
                fv = max(lo, min(hi, fv))
                fmt_v = int(round(fv)) if k in PIXEL_FIELDS else round(fv, 4)
                block = block[:existing_m.start(2)] + str(fmt_v) + block[existing_m.end(2):]
            else:
                fmt_v = int(round(fv)) if k in PIXEL_FIELDS else round(fv, 4)
                block = re.sub(r'(\bimgCenterX\s*:\s*[^\n,]+\s*,)', rf'\g<1>\n        {k}: {fmt_v},', block, count=1)
            changed = True
        db_body = db_body[:cm.start(2)] + block + db_body[cm.end(2):]
    if not changed:
        return js_text, False
    updated_js = js_text[:db_m.start(2)] + db_body + js_text[db_m.end(2):]
    mono_ok, mono_msg = validate_db_monotonic(updated_js)
    if not mono_ok:
        log(f"Anatomi kuralı reddi: {mono_msg}", "RED")
        return js_text, False
    return updated_js, True

def run_builder(critic_qa, previous_failures):
    with open('main.js', 'r', encoding='utf-8') as f:
        full_js = f.read()

    target_section = critic_qa.get('next_fix_target', 'CHARACTERS_DB')
    if target_section not in ('CHARACTERS_DB', 'buildSelimiTurbanMesh', 'createCharacterInstance', 'makeLekesizMaterial'):
        target_section = 'CHARACTERS_DB'
    snippet = extract_section(full_js, target_section)

    if target_section == 'CHARACTERS_DB':
        sys_prompt = """Sen Three.js / WebGL karakter kalibrasyon uzmanısın.
Sanat Yönetmeni raporuna göre CHARACTERS_DB içindeki hatalı karakterlerin sayısal parametrelerini güncelle.
Not: Resim boyutu 768x1376 pikseldir (`mouthY` üstten pikseldir; dudaklar genelde `imgNoseY + 18..28` arasındadır, sakal `> 280` olabilir; `imgHatBrim` kaşların hemen üstüdür).
YALNIZCA şu JSON formatında yanıt ver:
```json
{
  "db_updates": {
    "resat": {"mouthY": 266, "imgNoseY": 247},
    "yavuz": {"imgHatBrim": 161}
  }
}
```
JSON dışında tek kelime yazma."""
    else:
        sys_prompt = """Sen Three.js / WebGL / karakter shader & anatomi uzmanısın.
Sanat Yönetmeni (Critic) tarafından bildirilen görsel hataları düzeltecek TEK BİR cerrahi JSON yaması üret.
YALNIZCA şu JSON formatında yanıt ver:
```json
{
  "target": "MEVCUT_KOD_BLOKUNDAN_BIREBIR_AYNI_KESIT",
  "replacement": "DUZELTILMIS_YENI_KOD"
}
```
KESİN KURALLAR:
1. `target` verilen MEVCUT KOD içinden harfi harfine birebir kopyalanmalı.
2. ASLA `new THREE.PointLight`, `castShadow = true` veya `receiveShadow = true` ekleme (60 FPS kuralı!).
3. `document.hidden` ve `useDirectLinearUV = false` kilitlerine dokunma.
4. JSON dışında tek kelime yazma."""

    fail_note = "\n".join(previous_failures[-3:]) if previous_failures else "Yok"
    user_prompt = f"""ELEŞTİRMEN RAPORU (Puan: {critic_qa.get('overall_score')}/100, Hedef: {target_section}):
Hatalı Karakterler: {json.dumps(critic_qa.get('worst_characters', []), ensure_ascii=False)}
Yürüyüş Notu ({critic_qa.get('walk_score')}/100): {critic_qa.get('walk_defect', '')}
DÜZELTME EMRİ: {critic_qa.get('builder_instruction', '')}

ÖNCEKİ BAŞARISIZ DENEME NOTLARI:
{fail_note}

MEVCUT KOD (`{target_section}`):
```javascript
{snippet}
```"""

    for model_name in BUILDER_MODELS:
        reply, err, wait_s = call_evren(model_name, [
            {'role': 'system', 'content': sys_prompt},
            {'role': 'user', 'content': user_prompt}
        ], max_tokens=6000, temperature=0.15)
        if err:
            log(f"Builder ({model_name}) uyarısı: {err}", "UYARI")
            if '429' in err:
                time.sleep(min(30, wait_s + 2))
            continue
        patch = extract_json(reply)
        if patch and (patch.get('db_updates') or (patch.get('target') and patch.get('replacement'))):
            return model_name, patch
        log(f"Builder ({model_name}) geçerli JSON yama döndürmedi.", "UYARI")
    return None, None

def bump_index_version():
    with open('index.html', 'r', encoding='utf-8') as f:
        html = f.read()
    m = re.search(r'main\.js\?v=(\d+)', html)
    if m:
        next_v = int(m.group(1)) + 1
        html = re.sub(r'main\.js\?v=\d+', f'main.js?v={next_v}', html, count=1)
        with open('index.html', 'w', encoding='utf-8', newline='\n') as f:
            f.write(html)
        return next_v
    return None

def sync_to_remote_server():
    if not (SFTP_HOST and SFTP_USER and SFTP_PASS):
        log("SFTP kimlik bilgileri yok; sadece GitHub repoda güncellendi.", "BİLGİ")
        return False
    try:
        import paramiko
        ssh = None
        for attempt in range(3):
            try:
                c = paramiko.SSHClient()
                c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
                c.connect(SFTP_HOST, port=22, username=SFTP_USER, password=SFTP_PASS, timeout=25, banner_timeout=30)
                ssh = c
                break
            except Exception as e:
                time.sleep(3)
        if not ssh:
            return False
        sftp = ssh.open_sftp()
        for fn in ['main.js', 'index.html', 'style.css', 'autodev_state.json', 'auto_dev.log']:
            if os.path.exists(fn):
                sftp.put(fn, f"{REMOTE_DIR}/{fn}")
        sftp.close()
        ssh.close()
        log(f"Temiz sürüm SFTP ile {REMOTE_DIR} dizinine yayınlandı!", "YAYIN")
        return True
    except Exception as e:
        log(f"SFTP yükleme hatası: {e}", "UYARI")
        return False

def git_commit_and_push(msg):
    try:
        subprocess.run(['git', 'config', 'user.name', 'Evren Cloud Bot'], check=False)
        subprocess.run(['git', 'config', 'user.email', 'evren-bot@users.noreply.github.com'], check=False)
        subprocess.run(['git', 'add', 'main.js', 'index.html', 'autodev_state.json', 'auto_dev.log'], check=False)
        res = subprocess.run(['git', 'commit', '-m', msg], capture_output=True, text=True)
        if res.returncode == 0:
            subprocess.run(['git', 'push'], capture_output=True, text=True)
            log(f"GitHub push OK: {msg}", "GİT")
    except Exception as e:
        log(f"Git push uyarısı: {e}", "UYARI")

def main():
    start_ts = time.time()
    max_sec = MAX_RUNTIME_MINUTES * 60.0
    st = load_state()
    st['status'] = 'running'
    st['mode'] = 'cloud_critic_builder'
    add_changelog(st, "🚨", "KULLANICI UYARISI İLETİLDİ: Şapka krizi (Yavuz kavuk altı kırmızı şerit, Abdülmecid fes & yaka siyah üçgeni) acil öncelik!")
    save_state(st)

    port = 8090
    srv = start_local_server(port)
    log(f"🚀 Bulut Eleştirmen + Geliştirici Motoru Başlatıldı (Max: {MAX_RUNTIME_MINUTES:.0f} dk, Hedef Puan: >= {MIN_PASS_SCORE})", "BAŞLADI")

    # Initial baseline capture + Critic audit (retry on transient CDN hiccup)
    ok, msg, sheets = False, "", {}
    for _ in range(3):
        ok, msg, sheets = capture_4_inspection_sheets(port)
        if ok:
            break
        log(f"Başlangıç Playwright uyarısı ({msg}), 15sn sonra tekrar deneniyor...", "UYARI")
        time.sleep(15)
    if not ok:
        log(f"Başlangıç Playwright denetimi başarısız: {msg}", "HATA")
        add_changelog(st, "❌", f"Başlangıç Playwright hatası: {msg[:80]}")
        save_state(st)
        sync_to_remote_server()
        srv.shutdown()
        return 1

    critic_qa, cerr, wait_s = run_harsh_critic(sheets, st.get('iteration', 0) + 1)
    if cerr:
        log(cerr, "UYARI")
        srv.shutdown()
        return 0

    best_score = int(critic_qa.get('overall_score', 0))
    st['best_score'] = best_score
    st['last_critic'] = critic_qa
    add_changelog(st, "👁️", f"Başlangıç Eleştirmen Puanı: %{best_score}/100 | {critic_qa.get('builder_instruction','')[:80]}")
    save_state(st)
    sync_to_remote_server()
    log(f"Başlangıç Eleştirmen Puanı: %{best_score}/100 | Kusurlar: {critic_qa.get('worst_characters')}", "ELEŞTİRMEN")

    previous_failures = []
    while (time.time() - start_ts) < max_sec:
        if critic_qa.get('approved') and int(critic_qa.get('overall_score', 0)) >= MIN_PASS_SCORE:
            log(f"🏆 Tüm 12 karakter ve yürüyüş Eleştirmen onayından geçti (%{critic_qa.get('overall_score')}/100)!", "ONAY")
            st['status'] = 'completed_92plus'
            add_changelog(st, "🏆", f"Tüm kalite kontrolleri %{critic_qa.get('overall_score')}/100 ile onaylandı!")
            save_state(st)
            sync_to_remote_server()
            break

        st['iteration'] = st.get('iteration', 0) + 1
        it = st['iteration']
        save_state(st)

        shutil.copy2('main.js', os.path.join(QA_DIR, 'main.js.bak'))
        shutil.copy2('index.html', os.path.join(QA_DIR, 'index.html.bak'))

        model_used, patch = run_builder(critic_qa, previous_failures)
        if not patch:
            add_changelog(st, "⏳", f"Tur {it}: Builder geçerli yama üretemedi, yeniden deneniyor")
            save_state(st)
            sync_to_remote_server()
            time.sleep(15)
            continue

        with open('main.js', 'r', encoding='utf-8') as f:
            norm_js = f.read().replace('\r\n', '\n')

        if patch.get('db_updates'):
            new_js, applied = apply_db_updates(norm_js, patch['db_updates'])
            if not applied:
                previous_failures.append(f"Tur {it}: db_updates main.js'te uygulanamadı.")
                add_changelog(st, "⚠️", f"Tur {it}: db_updates uygulanamadı")
                save_state(st)
                sync_to_remote_server()
                time.sleep(8)
                continue
        else:
            t_str = patch['target'].replace('\r\n', '\n').strip()
            r_str = re.sub(r';\s*,\s*(?=\n|$)', ';', patch['replacement'].replace('\r\n', '\n').strip())
            if t_str not in norm_js:
                previous_failures.append(f"Tur {it}: target metni main.js içinde birebir eşleşmedi.")
                log(f"Tur {it}: target metni eşleşmedi, tekrar denenecek.", "UYARI")
                add_changelog(st, "⚠️", f"Tur {it} ({model_used}): target metni eşleşmedi, tekrar deneniyor")
                save_state(st)
                sync_to_remote_server()
                time.sleep(8)
                continue
            new_js = norm_js.replace(t_str, r_str, 1)

        with open('main.js', 'w', encoding='utf-8', newline='\n') as f:
            f.write(new_js)

        valid, v_msg = validate_main_js()
        if not valid:
            shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
            previous_failures.append(f"Tur {it} syntax/guard reddi: {v_msg}")
            log(f"Tur {it} statik doğrulamadan geçemedi: {v_msg}", "RED")
            add_changelog(st, "❌", f"Tur {it} doğrulama reddi: {v_msg[:75]}")
            save_state(st)
            sync_to_remote_server()
            time.sleep(8)
            continue

        ok2, msg2, sheets2 = capture_4_inspection_sheets(port)
        if not ok2:
            shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
            previous_failures.append(f"Tur {it} tarayıcı hatası: {msg2}")
            log(f"Tur {it} Playwright hatası: {msg2}", "RED")
            add_changelog(st, "❌", f"Tur {it} tarayıcı hatası: {msg2[:75]}")
            save_state(st)
            sync_to_remote_server()
            time.sleep(8)
            continue

        new_qa, cerr2, wait2 = run_harsh_critic(sheets2, it)
        if cerr2 or not new_qa:
            shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
            log(f"Tur {it} Critic yanıt veremedi: {cerr2}", "UYARI")
            add_changelog(st, "⏳", f"Tur {it} Critic yoğunluk molası")
            save_state(st)
            sync_to_remote_server()
            time.sleep(max(15, wait2))
            continue

        new_score = int(new_qa.get('overall_score', 0))
        log(f"Tur {it} ({model_used}) Sonucu: Eski %{best_score} -> Yeni %{new_score}/100 | Not: {new_qa.get('builder_instruction','')[:80]}", "SONUÇ")

        if new_score >= best_score + 3:
            best_score = new_score
            critic_qa = new_qa
            ver = bump_index_version()
            st['best_score'] = best_score
            st['last_critic'] = critic_qa
            add_changelog(st, "✅", f"Tur {it} ({model_used}): %{best_score}/100 (v{ver}) — {new_qa.get('builder_instruction','')[:70]}")
            save_state(st)
            previous_failures.clear()
            sync_to_remote_server()
            git_commit_and_push(f"auto(critic-loop): iter {it} score {best_score}/100 (v{ver})")
        else:
            shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
            shutil.copy2(os.path.join(QA_DIR, 'index.html.bak'), 'index.html')
            previous_failures.append(f"Tur {it} puan yükselmedi (%{new_score} <= %{best_score}): {new_qa.get('worst_characters')}")
            critic_qa['worst_characters'] = new_qa.get('worst_characters', critic_qa.get('worst_characters', []))
            add_changelog(st, "🔄", f"Tur {it} geri alındı (%{new_score} <= %{best_score}): {new_qa.get('builder_instruction','')[:70]}")
            save_state(st)
            sync_to_remote_server()

        time.sleep(10)

    srv.shutdown()
    log("Bulut geliştirme turu tamamlandı.", "BİTTİ")
    return 0

if __name__ == '__main__':
    sys.exit(main())
