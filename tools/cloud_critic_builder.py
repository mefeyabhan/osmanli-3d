#!/usr/bin/env python3
"""
Evren Cloud Critic + Builder v4 ("Sağlam İnsan-Gözü Kontrolcü")
- Zero PC Load: Runs 100% in GitHub Actions (7 GB RAM Ubuntu)
- High-Res Single-Character 4-Panel Inspection (1680x420):
  1) REFERANS (orijinal tarihi portre)
  2) 3D ON (ön yüz & kavuk/fes & omuz)
  3) 3D YAN 3/4 (profil, burun çıkıntısı, kulak & yaka)
  4) 3D KONUSMA (yakın ağız zoom, mouthOpen=0.95)
- Plus 6-phase Walk Filmstrip (`walk_cycle`)
- Blind A/B Dual-Judge Gate (`qwen3-vl-30b` + `gemma-4-31b`):
  * Both judges check ESKİ (A) vs YENİ (B)
  * Zero-veto regression check (`b_has_regression == false` on BOTH)
  * Strict monotonic & step-delta DB guards (`MAX_DELTA`, `validate_db_monotonic`)
  * Anti-stuck rotation (max 2 fails -> rotate next character)
"""
import os
import io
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

BUILDER_MODELS = ['gemma-4-31b', 'qwen3-vl-30b']
JUDGE_1 = 'qwen3-vl-30b'
JUDGE_2 = 'gemma-4-31b'

SFTP_HOST = os.getenv('SFTP_HOST', '').strip()
SFTP_USER = os.getenv('SFTP_USER', '').strip()
SFTP_PASS = os.getenv('SFTP_PASS', '').strip()
REMOTE_DIR = os.getenv('REMOTE_DIR', '/home/dakkadac/public_html/games/osmanli').strip()

MAX_RUNTIME_MINUTES = float(os.getenv('MAX_RUNTIME_MINUTES', '120'))
PASS_SCORE_THRESHOLD = int(os.getenv('MIN_PASS_SCORE', '90'))

QA_DIR = os.path.join(ROOT_DIR, 'backups', 'cloud_qa')
os.makedirs(QA_DIR, exist_ok=True)
STATE_FILE = os.path.join(ROOT_DIR, 'autodev_state.json')
LOG_FILE = os.path.join(ROOT_DIR, 'auto_dev.log')

CHARS_QUEUE = [
    'yavuz', 'abdulmecid', 'resat', 'suleyman',
    'mahmud2', 'abdulhamid', 'murad5', 'gazi_osman',
    'enver', 'mustafa_kemal', 'abdulaziz', 'vahdettin',
    'walk_cycle'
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
                if data.get('mode') == 'cloud_critic_builder' and data.get('v') == 5:
                    return data
        except Exception:
            pass
    return {
        "v": 5,
        "status": "running",
        "mode": "cloud_critic_builder",
        "best_score": 0,
        "iteration": 0,
        "queue_index": 0,
        "passed_characters": [],
        "active_task_index": 0,
        "completed_tasks": [],
        "roadmap": [
            {"id": "critic_12_faces", "title": "12 Şahsiyet Referans & A/B Çift Hakem Kalibrasyonu (90+)", "file": "main.js"},
            {"id": "critic_walk_cycle", "title": "Yürüyüş Film Şeridi Biyomekanik İyileştirmesi (90+)", "file": "main.js"}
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
    hist.append({'time': now_str(), 'icon': icon, 'text': text[:170]})
    if len(hist) > 80:
        st['changelog'] = hist[-80:]

def call_evren(model, messages, max_tokens=1800, temperature=0.15, timeout=55):
    if not EVREN_KEY:
        return None, "EVREN_API_KEY eksik!", 20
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
    body = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(EVREN_URL, data=body, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            msg = data['choices'][0]['message']
            content = msg.get('content') or msg.get('reasoning_content') or ''
            return content, None, 0
    except urllib.error.HTTPError as e:
        retry_after = int(e.headers.get('Retry-After', 15) or 15)
        try:
            err_body = e.read().decode('utf-8', errors='replace')
        except Exception:
            err_body = str(e)
        return None, f"HTTP {e.code}: {err_body[:160]}", retry_after
    except Exception as e:
        return None, str(e), 12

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
            return False, f"Anatomi ihlali ({cid}): imgTop ({vals['imgTop']}) + 28 > imgHatBrim ({vals['imgHatBrim']})"
        if 'imgHatBrim' in vals and 'imgNoseY' in vals and vals['imgHatBrim'] + 32 > vals['imgNoseY']:
            return False, f"Anatomi ihlali ({cid}): imgHatBrim ({vals['imgHatBrim']}) + 32 > imgNoseY ({vals['imgNoseY']})"
        if 'imgNoseY' in vals and 'mouthY' in vals and vals['imgNoseY'] + 12 > vals['mouthY']:
            return False, f"Anatomi ihlali ({cid}): imgNoseY ({vals['imgNoseY']}) + 12 > mouthY ({vals['mouthY']})"
        if 'mouthY' in vals and 'chinY' in vals and vals['mouthY'] + 14 > vals['chinY']:
            return False, f"Anatomi ihlali ({cid}): mouthY ({vals['mouthY']}) + 14 > chinY ({vals['chinY']})"
        if 'yHatBrim3D' in vals and 'yNoseTip3D' in vals and vals['yHatBrim3D'] < vals['yNoseTip3D'] + 0.045:
            return False, f"3D anatomi ihlali ({cid}): yHatBrim3D ({vals['yHatBrim3D']}) < yNoseTip3D ({vals['yNoseTip3D']}) + 0.045"
    return True, "OK"

def apply_db_updates(js_text, db_updates):
    """Applies numeric CHARACTERS_DB updates with range, step-delta, and monotonic guards. Returns (js, ok, reason)."""
    db_m = re.search(r'(const CHARACTERS_DB\s*=\s*\{)(.*?)(\n\};)', js_text, re.S)
    if not db_m:
        return js_text, False, "CHARACTERS_DB bloğu bulunamadı"
    db_body = db_m.group(2)
    changed = False
    notes = []
    for cid, fields in db_updates.items():
        if not isinstance(fields, dict):
            continue
        cm = re.search(rf'(\n\s*{re.escape(cid)}\s*:\s*\{{)(.*?)(\n\s*\}})', db_body, re.S)
        if not cm:
            notes.append(f"Karakter bulunamadı: {cid}")
            continue
        block = cm.group(2)
        for k, v in fields.items():
            if not isinstance(v, (int, float)) or k not in DB_BOUNDS:
                notes.append(f"Desteklenmeyen alan/değer: {cid}.{k}={v}")
                continue
            lo, hi = DB_BOUNDS[k]
            fv = float(v)
            if not (lo <= fv <= hi):
                notes.append(f"Sınır dışı reddedildi: {cid}.{k}={v} (izin verilen {lo}..{hi})")
                continue
            existing_m = re.search(rf'(\b{re.escape(k)}\s*:\s*)([-+]?\d+(?:\.\d+)?)', block)
            if existing_m:
                old_val = float(existing_m.group(2))
                md = MAX_DELTA.get(k, 10)
                if abs(fv - old_val) > md:
                    fv = old_val + (md if fv > old_val else -md)
                fv = max(lo, min(hi, fv))
                fmt_v = int(round(fv)) if k in PIXEL_FIELDS else round(fv, 4)
                if str(fmt_v) != existing_m.group(2):
                    block = block[:existing_m.start(2)] + str(fmt_v) + block[existing_m.end(2):]
                    changed = True
            else:
                fmt_v = int(round(fv)) if k in PIXEL_FIELDS else round(fv, 4)
                block = re.sub(r'(\bimgCenterX\s*:\s*[^\n,]+\s*,)', rf'\g<1>\n        {k}: {fmt_v},', block, count=1)
                changed = True
        db_body = db_body[:cm.start(2)] + block + db_body[cm.end(2):]
    if not changed:
        reason = "; ".join(notes) if notes else "Değişiklik uygulanmadı (aynı değerler veya geçersiz alan)"
        return js_text, False, reason
    updated_js = js_text[:db_m.start(2)] + db_body + js_text[db_m.end(2):]
    mono_ok, mono_msg = validate_db_monotonic(updated_js)
    if not mono_ok:
        return js_text, False, mono_msg
    return updated_js, True, "OK"

def validate_main_js():
    with open('main.js', 'r', encoding='utf-8') as f:
        src = f.read()
    if 'useDirectLinearUV = false' not in src:
        return False, "useDirectLinearUV = false kilidi bozulmuş!"
    if 'document.hidden' not in src:
        return False, "animate() içinde document.hidden GPU duraklatması silinmiş!"
    if re.search(r'new\s+THREE\.PointLight', src):
        return False, "60 FPS İHLALİ: main.js içinde new THREE.PointLight bulundu!"
    if re.search(r'\.(castShadow|receiveShadow)\s*=\s*true', src):
        return False, "60 FPS İHLALİ: castShadow/receiveShadow = true bulundu!"
    bad_urls = re.findall(r'TextureLoader\([^\)]*\)\.load\([\'\"](https?://[^\'\"]+)[\'\"]', src)
    if bad_urls:
        return False, f"Harici texture URL yasak: {bad_urls[0]}"
    mono_ok, mono_msg = validate_db_monotonic(src)
    if not mono_ok:
        return False, mono_msg
    try:
        res = subprocess.run(['node', '--check', 'main.js'], capture_output=True, text=True, timeout=15)
        if res.returncode != 0:
            return False, f"Node syntax hatası: {(res.stderr or res.stdout)[:240]}"
    except Exception as e:
        return False, f"Node check hatası: {e}"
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

def _get_ref_crop(cid):
    ref_p = os.path.join(ROOT_DIR, 'models', f'{cid}_front.jpg')
    if not os.path.exists(ref_p):
        im = Image.new('RGB', (420, 420), (24, 24, 30))
        ImageDraw.Draw(im).text((20, 200), f"{cid} REF YOK", fill=(255, 100, 100))
        return im
    im = Image.open(ref_p).convert('RGB')
    w, h = im.size
    cx = w // 2
    crop = im.crop((max(0, cx - 230), 0, min(w, cx + 230), min(h, 460))).resize((420, 420))
    return crop

def capture_target_strip(port, target_id, out_path):
    """Captures high-res 4-panel strip (1680x420) for one character, or 6-frame walk strip for walk_cycle."""
    from playwright.sync_api import sync_playwright

    errors, failed = [], []
    tmp_shot = os.path.join(QA_DIR, '_tmp.png')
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
                page.wait_for_timeout(120)

                if errors or failed:
                    return False, f"Runtime/404 hatası: errors={errors[:2]} failed={failed[:2]}"

                if target_id == 'walk_cycle':
                    WW, WH = 280, 360
                    strip = Image.new('RGB', (6 * WW, 2 * WH), (14, 13, 18))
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
                                window.camera.position.set(px + 1.35, 1.02, 1.48);
                                window.controls.target.set(px, 0.88, 0.0);
                                window.controls.update();
                                window.renderer.render(window.scene, window.camera);
                                if (u) { u.uWalkWeight.value = 0.0; u.uWalkPhase.value = 0.0; }
                            }""", [cid, ph])
                            page.screenshot(path=tmp_shot)
                            imw = Image.open(tmp_shot).crop((240, 20, 1020, 700)).resize((WW, WH))
                            ImageDraw.Draw(imw).text((8, 8), f"{cid} k{col_i+1}", fill=(120, 255, 150))
                            strip.paste(imw, (col_i * WW, row_i * WH))
                    strip.save(out_path)
                else:
                    PW, PH = 420, 420
                    strip = Image.new('RGB', (4 * PW, PH), (14, 13, 18))
                    ref_im = _get_ref_crop(target_id)
                    ImageDraw.Draw(ref_im).text((10, 10), f"REFERANS ({target_id})", fill=(255, 230, 80))
                    strip.paste(ref_im, (0, 0))

                    page.evaluate("""(cid) => {
                        const ch = window.activeCharacters.find(x => x.id === cid);
                        if (!ch) return;
                        window.applyMouthMovement(ch, 0.0);
                        const px = ch.model.position.x;
                        const hy = (ch.def?.realHeight || 1.74) * 0.87;
                        window.camera.position.set(px + 0.02, hy + 0.03, 0.68);
                        window.controls.target.set(px, hy - 0.02, 0.0);
                        window.controls.update();
                        window.renderer.render(window.scene, window.camera);
                    }""", target_id)
                    page.screenshot(path=tmp_shot)
                    p2 = Image.open(tmp_shot).crop((260, 40, 1020, 680)).resize((PW, PH))
                    ImageDraw.Draw(p2).text((10, 10), "3D ON", fill=(120, 230, 255))
                    strip.paste(p2, (PW, 0))

                    page.evaluate("""(cid) => {
                        const ch = window.activeCharacters.find(x => x.id === cid);
                        if (!ch) return;
                        const px = ch.model.position.x;
                        const hy = (ch.def?.realHeight || 1.74) * 0.87;
                        window.camera.position.set(px + 0.44, hy + 0.03, 0.50);
                        window.controls.target.set(px, hy - 0.02, 0.02);
                        window.controls.update();
                        window.renderer.render(window.scene, window.camera);
                    }""", target_id)
                    page.screenshot(path=tmp_shot)
                    p3 = Image.open(tmp_shot).crop((260, 40, 1020, 680)).resize((PW, PH))
                    ImageDraw.Draw(p3).text((10, 10), "3D YAN 3/4", fill=(120, 230, 255))
                    strip.paste(p3, (2 * PW, 0))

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
                    }""", target_id)
                    page.screenshot(path=tmp_shot)
                    p4 = Image.open(tmp_shot).crop((320, 100, 960, 620)).resize((PW, PH))
                    ImageDraw.Draw(p4).text((10, 10), "3D KONUSMA", fill=(255, 130, 130))
                    strip.paste(p4, (3 * PW, 0))

                    strip.save(out_path)

                if os.path.exists(tmp_shot):
                    os.remove(tmp_shot)
            finally:
                browser.close()
    except Exception as e:
        return False, f"Playwright hatası (errors={errors[:2]}): {str(e)[:180]}"

    return True, "OK"

def _b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode('utf-8')

def _b64_jpeg(path, max_w=1280, quality=88):
    im = Image.open(path).convert('RGB')
    if im.width > max_w:
        nh = max(1, int(im.height * (max_w / im.width)))
        im = im.resize((max_w, nh), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format='JPEG', quality=quality, optimize=True)
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def inspect_single_character(target_id, strip_path):
    """Human-like single-target high-res inspector comparing Reference vs 3D renders. NO raw numeric ranges in prompt."""
    if target_id == 'walk_cycle':
        prompt = """Sen titiz bir AAA oyun animasyon kontrolcüsüsün.
Bu 6 kareli yürüyüş film şeridinde (üst satır Abdülhamid, alt satır II. Mahmud) bacaklar, diz kırılması, kollar ve omuzlar doğal insan gibi yürüyor mu? Yoksa lastik gibi bükülme, ayak kayması veya donukluk var mı?
Sayılardan bahsetmeden SADECE görsel kusuru ve `makeLekesizMaterial` vertex shader için insan gözüyle düzeltme yönünü yaz.
YALNIZCA JSON döndür:
{
  "score": 0-100,
  "needs_fix": true/false,
  "main_defect": "yürüyüş kusuru özeti",
  "fix_area": "makeLekesizMaterial",
  "human_direction": "somut görsel yönlendirme"
}"""
    else:
        prompt = f"""Sen son derece titiz bir insan gözü 3D karakter sanat yönetmenisin. İncelenen şahsiyet: `{target_id}`.
Önündeki 4 panelli yüksek çözünürlüklü görsele bak:
- 1. Panel (`REFERANS`): Karakterin gerçek portresi (olması gereken görünüm).
- 2. Panel (`3D ON`): Şu anki 3D ön görünüm.
- 3. Panel (`3D YAN 3/4`): Şu anki 3D yan/çapraz görünüm.
- 4. Panel (`3D KONUSMA`): Ağzı açık konuşma yakın çekimi.

Şu 4 hatadan HERHANGİ BİRİ var mı diye insan gibi incele:
1. Başlık / Kavuk / Ekstra Fes hatası (ÖNCELİK #1): Yavuz'un beyaz kavuğu altında veya arkasında fazladan kırmızı fes şeridi/çıkıntısı veya boşluk var mı? Fesli/kalpaklı padişahlarda başlık referansa göre aşırı iri/kaba mı, üstte daralma eksik mi veya alın dokusuyla fes birbirine giriyor mu?
2. Omuz / Yaka arkası siyah üçgen: Yakanın veya apoletlerin arkasından ceket dışına siyah arka plan çıkıntısı taşıyor mu?
3. Konuşma ağzı hatası: 4. panelde ağız deliği dudağın yerinde değil de sakalda, çenede, burunda veya yana kayık mı açılmış?
4. Yüz kayması / erime / göz lekesi: Referansa göre göz, burun veya yanakta kayma, gölge çürüğü var mı?

ÖNEMLİ: Kendi kafandan koordinat sayısı UYDURMA, sadece neyin nereye kaydığını görsel olarak tarif et.
Eğer karakter `REFERANS` ile uyumlu, ağız dudakta, başlık oturmuş ve omuz temizse `score >= {PASS_SCORE_THRESHOLD}` ve `"needs_fix": false` ver.
`fix_area` YALNIZCA şunlardan biri olabilir: `"CHARACTERS_DB"`, `"buildSelimiTurbanMesh"`, `"createCharacterInstance"`, `"makeLekesizMaterial"`.

YALNIZCA JSON döndür:
{{
  "score": 0-100,
  "needs_fix": true/false,
  "main_defect": "en önemli görsel kusur (yoksa Temiz)",
  "fix_area": "CHARACTERS_DB",
  "human_direction": "somut görsel yönlendirme (ör. ağız konumunu biraz yukarı çek, kavuk altını alna indir, omuzu daralt)"
}}"""

    content = [
        {'type': 'text', 'text': prompt},
        {'type': 'image_url', 'image_url': {'url': f"data:image/jpeg;base64,{_b64_jpeg(strip_path)}"}}
    ]
    for model_name in [JUDGE_2, JUDGE_1]:
        reply, err, _ = call_evren(model_name, [{'role': 'user', 'content': content}], max_tokens=900, temperature=0.15, timeout=55)
        if err:
            log(f"Inspector ({model_name}) uyarısı: {err}", "UYARI")
            continue
        qa = extract_json(reply)
        if qa and 'score' in qa:
            return qa, None
        log(f"Inspector ({model_name}) ham yanit (JSON degil): {(reply or '')[:120]}", "UYARI")
    return None, "Inspector geçerli JSON döndürmedi"

def extract_single_character_block(js_text, cid):
    cm = re.search(rf'(\n\s*{re.escape(cid)}\s*:\s*\{{.*?\n\s*\}})', js_text, re.S)
    if not cm:
        return ""
    blk = cm.group(1)
    blk = re.sub(r'\n\s*(?:rageLines|lines)\s*:\s*\[.*?\]', '', blk, flags=re.S)
    return blk.strip()

def extract_code_function(js_text, func_name):
    lines = js_text.splitlines()
    anchors = {
        'buildSelimiTurbanMesh': ('function buildSelimiTurbanMesh', 'function createCharacterInstance'),
        'createCharacterInstance': ('function createCharacterInstance', 'function makeLekesizMaterial'),
        'makeLekesizMaterial': ('function makeLekesizMaterial', 'function applyMouthMovement'),
    }
    start_pat, end_pat = anchors.get(func_name, ('function createCharacterInstance', 'function makeLekesizMaterial'))
    s_idx, e_idx = 0, len(lines)
    for i, l in enumerate(lines):
        if start_pat in l:
            s_idx = i
            break
    for i in range(s_idx + 1, len(lines)):
        if end_pat in lines[i]:
            e_idx = i
            break
    if e_idx - s_idx > 420:
        e_idx = s_idx + 420
    return '\n'.join(lines[s_idx:e_idx])

def run_focused_builder(target_id, inspect_qa, previous_failures):
    with open('main.js', 'r', encoding='utf-8') as f:
        full_js = f.read()

    fix_area = inspect_qa.get('fix_area', 'CHARACTERS_DB')
    if target_id == 'walk_cycle':
        fix_area = 'makeLekesizMaterial'
    if fix_area not in ('CHARACTERS_DB', 'buildSelimiTurbanMesh', 'createCharacterInstance', 'makeLekesizMaterial'):
        fix_area = 'CHARACTERS_DB'

    fail_note = "\n".join(previous_failures[-3:]) if previous_failures else "Yok"

    if fix_area == 'CHARACTERS_DB' and target_id != 'walk_cycle':
        char_block = extract_single_character_block(full_js, target_id)
        sys_prompt = """Sen Three.js / WebGL karakter piksel & 3D kalibrasyon uzmanısın.
Resim boyutu 768x1376 pikseldir (`y=0` üst kenardır). Dikey sıra HER ZAMAN şöyle olmalıdır:
`imgTop` (en küçük, şapka tepesi) < `imgHatBrim` (şapka alt kenarı/kaş üstü) < `imgNoseY` (burun ucu) < `mouthY` (dudak çizgisi, bıyığın altı) < `chinY` (çene altı).
3D parametreler: `yHatBrim3D` > `yNoseTip3D` (en az +0.05 fark), `shoulderDrop` (0.0..0.11, omuz siyah üçgenini aşağı çeker), `xScaleFix` (0.55..1.15).
YALNIZCA şu JSON formatında küçük ve temkinli adım değişikliği üret:
```json
{
  "db_updates": {
    "KARAKTER_ID": {"mouthY": 262}
  }
}
```
JSON dışında tek kelime yazma."""
        user_prompt = f"""HEDEF KARAKTER: `{target_id}`
SANAT YÖNETMENİ KUSURU (Puan {inspect_qa.get('score')}/100): {inspect_qa.get('main_defect')}
İNSAN YÖNLENDİRMESİ: {inspect_qa.get('human_direction')}

ÖNCEKİ BAŞARISIZ DENEME NEDENLERİ (AYNI HATAYI YAPMA):
{fail_note}

MEVCUT `{target_id}` BLOĞU:
```javascript
{char_block}
```"""
    else:
        func_code = extract_code_function(full_js, fix_area)
        sys_prompt = """Sen Three.js / WebGL shader ve geometri uzmanısın.
Bildirilen tek bir görsel kusuru düzeltecek cerrahi JSON yaması üret.
YALNIZCA şu JSON formatında yanıt ver:
```json
{
  "target": "MEVCUT_KOD_ICINDEN_BIREBIR_KESIT",
  "replacement": "DUZELTILMIS_YENI_KOD"
}
```
KURALLAR:
1. `target` verilen kod bloğundan harfi harfine birebir kopyalanmalı.
2. ASLA `new THREE.PointLight`, `castShadow = true` veya `receiveShadow = true` ekleme.
3. `document.hidden` ve `useDirectLinearUV = false` kilitlerine dokunma.
4. JSON dışında tek kelime yazma."""
        user_prompt = f"""HEDEF: `{target_id}` ({fix_area})
KUSUR (Puan {inspect_qa.get('score')}/100): {inspect_qa.get('main_defect')}
YÖNLENDİRME: {inspect_qa.get('human_direction')}

ÖNCEKİ BAŞARISIZ DENEMELER:
{fail_note}

MEVCUT KOD (`{fix_area}`):
```javascript
{func_code}
```"""

    for model_name in BUILDER_MODELS:
        reply, err, wait_s = call_evren(model_name, [
            {'role': 'system', 'content': sys_prompt},
            {'role': 'user', 'content': user_prompt}
        ], max_tokens=2200, temperature=0.15, timeout=55)
        if err:
            log(f"Builder ({model_name}) uyarısı: {err}", "UYARI")
            if '429' in err:
                time.sleep(min(20, wait_s + 2))
            continue
        patch = extract_json(reply)
        if patch and (patch.get('db_updates') or (patch.get('target') and patch.get('replacement'))):
            return model_name, patch
        log(f"Builder ({model_name}) geçerli JSON döndürmedi.", "UYARI")
    return None, None

def build_ab_image(top_path, bottom_path, out_ab_path, top_label="A = ESKI (BEFORE)", bottom_label="B = YENI (AFTER)", top_fill=(140, 40, 40), bottom_fill=(30, 120, 60)):
    im_a = Image.open(top_path).convert('RGB')
    im_b = Image.open(bottom_path).convert('RGB')
    w = max(im_a.width, im_b.width)
    h_gap = 28
    ab = Image.new('RGB', (w, im_a.height + im_b.height + h_gap), (22, 22, 28))
    ab.paste(im_a, (0, 0))
    ab.paste(im_b, (0, im_a.height + h_gap))
    d = ImageDraw.Draw(ab)
    d.rectangle([(0, 0), (260, 32)], fill=top_fill)
    d.text((10, 8), top_label, fill=(255, 255, 255))
    d.rectangle([(0, im_a.height + h_gap), (260, im_a.height + h_gap + 32)], fill=bottom_fill)
    d.text((10, im_a.height + h_gap + 8), bottom_label, fill=(255, 255, 255))
    ab.save(out_ab_path)

def _call_judge_with_retry(judge_model, prompt_text, b64_jpg):
    msgs = [{'role': 'user', 'content': [
        {'type': 'text', 'text': prompt_text},
        {'type': 'image_url', 'image_url': {'url': f"data:image/jpeg;base64,{b64_jpg}"}}
    ]}]
    for attempt in range(2):
        cur_prompt = prompt_text if attempt == 0 else (prompt_text + "\n\nDIKKAT: SADECE ve YALNIZCA tek satır geçerli JSON döndür, başka hiçbir açıklama yazma.")
        msgs[0]['content'][0]['text'] = cur_prompt
        reply, err, _ = call_evren(judge_model, msgs, max_tokens=1000, temperature=0.1, timeout=55)
        if err:
            log(f"Hakem ({judge_model}) uyarısı: {err}", "UYARI")
            return None, f"Hakem {judge_model} erişilemedi ({err})"
        v = extract_json(reply)
        if v and 'winner' in v:
            return v, None
        log(f"Hakem ({judge_model}) deneme {attempt+1} JSON degil: {(reply or '')[:120]}", "UYARI")
    return None, f"Hakem {judge_model} JSON vermedi"

def judge_ab_improvement(target_id, before_path, after_path, main_defect, out_ab_path):
    """Blind Dual-Judge A/B Gate: qwen3-vl-30b + gemma-4-31b (with swapped-order fallback on JUDGE_1)."""
    build_ab_image(before_path, after_path, out_ab_path)
    prompt = f"""Sen kör A/B test yapan acımasız bir insan gözü kalite hakemisin. Hedef: `{target_id}`.
Çözülmesi beklenen kusur: "{main_defect}"

Görselin ÜST YARISI = **A (ESKİ 3D)**, ALT YARISI = **B (YENİ 3D)**. İkisi de soldaki REFERANS portreye göre değerlendirilir.
Şu kurallarla karar ver:
1. B'de yüz erimesi, kayması, yeni bozulma, şapka/ağız kötüleşmesi varsa `"b_has_regression": true` ve `"winner": "A"` ver!
2. B açıkça A'dan daha temiz ve kusuru azaltmışsa `"winner": "B"`, aynıysa `"TIE"`, kötüyse `"A"` ver.

YALNIZCA geçerli JSON döndür (markdown/açıklama yazma):
{{"winner": "B", "b_has_regression": false, "new_score": 82, "verdict": "kısa insan gözü yorumu"}}"""

    b64_ab = _b64_jpeg(out_ab_path)
    verdicts = []
    for judge in (JUDGE_1, JUDGE_2):
        v, j_err = _call_judge_with_retry(judge, prompt, b64_ab)
        if v is not None:
            verdicts.append((judge, v))
            continue
        if judge == JUDGE_2:
            # Swapped-order blind confirmation on JUDGE_1 to avoid single-position bias
            swap_path = out_ab_path.replace('.png', '_swap.png')
            build_ab_image(after_path, before_path, swap_path, top_label="A = YENI (AFTER)", bottom_label="B = ESKI (BEFORE)", top_fill=(30, 120, 60), bottom_fill=(140, 40, 40))
            swap_prompt = f"""Sen kör A/B test yapan acımasız bir insan gözü kalite hakemisin. Hedef: `{target_id}`.
Çözülmesi beklenen kusur: "{main_defect}"

DİKKAT (TERS SIRA): Görselin ÜST YARISI = **A (YENİ 3D)**, ALT YARISI = **B (ESKİ 3D)**. İkisi de soldaki REFERANS portreye göre değerlendirilir.
Şu kurallarla karar ver:
1. YENİ (A) halinde yüz erimesi, kayması, yeni bozulma, şapka/ağız kötüleşmesi varsa `"new_has_regression": true` ve `"winner": "B"` ver!
2. YENİ (A) açıkça ESKİ (B)'den daha temiz ve kusuru azaltmışsa `"winner": "A"`, aynıysa `"TIE"`, kötüyse `"B"` ver.

YALNIZCA geçerli JSON döndür:
{{"winner": "A", "new_has_regression": false, "new_score": 82, "verdict": "kısa insan gözü yorumu"}}"""
            v_swap, s_err = _call_judge_with_retry(JUDGE_1, swap_prompt, _b64_jpeg(swap_path))
            if v_swap is not None:
                raw_w = str(v_swap.get('winner', 'TIE')).upper()
                mapped_w = 'B' if raw_w == 'A' else ('A' if raw_w == 'B' else 'TIE')
                canon_v = {
                    'winner': mapped_w,
                    'b_has_regression': bool(v_swap.get('new_has_regression', True)),
                    'new_score': int(v_swap.get('new_score', 0)),
                    'verdict': f"[swap] {v_swap.get('verdict', '')}"
                }
                verdicts.append((f"{JUDGE_1}_swap", canon_v))
                continue
        return False, 0, j_err

    for judge, v in verdicts:
        if bool(v.get('b_has_regression', True)):
            return False, int(v.get('new_score', 0)), f"{judge} REGRESYON VETO: {v.get('verdict','')}"
        if v.get('winner') == 'A':
            return False, int(v.get('new_score', 0)), f"{judge} ESKİ'yi (A) seçti: {v.get('verdict','')}"

    b_votes = sum(1 for _, v in verdicts if v.get('winner') == 'B')
    min_score = min(int(v.get('new_score', 0)) for _, v in verdicts)
    summary = " | ".join(f"{j}: {v.get('winner')} ({v.get('new_score')}) {v.get('verdict','')[:45]}" for j, v in verdicts)
    if b_votes >= 1:
        return True, min_score, summary
    return False, min_score, f"İki hakem de TIE dedi (iyileşme kanıtlanmadı): {summary}"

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

def sync_to_remote_server(ab_proof_path=None):
    if not (SFTP_HOST and SFTP_USER and SFTP_PASS):
        return False
    try:
        import paramiko
        ssh = None
        for _ in range(3):
            try:
                c = paramiko.SSHClient()
                c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
                c.connect(SFTP_HOST, port=22, username=SFTP_USER, password=SFTP_PASS, timeout=25, banner_timeout=30)
                ssh = c
                break
            except Exception:
                time.sleep(3)
        if not ssh:
            return False
        sftp = ssh.open_sftp()
        for fn in ['main.js', 'index.html', 'style.css', 'autodev_state.json', 'auto_dev.log']:
            if os.path.exists(fn):
                sftp.put(fn, f"{REMOTE_DIR}/{fn}")
        if ab_proof_path and os.path.exists(ab_proof_path):
            sftp.put(ab_proof_path, f"{REMOTE_DIR}/qa_ab_latest.png")
        sftp.close()
        ssh.close()
        log(f"SFTP senkronizasyonu tamamlandı -> {REMOTE_DIR}", "YAYIN")
        return True
    except Exception as e:
        log(f"SFTP hatası: {e}", "UYARI")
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
    add_changelog(st, "🔍", "Sağlam A/B Çift-Hakem Kontrolcüsü (v4) başlatıldı: yüksek çözünürlüklü tek-tek karakter denetimi")
    save_state(st)
    sync_to_remote_server()

    port = 8090
    srv = start_local_server(port)
    log(f"🚀 Sağlam Kontrolcü (v4) Başlatıldı | Hedef: {PASS_SCORE_THRESHOLD}+ | Süre: {MAX_RUNTIME_MINUTES:.0f} dk", "BAŞLADI")

    while (time.time() - start_ts) < max_sec:
        q_idx = st.get('queue_index', 0) % len(CHARS_QUEUE)
        target_id = CHARS_QUEUE[q_idx]
        if target_id in st.get('passed_characters', []):
            if len(st['passed_characters']) >= len(CHARS_QUEUE):
                log("🏆 Tüm karakterler ve yürüyüş 90+ çift hakem onayından geçti!", "ONAY")
                st['status'] = 'completed_90plus'
                save_state(st)
                sync_to_remote_server()
                break
            st['queue_index'] = (q_idx + 1) % len(CHARS_QUEUE)
            save_state(st)
            continue

        before_path = os.path.join(QA_DIR, f'before_{target_id}.png')
        after_path = os.path.join(QA_DIR, f'after_{target_id}.png')
        ab_path = os.path.join(QA_DIR, f'qa_ab_{target_id}.png')

        ok_cap, cap_msg = capture_target_strip(port, target_id, before_path)
        if not ok_cap:
            log(f"[{target_id}] Playwright yakalama hatası: {cap_msg}", "UYARI")
            time.sleep(10)
            continue

        inspect_qa, i_err = inspect_single_character(target_id, before_path)
        if i_err or not inspect_qa:
            log(f"[{target_id}] Inspector hatası: {i_err}", "UYARI")
            time.sleep(10)
            continue

        cur_score = int(inspect_qa.get('score', 0))
        st['last_critic'] = {'target': target_id, **inspect_qa}
        if cur_score > st.get('best_score', 0):
            st['best_score'] = cur_score
        log(f"[{target_id}] Yüksek Çöz. Denetim: {cur_score}/100 | Kusur: {inspect_qa.get('main_defect')}", "KONTROL")

        if cur_score >= PASS_SCORE_THRESHOLD and not inspect_qa.get('needs_fix', True):
            st.setdefault('passed_characters', []).append(target_id)
            add_changelog(st, "✅", f"[{target_id}] GEÇTİ ({cur_score}/100) — sıradaki karaktere geçiliyor")
            st['queue_index'] = (q_idx + 1) % len(CHARS_QUEUE)
            save_state(st)
            sync_to_remote_server()
            continue

        previous_failures = []
        fixed_this_target = False
        for attempt in range(1, 3):
            if (time.time() - start_ts) >= max_sec:
                break
            st['iteration'] = st.get('iteration', 0) + 1
            it = st['iteration']
            shutil.copy2('main.js', os.path.join(QA_DIR, 'main.js.bak'))
            shutil.copy2('index.html', os.path.join(QA_DIR, 'index.html.bak'))

            model_used, patch = run_focused_builder(target_id, inspect_qa, previous_failures)
            if not patch:
                previous_failures.append(f"Deneme {attempt}: Builder geçerli yama döndürmedi.")
                add_changelog(st, "⏳", f"[{target_id}] Tur {it}: Builder yama üretemedi")
                save_state(st)
                sync_to_remote_server()
                continue

            with open('main.js', 'r', encoding='utf-8') as f:
                norm_js = f.read().replace('\r\n', '\n')

            if patch.get('db_updates'):
                new_js, applied, reason_msg = apply_db_updates(norm_js, patch['db_updates'])
                if not applied:
                    previous_failures.append(f"Deneme {attempt} db_updates reddi: {reason_msg}")
                    log(f"[{target_id}] Tur {it} DB reddi: {reason_msg}", "RED")
                    add_changelog(st, "❌", f"[{target_id}] Tur {it} red: {reason_msg[:90]}")
                    save_state(st)
                    sync_to_remote_server()
                    continue
            else:
                t_str = patch['target'].replace('\r\n', '\n').strip()
                r_str = re.sub(r';\s*,\s*(?=\n|$)', ';', patch['replacement'].replace('\r\n', '\n').strip())
                if t_str not in norm_js:
                    previous_failures.append(f"Deneme {attempt}: target metni main.js içinde birebir eşleşmedi.")
                    add_changelog(st, "⚠️", f"[{target_id}] Tur {it}: target metni eşleşmedi")
                    save_state(st)
                    sync_to_remote_server()
                    continue
                new_js = norm_js.replace(t_str, r_str, 1)

            with open('main.js', 'w', encoding='utf-8', newline='\n') as f:
                f.write(new_js)

            valid, v_msg = validate_main_js()
            if not valid:
                shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
                previous_failures.append(f"Deneme {attempt} doğrulama reddi: {v_msg}")
                log(f"[{target_id}] Tur {it} statik red: {v_msg}", "RED")
                add_changelog(st, "❌", f"[{target_id}] Tur {it} red: {v_msg[:90]}")
                save_state(st)
                sync_to_remote_server()
                continue

            ok2, msg2 = capture_target_strip(port, target_id, after_path)
            if not ok2:
                shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
                previous_failures.append(f"Deneme {attempt} tarayıcı hatası: {msg2}")
                add_changelog(st, "❌", f"[{target_id}] Tur {it} render hatası")
                save_state(st)
                sync_to_remote_server()
                continue

            ab_ok, new_score, ab_summary = judge_ab_improvement(
                target_id, before_path, after_path, inspect_qa.get('main_defect', ''), ab_path
            )
            log(f"[{target_id}] Tur {it} A/B Hakem: ab_ok={ab_ok} | {ab_summary}", "HAKEM")

            if ab_ok:
                ver = bump_index_version()
                st['best_score'] = max(st.get('best_score', 0), new_score)
                add_changelog(st, "🏆", f"[{target_id}] Tur {it} Çift-Hakem ONAY (v{ver}, {new_score}/100): {ab_summary[:85]}")
                save_state(st)
                sync_to_remote_server(ab_path)
                git_commit_and_push(f"auto(ab-critic): {target_id} iter {it} score {new_score}/100 (v{ver})")
                fixed_this_target = True
                break
            else:
                shutil.copy2(os.path.join(QA_DIR, 'main.js.bak'), 'main.js')
                shutil.copy2(os.path.join(QA_DIR, 'index.html.bak'), 'index.html')
                previous_failures.append(f"Deneme {attempt} A/B hakem reddi: {ab_summary}")
                add_changelog(st, "🔄", f"[{target_id}] Tur {it} A/B reddedildi: {ab_summary[:95]}")
                save_state(st)
                sync_to_remote_server(ab_path)

        if not fixed_this_target:
            add_changelog(st, "⏭️", f"[{target_id}] 2 denemede A/B onayı alamadı, sıradakine geçiliyor")
            save_state(st)
            sync_to_remote_server()

        st['queue_index'] = (q_idx + 1) % len(CHARS_QUEUE)
        save_state(st)
        time.sleep(5)

    srv.shutdown()
    log("Sağlam Kontrolcü turu tamamlandı.", "BİTTİ")
    return 0

if __name__ == '__main__':
    sys.exit(main())
