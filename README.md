# HERO STUDY — Aurora Forest PWA

تطبيق دراسة وتركيز قابل للتثبيت على الكمبيوتر والهاتف، مع وضع دون اتصال للواجهة والرسومات والميزات المحلية.

## روابط النشر
- GitHub Pages: https://atharislam18.github.io/hero-bac-pomodoro/
- مستودع المصدر: https://github.com/atharislam18/hero-bac-pomodoro
- رابط Render المقترح بعد نشر Blueprint: https://hero-study-app.onrender.com/

ملاحظة: رابط Render لن يعمل حتى إنشاء الخدمة وربط مستودع GitHub داخل Render. قد يطلب Render اسماً بديلاً إذا كان hero-study-app مستخدماً.

## النشر على Render لإزالة اسم حساب GitHub من رابط الزوار
ملف render.yaml موجود في جذر المستودع لتجهيز Static Site:
- الاسم: hero-study-app
- الفرع: main
- Build command بسيط، دون تثبيت حزم.
- Publish directory: .
- يتم نشر التحديثات بعد دفع تغييرات إلى الفرع.

لإنشاء الخدمة: افتح https://dashboard.render.com/blueprints/new، اربط حساب GitHub، اختر هذا المستودع، راجع إعدادات Blueprint ثم اختر Deploy Blueprint. Render يوفر استضافة Static Sites مجانية مع نطاق onrender.com وHTTPS، وتخضع لحدود الاستخدام المجاني لمساحة العمل.

## GitHub Pages الحالي
https://atharislam18.github.io/hero-bac-pomodoro/

## الصور والعمل دون إنترنت
الرسومات الزخرفية ملفات SVG محلية داخل assets/، ويخزنها Service Worker مسبقاً مع واجهة التطبيق والأيقونات.

## التثبيت
- Windows / الكمبيوتر: افتح الموقع في Chrome أو Edge ثم اضغط تثبيت HERO STUDY.
- Android: افتح الموقع في Chrome واختر تثبيت التطبيق.
- iPhone / iPad: افتح الموقع في Safari ثم مشاركة ← إضافة إلى الشاشة الرئيسية.

يجب فتح الموقع أول مرة مع الإنترنت حتى يكتمل تخزين التطبيق ورسوماته.

## ما يعمل دون إنترنت؟
واجهة التطبيق، الرسومات المحلية، المؤقت والمهام والملاحظات والإعدادات والبيانات المحفوظة محلياً على الجهاز. قد تحتاج بعض الخطوط والأيقونات الخارجية إلى زيارة أولى متصلة بالإنترنت ليتم تخزينها.

ما يتطلب الإنترنت: البث المباشر، YouTube، التلاوات الصوتية المستضافة خارجياً، والخدمات وواجهات API. لا يتم تنزيل الملفات الصوتية الكبيرة تلقائياً.

## الخصوصية
لا توجد قاعدة بيانات أو تسجيل دخول في هذا الإصدار. بيانات الطالب تبقى محلياً في الجهاز ولا تتزامن بين الأجهزة تلقائياً.

## الملفات
- index.html — واجهة HERO STUDY.
- manifest.webmanifest — بيانات تثبيت التطبيق.
- sw.js — التخزين المسبق والعمل دون اتصال.
- pwa-register.js — تسجيل Service Worker وزر التثبيت.
- offline.html — صفحة احتياطية.
- assets/ — رسومات SVG محلية.
- icons/ — أيقونات التطبيق.
- render.yaml — إعداد نشر Render Static Site.