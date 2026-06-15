const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const PORT = Number(process.env.PORT || 3010);
const ARK_API_KEY = process.env.ARK_API_KEY || '';
const ARK_IMAGE_MODEL = process.env.ARK_IMAGE_MODEL || '';
const ARK_IMAGE_ENDPOINT = process.env.ARK_IMAGE_ENDPOINT || 'https://ark.cn-beijing.volces.com/api/v3/images/generations';

const rootDir = __dirname;
const htmlFile = path.join(rootDir, 'index.fixed.html');

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data, null, 2));
}

function sendHtml(res) {
  fs.readFile(htmlFile, (err, data) => {
    if (err) {
      sendJson(res, 500, {
        success: false,
        error: '找不到 index.fixed.html，请确认文件和 local-dev-server.js 在同一目录。'
      });
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(data);
  });
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('请求内容过大'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(new Error('请求 JSON 格式不正确'));
      }
    });

    req.on('error', reject);
  });
}

function extractImageUrl(data) {
  if (data && Array.isArray(data.data) && data.data[0]) {
    return data.data[0].url || data.data[0].b64_json || '';
  }

  if (data && data.imageUrl) return data.imageUrl;
  if (data && data.url) return data.url;

  return '';
}

function postJsonWithCurl(url, headers, payload) {
  return new Promise((resolve, reject) => {
    const args = [
      '-sS',
      '-w', '\n%{http_code}',
      '-X', 'POST',
      url
    ];

    for (const [name, value] of Object.entries(headers)) {
      args.push('-H', `${name}: ${value}`);
    }

    args.push('-d', JSON.stringify(payload));

    execFile('curl', args, { timeout: 180000, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error((stderr || err.message || 'curl 请求失败').trim()));
        return;
      }

      const match = stdout.match(/\n(\d{3})$/);
      if (!match) {
        reject(new Error(`无法读取火山方舟响应状态：${stdout.slice(0, 300)}`));
        return;
      }

      const status = Number(match[1]);
      const text = stdout.slice(0, -match[0].length);
      resolve({ status, text, ok: status >= 200 && status < 300 });
    });
  });
}

async function generateImage(req, res) {
  let body;

  try {
    body = await readRequestBody(req);
  } catch (err) {
    sendJson(res, 400, { success: false, error: err.message });
    return;
  }

  const prompt = String(body.prompt || '').trim();
  const apiKey = String(body.apiKey || ARK_API_KEY).trim();
  const model = String(body.model || ARK_IMAGE_MODEL).trim();

  if (!prompt) {
    sendJson(res, 400, { success: false, error: '请输入提示词。' });
    return;
  }

  if (!apiKey) {
    sendJson(res, 400, {
      success: false,
      error: '缺少火山方舟 API Key。请在页面「设置」里保存 API Key，或启动服务前设置 ARK_API_KEY。'
    });
    return;
  }

  if (!model) {
    sendJson(res, 400, {
      success: false,
      error: '缺少模型/接入点 ID。请在火山方舟控制台找到已开通的图片生成接入点 ID，并在页面「设置」里保存。'
    });
    return;
  }

  try {
    const payload = {
      model,
      prompt,
      sequential_image_generation: body.sequentialImageGeneration || 'disabled',
      response_format: 'url',
      size: body.size || '2K',
      stream: false,
      watermark: body.watermark === undefined ? true : Boolean(body.watermark)
    };

    const arkResponse = await postJsonWithCurl(ARK_IMAGE_ENDPOINT, {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }, payload);

    let data;

    try {
      data = arkResponse.text ? JSON.parse(arkResponse.text) : {};
    } catch (err) {
      data = { raw: arkResponse.text };
    }

    if (!arkResponse.ok) {
      sendJson(res, arkResponse.status, {
        success: false,
        error: data.error?.message || data.message || arkResponse.text || `火山方舟接口请求失败：${arkResponse.status}`,
        detail: data
      });
      return;
    }

    const imageUrl = extractImageUrl(data);

    if (!imageUrl) {
      sendJson(res, 502, {
        success: false,
        error: '火山方舟返回成功，但没有找到图片地址。',
        detail: data
      });
      return;
    }

    sendJson(res, 200, {
      success: true,
      imageUrl,
      raw: data
    });
  } catch (err) {
    sendJson(res, 500, {
      success: false,
      error: `代理服务请求失败：${err.message}`
    });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (url.pathname === '/' || url.pathname === '/index.fixed.html') {
    sendHtml(res);
    return;
  }

  if (url.pathname === '/api/generate-image') {
    if (req.method === 'GET') {
      sendJson(res, 200, {
        success: true,
        message: `这个地址是图片生成接口。请打开 http://127.0.0.1:${PORT}/ 使用页面，或用 POST 请求调用本接口。`
      });
      return;
    }

    if (req.method === 'POST') {
      generateImage(req, res);
      return;
    }

    sendJson(res, 405, { success: false, error: '只支持 GET 检查和 POST 生成图片。' });
    return;
  }

  sendJson(res, 404, { success: false, error: `未找到页面。请打开 http://127.0.0.1:${PORT}/` });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`本地页面：http://127.0.0.1:${PORT}/`);
  console.log(`图片生成接口：http://127.0.0.1:${PORT}/api/generate-image`);
  console.log('保持这个终端窗口打开，页面才能调用 AI 图片生成。');
});
