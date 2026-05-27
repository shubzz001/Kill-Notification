const admin = require('firebase-admin');
const path = require('path');

// 1. Get CLI arguments
const args = process.argv.slice(2);
const fcmToken = args[0];
const type = args[1] || 'system'; // 'marketing' | 'transactional' | 'system'
const title = args[2] || 'Real Push Alert';
const body = args[3] || 'This is a secure real-time notification sent via FCM HTTP v1!';

if (!fcmToken) {
  console.error('\x1b[31m%s\x1b[0m', '❌ Error: Device FCM Registration Token is required!');
  console.log('\nUsage:');
  console.log('  node send-push.js "<DEVICE_FCM_TOKEN>" "<TYPE>" "<TITLE>" "<BODY>"\n');
  process.exit(1);
}

// 2. Load service account credentials
const serviceAccountPath = path.join(__dirname, 'service-account.json');

let serviceAccount;
try {
  serviceAccount = require(serviceAccountPath);
} catch (error) {
  console.error('\x1b[31m%s\x1b[0m', '❌ Error: service-account.json file is missing at root directory!');
  console.log('\nFollow these quick steps:');
  console.log('1. Go to Firebase Console -> Project Settings -> Service accounts.');
  console.log('2. Click "Generate new private key".');
  console.log('3. Move the downloaded JSON file to this project folder and rename it to "service-account.json".\n');
  process.exit(1);
}

// 3. Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// 4. Construct modern HTTP v1 message payload
const message = {
  token: fcmToken,
  notification: {
    title: `${type === 'marketing' ? '🔥 ' : type === 'transactional' ? '💳 ' : '⚙️ '}${title}`,
    body: body
  },
  data: {
    type: type, // 'marketing' | 'transactional' | 'system'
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

console.log('\x1b[36m%s\x1b[0m', `⏳ Dispatching real-time push alert (${type.toUpperCase()}) via FCM HTTP v1...`);

// 5. Send message
admin.messaging().send(message)
  .then((response) => {
    console.log('\x1b[32m%s\x1b[0m', '✅ Notification dispatched successfully!');
    console.log('FCM Message ID:', response);
    console.log('\nVerify your phone: the app should intercept this payload and apply the local "Kill Gate" filtering settings.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\x1b[31m%s\x1b[0m', '❌ Failed to send push notification:');
    console.error(error);
    process.exit(1);
  });
