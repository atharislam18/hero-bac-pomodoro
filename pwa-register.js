(() => {
  'use strict';
  const status = document.getElementById('hero-pwa-status');
  const statusText = document.getElementById('hero-pwa-status-text');
  const note = document.getElementById('hero-offline-note');
  let deferredPrompt = null;
  let registration = null;

  const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

  function setNetworkStatus() {
    const online = navigator.onLine;
    if (status) status.dataset.online = String(online);
    if (statusText) statusText.textContent = online ? 'متصل بالإنترنت' : 'وضع دون اتصال';
  }

  function showNote(message) {
    if (!note) return;
    note.textContent = message;
    note.classList.add('show');
    window.clearTimeout(showNote.timer);
    showNote.timer = window.setTimeout(() => note.classList.remove('show'), 6500);
  }

  function createInstallButton() {
    if (document.getElementById('hero-pwa-install')) return;
    const button = document.createElement('button');
    button.id = 'hero-pwa-install';
    button.type = 'button';
    button.textContent = '⬇ تثبيت Pomodoro Hero BAC';
    button.setAttribute('aria-label', 'تثبيت تطبيق Pomodoro Hero BAC على هذا الجهاز');
    button.hidden = isInstalled();
    button.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch (_) {}
        deferredPrompt = null;
        button.hidden = true;
        return;
      }
      if (isInstalled()) {
        button.hidden = true;
        showNote('التطبيق مثبت بالفعل على هذا الجهاز.');
      } else if (isIOS()) {
        showNote('على iPhone أو iPad: افتح زر المشاركة في Safari ثم اختر «إضافة إلى الشاشة الرئيسية».');
      } else {
        showNote('من قائمة المتصفح اختر «تثبيت Pomodoro Hero BAC» أو «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». افتح الموقع عبر HTTPS أولاً.');
      }
    });
    document.body.appendChild(button);
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    const button = document.getElementById('hero-pwa-install');
    if (button && !isInstalled()) button.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    const button = document.getElementById('hero-pwa-install');
    if (button) button.hidden = true;
    showNote('تم تثبيت Pomodoro Hero BAC بنجاح. يمكنك فتحه من شاشة التطبيقات.');
  });

  window.addEventListener('online', setNetworkStatus);
  window.addEventListener('offline', setNetworkStatus);
  window.addEventListener('focus', () => { if (registration && navigator.onLine) registration.update().catch(() => {}); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && registration && navigator.onLine) registration.update().catch(() => {});
  });

  async function registerWorker() {
    setNetworkStatus();
    createInstallButton();
    if (!('serviceWorker' in navigator) || !window.isSecureContext) {
      if (statusText) statusText.textContent = 'التثبيت يتطلب HTTPS';
      showNote('استضافة GitHub Pages توفر HTTPS تلقائياً. افتح رابط الموقع المنشور بدلاً من فتح الملف مباشرة.');
      return;
    }
    try {
      registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      await navigator.serviceWorker.ready;
      if (statusText) statusText.textContent = navigator.onLine ? 'جاهز للعمل دون إنترنت' : 'يعمل دون اتصال';
      if (navigator.serviceWorker.controller) {
        showNote('تم تجهيز نسخة التطبيق الأساسية لهذا الجهاز. افتح Pomodoro Hero BAC لاحقاً حتى عند انقطاع الإنترنت.');
      }
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (statusText) statusText.textContent = navigator.onLine ? 'تحديث التطبيق جاهز' : 'يعمل دون اتصال';
      });
    } catch (error) {
      console.warn('Pomodoro Hero BAC service worker registration failed:', error);
      if (statusText) statusText.textContent = 'تعذر تفعيل وضع دون اتصال';
      showNote('تعذر تجهيز وضع عدم الاتصال. تأكد من نشر sw.js في جذر الموقع عبر HTTPS.');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', registerWorker, { once: true });
  else registerWorker();
})();
