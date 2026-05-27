const http = require('http');
const { exec } = require('child_process');
const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// 1. Run adb reverse automatically for Android testing
exec('adb reverse tcp:3000 tcp:3000', (err, stdout, stderr) => {
  if (err) {
    console.log('[Server] adb reverse failed (normal if no Android device connected):', err.message);
  } else {
    console.log('[Server] ADB Port Reverse successful! Real Android devices can connect to localhost:3000.');
  }
});

// 2. Load service account credentials
let serviceAccount = null;
const possiblePaths = [
  path.join(__dirname, 'service-account.json'),
  path.join(__dirname, 'android', 'app', 'service-account.json')
];

for (const p of possiblePaths) {
  if (fs.existsSync(p)) {
    try {
      serviceAccount = require(p);
      console.log(`[Server] Loaded Firebase credentials from ${p}`);
      break;
    } catch (e) {
      console.error(`Error parsing ${p}:`, e.message);
    }
  }
}

if (!serviceAccount) {
  console.error('❌ [Server] Error: service-account.json not found! Please place your Firebase service-account.json in the project root or android/app folder.');
} else {
  // Initialize Firebase Admin
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log('🔥 [Server] Firebase Admin SDK initialized successfully!');
  } catch (e) {
    console.error('❌ [Server] Error initializing Firebase Admin:', e.message);
  }
}

// 3. Create zero-dependency HTTP server
const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/send-notification') {
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk.toString();
    });

    req.on('end', async () => {
      try {
        const payload = JSON.parse(bodyData);
        const { targetToken, type, title, body } = payload;

        if (!targetToken) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing targetToken' }));
          return;
        }

        if (!serviceAccount) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Firebase credentials (service-account.json) missing on server.' }));
          return;
        }

        // Construct modern FCM v1 message
        const message = {
          token: targetToken,
          notification: {
            title: `${type === 'marketing' ? '🔥 ' : type === 'transactional' ? '💳 ' : '⚙️ '}${title}`,
            body: body
          },
          data: {
            type: type,
            title: title,
            body: body
          },
          android: {
            priority: 'high',
            notification: {
              sound: 'default'
            }
          },
          apns: {
            payload: {
              aps: {
                sound: 'default',
                contentAvailable: true
              }
            }
          }
        };

        const response = await admin.messaging().send(message);
        console.log(`[Server] Notification dispatched successfully! Message ID: ${response}`);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, messageId: response }));
      } catch (err) {
        console.error('[Server] FCM error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message || 'Failed to dispatch push' }));
      }
    });
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`[Server] Local FCM Proxy running on port ${PORT}`);
});
