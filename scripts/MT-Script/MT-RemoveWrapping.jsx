#target "InDesign"

(function () {
    // MT-Script uses the publication language when specified, then the kit language.
    var kit = new File($.fileName).parent;
    var ru = readLanguage(new File(kit.fullName + "/mtscript.ini"), false);
    if (app.documents.length) {
        var doc = app.activeDocument, folder = null;
        try { if (doc.saved) folder = doc.filePath; } catch (unsavedDocument) {}
        if (folder && folder.fullName) {
            var local = new File(folder.fullName + "/mtscript.ini");
            if (!local.exists) {
                // The command can also be run outside the kit.
                var helper = new File(kit.fullName + "/MT-SettingsMigration.jsxinc");
                if (helper.exists) {
                    try {
                        var migrateLocal = $.evalFile(helper);
                        local = migrateLocal(folder, kit, ru, doc);
                    } catch (migrationError) {
                        alert(String(migrationError.message || migrationError), "MT-Script", true);
                        return;
                    }
                }
            }
            ru = readLanguage(local, ru);
        }
    }

    function tr(english, russian) {
        return ru ? russian : english;
    }

    // Read only the language. No INI creation or normalization in this command.
    function readLanguage(file, fallback) {
        var opened = false, raw, text, bom, little, offset, i, lines, match, section = "", value = "";
        try {
            if (!file.exists) return fallback;
            file.encoding = "BINARY";
            if (!file.open("r")) return fallback;
            opened = true;
            file.encoding = "BINARY";
            if (!file.seek(0, 0)) return fallback;
            raw = file.read();
            if (file.error || typeof raw !== "string" || raw.length !== Number(file.length)) return fallback;
            bom = raw.substr(0, 2);
            if (bom === "\xFF\xFE" || bom === "\xFE\xFF" || raw.charCodeAt(0) === 0 || raw.charCodeAt(1) === 0) {
                little = bom === "\xFF\xFE" || (bom !== "\xFE\xFF" && raw.charCodeAt(1) === 0);
                offset = bom === "\xFF\xFE" || bom === "\xFE\xFF" ? 2 : 0;
                if ((raw.length - offset) % 2) return fallback;
                var chars = [];
                for (i = offset; i < raw.length; i += 2) {
                    chars.push(String.fromCharCode(raw.charCodeAt(i + (little ? 0 : 1)) +
                        (raw.charCodeAt(i + (little ? 1 : 0)) << 8)));
                }
                text = chars.join("");
            } else {
                // The section, key and language names are ASCII in UTF-8 and ANSI.
                text = raw.substr(0, 3) === "\xEF\xBB\xBF" ? raw.substring(3) : raw;
            }
            lines = text.split(/\r\n|\r|\n/);
            for (i = 0; i < lines.length; i++) {
                match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
                if (match) {
                    section = match[1].replace(/^\s+|\s+$/g, "").toLowerCase();
                } else if (section === "general") {
                    match = /^\s*Language\s*=\s*(.*?)\s*$/i.exec(lines[i]);
                    if (match) value = match[1];
                }
            }
            if (!section && lines.length > 14 && /^\s*(PC|Mac)\s*$/i.test(lines[13])) value = lines[14];
            value = value.replace(/^\s+|\s+$/g, "").replace(/^(["'])(.*)\1$/, "$2");
            if (/^\s*(Russian|ru)\s*$/i.test(value)) return true;
            if (/^\s*(English|en)\s*$/i.test(value)) return false;
        } catch (readError) {
            return fallback;
        } finally {
            if (opened) { try { file.close(); } catch (closeError) {} }
        }
        return fallback;
    }

    if (app.documents.length === 0) {
        alert(tr("No document is open.", "Нет открытого документа."));
        return;
    }

    if (app.selection.length !== 1 || !isTextSelection(app.selection[0])) {
        alert(tr("Select a range of text containing equations.", "Либо ничего не выделено, либо выделен не текст."));
        return;
    }

    app.doScript(
        function () {
            main(app.selection[0]);
        },
        ScriptLanguage.JAVASCRIPT,
        undefined,
        UndoModes.ENTIRE_SCRIPT,
        tr("Remove Equation Text Wrap", "Удалить обтекание формулы")
    );


    function main(textObj) {
        var frames = findEquationFrames(textObj);

        if (frames.length === 0) {
            alert(tr("The selected text contains no linked images with names such as Eqn1, Eqn12 or Eqn123.", "В выделенном тексте не найдено связанных изображений с именами вида Eqn1, Eqn12, Eqn123..."));
            return;
        }

        var changed = 0;
        for (var i = 0; i < frames.length; i++) {
            if (setNoTextWrap(frames[i])) changed++;
        }

        alert(
            tr("Done.", "Готово.") + "\r" +
            tr("Frames found: ", "Найдено фреймов: ") + frames.length + "\r" +
            tr("Text wrap removed: ", "Обтекание отключено: ") + changed + "\r" +
            tr("Text wrap skipped: ", "Обтекание пропущено: ") + (frames.length - changed)
        );
    }


    function isTextSelection(obj) {
        if (!obj) {
            return false;
        }

        var n = className(obj);

        // Курсор без выделения — не считается выделенным текстом.
        if (n === "InsertionPoint") {
            return false;
        }

        // Выделенный текстовый фрейм — это объект, а не выделенный текст.
        if (n === "TextFrame") {
            return false;
        }

        try {
            return obj.characters.length > 0 && obj.insertionPoints.length > 1;
        } catch (e) {
            return false;
        }
    }


    function findEquationFrames(selected) {
        var graphics = collectGraphicsFromText(selected);
        var result = [], seenFrames = {};

        for (var i = 0; i < graphics.length; i++) {
            var graphic = graphics[i];
            if (!isValidObject(graphic) || !getMatchingEqnLink(graphic)) continue;

            var frame;
            try { frame = graphic.parent; } catch (noFrame) { continue; }
            if (!isValidObject(frame) || className(frame) === "Group") continue;
            var frameKey = pageItemKey(frame);
            if (seenFrames[frameKey]) continue;
            seenFrames[frameKey] = true;
            result.push(frame);
        }
        return result;
    }


    function collectGraphicsFromText(textObj) {
        var result = [];
        var seen = {};

        // Основной и правильный способ: графика внутри выделенного текста.
        try {
            var graphics = textObj.allGraphics;

            for (var i = 0; i < graphics.length; i++) {
                addUnique(result, seen, graphics[i]);
            }
        } catch (e1) {
        }

        // Резервный способ на случай нестандартных объектов/версий.
        try {
            var pageItems = textObj.allPageItems;

            for (var p = 0; p < pageItems.length; p++) {
                try {
                    var itemGraphics = pageItems[p].allGraphics;

                    for (var g = 0; g < itemGraphics.length; g++) {
                        addUnique(result, seen, itemGraphics[g]);
                    }
                } catch (e2) {
                }

                try {
                    if (pageItems[p].itemLink && pageItems[p].itemLink.isValid) {
                        addUnique(result, seen, pageItems[p]);
                    }
                } catch (e3) {
                }
            }
        } catch (e4) {
        }

        return result;
    }


    function getMatchingEqnLink(graphic) {
        try {
            if (!graphic.itemLink || !graphic.itemLink.isValid) {
                return null;
            }

            var link = graphic.itemLink;

            // Требуются именно связанные изображения.
            // Embedded-объекты пропускаем.
            if (link.needed === false) {
                return null;
            }

            var baseName = getBaseNameWithoutExtension(link.name);

            // E — заглавная, qn — строчные, дальше одна или больше цифр.
            if (/^Eqn\d+$/.test(baseName)) {
                return link;
            }
        } catch (e) {
        }

        return null;
    }


    function getBaseNameWithoutExtension(name) {
        var s = String(name);

        // Если вдруг пришёл путь, оставляем только имя файла.
        s = s.replace(/^.*[\/\\:]/, "");

        // Убираем последнее расширение.
        s = s.replace(/\.[^\.]+$/, "");

        return s;
    }


    function hasTextWrap(frame) {
        try {
            var mode = frame.textWrapPreferences.textWrapMode;
            return mode !== undefined && mode !== null && mode != TextWrapModes.NONE;
        } catch (e) {
            return false;
        }
    }


    function setNoTextWrap(frame) {
        if (!isValidObject(frame) || !hasTextWrap(frame)) return false;

        try {
            frame.textWrapPreferences.textWrapMode = TextWrapModes.NONE;
        } catch (writeError) {}

        // Проверяем результат на самом фрейме, в том числе после ошибки записи.
        try {
            return frame.textWrapPreferences.textWrapMode == TextWrapModes.NONE;
        } catch (e) {
            return false;
        }
    }


    function addUnique(arr, seen, obj) {
        if (!isValidObject(obj)) {
            return;
        }

        var key = objectKey(obj);

        if (!seen[key]) {
            seen[key] = true;
            arr.push(obj);
        }
    }


    // Один и тот же объект может встречаться по разным путям в allGraphics и allPageItems.
    function pageItemKey(obj) {
        try {
            var id = obj.id;
            if (id !== undefined && id !== null) return "$" + className(obj) + "#" + id;
        } catch (noID) {
        }
        return "$" + objectKey(obj);
    }


    function objectKey(obj) {
        if (!obj) {
            return "null";
        }

        try {
            var spec = obj.toSpecifier();

            if (spec) {
                return spec;
            }
        } catch (e1) {
        }

        try {
            if (obj.id !== undefined) {
                return className(obj) + "#" + obj.id;
            }
        } catch (e2) {
        }

        return className(obj) + "#" + String(obj);
    }


    function isValidObject(obj) {
        if (!obj) {
            return false;
        }

        try {
            if (obj.isValid === false) {
                return false;
            }
        } catch (e) {
        }

        return true;
    }


    function className(obj) {
        if (!obj) {
            return "";
        }

        // Для объектов InDesign это обычно надёжнее, чем constructor.name.
        try {
            if (obj.reflect && obj.reflect.name) {
                return obj.reflect.name;
            }
        } catch (e1) {
        }

        try {
            if (obj.constructor && obj.constructor.name) {
                return obj.constructor.name;
            }
        } catch (e2) {
        }

        return "";
    }

})();
