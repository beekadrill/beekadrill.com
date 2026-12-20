// Beekashift notifications © 2026 Beekadrill. All rights reserved.
// Shows notifications sent through Firebase Cloud Messaging while the app is closed.
var cfg = {};
try { cfg = JSON.parse(new URL(self.location).searchParams.get('cfg') || '{}'); } catch (e) {}
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
if (cfg.apiKey) { firebase.initializeApp(cfg); firebase.messaging(); }
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
