const http = require('http');
const { exec } = require('child_process');

const API_BASE = 'https://claude.ai/api';
const PORT = 3847;

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Claude Chat Downloader</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0a0a0a;
      color: #e5e5e5;
      min-height: 100vh;
    }
    .container { max-width: 720px; margin: 0 auto; padding: 48px 24px; }
    h1 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
    .subtitle { color: #888; font-size: 14px; margin-bottom: 32px; }
    .cookie-section { display: flex; gap: 8px; margin-bottom: 32px; }
    input[type="password"] {
      flex: 1; padding: 10px 14px; background: #1a1a1a; border: 1px solid #333;
      border-radius: 8px; color: #e5e5e5; font-size: 14px; outline: none; transition: border-color 0.2s;
    }
    input[type="password"]:focus { border-color: #d97706; }
    button {
      padding: 10px 20px; background: #d97706; color: #fff; border: none; border-radius: 8px;
      font-size: 14px; font-weight: 500; cursor: pointer; transition: background 0.2s; white-space: nowrap;
    }
    button:hover { background: #b45309; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .error {
      background: #2d1111; border: 1px solid #7f1d1d; color: #fca5a5;
      padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 14px;
    }
    .chat-list { display: flex; flex-direction: column; gap: 2px; }
    .chat-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 16px; background: #141414; border-radius: 8px; transition: background 0.15s;
    }
    .chat-item:hover { background: #1c1c1c; }
    .chat-info { flex: 1; min-width: 0; }
    .chat-title { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chat-date { font-size: 12px; color: #666; margin-top: 2px; }
    .download-btn {
      padding: 6px 14px; font-size: 13px; background: transparent; border: 1px solid #333;
      color: #ccc; flex-shrink: 0; margin-left: 12px;
    }
    .download-btn:hover { border-color: #d97706; color: #d97706; background: transparent; }
    .download-btn.downloading { opacity: 0.5; pointer-events: none; }
    .loading { text-align: center; padding: 40px; color: #666; }
    .spinner {
      display: inline-block; width: 20px; height: 20px; border: 2px solid #333;
      border-top-color: #d97706; border-radius: 50%; animation: spin 0.6s linear infinite;
      margin-right: 8px; vertical-align: middle;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .count { font-size: 13px; color: #666; margin-bottom: 12px; }
    .exit-btn {
      position: fixed; top: 16px; right: 16px; padding: 6px 14px; font-size: 12px;
      background: transparent; border: 1px solid #333; color: #666; border-radius: 6px; cursor: pointer;
    }
    .exit-btn:hover { border-color: #ef4444; color: #ef4444; }
    .instructions { background: #141414; border: 1px solid #222; border-radius: 10px; padding: 20px 24px; margin-bottom: 28px; }
    .instructions summary {
      font-size: 14px; font-weight: 500; color: #d97706; cursor: pointer; list-style: none; display: flex; align-items: center; gap: 8px;
    }
    .instructions summary::-webkit-details-marker { display: none; }
    .instructions summary::before { content: '▸'; transition: transform 0.2s; display: inline-block; }
    .instructions[open] summary::before { transform: rotate(90deg); }
    .instructions .steps { margin-top: 16px; padding: 0; }
    .instructions .step {
      display: flex; gap: 12px; margin-bottom: 14px; font-size: 13px; color: #bbb; line-height: 1.5;
    }
    .instructions .step-num {
      flex-shrink: 0; width: 22px; height: 22px; background: #d97706; color: #000; border-radius: 50%;
      display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; margin-top: 1px;
    }
    .instructions code { background: #0a0a0a; padding: 2px 6px; border-radius: 4px; font-size: 12px; color: #e5e5e5; }
    .instructions .note { font-size: 12px; color: #666; margin-top: 8px; padding-left: 34px; }
  </style>
</head>
<body>
  <button class="exit-btn" onclick="exitApp()">Exit</button>
  <div class="container">
    <h1>Claude Chat Downloader</h1>
    <p class="subtitle">Export your Claude conversations as clean Markdown files.</p>
    <details class="instructions">
      <summary>How to get your session cookie</summary>
      <div class="steps">
        <div class="step"><span class="step-num">1</span><span>Open <a href="https://claude.ai" target="_blank" style="color:#d97706;">claude.ai</a> in Chrome and make sure you are logged in.</span></div>
        <div class="step"><span class="step-num">2</span><span>Press <code>F12</code> to open DevTools (or right-click anywhere and select <strong style="color:#e5e5e5;">Inspect</strong>).</span></div>
        <div class="step"><span class="step-num">3</span><span>Click the <strong style="color:#e5e5e5;">Application</strong> tab at the top of DevTools. If you don't see it, click the <code>&gt;&gt;</code> arrows to find it.</span></div>
        <div class="step"><span class="step-num">4</span><span>In the left sidebar, expand <strong style="color:#e5e5e5;">Cookies</strong> and click <strong style="color:#e5e5e5;">https://claude.ai</strong>.</span></div>
        <div class="step"><span class="step-num">5</span><span>Find the row named <code>sessionKey</code>. Double-click the <strong style="color:#e5e5e5;">Value</strong> column to select it, then copy it (<code>Ctrl+C</code>).</span></div>
        <div class="step"><span class="step-num">6</span><span>Paste it into the field below and click <strong style="color:#e5e5e5;">Load Chats</strong>.</span></div>
      </div>
      <div class="note">Your cookie stays on your computer and is only used to talk directly to claude.ai. Nothing is sent to any third party.</div>
    </details>
    <div class="cookie-section">
      <input type="password" id="cookie" placeholder="Paste all cookies from claude.ai (copy from DevTools)..." />
      <button id="loadBtn" onclick="loadChats()">Load Chats</button>
    </div>
    <div id="error"></div>
    <div id="count"></div>
    <div id="chatList"></div>
  </div>
  <script>
    let state = { cookie: '', orgId: '' };

    async function loadChats() {
      const cookie = document.getElementById('cookie').value.trim();
      if (!cookie) return;
      state.cookie = cookie;
      const btn = document.getElementById('loadBtn');
      const listEl = document.getElementById('chatList');
      const errorEl = document.getElementById('error');
      const countEl = document.getElementById('count');
      btn.disabled = true;
      btn.textContent = 'Loading...';
      errorEl.innerHTML = '';
      countEl.innerHTML = '';
      listEl.innerHTML = '<div class="loading"><span class="spinner"></span>Fetching conversations...</div>';
      try {
        const orgResp = await fetch('/api/organizations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cookie }),
        });
        if (!orgResp.ok) throw new Error('Invalid cookie or authentication failed.');
        const orgs = await orgResp.json();
        if (!orgs.length) throw new Error('No organizations found.');
        state.orgId = orgs[0].uuid;

        const convResp = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cookie, orgId: state.orgId }),
        });
        if (!convResp.ok) throw new Error('Failed to fetch conversations.');
        const conversations = await convResp.json();
        conversations.sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
        countEl.innerHTML = '<span class="count">' + conversations.length + ' conversations</span>';
        listEl.innerHTML = '';
        for (const chat of conversations) {
          const item = document.createElement('div');
          item.className = 'chat-item';
          const lastActive = formatRelativeTime(chat.updated_at || chat.created_at);
          item.innerHTML =
            '<div class="chat-info">' +
              '<div class="chat-title">' + escapeHtml(chat.name || 'Untitled') + '</div>' +
              '<div class="chat-date">' + lastActive + '</div>' +
            '</div>' +
            '<button class="download-btn" onclick="downloadChat(\\'' + chat.uuid + '\\', this)">Download</button>';
          listEl.appendChild(item);
        }
      } catch (e) {
        listEl.innerHTML = '';
        errorEl.innerHTML = '<div class="error">' + escapeHtml(e.message) + '</div>';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Load Chats';
      }
    }

    async function downloadChat(id, btn) {
      btn.classList.add('downloading');
      btn.textContent = '...';
      try {
        const resp = await fetch('/api/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cookie: state.cookie, orgId: state.orgId, conversationId: id }),
        });
        if (!resp.ok) throw new Error('Download failed');
        const blob = await resp.blob();
        const disposition = resp.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename="(.+?)"/);
        const filename = match ? match[1] : 'chat.md';
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
        btn.textContent = 'Done!';
        setTimeout(() => { btn.textContent = 'Download'; btn.classList.remove('downloading'); }, 1500);
      } catch (e) {
        btn.textContent = 'Error';
        btn.classList.remove('downloading');
        setTimeout(() => { btn.textContent = 'Download'; }, 2000);
      }
    }

    function formatRelativeTime(dateStr) {
      const now = new Date();
      const date = new Date(dateStr);
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return diffMins + 'm ago';
      if (diffHours < 24) return diffHours + 'h ago';
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return diffDays + ' days ago';
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }

    async function exitApp() {
      try { await fetch('/api/exit', { method: 'POST' }); } catch (e) {}
      document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;color:#666;">Server stopped. You can close this tab.</div>';
    }

    document.getElementById('cookie').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadChats();
    });
  </script>
</body>
</html>`;

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => resolve(data));
  });
}

function extractSessionKey(input) {
  input = input.trim();
  // If it looks like a raw sessionKey value
  if (input.startsWith('sk-ant-sid')) return `sessionKey=${input}`;
  // Try to extract sessionKey from a pasted cookie table or string
  const match = input.match(/sessionKey\s+(sk-ant-sid[^\s]+)/);
  if (match) return `sessionKey=${match[1]}`;
  // Try cookie header format: sessionKey=value
  const match2 = input.match(/sessionKey=([^\s;]+)/);
  if (match2) return `sessionKey=${match2[1]}`;
  // Fall back to using it as-is
  return input.includes('=') ? input : `sessionKey=${input}`;
}

async function proxyFetch(url, cookie) {
  const cookieHeader = extractSessionKey(cookie);
  const resp = await fetch(url, {
    headers: {
      'cookie': cookieHeader,
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'accept': 'application/json',
      'content-type': 'application/json',
    },
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`API returned ${resp.status}: ${text.substring(0, 200)}`);
  }
  return resp.json();
}

function convertToMarkdown(conversation) {
  const lines = [];
  const title = conversation.name || 'Untitled Conversation';
  const date = new Date(conversation.created_at).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  lines.push(`# ${title}`, `**Date:** ${date}`, '');

  const messages = conversation.chat_messages || [];
  for (const msg of messages) {
    const role = msg.sender === 'human' ? 'Human' : 'Assistant';
    lines.push('---', '', `**${role}:**`, '');

    const blocks = Array.isArray(msg.content) ? msg.content : [];
    if (blocks.length === 0 && msg.text) {
      lines.push(msg.text, '');
    }

    for (const block of blocks) {
      switch (block.type) {
        case 'text':
          if (block.text) lines.push(block.text, '');
          break;
        case 'thinking':
          lines.push('<details><summary>Thinking</summary>', '');
          lines.push('```', block.thinking || block.text || '', '```');
          lines.push('</details>', '');
          break;
        case 'tool_use': {
          const name = block.name || 'tool';
          const input = block.input !== undefined
            ? JSON.stringify(block.input, null, 2)
            : '';
          lines.push(`**Tool call: \`${name}\`**`, '');
          if (input) lines.push('```json', input, '```', '');
          break;
        }
        case 'tool_result': {
          lines.push('**Tool result:**', '');
          const content = block.content;
          if (typeof content === 'string') {
            lines.push('```', content, '```', '');
          } else if (Array.isArray(content)) {
            for (const part of content) {
              if (part && part.type === 'text' && part.text) {
                lines.push('```', part.text, '```', '');
              } else {
                lines.push('```json', JSON.stringify(part, null, 2), '```', '');
              }
            }
          } else if (content != null) {
            lines.push('```json', JSON.stringify(content, null, 2), '```', '');
          }
          break;
        }
        default:
          lines.push('```json', JSON.stringify(block, null, 2), '```', '');
      }
    }

    const files = msg.files_v2 || msg.attachments || msg.files || [];
    if (Array.isArray(files) && files.length > 0) {
      lines.push('**Attachments:**', '');
      for (const f of files) {
        const fname = f.file_name || f.name || f.filename || 'file';
        lines.push(`- ${fname}`);
        if (f.extracted_content) {
          lines.push('```', f.extracted_content, '```');
        }
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

function sanitizeFilename(name) {
  return name.replace(/[<>:"/\\|?*]/g, '_').substring(0, 100);
}

function jsonResponse(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(HTML);
    }

    if (req.method === 'POST' && req.url === '/api/organizations') {
      const { cookie } = JSON.parse(await readBody(req));
      const data = await proxyFetch(`${API_BASE}/organizations`, cookie);
      return jsonResponse(res, 200, data);
    }

    if (req.method === 'POST' && req.url === '/api/conversations') {
      const { cookie, orgId } = JSON.parse(await readBody(req));
      const data = await proxyFetch(`${API_BASE}/organizations/${orgId}/chat_conversations`, cookie);
      return jsonResponse(res, 200, data);
    }

    if (req.method === 'POST' && req.url === '/api/exit') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      setTimeout(() => process.exit(0), 200);
      return;
    }

    if (req.method === 'POST' && req.url === '/api/download') {
      const { cookie, orgId, conversationId } = JSON.parse(await readBody(req));
      const data = await proxyFetch(
        `${API_BASE}/organizations/${orgId}/chat_conversations/${conversationId}`,
        cookie
      );
      const md = convertToMarkdown(data);
      const filename = sanitizeFilename(data.name || 'untitled') + '.md';
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      });
      return res.end(md);
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (e) {
    jsonResponse(res, 500, { error: e.message });
  }
});

server.listen(PORT, () => {
  console.log(`Claude Chat Downloader running at http://localhost:${PORT}`);
  // Auto-open browser
  const url = `http://localhost:${PORT}`;
  const cmd = process.platform === 'win32' ? `start ${url}`
    : process.platform === 'darwin' ? `open ${url}`
    : `xdg-open ${url}`;
  exec(cmd);
});
