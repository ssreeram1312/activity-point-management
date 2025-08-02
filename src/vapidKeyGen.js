const webPush = require("web-push");
const fs = require("fs");
const path = require("path");

const vapidKeys = webPush.generateVAPIDKeys();
const keysPath = path.join(__dirname, "vapidKeys.json");

fs.writeFileSync(keysPath, JSON.stringify(vapidKeys));

console.log("VAPID keys generated and saved:", vapidKeys);
