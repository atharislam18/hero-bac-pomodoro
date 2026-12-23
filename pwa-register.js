(() => {
  'use strict';
  const status = document.getElementById('hero-pwa-status');
  const statusText = document.getElementById('hero-pwa-status-text');
  const note = document.getElementById('hero-offline-note');
  let deferredPrompt = null;
  let registration = null;
  let installButton = null;

  const isInstalled = () => {
    try {
      return window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.navigator.standalone === true;
    } catch (_) { return window.navigator.standalone === true; }
  };

  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function setNetworkStatus() {
    const online = navigator.onLine;
    if (status) status.dataset.online = String(online);
    if (statusText && !registration) statusText.textContent = online ? 'متصل بالإنترنت' : 'وضع دون اتصال';
  }

  function showNote(message) {
    if (!note) return;
    note.textContent = message;
    note.classList.add('show');
    window.clearTimeout(showNote.timer);
    showNote.timer = window.setTimeout(() => note.classList.remove('show'), 7000);
  }

  function updateInstallButton() {
    if (!installButton) return;
    installButton.hidden = isInstalled();
    if (isInstalled()) installButton.textContent = '✓ التطبيق مثبت';
    else installButton.textContent = '⬇ تثبيت التطبيق';
  }

  function createInstallButton() {
    if (document.getElementById('hero-pwa-install')) {
      installButton = document.getElementById('hero-pwa-install');
      updateInstallButton();
      return;
    }
    installButton = document.createElement('button');
    installButton.id = 'hero-pwa-install';
    installButton.type = 'button';
    installButton.textContent = '⬇ تثبيت التطبيق';
    installButton.setAttribute('aria-label', 'تثبيت تطبيق Pomodoro Hero BAC على هذا الجهاز');
    installButton.hidden = isInstalled();

    installButton.addEventListener('click', async () => {
      if (isInstalled()) {
        updateInstallButton();
        showNote('التطبيق مثبت بالفعل. افتحه من شاشة التطبيقات أو قائمة البرامج.');
        return;
      }

      // Call prompt directly in the user's click gesture; browsers require this.
      if (deferredPrompt) {
        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        installButton.disabled = true;
        installButton.setAttribute('aria-busy', 'true');
        try {
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice && choice.outcome === 'accepted') {
            showNote('تم قبول التثبيت. سيظهر التطبيق على جهازك بعد إكمال نافذة النظام.');
            installButton.hidden = true;
          } else {
            showNote('لم يتم إكمال التثبيت. يمكنك الضغط على «تثبيت التطبيق» والمحاولة مرة أخرى.');
            installButton.hidden = false;
          }
        } catch (error) {
          console.warn('Pomodoro Hero BAC install prompt:', error);
          showNote('لم يستطع المتصفح فتح نافذة التثبيت الآن. افتح قائمة المتصفح واختر «تثبيت التطبيق».');
          installButton.hidden = false;
        } finally {
          installButton.disabled = false;
          installButton.removeAttribute('aria-busy');
        }
        return;
      }

      if (isIOS()) {
        showNote('لتثبيته على iPhone أو iPad: افتح الموقع في Safari، اضغط مشاركة، ثم «إضافة إلى الشاشة الرئيسية»، وبعدها «إضافة».');
      } else if (/android/i.test(navigator.userAgent)) {
        showNote('على Android: افتح قائمة ⋮ في المتصفح ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». قد يظهر خيار التثبيت بعد استخدام الموقع قليلاً.');
      } else {
        showNote('على الكمبيوتر: افتح قائمة المتصفح قرب شريط العنوان واختر «تثبيت Pomodoro Hero BAC» أو «تثبيت الصفحة كتطبيق».');
      }
    });

    document.body.appendChild(installButton);
    updateInstallButton();
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (installButton && !isInstalled()) {
      installButton.hidden = false;
      installButton.textContent = '⬇ تثبيت التطبيق';
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    updateInstallButton();
    showNote('تم تثبيت Pomodoro Hero BAC بنجاح. ستجده الآن ضمن تطبيقات جهازك.');
  });

  try {
    const displayMode = window.matchMedia('(display-mode: standalone)');
    if (displayMode.addEventListener) displayMode.addEventListener('change', updateInstallButton);
    else if (displayMode.addListener) displayMode.addListener(updateInstallButton);
  } catch (_) {}

  window.addEventListener('online', setNetworkStatus);
  window.addEventListener('offline', setNetworkStatus);
  window.addEventListener('focus', () => {
    if (registration && navigator.onLine) registration.update().catch(() => {});
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && registration && navigator.onLine) registration.update().catch(() => {});
  });

  async function registerWorker() {
    setNetworkStatus();
    createInstallButton();

    if (!('serviceWorker' in navigator) || !window.isSecureContext) {
      if (statusText) statusText.textContent = 'التثبيت يتطلب HTTPS';
      showNote('افتح رابط التطبيق المنشور عبر HTTPS. GitHub Pages يوفر اتصالاً آمناً تلقائياً.');
      return;
    }

    try {
      registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      await navigator.serviceWorker.ready;
      if (statusText) statusText.textContent = navigator.onLine ? 'جاهز للعمل دون إنترنت' : 'يعمل دون اتصال';
      updateInstallButton();
      if (navigator.serviceWorker.controller) {
        showNote('التطبيق جاهز. بعد فتحه مرة واحدة مع الإنترنت، يمكن استخدام واجهته الأساسية دون اتصال.');
      }
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (statusText) statusText.textContent = navigator.onLine ? 'تم تحديث التطبيق' : 'يعمل دون اتصال';
      });
    } catch (error) {
      console.warn('Pomodoro Hero BAC service worker registration failed:', error);
      if (statusText) statusText.textContent = 'تعذر تفعيل وضع دون اتصال';
      showNote('تعذر تجهيز وضع عدم الاتصال. تحقق من اتصال الإنترنت ثم أعد فتح التطبيق.');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', registerWorker, { once: true });
  else registerWorker();
})();
