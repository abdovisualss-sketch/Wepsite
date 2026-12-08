// SocialMediaPresets.jsx

(function createSocialUI() {
    var isPS = app.name.indexOf("Photoshop") !== -1;
    var isAI = app.name.indexOf("Illustrator") !== -1;

    if (!isPS && !isAI) {
        alert("يرجى تشغيل السكريبت داخل Photoshop أو Illustrator");
        return;
    }

    // 1. إنشاء نافذة الواجهة
    var win = new Window("dialog", "مقاسات السوشيال ميديا السريعة");
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 12;
    win.margins = 16;

    // العنوان
    var title = win.add("statictext", undefined, "اختر المقاس المطلوب:");
    title.graphics.font = ScriptUI.newFont("Segoe UI", "BOLD", 13);

    // 2. قائمة المقاسات الشائعة
    var presets = [
        { name: "Instagram Square (1080 x 1080)", w: 1080, h: 1080 },
        { name: "Instagram Portrait (1080 x 1350)", w: 1080, h: 1350 },
        { name: "Story / Reels / TikTok (1080 x 1920)", w: 1080, h: 1920 },
        { name: "Facebook / Web Banner (1200 x 630)", w: 1200, h: 630 },
        { name: "Twitter / X Post (1600 x 900)", w: 1600, h: 900 }
    ];

    var dropDown = win.add("dropdownlist");
    for (var i = 0; i < presets.length; i++) {
        dropDown.add("item", presets[i].name);
    }
    dropDown.selection = 0; // اختيار الأول افتراضياً

    // 3. أزرار التحكم
    var btnGroup = win.add("group");
    win.orientation = "row";
    btnGroup.alignment = "right";
    btnGroup.spacing = 8;

    var btnCancel = btnGroup.add("button", undefined, "إلغاء", { name: "cancel" });
    var btnCreate = btnGroup.add("button", undefined, "إنشاء المستند", { name: "ok" });

    // 4. عند الضغط على زر الإنشاء
    btnCreate.onClick = function () {
        var selectedIndex = dropDown.selection.index;
        var item = presets[selectedIndex];
        
        win.close();

        if (isPS) {
            // تنفيذ في فوتوشوب
            var oldUnits = app.preferences.rulerUnits;
            app.preferences.rulerUnits = Units.PIXELS;
            app.documents.add(item.w, item.h, 72, item.name.split(" ")[0], NewDocumentMode.RGB, DocumentFill.WHITE);
            app.preferences.rulerUnits = oldUnits;
        } else if (isAI) {
            // تنفيذ في إليستراتور
            app.documents.add(DocumentColorSpace.RGB, item.w, item.h);
        }
    };

    btnCancel.onClick = function () {
        win.close();
    };

    win.center();
    win.show();
})();