<div dir="rtl">

# فارسی‌ساز Atomic Chat (`atomic-rtl`)

[English (README.md)](README.md)

ابزار **Atomic RTL** پشتیبانی هوشمند از راست‌به‌چپ (**RTL/LTR**)، تایپوگرافی استاندارد فارسی با پیش‌فرض وزیرمتن (`Vazirmatn`)، ترجمه اختیاری رابط کاربری، نگهبان خودکار آپدیت و محیط گرافیکی مدیریت (**GUI**) را به‌صورت یک اکستنشن بومی (`@atomic-rtl/persian-rtl-extension`) و بدون دستکاری فایل اجرایی `Atomic-Chat.exe` روی ویندوز برای **Atomic Chat** فراهم می‌کند.

## تصاویر محیط گرافیکی

![پیش‌نمایش زنده در محیط گرافیکی Atomic RTL](docs/screenshots/gui-preview.png)

![گزارش رنگی اجرا در محیط گرافیکی Atomic RTL](docs/screenshots/gui-logs.png)

## قابلیت‌ها

- **تشخیص هوشمند جهت RTL/LTR برای هر بلوک:** پیام‌های کاربر، پاراگراف‌ها، تیترها، لیست‌ها و نقل‌قول‌های Markdown (`Streamdown`) و بخش تفکر مدل (`Reasoning`) حتی زمانی که با آدرس وب، مسیر فایل، ایموجی یا بولت شروع شوند، به‌درستی راست‌چین می‌شوند.
- **رأی‌گیری بین سلول‌های جدول:** جهت جدول بر اساس مجموع محتوای سلول‌ها انتخاب می‌شود تا ستون‌های عددی یا انگلیسی ابتدای جدول باعث چپ‌چین شدن کل جدول فارسی نشوند.
- **ایزوله‌سازی کامل کد و ریاضی:** بلوک‌های کد (`pre`، `code`)، فرمول‌های ریاضی `KaTeX` و ایموجی‌های بومی `AtomicEmoji` کاملاً `LTR` و دست‌نخورده باقی می‌مانند.
- **تایپوگرافی استاندارد فارسی:** اعمال فونت `Vazirmatn` یا هر فونت فارسی نصب‌شده، صفر کردن `letter-spacing` روی متون فارسی/عربی، تنظیم زنده اندازه نوشتار و فاصله خطوط و پشتیبانی اختیاری از اعداد فارسی (`ss01`).
- **دکمه داخلی `RTL` در نوار ابزار برنامه + پنل شناور:** امکان تغییر زنده تنظیمات داخل برنامه، انتخاب از ۴ پروفایل آماده (`استاندارد`، `فارسی کامل`، `مطالعه`، `توسعه‌دهنده`) و همگام‌سازی فوری بدون نیاز به ری‌استارت.
- **محیط گرافیکی نصب و مدیریت (`install-gui.cmd`):** پیش‌نمایش زنده چت Atomic Chat (به‌همراه کادر تایپ تعاملی)، نصب تک‌کلیکی ۸ فونت آزاد فارسی (`Vazirmatn`، `Estedad`، `Shabnam`، `Sahel`، `Mikhak`، `Samim`، `Parastoo`، `Tanha`) روی ویندوز، وضعیت لحظه‌ای سیستم و گزارش رنگی اجرا.
- **نگهبان آپدیت (`AtomicRTL-AutoGuard`):** بازگردانی خودکار اکستنشن در صورتی که به‌روزرسانی Atomic Chat پوشه `extensions/` را بازنشانی کند.

## پیش‌نیازها

- ویندوز ۱۰ یا ویندوز ۱۱
- Node.js نسخه ۲۲ یا جدیدتر در `PATH`
- برنامه دسکتاپ **Atomic Chat**

## راهنمای نصب

### روش اول: نصب با محیط گرافیکی (پیشنهادی)

۱. مخزن را کلون یا به‌صورت ZIP دانلود کنید و وارد پوشه آن شوید:

```powershell
git clone https://github.com/Prot0nX/atomic-rtl.git
cd atomic-rtl
```

۲. روی فایل `install-gui.cmd` دابل‌کلیک کنید یا در ترمینال اجرا کنید:

```powershell
npm run gui
```

۳. پروفایل و فونت فارسی دلخواه را انتخاب کنید (در صورت نصب نبودن فونت انتخابی روی ویندوز، دکمه «نصب فونت برای ویندوز» همان‌جا ظاهر می‌شود).
۴. دکمه «نصب و فعال‌سازی فارسی‌ساز» (یا پس از نصب اولیه «ذخیره و اعمال زنده») را بزنید و نتیجه مرحله‌به‌مرحله را در تب گزارش اجرا بررسی کنید.
۵. روی «اجرای Atomic Chat» (یا اگر برنامه باز است «راه‌اندازی مجدد Atomic Chat») کلیک کنید.

### روش دوم: نصب از خط فرمان

برای نصب با تنظیمات پیش‌فرض روی `install.cmd` دابل‌کلیک کنید یا اسکریپت `Patch-AtomicRTL.ps1` را با پارامتر دلخواه اجرا کنید:

```powershell
# نصب پیش‌فرض (پروفایل استاندارد، فونت Vazirmatn و نگهبان آپدیت)
.\install.cmd

# نصب با پروفایل فارسی کامل، ترجمه منوها و اعداد فارسی
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-AtomicRTL.ps1 -Preset full-fa -Font Vazirmatn -LocalizeUi -PersianDigits

# همگام‌سازی تنظیمات بدون نصب مجدد فایل‌های اکستنشن
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-AtomicRTL.ps1 -SyncOnly

# شبیه‌سازی اجرا بدون تغییر فایل‌های Atomic Chat
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-AtomicRTL.ps1 -DryRun

# بررسی وضعیت Atomic Chat، اکستنشن، نگهبان آپدیت و فونت‌ها
npm run status
```

سوئیچ‌های کاربردی `Patch-AtomicRTL.ps1`: `-NoGuard`، `-SyncOnly`، `-DryRun`، `-Status`، `-Restore` و `-DataDir <path>`.

## کلیدهای میانبر داخل Atomic Chat

این کلیدهای میانبر زمانی که پنجره Atomic Chat فعال است کار می‌کنند:

| کلید میانبر | عملکرد |
| :--- | :--- |
| `Ctrl+Alt+Shift+S` | باز و بسته کردن پنل تنظیمات فارسی‌ساز |
| `Ctrl+Alt+Shift+R` | روشن و خاموش کردن سریع حالت RTL |
| `Ctrl+Alt+Shift+D` | کپی گزارش عیب‌یابی در کلیپ‌بورد |

## نحوه کار

نصّاب فایل‌های پشتیبان فارسی‌ساز را بدون دستکاری `Atomic-Chat.exe` در مسیر `%LOCALAPPDATA%\atomic-rtl` ذخیره می‌کند. سپس اکستنشن بومی `@atomic-rtl/persian-rtl-extension` را در مسیر `%APPDATA%\Atomic Chat\data\extensions\@atomic-rtl\persian-rtl-extension` (`package.json`، `dist/index.js` و `config.json`) قرار می‌دهد، نسخه پشتیبان `extensions.json.artl-orig` را می‌سازد و اکستنشن را با حفظ سایر اکستنشن‌های Atomic Chat در `extensions.json` ثبت می‌کند.

تغییرات `config.json` بدون نیاز به بستن برنامه به‌صورت زنده در Atomic Chat اعمال می‌شوند. همچنین تسک کاربری `AtomicRTL-AutoGuard` در Task Scheduler (و در صورت محدودیت دسترسی، کلید `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`) با اجرای بی‌صدای `guard-atomic-rtl.vbs` هنگام ورود به ویندوز، در صورت پاک شدن اکستنشن پس از آپدیت Atomic Chat آن را به‌طور خودکار بازگردانی می‌کند.

## حذف و بازگردانی به حالت اولیه

برای حذف کامل فارسی‌ساز یکی از سه روش زیر را انجام دهید:

- باز کردن `install-gui.cmd` و کلیک روی دکمه «حذف و بازگردانی»
- دابل‌کلیک روی فایل `uninstall.cmd`
- اجرای `npm run uninstall-rtl` (یا `.\Patch-AtomicRTL.ps1 -Restore`)

فرآیند حذف، ورودی `@atomic-rtl/persian-rtl-extension` را از `extensions.json` برمی‌دارد، پوشه `@atomic-rtl` را پاک می‌کند، `AtomicRTL-AutoGuard` را از Task Scheduler و `HKCU\...\Run` حذف می‌نماید و پوشه `%LOCALAPPDATA%\atomic-rtl` را پاک می‌کند.

## توسعه و تست

این پروژه بدون وابستگی خارجی npm و تنها با ماژول‌های داخلی Node.js اجرا می‌شود:

```powershell
# ساخت payload/atomic-rtl-extension.mjs و payload/atomic-rtl.js از پوشه src/payload
npm run build

# اجرای تست‌های واحد
npm test

# اجرای محیط گرافیکی مدیریت
npm run gui
```

## مجوز انتشار

تحت مجوز MIT منتشر شده است. فایل [LICENSE](LICENSE) را ببینید.

</div>
