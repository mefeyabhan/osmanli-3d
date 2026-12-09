<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$BASE_DIR = __DIR__;

// Load .env from same directory
function load_env($dir) {
    $env = [];
    $path = $dir . '/.env';
    if (file_exists($path)) {
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || strpos($line, '#') === 0) continue;
            if (strpos($line, '=') !== false) {
                list($k, $v) = explode('=', $line, 2);
                $env[trim($k)] = trim($v);
            }
        }
    }
    return $env;
}

function safe_path($base, $rel) {
    $rel = ltrim(str_replace('\\', '/', $rel), '/');
    if (strpos($rel, '..') !== false) {
        throw new Exception('Geçersiz dosya yolu');
    }
    return $base . '/' . $rel;
}

$action = $_GET['action'] ?? '';
$raw_input = file_get_contents('php://input');
$json_input = $raw_input ? json_decode($raw_input, true) : [];
if (!is_array($json_input)) $json_input = [];

$env = load_env($BASE_DIR);
$EVREN_KEY = $env['EVREN_API_KEY'] ?? '';
$EVREN_BASE = $env['EVREN_BASE_URL'] ?? 'https://evren-llmapi.ssyz.org.tr/v1';

try {
    if ($action === 'autodev_status') {
        $state_path = $BASE_DIR . '/autodev_state.json';
        $log_path = $BASE_DIR . '/auto_dev.log';
        $state = file_exists($state_path) ? json_decode(file_get_contents($state_path), true) : [];
        $recent_logs = [];
        if (file_exists($log_path)) {
            $lines = file($log_path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            $recent_logs = array_slice($lines, -25);
        }
        // Check if PID is actually alive on Linux
        $pid_file = $BASE_DIR . '/autodev.pid';
        if (isset($state['status']) && $state['status'] === 'running' && file_exists($pid_file)) {
            $pid = trim(file_get_contents($pid_file));
            if ($pid && !file_exists("/proc/$pid")) {
                // Process died; reflect honestly
                $state['process_alive'] = false;
            } else {
                $state['process_alive'] = true;
            }
        }
        echo json_encode(['success' => true, 'state' => $state, 'recent_logs' => $recent_logs], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'autodev_start') {
        $python = file_exists('/opt/alt/python311/bin/python3.11') ? '/opt/alt/python311/bin/python3.11' : 'python3';
        $script = $BASE_DIR . '/tools/evren_auto_evolver.py';
        $pid_file = $BASE_DIR . '/autodev.pid';
        $already_running = false;
        if (file_exists($pid_file)) {
            $old_pid = trim(file_get_contents($pid_file));
            if ($old_pid && file_exists("/proc/$old_pid")) {
                $already_running = true;
            }
        }
        if (!$already_running) {
            $cmd = "cd " . escapeshellarg($BASE_DIR) . " && ($python " . escapeshellarg($script) . " daemon < /dev/null > /dev/null 2>&1 &)";
            exec($cmd);
            usleep(300000);
            $pid = file_exists($pid_file) ? trim(file_get_contents($pid_file)) : 'started';
        } else {
            $pid = trim(file_get_contents($pid_file));
        }
        echo json_encode(['success' => true, 'message' => 'Sunucuda otonom geliştirme başlatıldı!', 'pid' => $pid], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'autodev_stop') {
        $python = file_exists('/opt/alt/python311/bin/python3.11') ? '/opt/alt/python311/bin/python3.11' : 'python3';
        $script = $BASE_DIR . '/tools/evren_auto_evolver.py';
        shell_exec("cd " . escapeshellarg($BASE_DIR) . " && $python " . escapeshellarg($script) . " stop");
        $pid_file = $BASE_DIR . '/autodev.pid';
        if (file_exists($pid_file)) {
            $pid = trim(file_get_contents($pid_file));
            if ($pid && is_numeric($pid)) {
                shell_exec("kill -TERM " . intval($pid) . " 2>/dev/null");
            }
            @unlink($pid_file);
        }
        echo json_encode(['success' => true, 'message' => 'Sunucudaki otonom motor durduruldu.'], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'file_read') {
        $path = safe_path($BASE_DIR, $json_input['path'] ?? '');
        if (!file_exists($path)) {
            http_response_code(404);
            echo json_encode(['error' => 'Dosya bulunamadı']);
            exit;
        }
        echo json_encode(['success' => true, 'path' => $json_input['path'], 'content' => file_get_contents($path)], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'file_write') {
        $path = safe_path($BASE_DIR, $json_input['path'] ?? '');
        @mkdir(dirname($path), 0755, true);
        $content = $json_input['content'] ?? '';
        file_put_contents($path, $content);
        echo json_encode(['success' => true, 'path' => $json_input['path'], 'bytes' => strlen($content)], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'file_patch') {
        $path = safe_path($BASE_DIR, $json_input['path'] ?? '');
        $target = $json_input['target'] ?? '';
        $replacement = $json_input['replacement'] ?? '';
        if (!$target || !file_exists($path)) {
            http_response_code(400);
            echo json_encode(['error' => 'Dosya veya target metni geçersiz']);
            exit;
        }
        $content = file_get_contents($path);
        if (strpos($content, $target) === false) {
            http_response_code(400);
            echo json_encode(['error' => 'Hedef metin dosyada bulunamadı']);
            exit;
        }
        $new_content = str_replace($target, $replacement, $content, $count);
        file_put_contents($path, $new_content);
        echo json_encode(['success' => true, 'replaced_count' => $count], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'scene_validate') {
        $main_path = $BASE_DIR . '/main.js';
        $main_src = file_exists($main_path) ? file_get_contents($main_path) : '';
        preg_match_all('/^\s{4}([a-z0-9_]+):\s*\{/m', $main_src, $matches);
        $char_ids = $matches[1] ?? [];
        $has_vertex_mask = (strpos($main_src, 'headwearType') !== false);
        $has_body_morph = (strpos($main_src, 'bodyMorph') !== false);
        $has_clean_uv = (strpos($main_src, 'useDirectLinearUV = false') !== false);
        $issues = [];
        if (!$has_clean_uv) $issues[] = "Fes UV kilidi eksik";
        echo json_encode([
            'success' => true,
            'character_count' => count($char_ids),
            'character_ids' => $char_ids,
            'has_vertex_mask' => $has_vertex_mask,
            'has_body_morph' => $has_body_morph,
            'issues' => $issues
        ], JSON_UNESCAPED_UNICODE);
    }
    elseif ($action === 'evren_chat') {
        $ch = curl_init($EVREN_BASE . '/chat/completions');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $raw_input);
        curl_setopt($ch, CURLOPT_TIMEOUT, 120);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Authorization: Bearer ' . $EVREN_KEY,
            'Content-Type: application/json',
            'User-Agent: EvrenHostBridge/1.0'
        ]);
        $resp = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($err) {
            http_response_code(502);
            echo json_encode(['error' => ['message' => $err]]);
        } else {
            http_response_code($code ?: 200);
            echo $resp;
        }
    }
    else {
        http_response_code(404);
        echo json_encode(['error' => 'Bilinmeyen endpoint']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
