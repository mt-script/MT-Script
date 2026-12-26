/*
Единая модель INI, 3 октября 2026. Глобальный файл сохраняет только MT-Dialog.
MT-Start.jsx — документированный полный комплект, 20 сентября 2026.
Актуальная автономная версия комплекта на основе 111.zip. Комментарии описывают входные данные,
результат, изменения состояния и обработку ошибок каждой функции. Исполняемые функции из MT-Common
не загружаются.
*/
#targetengine "session"

(
/**
 * локальное замыкание().
 * Читает путь из mt-start.ini в Scripts текущего профиля, инициализирует язык и создаёт
 * новый набор команд в постоянном движке session. Сообщает число команд и найденную рабочую
 * папку; обработчики живут в замыкании и повторно проверяют путь при каждом вызове.
 */
function(){
function MTCreateUI(folder) {
    var pairs = [], api = {ru: false, language: 'English'};
    function safe(value) { try { return value === null || value === undefined ? '' : String(value); } catch (ignored) { return ''; } }
    function property(value, key) { try { return value && value[key]; } catch (ignored) { return undefined; } }
    function choose(value) {
        api.ru = /^(Russian|ru)$/i.test(safe(value).replace(/^\s+|\s+$/g, ''));
        api.language = api.ru ? 'Russian' : 'English';
    }
    function loadFolder(parent) {
        choose('English');
        if (!parent) return api.language;
        var file, opened = false, raw = '', problem = '', i, section = '', m, value, lines, text = '', start = 0, little;
        try {
            parent = new Folder(parent.fullName || String(parent));
            file = new File(parent.fullName + '/mtscript.ini');
            if (!file.exists) return api.language;
            file.encoding = 'BINARY';
            if (!file.open('r')) return api.language;
            opened = true;
            // File.open can detect an encoding and skip its BOM; read all original bytes.
            file.encoding = 'BINARY';
            if (!file.seek(0, 0)) return api.language;
            raw = file.read();
            problem = file.error;
            if (problem || typeof raw !== 'string' || raw.length !== Number(file.length)) return api.language;
            if (raw.substr(0, 2) === '\xFF\xFE' || raw.substr(0, 2) === '\xFE\xFF' ||
                (raw.length > 1 && (raw.charCodeAt(0) === 0 || raw.charCodeAt(1) === 0))) {
                little = raw.substr(0, 2) === '\xFF\xFE' || (raw.substr(0, 2) !== '\xFE\xFF' && raw.charCodeAt(1) === 0);
                start = raw.substr(0, 2) === '\xFF\xFE' || raw.substr(0, 2) === '\xFE\xFF' ? 2 : 0;
                if ((raw.length - start) % 2) return api.language;
                for (i = start; i < raw.length; i += 2)
                    text += String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) << 8) :
                        (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1));
            } else {
                // Section/key/language names are ASCII in UTF-8 and legacy ANSI files.
                text = raw.substr(0, 3) === '\xEF\xBB\xBF' ? raw.substring(3) : raw;
            }
            lines = text.split(/\r\n|\r|\n/);
            for (i = 0; i < lines.length; i++) {
                m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
                if (m) { section = m[1].replace(/^\s+|\s+$/g, '').toLowerCase(); continue; }
                if (section !== 'general') continue;
                m = /^\s*Language\s*=\s*(.*?)\s*$/i.exec(lines[i]);
                if (m) {
                    value = m[1];
                    if (value.length > 1 && ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
                        (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'"))) value = value.substring(1, value.length - 1);
                    choose(value);
                }
            }
            // Retain compatibility with the existing 18-line settings format.
            if (!section && lines.length > 14 && /^(PC|Mac)$/i.test(lines[13].replace(/^\s+|\s+$/g, '')))
                choose(lines[14]);
        } catch (ignoredRead) {
            choose('English');
        } finally {
            if (opened) { try { if (!file.close()) choose('English'); } catch (ignoredClose) { choose('English'); } }
        }
        return api.language;
    }
    function text(en, russian) { return api.ru ? russian : en; }
    function record(original, en, russian) {
        original = safe(original);
        if (russian === undefined) russian = en;
        if (!original) return original;
        var i;
        for (i = 0; i < pairs.length; i++) if (pairs[i][0] === original) { pairs[i][1] = safe(en); pairs[i][2] = safe(russian); return original; }
        pairs.push([original, safe(en), safe(russian)]);
        return original; // The original message returned to reports/logs is unchanged.
    }
    function attach(error, en, russian) {
        var original = safe(property(error, 'message')) || safe(error);
        record(original, en, russian);
        try { error.mtUiMessage = text(en, russian === undefined ? en : russian); } catch (ignoredAttach) {}
        return error; // Never change Error.message, codes or original metadata.
    }
    function prefix(error, en, russian) {
        var original = safe(property(error, 'message')) || safe(error), tail;
        if (original.indexOf(en) === 0) tail = original.substring(en.length);
        else if (original.indexOf(russian) === 0) tail = original.substring(russian.length);
        else return error;
        return attach(error, en + tail, russian + tail);
    }
    function display(value) {
        var result = safe(value), i, at, end, positions = [], pair, paths = [], combined = [], match, pathPattern, j, inPath;
        var bilingual = /[\u0400-\u04ff].*[ \t]\/[ \t]+[A-Za-z]|[A-Za-z].*[ \t]\/[ \t]+[\u0400-\u04ff]/;
        // Keep the existing combined Russian/English constructions unchanged.
        pathPattern = /[^\r\n]+/g;
        while ((match = pathPattern.exec(result)) !== null) if (bilingual.test(match[0])) combined.push([match.index, match.index + match[0].length]);
        // A user path/name can contain the same words as a registered message.
        pathPattern = /(?:[A-Za-z]:[\\\/]|\\\\|\b[A-Za-z][A-Za-z0-9+.-]*:\/\/)[^\r\n]*/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index, match.index + match[0].length]);
        pathPattern = /(?:^|[\s"'=])(\/[^\s\/][^\r\n]*)/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index + match[0].length - match[1].length, match.index + match[0].length]);
        pathPattern = /(?:^|\r\n|\r|\n)(?:fileName|File|Файл|Path|Путь|Folder|Папка):[ \t]*([^\r\n]*)/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index + match[0].length - match[1].length, match.index + match[0].length]);
        pathPattern = /\b(?:name|fileName|file|path|folder)=([^;|\r\n]*?)(?=:[ \t]|[ \t]*;[ \t]|[ \t]*\|[ \t]|$)/g;
        while ((match = pathPattern.exec(result)) !== null) paths.push([match.index + match[0].length - match[1].length, match.index + match[0].length]);
        // Translate recorded complete messages once, without rescanning translated text.
        for (i = 0; i < pairs.length; i++) {
            pair = pairs[i]; at = 0;
            while ((at = result.indexOf(pair[0], at)) >= 0) {
                inPath = false;
                for (j = 0; j < paths.length; j++) if (at >= paths[j][0] && at < paths[j][1]) { inPath = true; break; }
                for (j = 0; !inPath && j < combined.length; j++) if (at < combined[j][1] && at + pair[0].length > combined[j][0]) inPath = true;
                if (!inPath) positions.push({at: at, end: at + pair[0].length, value: text(pair[1], pair[2])});
                at += pair[0].length;
            }
        }
        positions.sort(function(a, b) { return a.at - b.at || b.end - a.end; });
        var out = [], cursor = 0;
        for (i = 0; i < positions.length; i++) {
            pair = positions[i];
            if (pair.at < cursor) continue;
            out.push(result.substring(cursor, pair.at), pair.value); cursor = pair.end;
        }
        out.push(result.substring(cursor));
        result = out.join('');
        return result.replace(/(^|\r\n|\r|\n)(name|number|line|fileName):([^\r\n]*)/g, function(all, before, key, detail) {
            if (bilingual.test(all)) return all;
            return before + (api.ru ? ({name: 'Тип', number: 'Номер', line: 'Строка', fileName: 'Файл'})[key] : key) + ':' + detail;
        });
    }
    function errorText(error) {
        var result = safe(property(error, 'mtUiMessage')) || display(safe(property(error, 'message')) || safe(error));
        var keys = ['number', 'line', 'fileName'], labels = ['Номер', 'Строка', 'Файл'], i, value;
        for (i = 0; i < keys.length; i++) {
            value = property(error, keys[i]);
            if (value !== null && value !== undefined && safe(value) !== '')
                result += '\n' + (api.ru ? labels[i] : keys[i]) + ': ' + safe(value);
        }
        return result;
    }
    function localize(value) {
        var result = value && typeof value === 'object' ? (api.ru && value.ru !== undefined ? value.ru : value.en) : value;
        result = safe(result);
        var args = arguments;
        return result.replace(/%(\d+)/g, function(all, index) { index = Number(index); return index > 0 && index < args.length ? safe(args[index]) : all; });
    }
    api.text = text; api.record = record; api.attach = attach; api.prefix = prefix; api.display = display;
    api.errorText = errorText; api.localize = localize; api.loadFolder = loadFolder;
    api.setLanguage = choose;
    // Per-script UI only: never replace ExtendScript's global alert.
    var notificationScript = String($.fileName), notificationAdapter = null;
    var notificationEnabled, notificationDocument = null, notificationUnavailable = false;
    try { if (app.documents.length) notificationDocument = app.activeDocument; } catch (ignoredDocument) {}
    function configureNotifications(values, scriptFolder, doc) {
        notificationEnabled = values ? values.myContinueFlag : undefined;
        if (scriptFolder) notificationScript = new File(scriptFolder.fullName + '/' + new File(notificationScript).name).fsName;
        // Предыдущее присваивание служит якорем для установщиков, привязывающих Startup.
        // Канонический URI сохраняет буквальный процент при повторном создании File.
        if (scriptFolder) notificationScript = scriptFolder.fullName + '/' + new File(notificationScript).name;
        notificationDocument = doc || null;
        notificationAdapter = null; notificationUnavailable = false;
    }
    function notify(message, type) {
        if (notificationEnabled === false || notificationUnavailable) return false;
        try {
            if (!notificationAdapter) {
                var helper = new File(new File(notificationScript).parent.fullName + '/MT-FileTools.jsxinc');
                if (!helper.exists) return false;
                var factory = $.evalFile(helper);
                if (!factory || typeof factory.createAdapter !== 'function') return false;
                // The adapter accepts a Document or the originating publication Folder.
                // Empty context must not fall back to a different active document.
                notificationAdapter = factory.createAdapter(notificationScript, notificationDocument || '');
            }
            return notificationAdapter.notify(safe(message), type || 'info', notificationEnabled);
        } catch (notificationError) {
            notificationUnavailable = true;
            // Optional UI delivery must never hide the original report or repeat file operations.
            try { $.writeln('MT-Script: notification unavailable: ' + safe(notificationError)); } catch (ignoredTrace) {}
            return false;
        }
    }
    function showAlert(message, caption, errorIcon, type) {
        var value = safe(message);
        if (type !== 'none') notify(value, type || (errorIcon ? 'error' : 'info'));
        return alert(value, 'MT-Script', !!errorIcon);
    }
    function notificationType(status) {
        if (status === 'Failed' || status === 'LaunchFailed') return 'error';
        if (status === 'Warning' || status === 'Partial') return 'warning';
        if (status === 'Succeeded') return 'success';
        return 'info';
    }
    api.configureNotifications = configureNotifications;
    api.notify = notify; api.alert = showAlert; api.notificationType = notificationType;
    loadFolder(folder);
    return api;
}

var MTUI = MTCreateUI(null);

// Scope variables used by the legacy parser and callbacks to this invocation.
var St_Mes1,St_Mes10,St_Mes11,St_Mes12,St_Mes13,St_Mes14,St_Mes15,St_Mes2,St_Mes3,St_Mes4,St_Mes5,St_Mes6,St_Mes7,St_Mes8,St_Mes9,actionIndex,enc,folder,hasSection,i,key,line,match,myScript,myWorkPath,pos,prefix,raw,script,section,skip,source,value;

//Блок инициализации основные параметров скрипта, считывание ini-файла

var MessageCC = '';
var MessageVer = '';

if (BridgeTalk.appName == "indesign") {

	$.localize = true;
	//Русский/английский диалоги
	St_Mes1 = {en: "Run MT-Dialog from the required script folder to set the path, then run MT-Start again.",
		ru: "Запустите MT-Dialog из нужной папки скриптов для задания пути, затем снова запустите MT-Start."}
	St_Mes2 = {en: "&Place equations at << >> tags", ru: "&Разместить формулы вместо текста с тэгами << >>"}
	St_Mes3 = {en: "Insert a &new equation", ru: "&Вставить новую формулу"}
	St_Mes4 = {en: "&Edit equation", ru: "&Исправить формулу"}
	St_Mes5 = {en: "Check for &duplicate equations", ru: "&Проверить дублированные формулы"}
	St_Mes6 = {en: "P&rocess text containing equations", ru: "&Обработать текст с формулами"}
	St_Mes7 = {en: "&Batch-convert equations", ru: "П&акетное преобразование формул"}
	St_Mes8 = {en: "Pre&ferences", ru: "&Установки"}
	St_Mes9 = {en: "Unable to run the script: ", ru: "Не удается запустить скрипт: "}
	St_Mes10 = {en: "Open a document to use this command.", ru: "Для работы MT-Script необходим\nхотя бы один открытый документ"}
	St_Mes11 = {en: "Find/&Change in equations", ru: "Поиск/&Замена в формулах"}
	St_Mes12 = {en: "Register MT-Script", ru: "Зарегистрировать MT-Script"}
    St_Mes13 = {en: "Export to Word", ru: "Экспорт в Word"}
    St_Mes14 = {en: "Apply MT-Script naming conventions", ru: "Приведение к стандарту MT-Script"}
    St_Mes15 = {en: "&Unembed equations", ru: "О&тменить встраивание формул"}

	var myWorkPath = "";

    var MTMenuActions = [];
    var MTRegistrationAction = null;
var MTSettings = (function(){
var OWNER="Start";
var schema = [
        ["Equations", "BaselineShift", "myBLS", "number", 0.7, 1],
        ["Equations", "SpaceAbove", "myAlfaFormula", "number", 0, 2],
        ["Equations", "SpaceBelow", "myBetaFormula", "number", 0, 3],
        ["Equations", "ApplyLeading", "myLeadingFlag", "bool", false, 4],
        ["Equations", "ScalePercent", "myScaleFormula", "scale", 100, 5],
        ["Equations", "ApplyScale", "myScaleFlag", "bool", false, 6],
        ["General", "ShowProgress", "myCP", "bool", true, 7],
        ["Equations", "CheckDuplicates", "myDoubleFlag", "bool", true, 8],
        ["General", "ShowGateStatus", "myContinueFlag", "bool", true, 9],
        ["Equations", "UseSingleLineSpaceBelow", "myDopShiftingFlag", "bool", false, 10],
        ["Equations", "SingleLineSpaceBelow", "myDopShifting", "number", 0, 11],
        ["Equations", "CheckParagraphTransitions", "myTransactionFlag", "bool", false, 12],
        ["General", "Platform", "myCompType", "platform", "PC", 13],
        ["General", "Language", "myLanguage", "language", "English", 14],
        ["Conversion", "PreferencesFile", "mySetPrefFile", "string", "", 15],
        ["Equations", "Format", "myEPS_WMF", "format", ".eps", 16],
        ["Conversion", "LastPreferencesFile", "myOldSetPrefFile", "string", "", 17],
        ["Equations", "DisableTextWrap", "myDisableTextWrap", "bool", false, -1]
    ];
var serial=0;
function text(en,ru){return String($.locale).toLowerCase().indexOf("ru")===0?ru:en;}

    // trim: внутренний помощник единого формата настроек.
function trim(value) { return String(value).replace(/^\s+|\s+$/g, ""); }

    // fail: внутренний помощник единого формата настроек.
function fail(en, ru, detail) { throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")), en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : "")); }

    // copy: внутренний помощник единого формата настроек.
function copy(source) {
        var result = {}, i;
        for (i = 0; i < schema.length; i++) result[schema[i][2]] = source[schema[i][2]];
        return result;
    }

    // defaults: внутренний помощник единого формата настроек.
function defaults() {
        var result = {}, i;
        for (i = 0; i < schema.length; i++) result[schema[i][2]] = schema[i][4];
        result.myCompType = File.fs === "Macintosh" ? "Mac" : "PC";
        result.myLanguage = String($.locale).toLowerCase().indexOf("ru") === 0 ? "Russian" : "English";
        return result;
    }

    // number: внутренний помощник единого формата настроек.
function number(value) {
        var s = trim(value).replace(",", ".");
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
        var n = Number(s);
        return isFinite(n) ? n : null;
    }

    // convert: внутренний помощник единого формата настроек.
function convert(entry, value) {
        var s = trim(value), lower = s.toLowerCase(), n;
        switch (entry[3]) {
        case "string": return String(value);
        case "number": case "scale":
            n = number(value);
            if (n !== null && (entry[3] !== "scale" || n > 0)) return n;
            break;
        case "bool":
            if (lower === "1" || lower === "true") return true;
            if (lower === "0" || lower === "false") return false;
            break;
        case "platform":
            if (lower === "pc") return "PC";
            if (lower === "mac") return "Mac";
            break;
        case "language":
            if (lower === "russian" || lower === "ru") return "Russian";
            if (lower === "english" || lower === "en") return "English";
            break;
        case "format":
            if (lower === ".eps" || lower === ".wmf" || lower === ".gif") return lower;
            break;
        }
        fail("Invalid setting", "Некорректное значение настройки", entry[0] + "/" + entry[1] + " = " + value);
    }

    // readBytes: внутренний помощник единого формата настроек.
function readBytes(file) {
        var f = new File(file.fullName), result, error;
        f.encoding = "BINARY";
        if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
        try {
            f.encoding = "BINARY";
            if (!f.seek(0, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
            result = f.read();
            error = f.error;
            if (error || typeof result !== "string" || result.length !== f.length)
                fail("Unable to read the complete file", "Не удалось прочитать файл полностью", f.fsName + (error ? "\n" + error : ""));
        } finally { f.close(); }
        return result;
    }

    // utf16LEBytes: внутренний помощник единого формата настроек.
function utf16LEBytes(source) {
        var bytes = ["\xFF\xFE"], i, code;
        source = String(source);
        for (i = 0; i < source.length; i++) {
            code = source.charCodeAt(i);
            bytes.push(String.fromCharCode(code & 255, code >>> 8));
        }
        return bytes.join("");
    }

    // readText: внутренний помощник единого формата настроек.
function readText(file) {
        var raw = readBytes(file), f, result, encoding = "CP1251", skip = 0, error, chars, i, little;
        if (raw.substr(0, 2) === "\xFF\xFE") { encoding = "UTF-16LE"; skip = 2; }
        else if (raw.substr(0, 2) === "\xFE\xFF") { encoding = "UTF-16BE"; skip = 2; }
        else if (raw.substr(0, 3) === "\xEF\xBB\xBF") { encoding = "UTF-8"; skip = 3; }
        else if (raw.length > 1 && raw.charCodeAt(1) === 0) encoding = "UTF-16LE";
        else if (raw.length > 1 && raw.charCodeAt(0) === 0) encoding = "UTF-16BE";
        if (encoding === "UTF-16LE" || encoding === "UTF-16BE") {
            if ((raw.length - skip) % 2 !== 0)
                fail("Incomplete UTF-16 settings file", "Неполный файл настроек UTF-16", file.fsName);
            little = encoding === "UTF-16LE";
            chars = [];
            for (i = skip; i < raw.length; i += 2) {
                chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) << 8) :
                    (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
            }
            return chars.join("").replace(/^\uFEFF/, "");
        }
        if (!File.isEncodingAvailable(encoding)) fail("Unsupported text encoding", "Не поддерживается кодировка", encoding);
        f = new File(file.fullName);
        f.encoding = encoding;
        if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
        try {
            f.encoding = encoding;
            if (!f.seek(skip, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName);
            result = f.read();
            error = f.error;
            if (error || typeof result !== "string") fail("Unable to read file", "Не удалось прочитать файл", f.fsName + (error ? "\n" + error : ""));
        } finally { f.close(); }
        return result.replace(/^\uFEFF/, "");
    }

    // parse: внутренний помощник единого формата настроек.
function parse(source) {
        var lines = String(source).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
        var result = {lines: lines, values: {}, isIni: false}, section = "", m, i, s, k, v;
        for (i = 0; i < lines.length; i++) {
            s = trim(lines[i]);
            if (!s || /^[;#]/.test(s)) continue;
            m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
            if (m) { section = trim(m[1]).toLowerCase(); result.isIni = true; continue; }
            if (!section) continue;
            k = lines[i].indexOf("=");
            if (k < 0) continue;
            v = trim(lines[i].substring(k + 1));
            if (v.length >= 2 && ((v.charAt(0) === '"' && v.charAt(v.length - 1) === '"') ||
                (v.charAt(0) === "'" && v.charAt(v.length - 1) === "'"))) v = v.substring(1, v.length - 1);
            result.values["$" + section + "\n" + trim(lines[i].substring(0, k)).toLowerCase()] = v;
        }
        return result;
    }

    // get: внутренний помощник единого формата настроек.
function get(doc, section, key) { return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()]; }

    // read: внутренний помощник единого формата настроек.
function read(file) { return file && file.exists ? parse(readText(file)) : null; }

    // merge: внутренний помощник единого формата настроек.
function merge(doc, settings, file) {
        if (!doc) return settings;
        var i, e, value;
        if (!doc.isIni) {
            if (doc.lines.length < 15 || !/^(PC|Mac)$/i.test(trim(doc.lines[13])) ||
                !/^(Russian|English)$/i.test(trim(doc.lines[14]))) {
                fail("Unrecognized settings file format", "Неизвестный формат файла настроек", file.fsName);
            }
        }
        for (i = 0; i < schema.length; i++) {
            e = schema[i];
            value = doc.isIni ? get(doc, e[0], e[1]) : (e[5] >= 0 ? doc.lines[e[5]] : undefined);
            if (value !== undefined) {
                try { settings[e[2]] = convert(e, value); }
                catch (error) { throw new Error(String(error) + "\n" + file.fsName); }
            }
        }
        return settings;
    }

    // set: внутренний помощник единого формата настроек.
function set(lines, sectionName, keyName, value) {
        var section = "", match, i, first = -1, insertAt = -1, keyPos, s;
        for (i = 0; i < lines.length; i++) {
            s = trim(lines[i]);
            match = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
            if (match) section = trim(match[1]).toLowerCase();
            if (section !== sectionName.toLowerCase()) continue;
            insertAt = i + 1;
            if (match || !s || /^[;#]/.test(s)) continue;
            keyPos = lines[i].indexOf("=");
            if (keyPos < 0 || trim(lines[i].substring(0, keyPos)).toLowerCase() !== keyName.toLowerCase()) continue;
            if (first < 0) { lines[i] = keyName + "=" + value; first = i; }
            else { lines.splice(i, 1); i--; insertAt--; }
        }
        if (first >= 0) return;
        if (insertAt < 0) {
            if (lines.length && lines[lines.length - 1] !== "") lines.push("");
            lines.push("[" + sectionName + "]", keyName + "=" + value);
        } else {
            while (insertAt > 0 && trim(lines[insertAt - 1]) === "") insertAt--;
            lines.splice(insertAt, 0, keyName + "=" + value);
        }
    }

    // finish: внутренний помощник единого формата настроек.
function finish(lines) {
        while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
        return lines.join("\r\n") + "\r\n";
    }

    // format: внутренний помощник единого формата настроек.
function format(settings, previous) {
        var lines = previous && previous.isIni ? previous.lines.slice(0) : [], i, e, value;
        // Stable, readable section order in newly created files.
        if (!lines.length) lines = ["[General]", "", "[Equations]", "", "[Conversion]"];
        for (i = 0; i < schema.length; i++) {
            e = schema[i]; value = convert(e, settings[e[2]]);
            if (e[3] === "bool") value = value ? "1" : "0";
            else value = String(value);
            if (/[\r\n\x00]/.test(value)) fail("A setting contains a line break or NUL", "Настройка содержит перевод строки или NUL", e[1]);
            set(lines, e[0], e[1], value);
        }
        return finish(lines);
    }

    // sameFile: внутренний помощник единого формата настроек.
function sameFile(a, b) {
        var x = a.fullName, y = b.fullName;
        if (File.fs === "Windows") { x = x.toLowerCase(); y = y.toLowerCase(); }
        return x === y;
    }

    // iniIn: внутренний помощник единого формата настроек.
function iniIn(folder) {
        return new File(folder.fullName + "/mtscript.ini");
    }

    // writeBatch: проверенная запись с восстановлением при ошибке.
function writeBatch(items) {
        var staged = [], stamp = String(new Date().getTime()) + "-" + (++serial), i, j, item, f, temp, state, err, bytes;
        try {
            for (i = 0; i < items.length; i++) {
                item = items[i]; f = new File(item.file.fullName);
                for (j = 0; j < staged.length; j++) if (sameFile(staged[j].file, f)) fail("Duplicate save target", "Повторная запись в один файл", f.fsName);
                if (!f.parent.exists) fail("Settings folder does not exist", "Папка настроек не существует", f.parent.fsName);
                temp = new File(f.fullName + ".mt-tmp-" + stamp);
                state = {file: f, temp: temp, rollback: new File(f.fullName + ".mt-rollback-" + stamp), existed: f.exists, moved: false, installed: false};
                if (temp.exists || state.rollback.exists) fail("Temporary file already exists", "Временный файл уже существует", temp.fsName);
                staged.push(state);
                bytes = utf16LEBytes(item.text);
                temp.encoding = "BINARY";
                if (!temp.open("w")) fail("Unable to create temporary file", "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                try {
                    temp.encoding = "BINARY";
                    if (!temp.write(bytes) || temp.error) fail("Unable to write settings", "Не удалось записать настройки", temp.fsName + "\n" + temp.error);
                } finally {
                    if (!temp.close()) fail("Unable to close settings file", "Не удалось закрыть файл настроек", temp.fsName);
                }
                if (readBytes(temp) !== bytes) fail("Settings verification failed", "Не прошла проверка записанных настроек", temp.fsName);
                if (state.existed && !f.copy(f.fullName + ".bak")) fail("Unable to create backup", "Не удалось создать резервную копию", f.fsName + ".bak");
            }
            for (i = 0; i < staged.length; i++) {
                state = staged[i];
                // Use fresh objects: File.rename() changes the path of the File object itself.
                if (state.existed) {
                    f = new File(state.file.fullName);
                    if (!f.rename(state.rollback.name)) fail("Unable to replace settings file", "Не удалось заменить файл настроек", state.file.fsName + "\n" + f.error);
                    state.moved = true;
                }
                temp = new File(state.temp.fullName);
                if (!temp.rename(state.file.name)) fail("Unable to install settings file", "Не удалось установить файл настроек", state.file.fsName + "\n" + temp.error);
                state.installed = true;
            }
        } catch (error) {
            err = error && error.message ? error.message : String(error);
            for (i = staged.length - 1; i >= 0; i--) {
                state = staged[i];
                if (state.installed && !new File(state.file.fullName).remove()) err += "\n" + text("Unable to roll back: ", "Не удалось откатить: ") + state.file.fsName;
                if (state.moved && !new File(state.rollback.fullName).rename(state.file.name)) err += "\n" + text("Restore from backup: ", "Восстановите из резервной копии: ") + state.file.fsName + ".bak";
                if (state.temp.exists) state.temp.remove();
            }
            throw new Error(err);
        }
        for (i = 0; i < staged.length; i++) if (staged[i].moved) new File(staged[i].rollback.fullName).remove();
    }
    /* Общая модель: глобальный INI обязателен; локальный создаётся один раз.
       Только Dialog меняет общие настройки. Операции сохраняют свои локальные ключи. */
    var current = null, kitFolder = new File($.fileName).parent;

    function documentFolder(target) {
        if (!target || target.isValid === false || !target.saved)
            fail('Open and save the active InDesign document first.', 'Сначала откройте и сохраните активную публикацию InDesign.');
        // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
        var mtHostVersion = parseFloat(app.version);
        var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;


        if (mtIsCS4) {
            // Инициализация локального INI меняет диск. Сначала исключаем
            // неоднозначное разрешение имени документа в DOM InDesign CS4.
            var name = String(target.name), count = 0;
            var windows = File.fs === 'Windows', i, openName;
            if (windows) name = name.toLowerCase();
            for (i = 0; i < app.documents.length; i++) {
                openName = String(app.documents.item(i).name);
                if (windows) openName = openName.toLowerCase();
                if (openName === name) count++;
            }
            if (count !== 1) {
                // Сообщение об отказе использует только глобальный INI.
                MTUI.configureNotifications(null, null, null);
                fail('Close the other open publication with the same name and retry.',
                    'Закройте другую открытую публикацию с тем же именем и повторите операцию.');
            }
        }

        var folder;
        try { folder = new Folder(target.filePath.fullName); }
        catch (_) { fail('Save the InDesign document first.', 'Сначала сохраните публикацию InDesign.'); }
        if (!folder.exists) fail('Document folder is unavailable', 'Папка публикации недоступна', folder.fsName);
        return folder;
    }

    // Только дополнительные поля текущей операции. Общие параметры сюда не входят.
    function ownDefaults(target, values) {
        var folder = documentFolder(target), equations = folder.fullName + '/Equations';
        if (OWNER === 'RenameEqn' || OWNER === 'UnembedEq') return {Folder:equations, FirstNumber:'1', Mask:'####'};
        if (OWNER === 'PasteEq') return {Folder:folder.fullName};
        if (OWNER === 'NewEq') return {Folder:equations};
        if (OWNER === 'Convert') return {Format:values.myEPS_WMF, PreferencesFile:values.mySetPrefFile};
        if (OWNER === 'WordExport') return {MergeTextFrames:'0', IncludeFigureText:'0', PlaceImagesInText:'0', MinimumCharacters:'10'};
        if (OWNER === 'FindChange') return {ReturnCode:'Cancel', WindowX:'30', WindowY:'50', GreekWindowX:'0',
            FindCharCodes:'', FindStyle:'0', FindSize:'0', FindTemplate:'0', ReplaceCharCodes:'', ReplaceStyle:'1',
            ReplaceSize:'0', ReplaceTemplate:'0', OtherSize:'0', ResetNudge:'0', UseGrep:'0', ClearEmbellishments:'0',
            ResetSmallLarge:'0', ClearOtherSize:'0', MathTypePath:'', Format:values.myEPS_WMF, PreferencesFile:values.mySetPrefFile,
            UserFunctionCount:'7', UserFunction1:'tg', UserFunction2:'\\(', UserFunction3:')', UserFunction4:'\\[',
            UserFunction5:']', UserFunction6:'{', UserFunction7:'}'};
        return {};
    }

    function localNotice(level, action, file) {
        // Используем уже открытый журнал операции, если он предусмотрен скриптом.
        if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName, 'mtscript.ini');
        else if (typeof operationLog !== 'undefined' && operationLog && operationLog.write) operationLog.write(level, action, file.fsName);
    }

    function load(folder, target) {
        folder = new Folder(folder); kitFolder = folder;
        if (!target) target = app.documents.length ? app.activeDocument : null;
        var localFolder = documentFolder(target), globalFile = iniIn(folder), localFile = iniIn(localFolder);
        if (sameFile(globalFile, localFile)) fail('The document and scripts must be in different folders.',
            'Публикация и скрипты должны находиться в разных папках: глобальный и локальный INI не могут быть одним файлом.');
        if (!globalFile.exists && OWNER !== 'Dialog') fail('Global settings are missing. Run MT-Dialog first.',
            'Глобальный mtscript.ini отсутствует. Установите параметры через MT-Dialog и повторите запуск.', globalFile.fsName);
        var globalDoc = read(globalFile), localDoc = read(localFile), values = defaults(), lines, extras, k, changed = false, v;
        merge(globalDoc, values, globalFile);
        if (!localDoc) {
            var migrateLocal = $.evalFile(new File(folder.fullName + '/MT-SettingsMigration.jsxinc'));
            localFile = migrateLocal(localFolder, folder, values.myLanguage === 'Russian');
            localDoc = read(localFile);
        }
        merge(localDoc, values, localFile);
        // LaTeX settings belong to a publication. A new local INI starts with defaults.
        if (!localDoc && globalDoc) {
            if (get(globalDoc, 'Latex2MathType', 'Delimiter') !== undefined)
                set(globalDoc.lines, 'Latex2MathType', 'Delimiter', 'Brackets');
            if (get(globalDoc, 'MathType2Latex', 'CharacterStyle') !== undefined)
                set(globalDoc.lines, 'MathType2Latex', 'CharacterStyle', '');
        }
        // Новый локальный INI содержит все глобальные ключи, включая неизвестные этому JSX.
        lines = localDoc ? (localDoc.isIni ? localDoc.lines.slice(0) : parse(format(values, localDoc)).lines) :
            parse(format(values, globalDoc)).lines;
        extras = ownDefaults(target, values);
        for (k in extras) if (extras.hasOwnProperty(k)) {
            v = localDoc && localDoc.isIni ? get(localDoc, OWNER, k) : undefined;
            if (v === undefined || (k === 'Folder' && !trim(v))) { set(lines, OWNER, k, extras[k]); changed = true; }
        }
        if (globalFile.exists && (!localDoc || changed || !localDoc.isIni)) {
            writeBatch([{file:localFile, text:finish(lines)}]);
            localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE', localFile);
            localDoc = read(localFile);
        }
        var context = {folder:folder, globalFile:globalFile, documentFile:localFile, document:target, values:values};
        current = context;
        MTUI.configureNotifications(values, folder, target);
        values.myPath = localValue(context, OWNER, 'Folder', localFolder.fullName + '/Equations');
        if (OWNER === 'Convert' || OWNER === 'FindChange') {
            v = localValue(context, OWNER, 'Format', values.myEPS_WMF);
            if (!/^\.(eps|wmf|gif)$/i.test(v)) fail('Invalid equation format', 'Неверный формат формулы', OWNER + '/Format=' + v);
            values.myEPS_WMF = v.toLowerCase();
            values.mySetPrefFile = localValue(context, OWNER, 'PreferencesFile', values.mySetPrefFile);
        }
        localNotice('OK', 'LOAD_SETTINGS', localFile);
        return context;
    }

    function localValue(context, section, key, fallback) {
        var parsed = read(context.documentFile), value = parsed ? get(parsed, section, key) : undefined;
        return value === undefined ? fallback : value;
    }

    function saveLocal(context, changes) {
        if (!context) context = current;
        if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
        var expected = iniIn(documentFolder(context.document)), allowed = ownDefaults(context.document, context.values), k, value, changed = false;
        if (!sameFile(expected, context.documentFile) || sameFile(expected, context.globalFile))
            fail('Invalid local settings destination', 'Неверный путь локальных настроек');
        var previous = read(expected);
        if (!previous) { context = load(context.folder, context.document); previous = read(expected); }
        var lines = previous.isIni ? previous.lines.slice(0) : parse(format(context.values, previous)).lines;
        for (k in changes) if (changes.hasOwnProperty(k)) {
            if (!allowed.hasOwnProperty(k) || (OWNER === 'RenameEqn' && k !== 'Folder'))
                fail('The script cannot change this setting', 'Скрипту запрещено менять этот параметр', OWNER + '/' + k);
            value = String(changes[k]);
            if (/[\r\n\x00]/.test(value)) fail('Invalid setting value', 'Значение настройки содержит перевод строки или NUL', OWNER + '/' + k);
            if (get(previous, OWNER, k) !== value) { set(lines, OWNER, k, value); changed = true; }
        }
        if (!changed) return;
        var output = finish(lines);
        if (output !== readText(expected)) writeBatch([{file:expected, text:output}]);
        localNotice('OK', 'LOCAL_SETTINGS_SAVE', expected);
    }

    // Удаляет из глобального файла только известные параметры отдельных публикаций.
    function globalLines(parsed) {
        var lines = parsed && parsed.isIni ? parsed.lines : [], out = [], section = '', m, i, key;
        for (i = 0; i < lines.length; i++) {
            m = /^\s*\[([^\]]+)\]/.exec(lines[i]);
            if (m) section = trim(m[1]).toLowerCase();
            if (/^(renameeqn|unembedeq|pasteeq|neweq|convert|wordexport|findchange)$/.test(section)) continue;
            key = /^\s*([^=]+)=/.exec(lines[i]);
            if (section === 'equations' && key && trim(key[1]).toLowerCase() === 'folder') continue;
            out.push(lines[i]);
        }
        return parse(finish(out));
    }

    function save(context, values) {
        if (OWNER !== 'Dialog') fail('Only MT-Dialog can save common settings', 'Общие настройки сохраняет только MT-Dialog');
        var localFile = iniIn(documentFolder(context.document));
        if (!sameFile(localFile, context.documentFile) || sameFile(localFile, context.globalFile))
            fail('Invalid settings destination', 'Неверный путь настроек');
        var globalDoc = read(context.globalFile), localDoc = read(localFile);
        merge(globalDoc, defaults(), context.globalFile); merge(localDoc, defaults(), localFile);
        writeBatch([{file:context.globalFile, text:format(values, globalLines(globalDoc))},
            {file:localFile, text:format(values, localDoc)}]);
        context.values = copy(values);
        localNotice('OK', 'DIALOG_SETTINGS_SAVE', localFile);
    }

    // Публичная запись разрешена только для протокола EXE, никогда для настроек.
    function writeProtocol(items) {
        var gate = new File(kitFolder.fullName + '/MTGate/MTGate.ini'), i;
        for (i = 0; i < items.length; i++) if (!sameFile(items[i].file, gate))
            fail('Only MTGate protocol can be written here', 'Здесь разрешена запись только протокола MTGate', items[i].file.fsName);
        writeBatch(items);
    }
    return {load:load, save:save, saveLocal:saveLocal, localValue:localValue, context:function(){return current;},
        defaults:defaults, copy:copy, number:number, parse:parse, get:get, merge:merge, read:read, readText:readText,
        readBytes:readBytes, utf16LEBytes:utf16LEBytes, writeBatch:writeProtocol};

})();
    try {
        MTRefreshScriptPath();
    } catch (startupError) {
        // В движке session может остаться меню предыдущего запуска.
        // При ошибке пути его обработчики не должны запускать прежний комплект.
        MTRemovePreviousMenu();
        MTUI.alert(MTUI.errorText(startupError), 'MT-Script', true);
        return;
    }
    try {
        if (myWorkPath && app.documents.length && app.activeDocument.saved)
            MTSettings.load(new Folder(myWorkPath));
    } catch (settingsError) {
        MTUI.alert(MTUI.errorText(settingsError), 'MT-Script', true);
    }

    MTRemovePreviousMenu();
    InitMenu();
    var menuReport = MTUI.text('MT-Script menu created. Commands: ', 'Меню MT-Script создано. Команд: ') +
        MTMenuActions.length + '\n' + MTUI.text('Script folder: ', 'Папка скриптов: ') + Folder.decode(myWorkPath);
    var menuReportType = 'success';
    try {
        MTFileToolsRegistrationAdapter().checkServer();
        MTRegistrationAction.enabled = true;
    } catch (fileToolsError) {
        menuReport += '\n\n' + MTUI.text('Registration is unavailable. Start or update MTFileTools, then run MT-Start again.',
            'Регистрация недоступна. Запустите или обновите MTFileTools, затем повторно запустите MT-Start.') +
            '\n' + MTUI.errorText(fileToolsError);
        // The notification path also uses FileTools. Do not make a second startup attempt.
        menuReportType = 'none';
    }
    if (menuReportType === 'none' || !MTUI.notify(menuReport, menuReportType)) {
        try { $.writeln(menuReport); } catch (ignoredTrace) {}
    }

	} // if (Bridge

//+++++++++++++++++++++++++++++++++++++++++++++++//

/** Удаляет меню MT-Script и только действия с известными метками этого комплекта. */
function MTRemovePreviousMenu() {
    try {
        var scriptMenus = app.menus.item('$ID/Main').submenus;
        for (var menuIndex = scriptMenus.length - 1; menuIndex >= 0; menuIndex--) {
            var scriptMenu = scriptMenus.item(menuIndex);
            if (/^MT-Script(?:\s+(?:CC|CS|СС)\d*(?:\s+\([^)]*\))?)?$/.test(String(scriptMenu.name)))
                scriptMenu.remove();
        }
    } catch (menuError) {}

    for (var actionIndex = app.scriptMenuActions.length - 1; actionIndex >= 0; actionIndex--) {
        var oldAction = app.scriptMenuActions.item(actionIndex);
        if (oldAction.label === "MT-Script/menu" || oldAction.label === "MT-Script/CC12/menu")
            oldAction.remove();
    }
}


/**
 * InitMenu().
 * Создаёт действия с меткой MT-Script/menu, подключает обработчики активных команд и
 * собирает главное меню MT-Script. Сохраняет ссылки и локализуемые названия в MTMenuActions для
 * обновления языка. Удаление предыдущих собственных действий выполняется вызывающим блоком до
 * этой функции.
 */
function InitMenu() {
	
	var myPasteFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes2));
    myPasteFormula.label = "MT-Script/menu";
    MTMenuActions.push([myPasteFormula, St_Mes2]);
	var myELPasteFormula = myPasteFormula.eventListeners.add("onInvoke", menuPasteFormula, false);
    
	var myUnembedFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes15));
    myUnembedFormula.label = "MT-Script/menu";
    MTMenuActions.push([myUnembedFormula, St_Mes15]);
	var myELUnembedFormula = myUnembedFormula.eventListeners.add("onInvoke", menuUnembedFormula, false);
	
	var myNewFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes3));
    myNewFormula.label = "MT-Script/menu";
    MTMenuActions.push([myNewFormula, St_Mes3]);
	var myELNewFormula = myNewFormula.eventListeners.add("onInvoke", menuInsertFormula, false);

	var myEditFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes4));
    myEditFormula.label = "MT-Script/menu";
    MTMenuActions.push([myEditFormula, St_Mes4]);
	var myELEditFormula = myEditFormula.eventListeners.add("onInvoke", menuEditFormula, false);
	
	var myDoubleFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes5));
    myDoubleFormula.label = "MT-Script/menu";
    MTMenuActions.push([myDoubleFormula, St_Mes5]);
	var myELDoubleFormula = myDoubleFormula.eventListeners.add("onInvoke", menuDoubleFormula, false);

	var myTreatFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes6));
    myTreatFormula.label = "MT-Script/menu";
    MTMenuActions.push([myTreatFormula, St_Mes6]);
	var myELTreatFormula = myTreatFormula.eventListeners.add("onInvoke", menuTreatFormula, false);
	
    var myRemoveWrapping = MTAddScriptMenuAction(
        {en: "Remove Equation Text Wrap", ru: "Удалить обтекание формулы"}, "MT-RemoveWrapping", true);

	var myConvertFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes7));
    myConvertFormula.label = "MT-Script/menu";
    MTMenuActions.push([myConvertFormula, St_Mes7]);
	var myELConvertFormula = myConvertFormula.eventListeners.add("onInvoke", menuConvertFormula, false);
	
	var myFndChgFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes11));
    myFndChgFormula.label = "MT-Script/menu";
    MTMenuActions.push([myFndChgFormula, St_Mes11]);
	var myELFndChgFormula = myFndChgFormula.eventListeners.add("onInvoke", menuFndChgFormula, false);
	
    MTRegistrationAction = app.scriptMenuActions.add(MTUI.localize(St_Mes12));
    MTRegistrationAction.label = "MT-Script/menu";
    MTMenuActions.push([MTRegistrationAction, St_Mes12]);
    MTRegistrationAction.enabled = false;
    MTRegistrationAction.eventListeners.add("onInvoke", MTMenuOpenRegistration, false);
	
	var myExport2Word = app.scriptMenuActions.add(MTUI.localize(St_Mes13));
    myExport2Word.label = "MT-Script/menu";
    MTMenuActions.push([myExport2Word, St_Mes13]);
	var myELExport2Word = myExport2Word.eventListeners.add("onInvoke", menuExport2Word , false);
	
	var myMTStandart = app.scriptMenuActions.add(MTUI.localize(St_Mes14));
    myMTStandart.label = "MT-Script/menu";
    MTMenuActions.push([myMTStandart, St_Mes14]);
	var myEMTStandart = myMTStandart.eventListeners.add("onInvoke", menuMTStandart , false);
	
	var myPrefFormula = app.scriptMenuActions.add(MTUI.localize(St_Mes8));
    myPrefFormula.label = "MT-Script/menu";
    MTMenuActions.push([myPrefFormula, St_Mes8]);
	var myELPrefFormula = myPrefFormula.eventListeners.add("onInvoke", menuPrefFormula, false);

    var myLatex2MathType = MTAddScriptMenuAction(
        {en: "LaTeX → MathType", ru: "LaTeX → MathType"}, "MT-Latex2MathType", true);
    var myMathType2Latex = MTAddScriptMenuAction(
        {en: "MathType → LaTeX", ru: "MathType → LaTeX"}, "MT-MathType2Latex", true);
    var myWriteLatexLabels = MTAddScriptMenuAction(
        {en: "Write LaTeX to Labels", ru: "Записать LaTeX в метки"}, "MT-Mathtype2LatexLable", true);
    var myUpdateMathTypeFromLatexLabels = MTAddScriptMenuAction(
        {en: "Update MathType Equations from Labels (LaTex)", ru: "Обновить формулы MathType по меткам (LaTex)"}, "MT-LatexLabel2Mathtype", true);
        
    var myMathML2MathType = MTAddScriptMenuAction(
        {en: "MathML → MathType", ru: "MathML → MathType"}, "MT-MathML2Mathtype", true);
    var myMathType2MathML = MTAddScriptMenuAction(
        {en: "MathType → MathML", ru: "MathType → MathML"}, "MT-Mathtype2MathML", true);
    var myWriteMathMLLabels = MTAddScriptMenuAction(
        {en: "Write MathML to Labels", ru: "Записать MathML в метки"}, "MT-Mathtype2MathMLLable", true);
    var myUpdateMathTypeFromMathMLLabels = MTAddScriptMenuAction(
        {en: "Update MathType Equations from Labels (MathML)", ru: "Обновить формулы MathType по меткам (MathML)"}, "MT-MathMLLabel2Mathtype", true);
        
    var myMathType2Text = MTAddScriptMenuAction(
        {en: "MathType → Text", ru: "MathType → Text"}, "MT-Replacer", true);
        
    var myCleaner = MTAddScriptMenuAction(
        {en: "Stop and Reset MTGateCC", ru: "Остановить и сбросить MTGateCC"}, "MT-Cleaner", false);

    // Standalone program: no document, FileTools connection or MT-Script license is required here.
    var fontManagerTitle = {en: "MathTypeFontManager", ru: "MathTypeFontManager"};
    var myFontManager = app.scriptMenuActions.add(MTUI.localize(fontManagerTitle));
    myFontManager.label = "MT-Script/menu";
    MTMenuActions.push([myFontManager, fontManagerTitle]);
    myFontManager.eventListeners.add("onInvoke", MTMenuOpenFontManager, false);

	//If the submenu "Script Menu Action" does not already exist, create it.
	try{
		var myMTScriptMenu = app.menus.item("$ID/Main").submenus.item("MT-Script"+MessageCC);
		myMTScriptMenu.title;
	}
	catch (myError){
		var myMTScriptMenu = app.menus.item("$ID/Main").submenus.add("MT-Script"+MessageCC);
		var myPasteFormulaMenuItem = myMTScriptMenu.menuItems.add(myPasteFormula);
		var myUnembedFormulaMenuItem = myMTScriptMenu.menuItems.add(myUnembedFormula);
		var myMenuSeparatorMenuItem = myMTScriptMenu.menuSeparators.add();
		var myNewFormulaMenuItem = myMTScriptMenu.menuItems.add(myNewFormula);
		var myEditFormulaMenuItem = myMTScriptMenu.menuItems.add(myEditFormula);
		var myMenuSeparatorMenuItem = myMTScriptMenu.menuSeparators.add();
		var myDoubleFormulaMenuItem = myMTScriptMenu.menuItems.add(myDoubleFormula);
		var myTreatFormulaMenuItem = myMTScriptMenu.menuItems.add(myTreatFormula);
		myMTScriptMenu.menuItems.add(myRemoveWrapping);
		var myConvertFormulaMenuItem = myMTScriptMenu.menuItems.add(myConvertFormula);
		var myMenuSeparatorMenuItem = myMTScriptMenu.menuSeparators.add();
		var myFndChgFormulaMenuItem = myMTScriptMenu.menuItems.add(myFndChgFormula);
		var myExport2WordItem = myMTScriptMenu.menuItems.add(myExport2Word);
		var myMTStandartItem = myMTScriptMenu.menuItems.add(myMTStandart);
        myMTScriptMenu.menuSeparators.add();
        myMTScriptMenu.menuItems.add(myLatex2MathType);
        myMTScriptMenu.menuItems.add(myMathType2Latex);
        myMTScriptMenu.menuItems.add(myWriteLatexLabels);
        myMTScriptMenu.menuItems.add(myUpdateMathTypeFromLatexLabels);
        myMTScriptMenu.menuSeparators.add();
        myMTScriptMenu.menuItems.add(myMathML2MathType);
        myMTScriptMenu.menuItems.add(myMathType2MathML);
        myMTScriptMenu.menuItems.add(myWriteMathMLLabels);
        myMTScriptMenu.menuItems.add(myUpdateMathTypeFromMathMLLabels);
        myMTScriptMenu.menuSeparators.add();
        myMTScriptMenu.menuItems.add(myMathType2Text);
        myMTScriptMenu.menuSeparators.add();
        myMTScriptMenu.menuItems.add(myCleaner);
        myMTScriptMenu.menuSeparators.add();
        myMTScriptMenu.menuItems.add(myFontManager);
		var myMenuSeparatorMenuItem = myMTScriptMenu.menuSeparators.add();
		var myValidFormulaMenuItem = myMTScriptMenu.menuItems.add(MTRegistrationAction);
		var myMenuSeparatorMenuItem = myMTScriptMenu.menuSeparators.add();
		var myDoubleFormulaMenuItem = myMTScriptMenu.menuItems.add(myPrefFormula);
	}
	
}

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuPasteFormula(myEvent).
	 * Обработчик пункта меню для MT-PasteEq.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuPasteFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
				myScript = new File(myWorkPath+"/MT-PasteEq.jsx");
			
				if (!myScript.exists) {
					myScript = new File(myWorkPath+"/MT-PasteEq.jsxbin")
					}

				if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
					else {
						MTUI.alert(MTUI.localize(St_Mes9) + "MT-PasteEq"+MessageCC, 'MT-Script', false, 'error')
						}
				
			} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
		}
    
//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuUnembedFormula(myEvent).
	 * Обработчик пункта меню для MT-UnembedEq.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuUnembedFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
				myScript = new File(myWorkPath+"/MT-UnembedEq.jsx");
			
				if (!myScript.exists) {
					myScript = new File(myWorkPath+"/MT-UnembedEq.jsxbin")
					}

				if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
					else {
						MTUI.alert(MTUI.localize(St_Mes9) + "MT-UnembedEq"+MessageCC, 'MT-Script', false, 'error')
						} 
				
			} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
		}

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuInsertFormula(myEvent).
	 * Обработчик пункта меню для MT-NewEq.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuInsertFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-NewEq.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-NewEq.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-NewEq"+MessageCC, 'MT-Script', false, 'error')
					}
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
		}
	
//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuEditFormula(myEvent).
	 * Обработчик пункта меню для MT-EditEq.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuEditFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-EditEq.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-EditEq.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-EditEq"+MessageCC, 'MT-Script', false, 'error')
					} 
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuTreatFormula(myEvent).
	 * Обработчик пункта меню для MT-TreatEq.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuTreatFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
			
			myScript = new File(myWorkPath+"/MT-TreatEq.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-TreatEq.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-TreatEq"+MessageCC, 'MT-Script', false, 'error')
					}
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

//+++++++++++++++++++++++++++++++++++++++++++++++//

    /**
     * menuPrefFormula(myEvent).
     * Обработчик пункта меню для MT-Dialog.jsx; событие myEvent передаётся InDesign, но
     * непосредственно не используется. Перед запуском обновляет путь к комплекту через
     * MTPrepareMenuInvoke. Команда разрешена без открытого документа. Предпочитает JSX и при его
     * отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или показывает
     * причину отсутствия команды. После закрытия Dialog перечитывает путь к комплекту и язык
     * меню.
     */
    function menuPrefFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;
        var script = new File(myWorkPath + "/MT-Dialog.jsx");
        if (!script.exists) script = new File(myWorkPath + "/MT-Dialog.jsxbin");
        if (!script.exists) { MTUI.alert(MTUI.localize(St_Mes9)+"MT-Dialog", 'MT-Script', true); return; }
        app.doScript(script, ScriptLanguage.JAVASCRIPT);
        MTRefreshScriptPath();
    }

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuDoubleFormula(myEvent).
	 * Обработчик пункта меню для MT-ClearDoubleLinks.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuDoubleFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;	
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-ClearDoubleLinks.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-ClearDoubleLinks.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-ClearDoubleLinks"+MessageCC, 'MT-Script', false, 'error')
					}
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuConvertFormula(myEvent).
	 * Обработчик пункта меню для MT-Convert.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuConvertFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;	
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-Convert.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-Convert.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-Convert"+MessageCC, 'MT-Script', false, 'error')
					}
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuFndChgFormula(myEvent).
	 * Обработчик пункта меню для MT-FindChange.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuFndChgFormula(myEvent) {
        if (!MTPrepareMenuInvoke()) return;	
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-FindChange.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-FindChange.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-FindChange"+MessageCC, 'MT-Script', false, 'error')
					}
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

//+++++++++++++++++++++++++++++++++++++++++++++++//

// Use the normal transport from the current kit, even in the installed Startup Scripts copy.
function MTFileToolsRegistrationAdapter() {
    var scriptFile = new File(myWorkPath + '/MT-Start.jsx');
    var helper = new File(scriptFile.parent.fullName + '/MT-FileTools.jsxinc');
    var factory = helper.exists ? $.evalFile(helper) : null;
    if (!factory || typeof factory.createAdapter !== 'function')
        throw new Error(MTUI.text('FileTools client is missing or invalid: ',
            'Клиент FileTools отсутствует или повреждён: ') + helper.fsName);
    var adapter = factory.createAdapter(scriptFile.fullName, '');
    if (typeof adapter.checkServer !== 'function' || typeof adapter.openRegistration !== 'function')
        throw new Error(MTUI.text('Update MT-FileTools.jsxinc together with MT-Start.jsx.',
            'Обновите MT-FileTools.jsxinc вместе с MT-Start.jsx.'));
    return adapter;
}

function MTMenuOpenRegistration() {
    if (!MTPrepareMenuInvoke()) return;
    try {
        MTFileToolsRegistrationAdapter().openRegistration();
    } catch (error) {
        MTUI.alert(MTUI.errorText(error), 'MT-Script', true, 'none');
    }
}

/**
 * Читает собственную регистрацию MathTypeFontManager при каждом вызове команды.
 * В INI записан родной абсолютный путь, а не URI и не командная строка.
 * Отсутствующая/устаревшая регистрация возвращает null; ошибки доступа сообщаются отдельно.
 */
function MTReadFontManagerExecutable() {
    var roaming = Folder.userData;
    if (!roaming || !roaming.exists)
        throw Error(MTUI.text('The user roaming-data folder is unavailable.',
            'Папка данных пользователя Roaming недоступна.'));
    var location = new File(roaming.fullName + '/MathTypeFontManager/Location.ini');
    if (!location.exists) {
        if (location.error) throw Error(location.error + '\n' + location.fsName);
        return null;
    }
    var content = '', problem = '', opened = false;
    try {
        if (location.length > 128 * 1024)
            throw Error(MTUI.text('The location file is too large. Run MathTypeFontManager directly to recreate it.',
                'Файл расположения слишком велик. Запустите MathTypeFontManager напрямую, чтобы обновить его.'));
        location.encoding = 'UTF-8';
        if (!location.open('r')) throw Error(location.error || 'open failed');
        opened = true;
        location.encoding = 'UTF-8';
        if (!location.seek(0, 0)) throw Error(location.error || 'seek failed');
        content = location.read(128 * 1024 + 1);
        if (location.error || !location.eof || typeof content !== 'string' || content.length > 128 * 1024)
            throw Error(location.error || 'Incomplete or oversized Location.ini');
    } catch (readError) {
        problem = String(readError);
    } finally {
        if (opened) {
            try { if (!location.close()) problem += (problem ? '\n' : '') + (location.error || 'close failed'); }
            catch (closeError) { problem += (problem ? '\n' : '') + String(closeError); }
        }
    }
    if (problem)
        throw Error(MTUI.text('Cannot read the MathTypeFontManager location file.',
            'Не удалось прочитать файл расположения MathTypeFontManager.') + '\n' + location.fsName + '\n' + problem);

    var lines = content.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
    var section = '', exePath = null, i, line, match, pos, key;
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(content)) return null;
    for (i = 0; i < lines.length; i++) {
        line = lines[i].replace(/^[ \t]+|[ \t]+$/g, '');
        if (!line || /^[;#]/.test(line)) continue;
        match = /^\[([^\]]+)\][ \t]*(?:[;#].*)?$/.exec(line);
        if (match) { section = match[1].replace(/^[ \t]+|[ \t]+$/g, '').toLowerCase(); continue; }
        pos = line.indexOf('=');
        if (!section || line.charAt(0) === '[' || pos <= 0) return null;
        key = line.substring(0, pos).replace(/^[ \t]+|[ \t]+$/g, '').toLowerCase();
        if (section !== 'application' || key !== 'exepath') continue;
        if (exePath !== null) return null;
        exePath = line.substring(pos + 1).replace(/^[ \t]+|[ \t]+$/g, '');
    }
    if (!exePath || !/^(?:[A-Za-z]:[\\\/]|[\\\/]{2}[^\\\/]+[\\\/][^\\\/]+)/.test(exePath) ||
            !/[\\\/]MathTypeFontManager\.exe$/i.test(exePath) || /[\x00-\x1F"<>|?*]/.test(exePath)) return null;
    // File interprets %-escapes as URI syntax. Escape each literal percent exactly once.
    var executable = new File(exePath.replace(/%/g, '%25'));
    if (!executable.exists) {
        if (executable.error) throw Error(executable.error + '\n' + exePath);
        return null;
    }
    return executable;
}

/** Предлагает загрузку, сохраняя инструкцию и копируемый адрес при ошибке открытия браузера. */
function MTShowFontManagerDownload() {
    var url = 'https://mtscript.ru/';
    var message = MTUI.text(
        'MathTypeFontManager was not found.\n\nDownload it from the developer website, extract it to a folder of your choice and run it at least once. It will then be available from the MT-Script menu.',
        'MathTypeFontManager не найден.\n\nСкачайте программу с сайта разработчика, распакуйте её в любую удобную папку и запустите хотя бы один раз. После этого программа будет доступна для запуска из меню MT-Script.');
    try {
        var dialog = new Window('dialog', 'MathTypeFontManager');
        dialog.orientation = 'column';
        dialog.alignChildren = 'fill';
        var instruction = dialog.add('statictext', undefined, message, {multiline: true});
        instruction.preferredSize.width = 480;
        var address = dialog.add('edittext', undefined, url, {readonly: true});
        address.characters = 44;
        var buttons = dialog.add('group');
        buttons.alignment = 'right';
        var website = buttons.add('button', undefined, MTUI.text('Open website', 'Открыть сайт'));
        var close = buttons.add('button', undefined, MTUI.text('Close', 'Закрыть'), {name: 'cancel'});
        website.onClick = function () {
            try {
                // Fixed URL only. No command shell, temporary files or registered path are involved.
                app.doScript('CreateObject("Shell.Application").ShellExecute "https://mtscript.ru/", "", "", "open", 1',
                    ScriptLanguage.VISUAL_BASIC);
            } catch (websiteError) {
                MTUI.alert(MTUI.text('Cannot open the browser. Copy the address from this window and open it manually.',
                    'Не удалось открыть браузер. Скопируйте адрес из этого окна и откройте его вручную.') + '\n' + url,
                    'MT-Script', true, 'none');
            }
        };
        close.onClick = function () { dialog.close(); };
        dialog.cancelElement = close;
        dialog.defaultElement = close;
        dialog.show();
    } catch (dialogError) {
        MTUI.alert(message + '\n\n' + url, 'MT-Script', false, 'none');
    }
}

/** Независимый асинхронный запуск: не запрашивает документ, MTFileTools или лицензию. */
function MTMenuOpenFontManager() {
    // Refresh only the already-known settings folder's language; do not validate the script kit.
    try {
        var settingsFolder = myWorkPath ? new Folder(myWorkPath) : null;
        if (settingsFolder && settingsFolder.exists) MTUI.loadFolder(settingsFolder);
    } catch (ignoredLanguage) {}
    if (Folder.fs !== 'Windows') {
        MTUI.alert(MTUI.text('MathTypeFontManager is a Windows application.',
            'MathTypeFontManager предназначен для Windows.'), 'MT-Script', false, 'none');
        return;
    }
    var executable;
    try {
        executable = MTReadFontManagerExecutable();
    } catch (locationError) {
        MTUI.alert(MTUI.errorText(locationError), 'MT-Script', true, 'none');
        return;
    }
    if (!executable) { MTShowFontManagerDownload(); return; }
    try {
        if (!executable.execute()) throw Error(executable.error || MTUI.text('Windows did not start the application.',
            'Windows не запустила приложение.'));
    } catch (launchError) {
        MTUI.alert(MTUI.text('Cannot start MathTypeFontManager. Try launching this file directly:',
            'Не удалось запустить MathTypeFontManager. Попробуйте запустить этот файл напрямую:') + '\n' +
            executable.fsName + '\n' + MTUI.errorText(launchError), 'MT-Script', true, 'none');
    }
}

/**
 * Добавляет локализуемую команду, которая повторно проверяет путь к комплекту перед запуском.
 * Преобразователям нужен открытый документ. Для сброса MTGateCC документ не требуется.
 */
function MTAddScriptMenuAction(title, scriptName, requiresDocument) {
    var action = app.scriptMenuActions.add(MTUI.localize(title));
    action.label = "MT-Script/menu";
    MTMenuActions.push([action, title]);
    action.eventListeners.add("onInvoke", function () {
        if (!MTPrepareMenuInvoke()) return;
        if (requiresDocument && !app.documents.length) {
            MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error');
            return;
        }
        var path = myWorkPath + "/" + scriptName;
        var script = new File(path + ".jsx");
        if (!script.exists) script = new File(path + ".jsxbin");
        if (script.exists) app.doScript(script, ScriptLanguage.JAVASCRIPT);
        else MTUI.alert(MTUI.localize(St_Mes9).replace(/\s+$/, '') + " " + scriptName + ".jsx",
            'MT-Script', false, 'error');
    }, false);
    return action;
}
/**
 * menuMTStandart(myEvent).
 * Обработчик пункта меню для MT-RenameEqn.jsx; событие myEvent передаётся InDesign, но
 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
 * показывает причину отсутствия команды.
 */
function menuMTStandart(myEvent) {
        if (!MTPrepareMenuInvoke()) return;	
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-RenameEqn.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-RenameEqn.jsxbin")
				}

			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-RenameEqn"+MessageCC, 'MT-Script', false, 'error')
					}

		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

//+++++++++++++++++++++++++++++++++++++++++++++++//

	/**
	 * menuExport2Word(myEvent).
	 * Обработчик пункта меню для MT-InDesign2Word.jsx; событие myEvent передаётся InDesign, но
	 * непосредственно не используется. Перед запуском обновляет путь к комплекту через
	 * MTPrepareMenuInvoke. Требует открытый документ и сообщает, если его нет. Предпочитает JSX и
	 * при его отсутствии проверяет JSXBIN; запускает найденный файл через app.doScript или
	 * показывает причину отсутствия команды.
	 */
	function menuExport2Word(myEvent) {
        if (!MTPrepareMenuInvoke()) return;	
		
		var myDocument = app.documents
		
		if (myDocument.length > 0) {
		
			myScript = new File(myWorkPath+"/MT-InDesign2Word.jsx")
			
			if (!myScript.exists) {
				myScript = new File(myWorkPath+"/MT-InDesign2Word.jsxbin")
				}
			
			if (myScript.exists) {app.doScript(myScript, ScriptLanguage.javascript)}
				else {
					MTUI.alert(MTUI.localize(St_Mes9) + "MT-InDesign2Word"+MessageCC, 'MT-Script', false, 'error')
					}
				
		} else {MTUI.alert(MTUI.localize(St_Mes10), 'MT-Script', false, 'error')}
	
	}

// Оба автономных входа, MT-Start и MT-Dialog, получают один путь к INI.
// Файлы хранятся в профиле InDesign, включая локаль, а не в общем APPDATA.
function MTStartPathKey(folder) {
    var path = String(folder.fsName).replace(/\\/g, '/').replace(/\/+$/, '');
    return Folder.fs === 'Windows' ? path.toLowerCase() : path;
}


function MTStartProfile(roaming) {
    var adobeRoot;
    if (Folder.fs === 'Windows') {
        if (!roaming || !roaming.exists) {
            throw Error(MTUI.text('The user roaming-data folder is unavailable.',
                'Папка данных пользователя Roaming недоступна.'));
        }
        adobeRoot = new Folder(roaming.fullName + '/Adobe/InDesign');
    } else {
        adobeRoot = new Folder('~/Library/Preferences/Adobe InDesign');
    }

    var location = app.scriptPreferences.scriptsFolder;
    if (!location || !location.fullName) {
        throw Error(MTUI.text('InDesign did not return a user Scripts folder.',
            'InDesign не вернул пользовательскую папку Scripts.'));
    }
    var scripts = new Folder(location.fullName);
    if (/^Scripts Panel$/i.test(Folder.decode(scripts.name))) scripts = scripts.parent;

    // Стандартные профили содержат каталог локали. Допускается и профиль,
    // в котором InDesign вернул Scripts непосредственно внутри Version X.Y.
    var locale = scripts && scripts.parent;
    var version = locale;
    var versionPattern = /^Version [0-9]+\.[0-9]+$/i;
    if (version && versionPattern.test(Folder.decode(version.name))) locale = null;
    else version = locale && locale.parent;

    var rootKey = MTStartPathKey(adobeRoot);
    if (!scripts || !scripts.exists || !/^Scripts$/i.test(Folder.decode(scripts.name)) ||
            !version || !version.parent || !versionPattern.test(Folder.decode(version.name)) ||
            (locale && !/^[a-z]{2,3}_[a-z]{2,3}$/i.test(Folder.decode(locale.name))) ||
            MTStartPathKey(version.parent) !== rootKey) {
        throw Error(MTUI.text('InDesign did not return its user profile Scripts folder: ',
            'InDesign не вернул папку Scripts своего пользовательского профиля: ') + location.fullName);
    }
    return {
        scripts: scripts,
        rootPrefix: rootKey + '/',
        version: MTStartPathKey(version).substring(rootKey.length + 1),
        locale: locale ? MTStartPathKey(locale).substring(MTStartPathKey(version).length + 1) : ''
    };
}


/** Внешние папки разрешены. Если путь проходит через другой профиль Adobe, останавливаем запуск. */
function MTCheckStartPackage(folder, profile) {
    var path = MTStartPathKey(folder);
    var foreignProfile;
    if (path.indexOf(profile.rootPrefix) === 0) {
        var parts = path.substring(profile.rootPrefix.length).split('/');
        if (!/^Version [0-9]+\.[0-9]+$/i.test(parts[0])) return;
        var anotherLocale = parts.length > 1 && /^[a-z]{2,3}_[a-z]{2,3}$/i.test(parts[1]) &&
            parts[1] !== profile.locale;
        foreignProfile = parts[0] !== profile.version || anotherLocale;
    } else {
        // Узнаваемый профиль другого пользователя тоже нельзя привязать к текущему.
        foreignProfile = /\/AppData\/Roaming\/Adobe\/InDesign\/Version [0-9]+\.[0-9]+(?:\/|$)/i.test(path) ||
            /\/Users\/[^\/]+\/Library\/Preferences\/Adobe InDesign\/Version [0-9]+\.[0-9]+(?:\/|$)/i.test(path);
    }
    if (foreignProfile) {
        throw Error(MTUI.text('The script folder belongs to a different InDesign profile: ',
            'Папка скриптов принадлежит другому профилю InDesign: ') + folder.fsName);
    }
}


// Рабочий путь регистрируется в mt-start.ini текущего профиля.

/** Читает единственный ScriptsPath в секции [MT-Script]; символы пути после первого = сохраняет. */
function MTParseStartIni(content) {
    var lines = content.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
    var section = '', value = null, i, line, match, pos, key;
    if (/\x00/.test(content))
        throw Error(MTUI.localize({en: 'mt-start.ini contains a NUL character.', ru: 'Файл mt-start.ini содержит нулевой символ.'}));
    for (i = 0; i < lines.length; i++) {
        line = lines[i].replace(/^[ \t]+|[ \t]+$/g, '');
        if (!line || /^[;#]/.test(line)) continue;
        match = /^\[([^\]]+)\][ \t]*(?:[;#].*)?$/.exec(line);
        if (match) { section = match[1].replace(/^[ \t]+|[ \t]+$/g, '').toLowerCase(); continue; }
        pos = line.indexOf('=');
        if (!section || line.charAt(0) === '[' || pos <= 0)
            throw Error(MTUI.localize({en: 'Invalid INI line in mt-start.ini: ', ru: 'Некорректная строка INI в mt-start.ini: '}) + (i + 1));
        key = line.substring(0, pos).replace(/^[ \t]+|[ \t]+$/g, '').toLowerCase();
        if (section !== 'mt-script' || key !== 'scriptspath') continue;
        if (value !== null)
            throw Error(MTUI.localize({en: 'Duplicate ScriptsPath in [MT-Script].', ru: 'Ключ ScriptsPath в секции [MT-Script] указан более одного раза.'}));
        value = line.substring(pos + 1).replace(/^[ \t]+|[ \t]+$/g, '');
    }
    if (value === null || value === '')
        throw Error(MTUI.localize({en: 'mt-start.ini must contain a nonempty ScriptsPath in [MT-Script].', ru: 'В mt-start.ini необходим непустой ScriptsPath в секции [MT-Script].'}));
    return value;
}

/** Читает UTF-8 INI и принимает только существующую папку с абсолютным путём. */
function MTReadScriptFolder() {
    var file = null, opened = false, content = '', problem = '', roaming, folder;
    try {
        roaming = Folder.userData;
        var profile = MTStartProfile(roaming);
        file = new File(profile.scripts.fullName + '/mt-start.ini');
        if (!file.exists)
            throw Error(MTUI.text('Run MT-Dialog from the desired MT-Script folder in this InDesign to register the path.',
                'Запустите MT-Dialog из нужной папки MT-Script в этом InDesign, чтобы зарегистрировать путь.'));
        // Far above a Windows path's size; also bounds a mistakenly selected large file.
        if (file.length > 128 * 1024)
            throw Error(MTUI.localize({en: 'mt-start.ini exceeds the 128 KiB limit.', ru: 'Размер mt-start.ini превышает предел 128 КиБ.'}));
        file.encoding = 'UTF-8';
        if (!file.open('r')) throw Error(file.error || 'open failed');
        opened = true;
        try {
            file.encoding = 'UTF-8';
            if (!file.seek(0, 0)) throw Error(file.error || 'seek failed');
            content = file.read(128 * 1024 + 1);
            if (file.error || !file.eof || content.length > 128 * 1024)
                throw Error(file.error || 'Incomplete or oversized mt-start.ini');
        } catch (readError) {
            problem = String(readError);
        } finally {
            try { if (!file.close()) problem += (problem ? '\n' : '') + (file.error || 'close failed'); }
            catch (closeError) { problem += (problem ? '\n' : '') + String(closeError); }
            opened = false;
        }
        if (problem) throw Error(problem);
        content = MTParseStartIni(content);
        if (!/^(?:[A-Za-z]:[\\\/]|[\\\/]{2}[^\\\/]+[\\\/][^\\\/]+|\/)/.test(content))
            throw Error(MTUI.localize({en: 'mt-start.ini contains a relative path.', ru: 'В mt-start.ini указан относительный путь.'}));
        // В INI хранится родной путь файловой системы: % в нём буквальный.
        folder = new Folder(content.replace(/%/g, '%25'));
        if (!folder.exists)
            throw Error(MTUI.localize({en: 'The script folder does not exist: ', ru: 'Папка скриптов не существует: '}) + content);
        return folder;
    } catch (pathError) {
        if (opened) { try { file.close(); } catch (ignoredClose) {} }
        throw Error(String(pathError) + (file ? '\n' + file.fsName : '') + '\n' + MTUI.localize(St_Mes1));
    }
}

/** Перечитывает зарегистрированный путь, язык глобального INI и подписи меню. Ничего не записывает. */
    function MTRefreshScriptPath(){
        MTUI.setLanguage('English');
        MTUI.configureNotifications({myContinueFlag:false}, null, null);
        myWorkPath=''; // A failed refresh must never reuse the preceding folder.
        var folder=MTReadScriptFolder(),i,ini,parsed,language;
        // Установщик подменяет чтение INI на фиксированный путь. Обе копии
        // проверяют профиль здесь, до загрузки настроек и запуска команды.
        MTCheckStartPackage(folder, MTStartProfile(Folder.userData));
        myWorkPath=folder.fsName;
        // Установщик может заранее экранировать этот путь в стартовой копии.
        if (myWorkPath === folder.fsName) myWorkPath = myWorkPath.replace(/%/g, '%25');
        MTUI.configureNotifications(null, folder, app.documents.length ? app.activeDocument : null);
        MTUI.loadFolder(folder);
        if(folder){ini=new File(folder.fullName+'/mtscript.ini');if(ini.exists){parsed=MTSettings.read(ini);language=MTSettings.get(parsed,'General','Language');
            if(/^(Russian|ru)$/i.test(language))$.locale='ru';else if(/^(English|en)$/i.test(language))$.locale='en';}}
        for(i=0;i<MTMenuActions.length;i++)if(MTMenuActions[i][0].isValid)MTMenuActions[i][0].title=MTUI.localize(MTMenuActions[i][1]);
        return myWorkPath!=='';
    }

/**
 * MTPrepareMenuInvoke().
 * Перед командой повторно проверяет путь к рабочим скриптам через MTRefreshScriptPath.
 * Возвращает true при готовности либо показывает объяснение и возвращает false. Проверка
 * открытого документа выполняется конкретным обработчиком меню; Dialog требует сохранённую публикацию.
 */
function MTPrepareMenuInvoke() {
    try {
        if (MTRefreshScriptPath()) return true;
        MTUI.alert(MTUI.localize(St_Mes1), 'MT-Script', true);
    } catch (error) { MTUI.alert(MTUI.errorText(error), 'MT-Script', true); }
    return false;
}

})();
