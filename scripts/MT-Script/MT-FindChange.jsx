#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
/* MT-FindChange. FileTools MTEF operations; the supplied UI and MTGate Convert flow are retained. */
(function () {
    // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
    var mtHostVersion = parseFloat(app.version);
    var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;

    // Модуль загружается рядом с выполняемым JSX только в тех версиях,
    // где этому скрипту нужен старый вариант операции.
    var MTCS4DocumentId, MTCS4ParentPage;
    if (mtIsCS4) {
        var mtLegacyFile = new File(new File($.fileName).parent.fullName + '/MT-Legacy.jsx');
        if (!mtLegacyFile.exists) {
            throw Error('Не найден модуль совместимости / Missing compatibility module: ' + mtLegacyFile.fsName);
        }
        var createLegacyTools = $.evalFile(mtLegacyFile);
        var mtLegacy = createLegacyTools(mtLegacyFile);
        MTCS4DocumentId = mtLegacy.documentId;
        MTCS4ParentPage = mtLegacy.parentPage;
    }



/* MT-UI-LANGUAGE-BEGIN */
function MTCreateUI(folder) {
    var pairs = [], pairByText = null, api = {ru: false, language: 'English'};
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
            parent = new Folder(parent.fullName || parent.fsName || String(parent));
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
        var key, pair, i;
        if (pairByText) {
            key = '$' + original;
            if (Object.prototype.hasOwnProperty.call(pairByText, key)) pair = pairByText[key];
        } else {
            for (i = 0; i < pairs.length; i++) {
                if (pairs[i][0] === original) { pair = pairs[i]; break; }
            }
        }
        if (pair) {
            pair[1] = safe(en);
            pair[2] = safe(russian);
        } else {
            pair = [original, safe(en), safe(russian)];
            pairs.push(pair);
            if (pairByText) {
                key = '$' + original;
                if (!Object.prototype.hasOwnProperty.call(pairByText, key)) pairByText[key] = pair;
            } else if (pairs.length >= 32) {
                // Keep the array order used by display. Index only larger batches of messages.
                pairByText = {};
                for (i = pairs.length - 1; i >= 0; i--) pairByText['$' + pairs[i][0]] = pairs[i];
            }
        }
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
    // В CS4 уведомление до проверки публикации использует общие настройки.
    // Иначе обработка отказа может прочитать настройки одноимённого INDD.
    if (!mtIsCS4) {
        try { if (app.documents.length) notificationDocument = app.activeDocument; } catch (ignoredDocument) {}
    }
    function configureNotifications(values, scriptFolder, doc) {
        notificationEnabled = values ? values.myContinueFlag : undefined;
        if (scriptFolder) notificationScript = new File(scriptFolder.fullName + '/' + new File(notificationScript).name).fsName;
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
var MTUI = MTCreateUI(new File($.fileName).parent);

function MTUIMessage(value) {
    var raw = value === null || value === undefined ? '' : String(value), lines = raw.split(/\r\n|\r|\n/), i, j, k, pair, tail, pieces, translated, match;
    var known = [
        ['Open log: ', 'Не удалось открыть журнал: '],
        ['Write log: ', 'Не удалось записать журнал: '],
        ['Close log: ', 'Не удалось закрыть журнал: '],
        ['Cannot create log lock: ', 'Не удалось создать блокировку журнала: '],
        ['Log record exceeds 100 MiB.', 'Размер записи журнала превышает 100 МиБ.'],
        ['Cannot remove log backup: ', 'Не удалось удалить резервную копию журнала: '],
        ['Cannot rotate log: ', 'Не удалось выполнить ротацию журнала: '],
        ['Files retained: ', 'Файлы сохранены: '],
        ['Operation files retained: ', 'Файлы операции сохранены: '],
        ['Error code: ', 'Код ошибки: '],
        ['Expected file: ', 'Ожидаемый файл: '],
        ['Actual file: ', 'Фактический файл: ']
    ];
    var counters = [
        ['Submitted: ', 'Отправлено: '],
        ['Converted by MathType: ', 'Преобразовано MathType: '],
        ['Files overwritten: ', 'Перезаписано файлов: '],
        ['Links updated: ', 'Обновлено связей: '],
        ['Formatted: ', 'Оформлено: '],
        ['Not fully processed: ', 'Не обработано полностью: '],
        ['Skipped during preparation: ', 'Пропущено при подготовке: '],
        ['Candidates: ', 'Кандидатов: '],
        ['Extracted: ', 'Извлечено: '],
        ['Skipped: ', 'Пропущено: '],
        ['Errors: ', 'Ошибок: '],
        ['Replaced: ', 'Заменено: ']
    ];
    var headings = [
        ['Equation extraction: ', 'Извлечение формул: '],
        ['Conversion: ', 'Преобразование: ']
    ];
    function summaryPart(line) {
        var n, suffix;
        for (n = 0; n < counters.length; n++) {
            if (line.indexOf(counters[n][0]) === 0) suffix = line.substring(counters[n][0].length);
            else if (line.indexOf(counters[n][1]) === 0) suffix = line.substring(counters[n][1].length);
            else continue;
            if (/^\d+$/.test(suffix)) return [counters[n][0] + suffix, counters[n][1] + suffix];
        }
        for (n = 0; n < headings.length; n++)
            if (line === headings[n][0] || line === headings[n][1]) return headings[n];
        return null;
    }
    for (i = 0; i < lines.length; i++) {
        for (j = 0; j < known.length; j++) MTUI.prefix(lines[i], known[j][0], known[j][1]);
        pair = summaryPart(lines[i]);
        if (pair) MTUI.record(lines[i], pair[0], pair[1]);
        // Processing.Message can contain the same numeric summary joined with the original " | " delimiter.
        pieces = lines[i].split(' | '); translated = [[], []];
        if (pieces.length > 1) {
            for (j = 0; j < pieces.length; j++) {
                pair = summaryPart(pieces[j]);
                if (!pair) break;
                translated[0].push(pair[0]); translated[1].push(pair[1]);
            }
            if (j === pieces.length) MTUI.record(lines[i], translated[0].join(' | '), translated[1].join(' | '));
        }
        match = /^(?:Find\/Change: requested (\d+); replaced (\d+); layout applied (\d+); failed (\d+); warnings (\d+)|Поиск\/замена: отправлено (\d+); заменено (\d+); оформлено (\d+); ошибок (\d+); предупреждений (\d+))(?=$|\s)/.exec(lines[i]);
        if (match) {
            k = match[1] === undefined ? 6 : 1;
            MTUI.record(match[0], 'Find/Change: requested ' + match[k] + '; replaced ' + match[k + 1] + '; layout applied ' + match[k + 2] + '; failed ' + match[k + 3] + '; warnings ' + match[k + 4],
                'Поиск/замена: отправлено ' + match[k] + '; заменено ' + match[k + 1] + '; оформлено ' + match[k + 2] + '; ошибок ' + match[k + 3] + '; предупреждений ' + match[k + 4]);
        }
        match = /^(?:Unembed: candidates (\d+); extracted (\d+); skipped (\d+); remarks (\d+)|Unembed: кандидатов (\d+); извлечено (\d+); пропущено (\d+); замечаний (\d+))(?=$|\s)/.exec(lines[i]);
        if (match) {
            k = match[1] === undefined ? 5 : 1;
            MTUI.record(match[0], 'Unembed: candidates ' + match[k] + '; extracted ' + match[k + 1] + '; skipped ' + match[k + 2] + '; remarks ' + match[k + 3],
                'Unembed: кандидатов ' + match[k] + '; извлечено ' + match[k + 1] + '; пропущено ' + match[k + 2] + '; замечаний ' + match[k + 3]);
        }
        // Register complete diagnostic lines; never replace a generic word in a path or filename.
        for (j = 0; j < 2; j++) {
            pair = j === 0 ? ['Log: ', 'Журнал: '] : ['Baseline: ', 'Базовая линия: '];
            if (lines[i].indexOf(pair[0]) === 0) tail = lines[i].substring(pair[0].length);
            else if (lines[i].indexOf(pair[1]) === 0) tail = lines[i].substring(pair[1].length);
            else continue;
            for (k = 0; k < known.length; k++) MTUI.prefix(tail, known[k][0], known[k][1]);
            tail = MTUI.display(tail);
            MTUI.record(lines[i], pair[0] + tail, pair[1] + tail);
        }
    }
    return MTUI.display(raw);
}

/* MT-UI-LANGUAGE-END */
// Link.filePath и пути пакета MTGate хранятся в формате ОС. Перед
// созданием File/Folder в CS4 защищаем буквальный процент. URI готового
// объекта уже экранирован и передаётся в File в неизменном виде.
function cs4FindNativePath(path) {
    return path && path.fullName ? path.fullName : String(path).replace(/%/g, '%25');
}


/* Local infrastructure shared by both Find/Change scripts. */
function MTFindShared(scriptFile, requestId) {
    var scriptFolder = new File(scriptFile).parent;
    var gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
    var iniFile = new File(gateFolder.fullName + '/MTGate.ini'), requestState;
    function gateRequestState() {
        if (!requestState)
            requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
        return requestState;
    }
    var logAllows = MTCreatePublicationLogFilter(scriptFile);
    var journal = null, palette = null, lastPaint = 0, phaseText, pathText, bar, cancelButton;
    var cancelRequested = false, cancellationAllowed = true, progressFailed = false;
    var state = $.global[MTGateSessionKey(scriptFile)];
    function token() { return new Date().getTime().toString(36) + '-' + Math.floor(Math.random()*2147483647).toString(36); }
    if (!state) {
        state = {id:token(), pending:null, completed:{}, order:[]};
        $.global[MTGateSessionKey(scriptFile)] = state;
    }
    function utcNow() {
        var d = new Date();
        function pad(n) { return n < 10 ? '0'+n : String(n); }
        return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+':'+pad(d.getUTCSeconds())+'Z';
    }
    function scalar(v) {
        var s = String(v === undefined || v === null ? '' : v);
        if (/[\r\n\x00]/.test(s)) throw MTUI.prefix(Error('INI value contains a line break or NUL'), "INI value contains a line break or NUL", "Значение INI содержит перевод строки или NUL");
        return s;
    }
    function pathKey(f) {
        var s = (mtIsCS4 ? (f.fsName || new File(cs4FindNativePath(f)).fsName) :
            new File(f.fsName || String(f)).fsName).replace(/\\/g,'/');
        // Decode native filesystem characters before folding; do not fold percent-encoded URI bytes.
        return File.fs === 'Windows' ? s.replace(/[А-ЯЁ]/g,function(c) {
            return c === 'Ё' ? 'ё' : String.fromCharCode(c.charCodeAt(0)+32);
        }).toLowerCase() : s;
    }
    function readText(file) {
        var f = new File(file.fullName || String(file)), first, skip = 0, little = true;
        var encoding = 'CP1251', result = '', raw, chars, i, remaining;
        f.encoding = 'BINARY';
        if (!f.open('r')) throw MTUI.prefix(Error('Cannot read: '+f.fsName+'; '+f.error), "Cannot read: ", "Не удалось прочитать: ");
        try {
            f.encoding = 'BINARY'; f.seek(0,0); first = f.read(4);
            if (first.substr(0,2) === '\xFF\xFE') { encoding='UTF16'; skip=2; }
            else if (first.substr(0,2) === '\xFE\xFF') { encoding='UTF16'; skip=2; little=false; }
            else if (first.substr(0,3) === '\xEF\xBB\xBF') { encoding='UTF-8'; skip=3; }
            else if (first.length>1 && first.charCodeAt(1)===0) encoding='UTF16';
            else if (first.length>1 && first.charCodeAt(0)===0) { encoding='UTF16'; little=false; }
            if (encoding === 'UTF16') {
                remaining = f.length-skip;
                if (remaining%2) throw MTUI.prefix(Error('Incomplete UTF-16 file: '+f.fsName), "Incomplete UTF-16 file: ", "Неполный файл UTF-16: ");
                if (!f.seek(skip,0)) throw MTUI.prefix(Error('Cannot seek: '+f.fsName), "Cannot seek: ", "Не удалось перейти к позиции в файле: ");
                while (remaining) {
                    raw=f.read(Math.min(8192,remaining));
                    if (!raw || raw.length%2 || f.error) throw MTUI.prefix(Error('Incomplete read: '+f.fsName), "Incomplete read: ", "Неполное чтение: ");
                    chars=[];
                    for (i=0;i<raw.length;i+=2) chars.push(String.fromCharCode(little ?
                        (raw.charCodeAt(i)&255)+((raw.charCodeAt(i+1)&255)<<8) :
                        ((raw.charCodeAt(i)&255)<<8)+(raw.charCodeAt(i+1)&255)));
                    result+=chars.join(''); remaining-=raw.length;
                }
            } else {
                if (!File.isEncodingAvailable(encoding)) throw MTUI.prefix(Error('Unsupported encoding: '+encoding), "Unsupported encoding: ", "Неподдерживаемая кодировка: ");
                f.encoding=encoding;
                if (!f.seek(skip,0)) throw MTUI.prefix(Error('Cannot seek: '+f.fsName), "Cannot seek: ", "Не удалось перейти к позиции в файле: ");
                result=f.read();
                if (f.error || typeof result!=='string') throw MTUI.prefix(Error('Cannot read text: '+f.fsName), "Cannot read text: ", "Не удалось прочитать текст: ");
            }
        } finally { f.close(); }
        return result.replace(/^\uFEFF/,'');
    }
    function parse(text, strict) {
        var lines=String(text).replace(/^\uFEFF/,'').split(/\r\n|\n|\r/);
        var p={lines:lines,values:{},isIni:false,canMarkCompletion:true}, section='', sections={}, i, s, m, pos, key, v;
        for (i=0;i<lines.length;i++) {
            s=lines[i].replace(/^\s+|\s+$/g,'');
            if (!s || /^[;#]/.test(s)) continue;
            m=/^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
            if (m) {
                section=m[1].replace(/^\s+|\s+$/g,'').toLowerCase();
                if (strict && sections['$'+section]) throw MTUI.prefix(Error('Duplicate INI section: '+section), "Duplicate INI section: ", "Повторяющаяся секция INI: ");
                if (section.indexOf('/')>=0) p.canMarkCompletion=false;
                sections['$'+section]=true; p.isIni=true; continue;
            }
            pos=lines[i].indexOf('=');
            // EditEq and NewEq check duplicates using section + '/' + key.
            if (pos>=0 && (!section || lines[i].substr(0,pos).indexOf('/')>=0)) p.canMarkCompletion=false;
            if (!section || pos<0) continue;
            key='$'+section+'\n'+lines[i].substr(0,pos).replace(/^\s+|\s+$/g,'').toLowerCase();
            if (strict && p.values.hasOwnProperty(key)) throw MTUI.prefix(Error('Duplicate INI key: '+key), "Duplicate INI key: ", "Повторяющийся ключ INI: ");
            v=lines[i].substr(pos+1).replace(/^\s+|\s+$/g,'');
            if (v.length>=2 && ((v.charAt(0)==='"' && v.charAt(v.length-1)==='"') ||
                (v.charAt(0)==="'" && v.charAt(v.length-1)==="'"))) v=v.substring(1,v.length-1);
            p.values[key]=v;
        }
        return p;
    }
    function get(p,section,key,required) {
        var v=p.values['$'+section.toLowerCase()+'\n'+key.toLowerCase()];
        if (required && (v===undefined || v==='')) throw MTUI.prefix(Error('Missing INI value: '+section+'/'+key), "Missing INI value: ", "Отсутствует значение INI: ");
        return v===undefined ? '' : String(v);
    }
    function set(lines,sectionName,keyName,value) {
        var section='', i, m, s, pos, first=-1, insert=-1;
        value=scalar(value);
        for (i=0;i<lines.length;i++) {
            s=String(lines[i]).replace(/^\s+|\s+$/g,''); m=/^\[([^\]]+)\]/.exec(s);
            if (m) section=m[1].replace(/^\s+|\s+$/g,'').toLowerCase();
            if (section!==sectionName.toLowerCase()) continue;
            insert=i+1; pos=lines[i].indexOf('=');
            if (m || /^[;#]/.test(s) || pos<0 || lines[i].substr(0,pos).replace(/^\s+|\s+$/g,'').toLowerCase()!==keyName.toLowerCase()) continue;
            if (first<0) { lines[i]=keyName+'='+value; first=i; }
            else { lines.splice(i,1); i--; insert--; }
        }
        if (first>=0) return;
        if (insert<0) lines.push('', '['+sectionName+']', keyName+'='+value);
        else lines.splice(insert,0,keyName+'='+value);
    }
    function finish(lines) { return lines.join('\r\n').replace(/(?:\r\n)*$/,'\r\n'); }
    function writeText(file,text,backup,packetId) {
        var f=new File(file.fullName || String(file)), stamp=token();
        var temp=new File(f.fullName+'.mt-tmp-'+stamp), rollback=new File(f.fullName+'.mt-rollback-'+stamp);
        var existed=f.exists, moved=false, installed=false, i, j, code, bytes, error;
        text=String(text);
        if (!f.parent.exists) throw MTUI.prefix(Error('Folder missing: '+f.parent.fsName), "Folder missing: ", "Папка отсутствует: ");
        if (file===iniFile) gateRequestState().invalidate(iniFile,packetId);
        try {
            temp.encoding='BINARY'; if (!temp.open('w')) throw MTUI.prefix(Error('Cannot write: '+temp.fsName), "Cannot write: ", "Не удалось записать: ");
            try {
                if (!temp.write('\xFF\xFE')) throw MTUI.prefix(Error('Cannot write UTF-16 BOM'), "Cannot write UTF-16 BOM", "Не удалось записать маркер UTF-16 BOM");
                for (i=0;i<text.length;i+=2048) {
                    bytes=[];
                    for (j=i;j<Math.min(i+2048,text.length);j++) { code=text.charCodeAt(j); bytes.push(String.fromCharCode(code&255,code>>>8)); }
                    if (!temp.write(bytes.join('')) || temp.error) throw MTUI.prefix(Error('Cannot write: '+temp.fsName+'; '+temp.error), "Cannot write: ", "Не удалось записать: ");
                }
            } finally { if (!temp.close()) throw MTUI.prefix(Error('Cannot close: '+temp.fsName), "Cannot close: ", "Не удалось закрыть: "); }
            bytes=null;
            if (readText(temp)!==text) throw MTUI.prefix(Error('Written text verification failed: '+temp.fsName), "Written text verification failed: ", "Проверка записанного текста не выполнена: ");
            if (backup && existed && !f.copy(f.fullName+'.bak')) throw MTUI.prefix(Error('Cannot create backup: '+f.fsName), "Cannot create backup: ", "Не удалось создать резервную копию: ");
            if (existed) {
                if (!new File(f.fullName).rename(rollback.name)) throw MTUI.prefix(Error('Cannot replace: '+f.fsName), "Cannot replace: ", "Не удалось заменить: ");
                moved=true;
            }
            if (!new File(temp.fullName).rename(f.name)) throw MTUI.prefix(Error('Cannot install: '+f.fsName), "Cannot install: ", "Не удалось установить: ");
            installed=true;
        } catch (e) {
            error=String(e.message || e);
            if (installed && !new File(f.fullName).remove()) error+='; cannot remove incomplete target';
            if (moved && !new File(rollback.fullName).rename(f.name)) error+='; restore from '+rollback.fsName;
            throw Error(error);
        } finally {
            if (new File(temp.fullName).exists) new File(temp.fullName).remove();
            if (installed && moved) new File(rollback.fullName).remove();
        }
    }
    function readIni() {
        if (!iniFile.exists) throw MTUI.prefix(Error('MTGate.ini is missing'), "MTGate.ini is missing", "MTGate.ini отсутствует");
        var p=parse(readText(iniFile),true);
        if (!p.isIni) throw MTUI.prefix(Error('Invalid MTGate.ini'), "Invalid MTGate.ini", "Некорректный MTGate.ini");
        return p;
    }
    function writeProcessing(id,values) {
        // A fresh read preserves all MTGate result sections written after preparation.
        var p=readIni(), lines=p.lines, out=[], inside=false, inserted=false, i, m, k;
        if (get(p,'Command','RequestId',true)!==id || get(p,'Processing','RequestId',true)!==id) throw MTUI.prefix(Error('Request changed; Processing retained'), "Request changed; Processing retained", "Запрос изменился; данные обработки сохранены");
        var certify = p.canMarkCompletion && get(p,'Command','ProtocolVersion',false)==='1' &&
            /^(Succeeded|Warning|Failed|Cancelled|LaunchFailed)$/i.test(values.Status), keys = {'$requestid':true};
        function append() {
            out.push('[Processing]','RequestId='+id);
            for (k in values) {
                if (!values.hasOwnProperty(k)) continue;
                if (certify) {
                    var key='$'+k.toLowerCase();
                    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(k) || keys[key]) certify=false;
                    else keys[key]=true;
                }
                out.push(k+'='+scalar(values[k]));
            }
            out.push(''); inserted=true;
        }
        for (i=0;i<lines.length;i++) {
            m=/^\s*\[([^\]]+)\]/.exec(lines[i]);
            if (m) {
                // The status writer accepts a wider header syntax than the strict reader.
                if (certify && m[0].length!==lines[i].length) certify=false;
                inside=m[1].replace(/^\s+|\s+$/g,'').toLowerCase()==='processing';
                if (inside) { append(); continue; }
            }
            if (!inside) out.push(lines[i]);
        }
        if (!inserted) append();
        writeText(iniFile,finish(out),false,id);
        if (certify) gateRequestState().markComplete(iniFile,id,values.Status,
            get(p,'Result','RequestId',false),get(p,'Result','Status',false),get(p,'Result','ErrorCode',false),
            undefined,{write:log});
    }
    function releaseLock(id) {
        var folder=new Folder(gateFolder.fullName+'/MTGate.lock'), owner=new File(folder.fullName+'/Owner.txt');
        if (!folder.exists) return;
        if (!owner.exists || readText(owner).replace(/^\s+|\s+$/g,'')!==id) throw MTUI.prefix(Error('MTGate.lock owner mismatch; lock retained'), "MTGate.lock owner mismatch; lock retained", "Владелец MTGate.lock не совпадает; блокировка сохранена");
        if (!owner.remove() || !folder.remove()) throw MTUI.prefix(Error('Cannot release MTGate.lock'), "Cannot release MTGate.lock", "Не удалось освободить MTGate.lock");
    }
    function acquireLock(id) {
        var claim=new Folder(gateFolder.fullName+'/MTGate.claim-'+id), folder=new Folder(gateFolder.fullName+'/MTGate.lock');
        if (folder.exists) throw MTUI.prefix(Error('MTGate is busy; finish the previous request'), "MTGate is busy; finish the previous request", "MTGate занят; завершите предыдущий запрос");
        if (!claim.create()) throw MTUI.prefix(Error('Cannot create MTGate lock'), "Cannot create MTGate lock", "Не удалось создать блокировку MTGate");
        if (!claim.rename('MTGate.lock')) { claim.remove(); throw MTUI.prefix(Error('MTGate lock is busy'), "MTGate lock is busy", "Блокировка MTGate занята"); }
        try { writeText(new File(folder.fullName+'/Owner.txt'),id,false); }
        catch (e) { new File(folder.fullName+'/Owner.txt').remove(); folder.remove(); throw e; }
    }
    function log(level,action,subject,detail) {
        if (!journal || !logAllows(level, action)) return;
        var f=new File(journal.fullName);
        try {
            f.encoding='UTF-8';
            if (f.open('a')) f.writeln(utcNow()+' ['+new File(scriptFile).name+'] ['+level+'] [run='+requestId+'] '+action+' | '+
                String(subject || '').replace(/[\r\n]/g,' ')+' | '+String(detail || '').replace(/\r/g,'\\r').replace(/\n/g,'\\n'));
        } catch (_) {} finally { try { f.close(); } catch (ignored) {} }
    }
    // One timing record per run keeps instrumentation out of the per-formula journal.
    function makePerf(enabled, action) {
        function now() { return enabled ? new Date().getTime() : 0; }
        var started=now(), phaseStarted=started, current='setup', order=[], totals={};
        function add(name, since, until) {
            if (!enabled) return;
            if (!totals[name]) { totals[name]={ms:0,calls:0}; order.push(name); }
            totals[name].ms+=Math.max(0,(until === undefined ? now() : until)-since);
            totals[name].calls++;
        }
        function phase(name) {
            if (!enabled) return;
            var at=now();
            add(current,phaseStarted,at);
            current=name; phaseStarted=at;
        }
        function report(id, status, detail) {
            if (!enabled) return;
            var at=now(), key, i, entry;
            var fields=['request_id='+(id || requestId),'status='+status,'total_ms='+Math.max(0,at-started)];
            add(current,phaseStarted,at);
            for (i=0;i<order.length;i++) {
                key=order[i]; entry=totals[key];
                fields.push(key+'_ms='+entry.ms,key+'_calls='+entry.calls);
            }
            log('PERF',action,'',fields.join('; ')+(detail ? '; '+detail : ''));
        }
        return {now:now,add:add,phase:phase,report:report};
    }
    function failProgress(error) {
        progressFailed=true;
        progress.close();
        try { log('WARNING','PROGRESS_UI','',String(error.message || error)); } catch (_) {}
    }
    function requestCancel() {
        if (!cancellationAllowed || cancelRequested) return;
        cancelRequested = true;
        try {
            if (cancelButton) cancelButton.enabled = false;
            if (phaseText) phaseText.text = MTUI.text('Stopping after the current operation…',
                'Остановка после текущей операции…');
        } catch (uiError) { failProgress(uiError); }
    }
    var progress={
        update:function(stage,n,total,subject,force) {
            if (progressFailed) return;
            try {
                var now=new Date().getTime();
                if (!palette) {
                    var window=new Window('palette','MT-Script');
                    palette=window; window.orientation='column';
                    phaseText=window.add('statictext',undefined,''); phaseText.preferredSize.width=500;
                    bar=window.add('progressbar',undefined,0,100); bar.preferredSize=[500,18];
                    pathText=window.add('statictext',undefined,''); pathText.preferredSize.width=500;
                    cancelButton=window.add('button',undefined,MTUI.text('Cancel','Отмена'));
                    cancelButton.enabled=cancellationAllowed && !cancelRequested;
                    cancelButton.onClick=function() { if (palette===window) requestCancel(); };
                    window.onClose=function() {
                        if (palette!==window) return true;
                        requestCancel();
                        return false;
                    };
                    window.show(); lastPaint=0;
                    if (palette!==window) return;
                }
                if (!force && now-lastPaint<100 && n!==total) return;
                if (!cancelRequested || !cancellationAllowed) phaseText.text=MTUI.display(String(stage))+(total ? ' '+n+'/'+total : '');
                bar.value=total ? Math.min(100,100*n/total) : 0;
                pathText.text=MTUI.display(String(subject || '')); palette.update(); lastPaint=now;
            } catch (uiError) { failProgress(uiError); }
        },
        cancelled:function() { return cancelRequested; },
        lockCancellation:function() {
            cancellationAllowed=false;
            try { if (cancelButton) cancelButton.enabled=false; }
            catch (uiError) { failProgress(uiError); }
        },
        close:function() {
            var window=palette;
            palette=null; phaseText=null; pathText=null; bar=null; cancelButton=null;
            if (window) try { window.close(); } catch (_) {}
        }
    };
    return {scriptFolder:scriptFolder,gateFolder:gateFolder,iniFile:iniFile,state:state,requestId:requestId,
        token:token,utcNow:utcNow,scalar:scalar,pathKey:pathKey,readText:readText,writeText:writeText,
        parse:parse,get:get,set:set,finish:finish,readIni:readIni,writeProcessing:writeProcessing,
        acquireLock:acquireLock,releaseLock:releaseLock,log:log,progress:progress,logAllows:logAllows,perf:makePerf,
        isPreviousComplete:function() { return gateRequestState().isComplete(iniFile); },
        bind:function(doc) { journal=new File(doc.filePath.fullName+'/mt-script.log'); }};
}

/* Find/Change dialog. No file writes or equation processing. ExtendScript / ES3. */
var MTFindUI = (function () {
    var styles = [['Any style', 30], ['Math', 31], ['Text', 1], ['Function', 2],
        ['Variable', 3], ['Greek-Symbol', 32], ['Vector-Matrix', 7], ['User1', 9],
        ['User2', 10], ['Another style', 33]];
    var sizes = [['Any size', -1], ['Full', 10], ['Subscript', 11], ['Sub Subscript', 12],
        ['Symbol', 13], ['Sub Symbol', 14], ['User1', -2], ['User2', -3], ['Another size', -4]];
    var templates = ['ANGLE', 'PAREN', 'BRACE', 'BRACK', 'BAR', 'DBAR', 'FLOOR',
        'CEILING', 'OBRACK', 'INTERVAL', 'ROOT', 'FRACK', 'UBAR', 'OBAR', 'ARROW',
        'INTEG', 'SUM', 'PROD', 'COPROD', 'UNION', 'INTER', 'INTOR', 'SUMOP', 'LIM',
        'HBRACE', 'HBRACK', 'LDIV', 'SUB', 'SUP', 'SUBSUP', 'DIRAC', 'VEC', 'TILDE',
        'HAT', 'ARC', 'JSTATUS', 'STRIKE', 'BOX'];

    function russian(language) {
        return MTUI.ru;
    }
    function enums(language) {
        var ru = russian(language), style = [], size = [], template = [], i;
        var styleRu = ['Любой стиль', 'Математика', 'Текст', 'Функция', 'Переменная', 'Греческие символы', 'Вектор и матрица', 'Пользовательский 1', 'Пользовательский 2', 'Другой стиль'];
        var sizeRu = ['Любой размер', 'Основной', 'Индекс', 'Второй индекс', 'Символ', 'Малый символ', 'Пользовательский 1', 'Пользовательский 2', 'Другой размер'];
        for (i = 0; i < styles.length; i++) style.push([ru ? styleRu[i] : styles[i][0], styles[i][1]]);
        for (i = 0; i < sizes.length; i++) size.push([ru ? sizeRu[i] : sizes[i][0], sizes[i][1]]);
        if (ru) { style[0][0] = 'Любой стиль'; style[9][0] = 'Другой стиль';
            size[0][0] = 'Любой размер'; size[8][0] = 'Другой размер'; }
        template.push([ru ? 'В любых и без шаблонов' : 'Any template or no template', -2]);
        template.push([ru ? 'Вне шаблонов' : 'Outside templates', -1]);
        for (i = 0; i < templates.length; i++) template.push([templates[i], i]);
        return {style:style, size:size, template:template};
    }
    function defaults() {
        return {Location:[30, 50], LocationXGreek:0, txtFind:'', fnStyleF:0, rcSizeF:0,
            tmTypeF:0, txtChange:'', fnStyleCh:1, rcSizeCh:0, tmTypeCh:0, rcAnotherSIZE:0,
            resetNudge:false, grepSearch:false, clearEmbell:false, resetSmallLarge:false,
            clearAnotherSIZE:false, MathTypePath:''};
    }
    function validIndex(value, minimum, maximum, fallback) {
        var n;
        if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return fallback;
        n = Number(value);
        return isFinite(n) && n === Math.floor(n) && n >= minimum && n <= maximum ? n : fallback;
    }
    function bool(value) { return value === true || value === 1 || value === '1' || value === 'true'; }
    function normalise(previous) {
        var v = defaults(), p = previous || {}, i, keys;
        v.txtFind = p.txtFind === undefined || p.txtFind === null ? '' : String(p.txtFind);
        v.txtChange = p.txtChange === undefined || p.txtChange === null ? '' : String(p.txtChange);
        v.fnStyleF = validIndex(p.fnStyleF, 0, styles.length - 1, v.fnStyleF);
        v.fnStyleCh = validIndex(p.fnStyleCh, 0, styles.length - 2, v.fnStyleCh);
        v.rcSizeF = validIndex(p.rcSizeF, 0, sizes.length - 1, v.rcSizeF);
        v.rcSizeCh = validIndex(p.rcSizeCh, 0, sizes.length - 2, v.rcSizeCh);
        v.rcAnotherSIZE = validIndex(p.rcAnotherSIZE, 0, sizes.length - 3, v.rcAnotherSIZE);
        v.tmTypeF = validIndex(p.tmTypeF, 0, templates.length + 1, v.tmTypeF);
        v.tmTypeCh = validIndex(p.tmTypeCh, 0, templates.length + 1, v.tmTypeCh);
        keys = ['resetNudge', 'grepSearch', 'clearEmbell', 'resetSmallLarge', 'clearAnotherSIZE'];
        for (i = 0; i < keys.length; i++) v[keys[i]] = bool(p[keys[i]]);
        if (p.Location && p.Location.length === 2 &&
            isFinite(Number(p.Location[0])) && isFinite(Number(p.Location[1])))
            v.Location = [Number(p.Location[0]), Number(p.Location[1])];
        if (p.LocationXGreek !== undefined && p.LocationXGreek !== null && isFinite(Number(p.LocationXGreek)))
            v.LocationXGreek = Number(p.LocationXGreek);
        v.MathTypePath = p.MathTypePath === undefined || p.MathTypePath === null ? '' : String(p.MathTypePath);
        return v;
    }

    function greek(location, title) {
        var out = ['', 0];
        var lower = [0x03B1,0x03B2,0x03C7,0x03B4,0x03B5,0x03D5,0x03B3,0x03B7,0x03B9,0x03C6,0x03BA,0x03BB,0x03BC,0x03BD,0x03BF,0x03C0,0x03B8,0x03C1,0x03C3,0x03C4,0x03C5,0x03D6,0x03C9,0x03BE,0x03C8,0x03C6,0x03D1,0x03C2];
        var upper = [0x0391,0x0392,0x03A7,0x0394,0x0395,0x03A6,0x0393,0x0397,0x0399,0x039A,0x039B,0x039C,0x039D,0x039F,0x03A0,0x0398,0x03A1,0x03A3,0x03A4,0x03A5,0x03A9,0x039E,0x03A8,0x0396];
        var symbol = [0x2200,0x2203,0x220D,0x002B,0x2212,0x2245,0x2234,0x22A5,0xF8E5,0x2032,0x2264,0x221E,0x2194,0x2190,0x2191,0x2192,0x2193,0x00B0,0x00B1,0x2033,0x2265,0x00D7,0x221D,0x2202,0x2022,0x00F7,0x2260,0x2261];
        symbol.push(0x2248,0x2026,0x21B5,0x2135,0x2111,0x211C,0x2118,0x2297,0x2295,0x2205,0x2229,0x222A,0x2283,0x2287,0x2284,0x2282,0x2286,0x2208,0x2209,0x2220);
        symbol.push(0x2207,0x00AE,0x00A9,0x2122,0x220F,0x221A,0x22C5,0x00AC,0x2227,0x2228,0x21D4,0x21D0,0x21D1,0x21D2,0x21D3,0x22C4,0x2211,0x222B);
        var extra = [0x2243,0x22B2,0x226A,0x22B3,0x226B,0x225C,0x2259,0x2250,0x2210,0x019B,0x2229,0x2127,0x2026,0x22EF,0x22EE,0x22F0,0x22F1,0x2225,0x2235,0x2221,0x2222,0x222A,0x25B3,0x2197,0x2199,0xEB05,0x2198,0x2196];
        extra.push(0xEB06,0x2035,0x21A6,0x2195,0x21D5,0x25CB,0x2299,0x227B,0x210F,0x2113,0x2213,0x227A,0x21C4,0x21CC,0x211D,0x2124,0x2102,0x211A,0x2115,0x301A,0x301B,0x0160,0x00DD,0x00DE,0x00D0,0x0161,0x00FD,0x00FE);
        extra.push(0x00F0,0x00BD,0x00BC,0x00BE,0x2044,0x00A6,0x02DD,0x02D8,0x02C7,0x02DA,0x02DB);
        var all = [lower, upper, symbol, extra], win = new Window('dialog', 'MT-Script'), panel, row, button, i, j;
        var font = ScriptUI.newFont('Times New Roman', ScriptUI.FontStyle.REGULAR, 22);
        win.location = location;
        win.margins = 5; win.spacing = 1;
        panel = win.add('panel'); panel.orientation = 'column'; panel.alignChildren = 'left';
        panel.margins = 5; panel.spacing = 1;
        function choose() { out[0] = this.text; win.close(1); }
        for (i = 0; i < all.length; i++) for (j = 0; j < all[i].length; j++) {
            if (j % 17 === 0) { row = panel.add('group'); row.orientation = 'row'; row.margins = 0; row.spacing = 1; }
            button = row.add('button', undefined, String.fromCharCode(all[i][j]));
            button.graphics.font = font; button.preferredSize = [30, 30]; button.onClick = choose;
        }
        win.onClose = function () { out[1] = win.location[0]; };
        win.show();
        return out;
    }

    function show(previous, currentFound, remaining, queued, options) {
        options = options || {};
        var ru = russian(options.language), values = normalise(previous), table = enums(options.language);
        var originalFormat = String(options.format || '.eps').toLowerCase();
        var originalPref = options.pref === undefined || options.pref === null ? '' : String(options.pref);
        var format = originalFormat, pref = originalPref, lastPref = String(options.lastPref || '');
        var folder = options.scriptFolder || new File($.fileName).parent;
        var action = 'Cancel', win = new Window('dialog', 'MT-Script'), fpanel, cpanel, row, buttons;
        var font = ScriptUI.newFont('Times New Roman', ScriptUI.FontStyle.REGULAR, 18);
        var find, change, greekFind, greekChange, findStyle, findSize, findTemplate, replaceStyle, replaceSize,
            replaceTemplate, useGrep, nudge, embell, smaller, other, otherSize, prefButton, eps, wmf, gif,
            findButton, changeButton, nextButton, allButton, advancedButton, applyPrepared, cancelButton;
        if (!/^\.(eps|wmf|gif)$/.test(format)) throw new Error(ru ? 'Неверный формат формулы: ' + format : 'Invalid equation format: ' + format);
        function t(en, russianText) { return MTUI.text(en, russianText); }
        function group(parent) { var g = parent.add('group'); g.orientation = 'row'; return g; }
        function list(parent, label, items, first, end, selected, width) {
            var g = group(parent), d = g.add('statictext', undefined, label), control, i;
            d.alignment = 'left'; control = g.add('dropdownlist'); control.preferredSize.width = width;
            control.indent = 10;
            for (i = first; i < end; i++) control.add('item', items[i][0]);
            control.selection = selected;
            return control;
        }
        function selected(control, fallback) {
            return control.selection ? validIndex(control.selection.index, 0, control.items.length - 1, fallback) : fallback;
        }
        win.location = values.Location;
        fpanel = win.add('panel'); fpanel.alignChildren = 'right'; fpanel.orientation = 'column';
        row = group(fpanel); row.add('statictext', undefined, t('Find', 'Найти'));
        find = row.add('edittext', undefined, values.txtFind); find.characters = 23;
        var width = find.preferredSize.width;
        greekFind = row.add('button', undefined, '\u03B1'); greekFind.graphics.font = font;
        greekFind.preferredSize.width -= Math.floor(greekFind.preferredSize.width / 2);
        findStyle = list(fpanel, t('Text Styles', 'Стиль текста'), table.style, 0, table.style.length, values.fnStyleF, width);
        findSize = list(fpanel, t('Size Styles', 'Стиль размера'), table.size, 0, table.size.length, values.rcSizeF, width);
        findTemplate = list(fpanel, t('Template Styles', 'Стиль шаблона'), table.template, 0, table.template.length, values.tmTypeF, width);
        findTemplate.itemSize = [350, 30]; findTemplate.minimumSize = [width, 35];
        var image, i, picturePath = folder.fullName === undefined ? String(folder) : folder.fullName;
        for (i = 2; i < table.template.length; i++) {
            image = new File(picturePath + '/Picts/3-' + (i - 2) + '.png');
            if (image.exists) findTemplate.items[i].image = image;
        }
        row = group(fpanel); useGrep = row.add('checkbox', undefined, t('Template search', 'Поиск по шаблону'));
        useGrep.value = values.grepSearch; row.enabled = false;
        cpanel = win.add('panel'); cpanel.alignChildren = 'right'; cpanel.orientation = 'column';
        row = group(cpanel); row.add('statictext', undefined, t('Change', 'Заменить'));
        change = row.add('edittext', undefined, values.txtChange); change.characters = 20;
        change.preferredSize.width = width;
        greekChange = row.add('button', undefined, '\u03B2'); greekChange.graphics.font = font;
        greekChange.preferredSize.width -= Math.floor(greekChange.preferredSize.width / 2);
        var replacementStyles = table.style.slice(0);
        replacementStyles[0] = [t('Keep original style', 'Сохранить исходный стиль'), 30];
        replaceStyle = list(cpanel, t('Text Styles', 'Стиль текста'), replacementStyles, 0, replacementStyles.length - 1, values.fnStyleCh, width);
        replaceSize = list(cpanel, t('Size Styles', 'Стиль размера'), table.size, 0, table.size.length - 1, values.rcSizeCh, width);
        replaceTemplate = list(cpanel, t('Template Styles', 'Стиль шаблона'), table.template, 0, table.template.length, values.tmTypeCh, width);
        replaceTemplate.parent.enabled = false;
        row = cpanel.add('group'); row.orientation = 'column'; row.alignChildren = 'left';
        nudge = row.add('checkbox', undefined, t('Reset All Nudge', 'Сбросить все смещения Nudge')); nudge.value = values.resetNudge;
        embell = row.add('checkbox', undefined, t('Clear Embell', 'Удалить украшения')); embell.value = values.clearEmbell;
        smaller = row.add('checkbox', undefined, t('Reset Smaller/Larger', 'Сбросить Smaller/Larger')); smaller.value = values.resetSmallLarge;
        row = group(cpanel); other = row.add('checkbox', undefined, t('Clear Other... sizes. Set to', 'Заменить размеры Other... на'));
        other.value = values.clearAnotherSIZE; otherSize = row.add('dropdownlist'); otherSize.preferredSize.width = width - 80;
        for (i = 1; i < table.size.length - 1; i++) otherSize.add('item', table.size[i][0]);
        otherSize.selection = values.rcAnotherSIZE; otherSize.enabled = other.value;
        other.onClick = function () { otherSize.enabled = other.value; };
        row = group(cpanel); row.add('statictext', undefined, t('Equations remaining - ', 'Формул осталось - ') + String(remaining));
        row.add('statictext', undefined, t('Queued changes - ', 'Подготовлено изменений - ') + String(queued));
        row = group(cpanel); prefButton = row.add('button'); prefButton.preferredSize.width = width + 100;
        function prefLabel() { prefButton.text = t('Preference file - ', 'Файл настроек - ') +
            (pref ? File.decode(new File(pref).name) : t('not selected', 'не выбран')); }
        prefLabel();
        prefButton.onClick = function () {
            var current = new File(pref), old = new File(lastPref), picked;
            if (pref && current.exists) picked = current.openDlg(t('Select a MathType preferences file', 'Выберите файл настроек MathType'), '*.eqp', false);
            else if (lastPref && old.exists) picked = old.openDlg(t('Select a MathType preferences file', 'Выберите файл настроек MathType'), '*.eqp', false);
            else picked = File.openDialog(t('Select a MathType preferences file', 'Выберите файл настроек MathType'), '*.eqp', false);
            if (picked) { pref = picked.fsName; lastPref = pref; prefLabel(); }
        };
        row = group(cpanel); var clearPref = row.add('button', undefined, t('Clear pref', 'Убрать файл'));
        clearPref.onClick = function () { pref = ''; prefLabel(); };
        eps = row.add('radiobutton', undefined, 'EPS'); wmf = row.add('radiobutton', undefined, 'WMF');
        gif = row.add('radiobutton', undefined, 'GIF');
        eps.value = format === '.eps'; wmf.value = format === '.wmf'; gif.value = format === '.gif';
        eps.onClick = function () { format = '.eps'; };
        wmf.onClick = function () { format = '.wmf'; };
        gif.onClick = function () { format = '.gif'; };
        buttons = group(win);
        row = buttons.add('group'); row.orientation = 'column';
        findButton = row.add('button', undefined, t('Find', 'Найти'));
        nextButton = row.add('button', undefined, t('Change/Find', 'Заменить/Найти'));
        row = buttons.add('group'); row.orientation = 'column';
        changeButton = row.add('button', undefined, t('Change', 'Заменить'));
        allButton = row.add('button', undefined, t('Change All', 'Заменить все'));
        row = win.add('group'); row.orientation = 'column';
        advancedButton = row.add('button', undefined, t('Advanced tools...', 'Расширенные инструменты…'));
        if (queued > 0) applyPrepared = row.add('button', undefined,
            t('Apply prepared changes', 'Применить подготовленные'));
        cancelButton = row.add('button', undefined, t('Cancel', 'Отмена'), {name:'cancel'});
        var buttonWidth = changeButton.preferredSize.width;
        buttonWidth += Math.floor(0.7 * buttonWidth);
        findButton.preferredSize.width = nextButton.preferredSize.width = changeButton.preferredSize.width =
            allButton.preferredSize.width = cancelButton.preferredSize.width = buttonWidth;
        changeButton.enabled = nextButton.enabled = !!currentFound;
        function updateText() { change.enabled = greekChange.enabled = find.text !== ''; }
        find.onChanging = updateText; updateText();
        function symbols(control, title) {
            var x = Math.max(0, win.location[0] + 20), y = Math.max(0, win.location[1] +
                control.parent.parent.location[1] + control.parent.location[1] + control.location[1] + 90);
            var picked = greek([x, y], title);
            if (picked[0]) { control.textselection = picked[0]; updateText(); }
            values.LocationXGreek = picked[1] - (win.location[0] + 20);
        }
        greekFind.onClick = function () { symbols(find, t("Symbols in 'Find'", "Символы в 'Найти'")); };
        greekChange.onClick = function () { symbols(change, t("Symbols in 'Change'", "Символы в 'Заменить'")); };
        function accept(command) {
            values.txtFind = String(find.text); values.txtChange = String(change.text);
            values.fnStyleF = selected(findStyle, values.fnStyleF);
            values.rcSizeF = selected(findSize, values.rcSizeF);
            values.tmTypeF = selected(findTemplate, values.tmTypeF);
            values.fnStyleCh = selected(replaceStyle, values.fnStyleCh);
            values.rcSizeCh = selected(replaceSize, values.rcSizeCh);
            values.tmTypeCh = selected(replaceTemplate, values.tmTypeCh);
            values.rcAnotherSIZE = selected(otherSize, values.rcAnotherSIZE);
            values.resetNudge = nudge.value; values.clearEmbell = embell.value;
            values.resetSmallLarge = smaller.value; values.clearAnotherSIZE = other.value;
            values.grepSearch = useGrep.value;
            action = command; win.close(1);
        }
        findButton.onClick = function () { accept('Find'); };
        changeButton.onClick = function () { accept('Change'); };
        nextButton.onClick = function () { accept('ChangeFind'); };
        allButton.onClick = function () { accept('ChangeAll'); };
        advancedButton.onClick = function () { accept('Advanced'); };
        if (applyPrepared) applyPrepared.onClick = function () { action = 'ApplyPrepared'; win.close(1); };
        cancelButton.onClick = function () { win.close(0); };
        win.onClose = function () { values.Location = [win.location[0], win.location[1]]; };
        win.show();
        if (action === 'Cancel') { format = originalFormat; pref = originalPref; }
        return {action:action, values:values, format:format, pref:pref};
    }
    return {show:show, enums:enums, defaults:defaults, normalise:normalise};
}());

/* Read settings once; preserve unknown local INI keys on the final save. */
function MTFindSettings(shared,doc) {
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
function convert(entry, value) {
        var s = String(value).replace(/^\s+|\s+$/g,''), lower = s.toLowerCase(), n;
        switch (entry[3]) {
        case "string": return String(value);
        case "number": case "scale":
            n = Number(s.replace(',', '.')); if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s.replace(',', '.')) || !isFinite(n)) n=null;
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
        throw MTUI.prefix(Error('Invalid setting: '+entry[0]+'/'+entry[1]+'='+value), "Invalid setting: ", "Некорректная настройка: ");
    }
    function iniIn(folder) {
        return new File(folder.fullName+'/mtscript.ini');
    }
    var globalFile=iniIn(shared.scriptFolder), localFile=iniIn(doc.filePath), values={}, i, e, v;
    if (shared.pathKey(globalFile)===shared.pathKey(localFile)) throw MTUI.prefix(Error('Document and scripts must be in different folders'), "Document and scripts must be in different folders", "Публикация и скрипты должны находиться в разных папках");
    if (!globalFile.exists) throw MTUI.prefix(Error('Global mtscript.ini is missing; run MT-Dialog first'), "Global mtscript.ini is missing; run MT-Dialog first", "Глобальный mtscript.ini отсутствует; сначала запустите MT-Dialog");
    var globalDoc=shared.parse(shared.readText(globalFile)), localDoc=localFile.exists ? shared.parse(shared.readText(localFile)) : null;
    for (i=0;i<schema.length;i++) values[schema[i][2]]=schema[i][4];
    values.myCompType=File.fs==='Windows' ? 'PC' : 'Mac';
    values.myLanguage=String($.locale).toLowerCase().indexOf('ru')===0 ? 'Russian' : 'English';
    function merge(p,file) {
        if (!p) return;
        if (!p.isIni && (p.lines.length<15 || !/^(PC|Mac)$/i.test(p.lines[13]) || !/^(Russian|English)$/i.test(p.lines[14]))) throw MTUI.prefix(Error('Unknown settings format: '+file.fsName), "Unknown settings format: ", "Неизвестный формат настроек: ");
        for (var j=0;j<schema.length;j++) {
            var entry=schema[j], key='$'+entry[0].toLowerCase()+'\n'+entry[1].toLowerCase();
            var val=p.isIni ? p.values[key] : (entry[5]>=0 ? p.lines[entry[5]] : undefined);
            if (val!==undefined) values[entry[2]]=convert(entry,val);
        }
    }
    merge(globalDoc,globalFile);
    if (!localDoc) {
        var migrateLocal = $.evalFile(new File(shared.scriptFolder.fullName + '/MT-SettingsMigration.jsxinc'));
        localFile = migrateLocal(localFile.parent, shared.scriptFolder, values.myLanguage === 'Russian');
        if (localFile.exists) localDoc = shared.parse(shared.readText(localFile));
    }
    merge(localDoc,localFile);
    MTUI.configureNotifications(values, shared.scriptFolder, mtIsCS4 ? doc.filePath : doc);
    var privateDefaults={ReturnCode:'Cancel',WindowX:'30',WindowY:'50',GreekWindowX:'0',
        FindCharCodes:'',FindStyle:'0',FindSize:'0',FindTemplate:'0',ReplaceCharCodes:'',ReplaceStyle:'1',
        ReplaceSize:'0',ReplaceTemplate:'0',OtherSize:'0',ResetNudge:'0',UseGrep:'0',ClearEmbellishments:'0',
        ResetSmallLarge:'0',ClearOtherSize:'0',MathTypePath:'',UserFunctionCount:'7',UserFunction1:'tg',
        UserFunction2:'\\(',UserFunction3:')',UserFunction4:'\\[',UserFunction5:']',UserFunction6:'{',UserFunction7:'}'};
    var lines=localDoc && localDoc.isIni ? localDoc.lines.slice(0) : (globalDoc.isIni ? globalDoc.lines.slice(0) : []), changed=!localDoc || !localDoc.isIni, k;
    if (!localDoc || !localDoc.isIni) {
        // A local settings file starts with this publication's defaults for style and tags.
        if (globalDoc.values['$mathtype2latex\ncharacterstyle'] !== undefined)
            shared.set(lines, 'MathType2Latex', 'CharacterStyle', '');
        if (globalDoc.values['$latex2mathtype\ndelimiter'] !== undefined)
            shared.set(lines, 'Latex2MathType', 'Delimiter', 'Brackets');
        for (i=0;i<schema.length;i++) {
            e=schema[i]; v=values[e[2]]; shared.set(lines,e[0],e[1],e[3]==='bool' ? (v ? '1':'0') : v);
        }
    }
    for (k in privateDefaults) if (privateDefaults.hasOwnProperty(k) && (!localDoc || !localDoc.values.hasOwnProperty('$findchange\n'+k.toLowerCase()))) {
        shared.set(lines,'FindChange',k,privateDefaults[k]); changed=true;
    }
    if (changed) { shared.writeText(localFile,shared.finish(lines),true); localDoc=shared.parse(shared.finish(lines)); }
    function own(key,fallback) { var x=localDoc.values['$findchange\n'+key.toLowerCase()]; return x===undefined ? fallback : x; }
    function decodeCodes(text) {
        if (!text) return '';
        var a=String(text).split(','), out='', j, n;
        for (j=0;j<a.length;j++) {
            if (!/^\d+$/.test(a[j]) || (n=Number(a[j]))>65535) throw MTUI.prefix(Error('Invalid saved Find/Change character code'), "Invalid saved Find/Change character code", "Некорректный сохранённый код символа поиска или замены");
            out+=String.fromCharCode(n);
        }
        return out;
    }
    function codes(text) { var out='', j; for (j=0;j<text.length;j++) out+=(j ? ',':'')+text.charCodeAt(j); return out; }
    var ui=MTFindUI.normalise({Location:[own('WindowX','30'),own('WindowY','50')],LocationXGreek:own('GreekWindowX','0'),
        txtFind:decodeCodes(own('FindCharCodes','')),fnStyleF:own('FindStyle','0'),rcSizeF:own('FindSize','0'),tmTypeF:own('FindTemplate','0'),
        txtChange:decodeCodes(own('ReplaceCharCodes','')),fnStyleCh:own('ReplaceStyle','1'),rcSizeCh:own('ReplaceSize','0'),tmTypeCh:own('ReplaceTemplate','0'),
        rcAnotherSIZE:own('OtherSize','0'),resetNudge:own('ResetNudge','0'),grepSearch:own('UseGrep','0'),
        clearEmbell:own('ClearEmbellishments','0'),resetSmallLarge:own('ResetSmallLarge','0'),clearAnotherSIZE:own('ClearOtherSize','0'),MathTypePath:own('MathTypePath','')});
    function save(ui,format,pref) {
        // Re-read only when saving, to preserve unrelated edits made while the dialog was open.
        var previous=shared.parse(shared.readText(localFile)), out=previous.lines.slice(0), mapping={
            ReturnCode:'Cancel',WindowX:ui.Location[0],WindowY:ui.Location[1],GreekWindowX:ui.LocationXGreek,
            FindCharCodes:codes(ui.txtFind),FindStyle:ui.fnStyleF,FindSize:ui.rcSizeF,FindTemplate:ui.tmTypeF,
            ReplaceCharCodes:codes(ui.txtChange),ReplaceStyle:ui.fnStyleCh,ReplaceSize:ui.rcSizeCh,ReplaceTemplate:ui.tmTypeCh,
            OtherSize:ui.rcAnotherSIZE,ResetNudge:ui.resetNudge ? '1':'0',UseGrep:'0',ClearEmbellishments:ui.clearEmbell ? '1':'0',
            ResetSmallLarge:ui.resetSmallLarge ? '1':'0',ClearOtherSize:ui.clearAnotherSIZE ? '1':'0',MathTypePath:ui.MathTypePath}, key;
        for (key in mapping) if (mapping.hasOwnProperty(key)) shared.set(out,'FindChange',key,mapping[key]);
        shared.set(out,'Equations','Format',format); shared.set(out,'Conversion','PreferencesFile',pref);
        var text=shared.finish(out);
        if (text!==shared.finish(previous.lines)) shared.writeText(localFile,text,true);
    }
    // Built-in function names belong to FileTools. Send only user additions.
    var funcs=[], functionSeen={}, count=own('UserFunctionCount','0'), functionName;
    if (!/^\d+$/.test(count) || Number(count)>10000) throw MTUI.prefix(Error('Invalid UserFunctionCount'), "Invalid UserFunctionCount", "Некорректное количество пользовательских функций");
    for (i=1;i<=Number(count);i++) {
        functionName=String(own('UserFunction'+i,'')).replace(/ /g,'');
        if (!functionName) continue;
        if (functionName.length>65536 || /[\x00\uD800-\uDFFF]/.test(functionName)) throw MTUI.prefix(Error('Invalid user function name #'+i), 'Invalid user function name #', 'Некорректное имя пользовательской функции №');
        if (!functionSeen['$'+functionName]) { functionSeen['$'+functionName]=true; funcs.push(functionName); }
    }
    functionSeen=null;
    globalDoc=null; lines=null; localDoc=null;
    return {values:values,ui:ui,functions:funcs,save:save};
}

    

/* Binary MTEF parsing, matching, editing, encoding and CMYK normalization
   are owned by the FindChange module in FileTools. */
function MTFindMain(shared) {
    var doc=null, context=null, settings, ui, format, pref, adapter=null;
    var cs4DocumentId, cs4DocumentName;
    var ids=[], selectedIds=[], cursor=0, current=null, rows=[], queuedFrameIds={}, locked=false, launched=false, written=false;
    var id=shared.requestId, workFolder=null, highlighted=null, originalFill=null, colour=null;
    var cancelled={}, cancelReport='', stagedPreference=null, outcome='Succeeded', scopeCount=0;
    var perf=shared.perf(shared.logAllows('PERF'),'PERF_FINDCHANGE_PREP');
    var outputStem=String(new Date().getTime())+String(Math.floor(Math.random()*1000000));
    var skipped=0, checked=0, transportFailed=false, uncertainWrite=false, ru=String($.locale).toLowerCase().indexOf('ru')===0;
    var oldRedraw=app.scriptPreferences.enableRedraw, oldInteraction=app.scriptPreferences.userInteractionLevel;
    function tr(en,russian) { var selected = ru ? russian : en; return String(en).length >= 24 ? MTUI.record(selected, en, russian) : selected; }
    function checkCancelled() { if (shared.progress.cancelled()) throw cancelled; }
    function valid(o) { try { return !!o && o.isValid!==false; } catch (_) { return false; } }
    function concrete(o) { return o.getElements ? o.getElements()[0] : o; }
    function kind(o) { try { return o.constructor.name; } catch (_) { return ''; } }
    function fileTools() {
        if (!adapter) {
            var helper=new File(shared.scriptFolder.fullName+'/MT-FindChangeFileTools.jsxinc');
            try {
                if (!helper.exists) throw Error(MTUI.text('File not found', 'Файл не найден'));
                var factory=$.evalFile(helper);
                if (!factory || typeof factory.createAdapter!=='function') throw Error(MTUI.text('Invalid client module', 'Некорректный модуль клиента'));
                var loaded=factory.createAdapter(new File(shared.scriptFolder.fullName+'/MT-FindChange.jsx').fsName, doc.filePath.fsName, id, MTUI.language);
                if (!loaded || typeof loaded.find!=='function' || typeof loaded.apply!=='function')
                    throw Error(MTUI.text('Invalid Find/Change interface', 'Некорректный интерфейс поиска и замены'));
                adapter=loaded;
            } catch (loadError) {
                if (loadError && loadError.mtftCode) throw loadError;
                var error=Error(MTUI.text('Cannot load the FileTools client: ', 'Не удалось загрузить клиент FileTools: ') + helper.fsName + '\n' + String(loadError));
                error.mtftCode='CONFIG_READ';
                throw error;
            }
        }
        return adapter;
    }
    function releaseReports() { if (adapter && adapter.clearCache) adapter.clearCache(); }
    function withRecoveryLock(previous, recover) {
        // Native MTGate owns this reservation until it has finished saving and released it.
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(previous))
            throw Error(tr('Invalid previous RequestId.', 'Недопустимый идентификатор предыдущего запроса.'));
        shared.acquireLock(previous);
        try {
            var p=shared.readIni();
            if (shared.get(p,'Command','RequestId',true)!==previous)
                throw Error(tr('The previous request changed.', 'Предыдущий запрос изменился.'));
            return recover(p);
        } finally { shared.releaseLock(previous); }
    }
    function cancelledBeforeStart(p) {
        return /^(ConvertEquations|3)$/i.test(shared.get(p,'Command','Type',true)) &&
            shared.get(p,'Result','Status',false)==='Cancelled' &&
            shared.get(p,'Result','ErrorCode',false)==='CancelledBeforeStart' &&
            shared.get(p,'Result','Changed',false)==='0' &&
            /^(Waiting|Cancelled)$/.test(shared.get(p,'Processing','Status',true));
    }
    function recoverCancelled(p) {
        if (!cancelledBeforeStart(p)) return p;
        var previous=shared.get(p,'Command','RequestId',true);
        if (shared.get(p,'Processing','Status',true)==='Cancelled' && !shared.state.pending) return p;
        return withRecoveryLock(previous,function(current) {
            var pending=shared.state.pending;
            if (!cancelledBeforeStart(current)) return current;
            if (shared.get(current,'Processing','Status',true)==='Cancelled' && !pending) return current;
            if (shared.get(current,'Command','ProtocolVersion',true)!=='1' ||
                shared.get(current,'Result','RequestId',true)!==previous || shared.get(current,'Processing','RequestId',true)!==previous ||
                shared.get(current,'Context','SessionId',true)!==shared.state.id)
                throw MTUI.prefix(Error('Previous request identity/session mismatch'), 'Previous request identity/session mismatch', 'Идентификатор или сеанс предыдущего запроса не совпадает');
            if (pending && (pending.id!==previous || pending.type!=='FindChangeConvert' ||
                shared.pathKey(new File(mtIsCS4 ? cs4FindNativePath(pending.iniPath) : pending.iniPath))!==shared.pathKey(shared.iniFile)))
                throw MTUI.prefix(Error('Previous pending request mismatch'), 'Previous pending request mismatch', 'Предыдущий ожидающий запрос не совпадает');
            var callback=new File(shared.scriptFolder.fullName+'/MT-FindChangeProcess.jsx');
            if (!callback.exists || shared.pathKey(callback)!==(mtIsCS4 ? cs4CallbackPathKey(current) :
                    shared.pathKey(new File(shared.get(current,'Context','CallbackScript',true)))))
                throw MTUI.prefix(Error('Previous callback path mismatch or missing handler'), 'Previous callback path mismatch or missing handler', 'Путь предыдущего обработчика не совпадает или обработчик отсутствует');
            shared.progress.close();
            app.scriptArgs.save();
            try {
                app.scriptArgs.setValue('MTGateCC.RequestId',previous);
                // This caller, rather than the handler, will release the acquired lock.
                app.scriptArgs.setValue('MTGateCC.LockOwner',previous);
                app.doScript(callback,ScriptLanguage.JAVASCRIPT,[previous]);
            } finally { app.scriptArgs.restore(); }
            var after=shared.readIni();
            if (shared.state.pending || shared.get(after,'Command','RequestId',true)!==previous ||
                !/^(Succeeded|Warning|Failed|Cancelled|LaunchFailed)$/.test(shared.get(after,'Processing','Status',true)))
                throw MTUI.prefix(Error(tr('The previous request could not be completed. See the handler report.','Не удалось завершить предыдущий запрос. См. отчёт обработчика.')), 'The previous request could not be completed. See the handler report.', 'Не удалось завершить предыдущий запрос. См. отчёт обработчика.');
            return after;
        });
    }
    function cs4CallbackPathKey(protocol) {
        var path = shared.get(protocol, 'Context', 'CallbackScript', true);
        return shared.pathKey(new File(cs4FindNativePath(path)));
    }

    function canRestoreReceipt(p, previous, receipt) {
        return receipt && receipt.values &&
            !/^(Succeeded|Warning|Failed|Cancelled|LaunchFailed|NotRequired)$/i.test(shared.get(p,'Processing','Status',true)) &&
            shared.get(p,'Command','ProtocolVersion',true)==='1' &&
            shared.get(p,'Result','RequestId',true)===previous && shared.get(p,'Processing','RequestId',true)===previous &&
            /^(Succeeded|Partial|Failed|Cancelled)$/i.test(shared.get(p,'Result','Status',true)) &&
            shared.get(p,'Context','SessionId',true)===shared.state.id &&
            shared.pathKey(new File(mtIsCS4 ? cs4FindNativePath(receipt.iniPath) : receipt.iniPath))===shared.pathKey(shared.iniFile) &&
            (mtIsCS4 ? cs4CallbackPathKey(p) :
                shared.pathKey(new File(shared.get(p,'Context','CallbackScript',true))))===shared.pathKey(new File(shared.scriptFolder.fullName+'/MT-FindChangeProcess.jsx'));
    }
    function idle(verifyOnly) {
        // В CS4 нет IdleTask. До резервирования MTGate даём обработчику Convert
        // проверить отмену его предыдущего запроса. Повторная проверка внутри
        // уже занятой блокировки только читает состояние.
        if (!verifyOnly && mtIsCS4 && typeof shared.state.checkCS4ConvertCancellation === 'function') {
            shared.state.checkCS4ConvertCancellation();
        }
        if (!shared.state.pending && shared.isPreviousComplete()) return true;
        var p=shared.iniFile.exists ? shared.readIni() : null;
        if (p && !verifyOnly) p=recoverCancelled(p);
        if (shared.state.pending) throw MTUI.prefix(Error(tr('Finish the previous MTGate request first.','Сначала завершите предыдущий запрос MTGate.')), 'Finish the previous MTGate request first.', 'Сначала завершите предыдущий запрос MTGate.');
        if (!p) return;
        var previous=shared.get(p,'Command','RequestId',true), receipt=shared.state.completed['$'+previous];
        if (!verifyOnly && receipt && canRestoreReceipt(p,previous,receipt)) {
            p=withRecoveryLock(previous,function(current) {
                if (canRestoreReceipt(current,previous,receipt)) {
                    shared.writeProcessing(previous,receipt.values);
                    return shared.readIni();
                }
                return current;
            });
        }
        var status=shared.get(p,'Processing','Status',true);
        if (shared.get(p,'Command','ProtocolVersion',true)!=='1' || shared.get(p,'Result','RequestId',true)!==previous ||
            shared.get(p,'Processing','RequestId',true)!==previous || !/^(Succeeded|Warning|Failed|Cancelled|LaunchFailed|NotRequired)$/i.test(status) ||
            !/^(Succeeded|Partial|Failed|Cancelled)$/i.test(shared.get(p,'Result','Status',true))) throw MTUI.prefix(Error(tr('MTGate.ini contains an unfinished request.','MTGate.ini содержит незавершённый запрос.')), 'MTGate.ini contains an unfinished request.', 'MTGate.ini содержит незавершённый запрос.');
    }
    function collect() {
        var seen={}, count=0;
        function graphics(c) {
            if (!c) return;
            for (var j=0;j<c.length;j++) {
                shared.progress.update(MTUI.text('Collecting equations','Сбор формул'),j+1,c.length,'');
                checkCancelled();
                var g=null, l=null, frame=null;
                try {
                    g=concrete(c.item ? c.item(j) : c[j]); frame=concrete(g.parent); l=g.itemLink;
                    if (kind(frame)!=='Rectangle' || !valid(l) || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(String(l.name))) continue;
                    var key='$'+frame.id;
                    if (!seen[key]) { seen[key]=true; ids.push(frame.id); count++; }
                } catch (e) { shared.log('WARNING','COLLECT','',String(e)); }
            }
        }
        var selection=app.selection, i, s;
        if (!selection.length) graphics(doc.allGraphics);
        else for (i=selection.length-1;i>=0;i--) {
            s=selection[i];
            if (/^(EPS|WMF|Image)$/.test(kind(s))) graphics([s]);
            else if (kind(s)==='Table') {
                for (var j=0;j<s.cells.length;j++) graphics(s.cells[j].allGraphics);
            } else graphics(s.allGraphics);
        }
        if (selection.length) selectedIds=ids.slice(0);
        shared.log('OK','COLLECT',doc.name,'frames='+count);
    }
    function checkFrame(frame) {
        if (!valid(frame) || frame.graphics.length!==1) throw MTUI.prefix(Error('The frame must contain exactly one graphic'), "The frame must contain exactly one graphic", "Фрейм должен содержать ровно одно изображение");
        var o=frame, p, depth=0;
        while (valid(o) && depth++<100) {
            p=o.parent;
            if (kind(p)==='Character') {
                if (o.allGraphics.length!==1) throw MTUI.prefix(Error('Anchored group contains several graphics'), "Anchored group contains several graphics", "Привязанная группа содержит несколько изображений");
                break;
            }
            if (/^(Page|Spread|Document|Application|Cell)$/.test(kind(p))) break;
            o=p;
        }
    }
    /** CS4 разрешает спецификаторы по имени. Проверяем экземпляр до чтения
     * фрейма и перед операциями, меняющими связь или подсветку. */
    function requireCS4Document() {
        if (MTCS4DocumentId(doc, true) !== cs4DocumentId) {
            throw Error(tr('The original document is no longer available.',
                'Исходная публикация больше недоступна.'));
        }
    }

    function inspect(frameId, operationSettings) {
        if (mtIsCS4) requireCS4Document();
        var frame=concrete(doc.rectangles.itemByID(frameId)), g, l, file, info=null, r;
        checkFrame(frame); g=concrete(frame.graphics[0]); l=g.itemLink;
        // В CS4 нет статуса URL-связи LINK_INACCESSIBLE. Сначала проверяем версию:
        // чтение отсутствующего элемента перечисления само может вызвать ошибку.
        // Встроенные и потерянные связи исключаются во всех версиях.
        if (!valid(l) || l.status===LinkStatus.LINK_EMBEDDED || l.status===LinkStatus.LINK_MISSING ||
            (!mtIsCS4 && l.status===LinkStatus.LINK_INACCESSIBLE)) throw MTUI.prefix(Error('Unavailable link: '+(valid(l) ? l.name : frameId)), "Unavailable link: ", "Недоступная связь: ");
        if (l.status===LinkStatus.LINK_OUT_OF_DATE) { l.update(); frame=concrete(doc.rectangles.itemByID(frameId)); checkFrame(frame); g=concrete(frame.graphics[0]); l=g.itemLink; }
        file=new File(mtIsCS4 ? cs4FindNativePath(l.filePath) : l.filePath);
        if (!file.exists || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(file.name)) throw MTUI.prefix(Error('Unavailable equation file: '+file.fsName), "Unavailable equation file: ", "Недоступный файл формулы: ");
        var length=Number(file.length), modified=String(file.modified), findStarted=perf.now();
        try {
            info=fileTools().find(file,operationSettings,String(frameId)); checked++;
            var ext=/\.(eps|wmf|gif)$/i.exec(file.name);
            if (!info || !info.ok || !ext || info.extension!==ext[1].toLowerCase() || typeof info.fingerprint!=='string' || !/^[0-9a-f]{64}$/i.test(info.fingerprint)) throw MTUI.prefix(Error('Invalid MathType equation: '+file.fsName), "Invalid MathType equation: ", "Некорректная формула MathType: ");
            if (!file.exists || Number(file.length)!==length || String(file.modified)!==modified) throw MTUI.prefix(Error('Equation changed during checking: '+file.fsName), "Equation changed during checking: ", "Формула изменилась во время проверки: ");
            r={frameId:frame.id,graphicId:g.id,linkId:l.id,sourcePath:file.fsName,inputFormat:info.extension,
                sourceLength:length,sourceModified:modified,fingerprint:info.fingerprint,found:info.found,matches:info.matches};
            shared.log('OK','CHECK_MTEF',file.fsName,info.reason || '');
            return r;
        } finally { perf.add('filetools_find',findStarted); info=null; releaseReports(); }
    }
    function unchanged(row) {
        if (mtIsCS4) requireCS4Document();
        var f=new File(mtIsCS4 ? cs4FindNativePath(row.sourcePath) : row.sourcePath),
            frame=concrete(doc.rectangles.itemByID(row.frameId)), g, l;
        checkFrame(frame); g=concrete(frame.graphics[0]); l=g.itemLink;
        if (!valid(l) || String(g.id)!==String(row.graphicId) || String(l.id)!==String(row.linkId) ||
            shared.pathKey(new File(mtIsCS4 ? cs4FindNativePath(l.filePath) : l.filePath))!==shared.pathKey(f) ||
            !f.exists || Number(f.length)!==row.sourceLength ||
            String(f.modified)!==row.sourceModified || l.status===LinkStatus.LINK_MISSING || l.status===LinkStatus.LINK_EMBEDDED ||
            (!mtIsCS4 && l.status===LinkStatus.LINK_INACCESSIBLE))
            throw MTUI.prefix(Error('Equation changed after checking: '+row.sourcePath), "Equation changed after checking: ", "Формула изменилась после проверки: ");
    }
    function unhighlight() {
        if (valid(highlighted)) try {
            // После закрытия прежний спецификатор может указывать на фрейм
            // повторно открытого INDD. Восстанавливаем только свою подсветку.
            if (!mtIsCS4 || MTCS4DocumentId(doc, true) === cs4DocumentId) {
                highlighted.fillColor=originalFill;
            }
        } catch (e) { shared.log('WARNING','RESTORE_HIGHLIGHT','',String(e)); }
        highlighted=null; originalFill=null;
    }
    function highlight(row) {
        unhighlight();
        if (mtIsCS4) requireCS4Document();
        var frame=concrete(doc.rectangles.itemByID(row.frameId));
        if (!colour) {
            colour=doc.colors.itemByName('MT-Script-Magenta');
            if (!valid(colour)) colour=doc.colors.add({name:'MT-Script-Magenta',space:ColorSpace.CMYK,colorValue:[0,90,0,0]});
        }
        originalFill=frame.fillColor; highlighted=frame; frame.fillColor=colour;
        if (mtIsCS4) {
            // У фрейма CS4 нет parentPage. Для встроенной формулы помощник
            // находит страницу текстового фрейма, содержащего символ привязки.
            // У объекта на монтажном столе или в вытесненном тексте страницы нет.
            try {
                var page = MTCS4ParentPage(frame);
                if (page && doc.layoutWindows.length) {
                    doc.layoutWindows[0].activePage = page;
                }
            } catch (ignoredCS4Page) {}
        } else {
            try { if (frame.parentPage && doc.layoutWindows.length) doc.layoutWindows[0].activePage=frame.parentPage; } catch (_) {}
        }
    }
    function options(v) {
        var e=MTFindUI.enums(settings.myLanguage);
        return {txtFind:v.txtFind,txtChange:v.txtChange,fnStyleF:e.style[v.fnStyleF][1],fnStyleCh:e.style[v.fnStyleCh][1],
            rcSizeF:e.size[v.rcSizeF][1],rcSizeCh:e.size[v.rcSizeCh][1],tmTypeF:e.template[v.tmTypeF][1],tmTypeCh:e.template[v.tmTypeCh][1],
            isResetNudge:v.resetNudge,isGrepSearch:false,isClearEmbell:v.clearEmbell,isResetSmallLarge:v.resetSmallLarge,
            clearAnotherSIZE:v.clearAnotherSIZE,rcAnotherSIZE:e.size[v.rcAnotherSIZE+1][1],
            bundledEnc:new Folder(shared.scriptFolder.fullName+'/Enc-files').fsName,MathTypePath:v.MathTypePath,
            userFunctions:context.functions};
    }
    function validateOptions(o) {
        var keys=['txtFind','txtChange','bundledEnc','MathTypePath'], i, value;
        for (i=0;i<keys.length;i++) {
            value=o[keys[i]];
            if (typeof value!=='string' || value.length>65536 || /\x00/.test(value) || (i<2 && /[\uD800-\uDFFF]/.test(value))) {
                var e=Error(MTUI.text('Invalid FindChange setting: ','Некорректная настройка FindChange: ')+keys[i]); e.mtftCode='FINDCHANGE_SETTINGS'; throw e;
            }
        }
        return o;
    }
    function skip(frameId,e) { skipped++; shared.log('WARNING','SKIP','Frame ID='+frameId,String(e.message || e)); }
    function stopTransport(e) {
        var message=String(e.message || e), code=String(e.mtftCode || ''), m;
        if (e.mtftUncertain) uncertainWrite = true;
        if (!code && (m=/MTFileTools \[([A-Z_]+)\]/.exec(message))) code=m[1];
        // Предыдущие версии MTFileTools разрешали вывод только в плоскую
        // .mt-stage. После их явного отказа не посылаем такие же команды
        // для остальных формул и не повторяем запись в другом каталоге.
        if (code === 'INVALID_PATH' && message.indexOf('publicationFolder/.mt-stage') >= 0) {
            e.message = MTUI.text('Update MTFileTools to the build supporting per-request Find/Change folders.',
                'Обновите MTFileTools до сборки с поддержкой отдельных папок запросов Find/Change.');
            e.mtftCode = code = 'FINDCHANGE_STAGE_UNSUPPORTED';
        }
        if (!e.mtftUncertain && !/^(FINDCHANGE_STAGE_UNSUPPORTED|CONNECT|START_FAILED|TIMEOUT|DISCONNECTED|WRITE|FRAME|FRAME_LIMIT|PROTOCOL|JSON_REQUEST|UTF8_REQUEST|JSON_REPLY|UTF8_REPLY|RESULT_COUNT|RESULT_ID|SERVER_STATE|SERVER_BUSY|SERVER_STOPPING|LICENSE_PENDING|SERVICE_DISABLED|CLIENT_SESSION|UNKNOWN_OPERATION|FINDCHANGE_SETTINGS|CONFIG_.*)$/.test(code)) return false;
        if (e.mtftStopHandled) return true;
        e.mtftStopHandled=true; transportFailed=true;
        shared.log('ERROR','FILETOOLS_UNAVAILABLE','',message+'; remaining frames skipped without repeated requests');
        skipped+=ids.length-cursor; cursor=ids.length; return true;
    }
    function findNext(o) {
        current=null; unhighlight();
        while (cursor<ids.length) {
            var frameId=ids[cursor++], row=null;
            shared.progress.update(MTUI.text('Finding equations','Поиск формул'),cursor,ids.length,MTUI.text('Frame ID=', 'ID фрейма=')+frameId);
            checkCancelled();
            try {
                row=inspect(frameId,o);
                if (row.found) { current=row; row=null; highlight(current); break; }
            } catch (e) { current=null; unhighlight(); skip(frameId,e); if (stopTransport(e)) { MTUI.alert(MTUIMessage(MTUI.errorText(e)),'MT-Script',true); break; } }
            finally { row=null; }
        }
        shared.progress.update(MTUI.text('Finding equations','Поиск формул'),cursor,ids.length,'',true);
        checkCancelled();
        shared.progress.close();
        if (!current && !transportFailed) MTUI.alert(MTUI.text('No more equations to find.','Формул для поиска больше нет.'),'MT-Script', false, 'info');
    }
    function prepareFolder() {
        if (locked && workFolder) return;
        if (!locked) {
            idle();
            shared.acquireLock(id);
            locked = true;
        }
        // Повторная проверка под блокировкой не запускает восстановление чужого запроса.
        idle(true);
        var root = new Folder(doc.filePath.fullName + '/.mt-stage');
        if ((!root.exists && !root.create() && !root.exists) || root.alias) {
            throw MTUI.prefix(Error('Cannot create .mt-stage: ' + root.fsName),
                'Cannot create .mt-stage: ', 'Не удалось создать .mt-stage: ');
        }
        // Не используем существующую папку при совпадении идентификаторов.
        // До успешного создания workFolder остаётся пустым: уборке она недоступна.
        var own = new Folder(root.fullName + '/' + id);
        if (own.exists || !own.create() || own.alias) {
            throw Error(tr('Cannot reserve the request folder: ', 'Не удалось зарезервировать папку запроса: ') + own.fsName);
        }
        workFolder = own;
    }
    function change(row,o) {
        var number, file, info=null, applyStarted;
        try { unchanged(row); }
        catch (e) { skip(row.frameId,e); return; }
        prepareFolder(); number=rows.length+1;
        shared.progress.update(MTUI.text('Writing changed MTEF','Запись исправленного MTEF'),number,ids.length,row.sourcePath);
        checkCancelled();
        file=new File(workFolder.fullName+'/MTEF-'+id+'-'+number+'.txt');
        // The server checks the MTEF fingerprint, writes only a new staged
        // file and normalizes every color, including formulas without matches.
        applyStarted=perf.now();
        try {
            info=fileTools().apply(new File(mtIsCS4 ? cs4FindNativePath(row.sourcePath) : row.sourcePath),o,row.fingerprint,file,String(row.frameId));
            if (!info.changed) return;
            if (!file.exists || Number(file.length)<=0) {
                var absent=Error('MTFileTools [PROTOCOL]: Prepared MTEF file is missing: '+file.fsName);
                absent.mtftCode='PROTOCOL'; absent.mtftUncertain=true; throw absent;
            }
        } catch (e) {
            if (stopTransport(e)) {
                // Stop this scan locally. Previously confirmed staged items
                // still reach the normal Convert launch below the UI loop.
                // The uncertain/current item is neither queued nor retried.
                skip(row.frameId,e); shared.progress.close();
                MTUI.alert(MTUIMessage(MTUI.errorText(e)),'MT-Script',true);
                return false;
            }
            // Validation and source-change errors affect this equation only.
            // Any uncertain write stops this run and is never retried.
            skip(row.frameId,e); return;
        } finally { perf.add('filetools_change',applyStarted); info=null; releaseReports(); }
        row.mtefPath=file.fsName;
        queueRow(row); shared.log('OK','PREPARE_ITEM',row.sourcePath,'ItemId='+number+'; '+row.mtefPath);
    }
    function discardPrepared() {
        if (!locked || !workFolder || launched) return;
        for (var i=0;i<rows.length;i++) {
            var path=rows[i].mtefPath;
            try {
                var staged=new File(cs4FindNativePath(path));
                var expected=new File(workFolder.fullName+'/MTEF-'+id+'-'+(i+1)+'.txt');
                if (staged.fullName !== expected.fullName || staged.alias || workFolder.alias || workFolder.parent.alias) {
                    shared.log('WARNING','CANCEL_CLEANUP',path,'Unexpected staged MTEF path');
                } else if (staged.exists && !staged.remove()) {
                    shared.log('WARNING','CANCEL_CLEANUP',path,String(staged.error || 'Cannot remove staged MTEF'));
                }
            } catch (cleanupError) {
                shared.log('WARNING','CANCEL_CLEANUP',path,String(cleanupError.message || cleanupError));
            }
        }
        if (stagedPreference) try {
            if (!workFolder.alias && !workFolder.parent.alias && !stagedPreference.alias &&
                stagedPreference.fullName === new File(workFolder.fullName + '/preferences-' + id + '.eqp').fullName &&
                stagedPreference.exists && !stagedPreference.remove())
                shared.log('WARNING','CANCEL_CLEANUP',stagedPreference.fsName,String(stagedPreference.error || 'Cannot remove staged preferences'));
        } catch (preferenceCleanupError) {
            shared.log('WARNING','CANCEL_CLEANUP',stagedPreference.fsName,String(preferenceCleanupError.message || preferenceCleanupError));
        }
    }
    function queueRow(row) {
        var key='$'+String(row.frameId);
        rows.push(row);
        queuedFrameIds[key]=true;
    }
    function queued(frameId) {
        return Object.prototype.hasOwnProperty.call(queuedFrameIds,'$'+String(frameId));
    }
    function advancedSnapshot(frameId) {
        if (mtIsCS4) requireCS4Document();
        if (queued(frameId)) throw Error(MTUI.text('This equation is already queued for Convert.','Эта формула уже подготовлена к Convert.'));
        var frame=concrete(doc.rectangles.itemByID(frameId)), g, l, file;
        checkFrame(frame); g=concrete(frame.graphics[0]); l=g.itemLink;
        if (!valid(l) || l.status===LinkStatus.LINK_EMBEDDED || l.status===LinkStatus.LINK_MISSING ||
            (!mtIsCS4 && l.status===LinkStatus.LINK_INACCESSIBLE)) throw Error(MTUI.text('Unavailable equation link.','Недоступная связь формулы.'));
        if (l.status===LinkStatus.LINK_OUT_OF_DATE) { l.update(); frame=concrete(doc.rectangles.itemByID(frameId)); checkFrame(frame); g=concrete(frame.graphics[0]); l=g.itemLink; }
        file=new File(mtIsCS4 ? cs4FindNativePath(l.filePath) : l.filePath);
        var extension=/\.(eps|wmf|gif)$/i.exec(file.name);
        if (!file.exists || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(file.name) || !extension) throw Error(MTUI.text('Unavailable equation file: ','Недоступный файл формулы: ')+file.fsName);
        return {frameId:frame.id,graphicId:g.id,linkId:l.id,sourcePath:file.fsName,inputFormat:extension[1].toLowerCase(),sourceLength:Number(file.length),sourceModified:String(file.modified)};
    }
    function advancedTools(o) {
        var helper=new File(shared.scriptFolder.fullName+'/MT-FindChangeAdvanced.jsxinc');
        if (!helper.exists) throw Error(MTUI.text('MT-FindChangeAdvanced.jsxinc is missing.','MT-FindChangeAdvanced.jsxinc отсутствует.'));
        var advanced=$.evalFile(helper);
        if (!advanced || typeof advanced.show!=='function') throw Error(MTUI.text('Invalid advanced FindChange interface.','Некорректный интерфейс расширенного FindChange.'));
        function scope(mode) {
            var a=[], seen={}, i, source;
            function add(value) { var key='$'+value; if (!seen[key] && !queued(value)) { seen[key]=true; a.push(value); } }
            if (mode==='selected') source=selectedIds;
            else if (mode==='current') source=current ? [current.frameId] : (cursor<ids.length ? [ids[cursor]] : []);
            else { if (current) add(current.frameId); source=ids.slice(cursor); }
            for (i=0;i<source.length;i++) add(source[i]);
            return a;
        }
        return advanced.show({
            text:MTUI.text, alert:MTUI.alert, errorText:MTUI.errorText, settings:o, scope:scope,
            catalog:function () { return fileTools().catalog(id+'-catalog'); },
            read:function (frameId,mode,parameters,offset) {
                var started=perf.now();
                try {
                    var snapshot=advancedSnapshot(frameId), file=new File(mtIsCS4 ? cs4FindNativePath(snapshot.sourcePath) : snapshot.sourcePath), result;
                    if (mode==='inspect') result=fileTools().inspect(file,o,offset,200,parameters.filter,parameters.includeService,String(frameId));
                    else result=fileTools().query(file,o,parameters,offset,200,String(frameId));
                    unchanged(snapshot); snapshot.fingerprint=result.fingerprint; checked++;
                    return {snapshot:snapshot,result:result};
                } finally { perf.add('advanced_read',started); }
            },
            focus:function (snapshot) { unchanged(snapshot); highlight(snapshot); },
            plan:function (snapshot,action) {
                var started=perf.now();
                try {
                    unchanged(snapshot);
                    return fileTools().plan(new File(mtIsCS4 ? cs4FindNativePath(snapshot.sourcePath) : snapshot.sourcePath),o,snapshot.fingerprint,action,String(snapshot.frameId));
                } finally { perf.add('advanced_plan',started); }
            },
            apply:function (snapshot,planned) {
                unchanged(snapshot);
                if (queued(snapshot.frameId)) throw Error(MTUI.text('This equation is already queued for Convert.','Эта формула уже подготовлена к Convert.'));
                prepareFolder();
                var number=rows.length+1, file=new File(workFolder.fullName+'/MTEF-'+id+'-'+number+'.txt'), result;
                var started=perf.now();
                try {
                    result=fileTools().applyPlan(new File(mtIsCS4 ? cs4FindNativePath(snapshot.sourcePath) : snapshot.sourcePath),snapshot.fingerprint,planned.plan,planned.planHash,file,String(snapshot.frameId));
                } finally { perf.add('advanced_apply',started); }
                if (result.changed) {
                    if (!file.exists || Number(file.length)<=0) { var e=Error('MTFileTools [PROTOCOL]: Prepared MTEF file is missing: '+file.fsName); e.mtftCode='PROTOCOL'; e.mtftUncertain=true; throw e; }
                    snapshot.mtefPath=file.fsName; queueRow(snapshot);
                    shared.log('OK','PREPARE_ADVANCED',snapshot.sourcePath,'ItemId='+number+'; '+file.fsName);
                }
                return result;
            },
            fatal:function (error) { return stopTransport(error); },
            log:function (error) { shared.log('WARNING','ADVANCED','',String(error.message || error)); }
        });
    }
    function chooseEncodingFolder() {
        // Folder selection remains a UI concern. Reading .enc files and
        // resolving encoded glyph positions are exclusively server work.
        var custom=ui.MathTypePath ? new Folder(ui.MathTypePath) : null;
        if (custom && custom.exists) return;
        shared.progress.close();
        custom=Folder.selectDialog(MTUI.text('Choose the MathType Fonts folder (Cancel: bundled encodings only)','Выберите папку Fonts MathType (Отмена: только комплектные кодировки)'));
        if (custom) ui.MathTypePath=custom.fsName;
    }
    function launch() {
        if (mtIsCS4) requireCS4Document();
        perf.phase('build_request');
        var exe=new File(shared.gateFolder.fullName+'/MTGateCC.exe'), callback=new File(shared.scriptFolder.fullName+'/MT-FindChangeProcess.jsx');
        if (!exe.exists || !callback.exists) throw MTUI.prefix(Error('MTGateCC.exe or MT-FindChangeProcess.jsx is missing'), "MTGateCC.exe or MT-FindChangeProcess.jsx is missing", "Отсутствует MTGateCC.exe или MT-FindChangeProcess.jsx");
        var preference='';
        if (pref) {
            var f=new File(pref), dest=new File(workFolder.fullName+'/preferences-'+id+'.eqp');
            if (!f.exists || !f.copy(dest.fullName)) throw MTUI.prefix(Error('Cannot copy MathType preferences: '+f.fsName), "Cannot copy MathType preferences: ", "Не удалось скопировать настройки MathType: ");
            stagedPreference=dest;
            preference=dest.fsName;
        }
        settings.myEPS_WMF=format; settings.mySetPrefFile=pref;
        // Одно и то же значение передаётся MTGate и сохраняется в состоянии
        // обработчика. В CS4 его предоставляет замена отсутствующего Document.id.
        var pending={type:'FindChangeConvert',id:id,iniPath:shared.iniFile.fsName,document:doc,
            documentId:String(mtIsCS4 ? cs4DocumentId : doc.id),
            documentPath:doc.fullName.fsName,rows:rows,format:format.substr(1),preferencesFile:preference,
            workFolder:workFolder.fsName,stageLayout:2,stageWriteUncertain:uncertainWrite,settings:settings,checked:checked,skipped:skipped,stage:'waiting'};
        var lines=['; MTGate protocol 1; UTF-16LE BOM; CRLF'];
        function section(name,values) {
            lines.push('','['+name+']');
            for (var k in values) if (values.hasOwnProperty(k)) lines.push(k+'='+shared.scalar(values[k]));
        }
        section('Command',{ProtocolVersion:'1',RequestId:id,Type:'ConvertEquations',CreatedUTC:shared.utcNow()});
        section('Context',{Format:pending.format,PreferencesFile:preference,SourcePreferencesFile:pref,ItemCount:rows.length,
            WorkFolder:workFolder.fsName,MTEFEncoding:'UTF-8',Scope:app.selection.length ? 'Selection':'Document',
            DocumentId:pending.documentId,DocumentName:doc.name,DocumentPath:pending.documentPath,SessionId:shared.state.id,
            InDesignVersion:app.version,CallbackScript:callback.fsName,CallbackEngine:'MTEditEqAsync',ScriptsFolder:shared.scriptFolder.fsName,Language:settings.myLanguage});
        section('Result',{RequestId:id,Status:'Pending',Changed:'0',ItemCount:rows.length,ErrorCode:'',Message:'',DetailCount:'0',CompletedUTC:''});
        section('Processing',{RequestId:id,Status:'Waiting',Requested:rows.length,Updated:'0',LayoutApplied:'0',Failed:'0',Message:'',DetailCount:'0',CompletedUTC:''});
        for (var i=0;i<rows.length;i++) {
            var r=rows[i], n=i+1;
            unchanged(r);
            r.outputPath=new File(workFolder.fullName+'/Eqn'+outputStem+('000000'+n).slice(-6)+format).fsName;
            if (new File(cs4FindNativePath(r.outputPath)).exists)
                throw MTUI.prefix(Error('Converted output already exists: '+r.outputPath), "Converted output already exists: ", "Преобразованный выходной файл уже существует: ");
            section('Item'+n,{ItemId:n,SourcePath:r.sourcePath,InputFormat:r.inputFormat,MTEFFile:r.mtefPath,OutputPath:r.outputPath,
                FrameId:r.frameId,GraphicId:r.graphicId,LinkId:r.linkId});
            section('Result'+n,{RequestId:id,ItemId:n,Status:'Pending',OutputPath:'',ErrorCode:'',Message:'',DetailCount:'0'});
            shared.progress.update(MTUI.text('Preparing MTGate request','Подготовка запроса MTGate'),n,rows.length,r.sourcePath);
            checkCancelled();
        }
        var text=shared.finish(lines); lines=null;
        if (text.length>1024*1024) throw MTUI.prefix(Error('Batch request exceeds 1 Mi characters'), "Batch request exceeds 1 Mi characters", "Размер пакетного запроса превышает 1 Ми символов");
        shared.progress.update(MTUI.text('Writing MTGate request','Запись запроса MTGate'),0,1,shared.iniFile.fsName,true);
        checkCancelled();
        shared.progress.lockCancellation();
        perf.phase('write_request');
        shared.writeText(shared.iniFile,text,false,id); text=null; written=true; shared.state.pending=pending;
        perf.phase('launch_gate');
        shared.progress.update(MTUI.text('Launching MTGate','Запуск MTGate'),1,1,exe.fsName); shared.progress.close();
        if (!exe.execute()) throw MTUI.prefix(Error('Cannot launch MTGateCC.exe: '+exe.error), "Cannot launch MTGateCC.exe: ", "Не удалось запустить MTGateCC.exe: ");
        launched=true; shared.log('OK','LAUNCH',exe.fsName,'prepared='+rows.length+'; skipped='+skipped);
    }
    try {
        shared.progress.update(MTUI.text('Starting Find/Change','Запуск поиска и замены'),0,1,'');
        checkCancelled();
        if (!app.documents.length || !app.activeDocument.saved) throw MTUI.prefix(Error(tr('Open and save the document first.','Сначала откройте и сохраните публикацию.')), 'Open and save the document first.', 'Сначала откройте и сохраните публикацию.');
        doc=app.activeDocument;
        if (mtIsCS4) {
            // Фиксируем до поиска: он может обновить устаревшую связь или
            // изменить заливку найденного объекта. Одноимённые INDD отклоняем
            // до этих действий. Повторный запуск из диалога метку не создаёт.
            cs4DocumentId=MTCS4DocumentId(doc);
            cs4DocumentName=doc.name;
            MTUI.configureNotifications(null, shared.scriptFolder, doc.filePath);
        }
        shared.bind(doc); shared.log('START','RUN',doc.name,'');
        perf.phase('previous_request');
        idle();
        perf.phase('load_settings');
        context=MTFindSettings(shared,doc); settings=context.values; ui=context.ui;
        ru=settings.myLanguage==='Russian'; format=settings.myEPS_WMF; pref=settings.mySetPrefFile;
        app.scriptPreferences.userInteractionLevel=UserInteractionLevels.INTERACT_WITH_ALL;
        perf.phase('collect_equations');
        collect(); scopeCount=ids.length;
        if (!ids.length) {
            outcome='NoItems';
            shared.progress.close();
            perf.phase('notice_dialog');
            MTUI.alert(MTUI.text('No linked Eqn equations found.','Связанные формулы Eqn не найдены.'),'MT-Script');
            return;
        }
        perf.phase('encoding_folder');
        chooseEncodingFolder();
        var exit=false, command, result, o, row, frameId;
        do {
            checkCancelled();
            shared.progress.close();
            perf.phase('options_dialog');
            result=MTFindUI.show(ui,!!current,ids.length-cursor,rows.length,{language:settings.myLanguage,format:format,pref:pref,lastPref:settings.myOldSetPrefFile,scriptFolder:shared.scriptFolder});
            ui=result.values; command=result.action; format=result.format; pref=result.pref; result=null;
            perf.phase(command==='Find' ? 'find' : command==='ChangeAll' ? 'change_all' : command==='Advanced' ? 'advanced_dialog' : 'command');
            if (command==='Cancel') { outcome='Cancelled'; discardPrepared(); return; }
            if (command==='ApplyPrepared') break;
            o=validateOptions(options(ui));
            if (command==='Find') { findNext(o); if (!current) exit=true; }
            else if (command==='Advanced') {
                var advancedResult;
                try { advancedResult=advancedTools(o); }
                catch(advancedError) {
                    shared.log('ERROR','ADVANCED_INIT','',String(advancedError.message || advancedError)); stopTransport(advancedError);
                    MTUI.alert(MTUIMessage(MTUI.errorText(advancedError)),'MT-Script',true);
                    advancedResult={applied:false,stop:true};
                }
                if (advancedResult.applied || advancedResult.stop) { unhighlight(); current=null; exit=true; }
            }
            else {
                if (current) { unhighlight(); row=current; current=null; if (change(row,o)===false) exit=true; row=null; }
                if (!exit && command==='ChangeFind') { findNext(o); if (!current) exit=true; }
                else if (!exit && command==='ChangeAll') {
                    while (cursor<ids.length) {
                        frameId=ids[cursor++]; row=null;
                        shared.progress.update(MTUI.text('Changing equations','Замена в формулах'),cursor,ids.length,MTUI.text('Frame ID=', 'ID фрейма=')+frameId);
                        checkCancelled();
                        try { row=inspect(frameId,o); } catch (e) { skip(frameId,e); if (stopTransport(e)) { MTUI.alert(MTUIMessage(MTUI.errorText(e)),'MT-Script',true); break; } }
                        if (row && change(row,o)===false) { row=null; break; } row=null;
                    }
                    exit=true;
                } else if (cursor>=ids.length) exit=true;
            }
        } while (!exit);
        perf.phase('save_settings');
        unhighlight(); current=null; ids=null; releaseReports(); adapter=null;
        shared.progress.update(MTUI.text('Saving Find/Change settings','Сохранение настроек поиска и замены'),0,1,'mtscript.ini');
        checkCancelled();
        try {
            context.save(ui,format,pref);
        } catch (settingsError) {
            // A settings save failure must not discard prepared equations.
            if (!rows.length) throw settingsError;

            shared.log(
                'WARNING',
                'SAVE_FINDCHANGE_SETTINGS',
                'mtscript.ini',
                String(settingsError.message || settingsError)
            );

            shared.progress.close();

            MTUI.alert(
                MTUI.text(
                    'Could not save Find/Change settings. Conversion of prepared equations will continue.\n\n',
                    'Не удалось сохранить настройки поиска и замены. Обработка подготовленных формул будет продолжена.\n\n'
                ) + MTUIMessage(MTUI.errorText(settingsError)),
                'MT-Script',
                true
            );
        }

        context=null; ui=null;
        if (rows.length) launch();
        else {
            shared.progress.close();
            if (skipped) {
                perf.phase('notice_dialog');
                MTUI.alert(MTUI.text('Skipped equations: ','Пропущено формул: ')+skipped+(shared.logAllows('WARNING') ? MTUI.text('. See mt-script.log.','. См. mt-script.log.') : '.'),'MT-Script',false,'warning');
            }
        }
    } catch (e) {
        if (e===cancelled) {
            outcome='Cancelled';
            perf.phase('cancel_cleanup');
            discardPrepared();
            shared.progress.close();
            cancelReport=MTUI.text('Find/Change stopped by user.','Поиск и замена остановлены пользователем.');
            shared.log('CANCEL','RUN',mtIsCS4 ? cs4DocumentName || '' : (doc ? doc.name : ''),cancelReport);
            return;
        }
        outcome='Failed';
        perf.phase('error_handling');
        shared.log('ERROR','RUN',mtIsCS4 ? cs4DocumentName || '' : (doc ? doc.name : ''),String(e.message || e)); shared.progress.close();
        if (written && !launched) {
            shared.state.pending=null;
            try {
                var failedProtocol=shared.readIni();
                if (shared.get(failedProtocol,'Command','RequestId',true)!==id) throw MTUI.prefix(Error('Request changed'), "Request changed", "Запрос изменился");
                shared.set(failedProtocol.lines,'Result','Status','Failed');
                shared.set(failedProtocol.lines,'Result','ErrorCode','LaunchFailed');
                shared.set(failedProtocol.lines,'Result','CompletedUTC',shared.utcNow());
                shared.writeText(shared.iniFile,shared.finish(failedProtocol.lines),false,id);
                shared.writeProcessing(id,{Status:'LaunchFailed',Requested:rows.length,Updated:0,LayoutApplied:0,Failed:rows.length,Message:String(e.message || e).replace(/[\r\n\x00]+/g,' | '),DetailCount:0,CompletedUTC:shared.utcNow()});
            }
            catch (saveError) { shared.log('ERROR','SAVE_FAILURE','',String(saveError)); }
        }
        perf.phase('notice_dialog');
        MTUI.alert(MTUIMessage(MTUI.errorText(e)),'MT-Script',true);
    } finally {
        perf.phase('cleanup');
        if (ids && !scopeCount) scopeCount=ids.length;
        unhighlight(); current=null; ids=null; selectedIds=null; context=null; releaseReports(); adapter=null;
        // Неопределённый ответ MTFileTools может означать, что запись ещё выполняется.
        // В остальных случаях удаляем только собственную пустую папку. На ошибке
        // непустая папка сохраняет промежуточные результаты для диагностики.
        if (!launched && !uncertainWrite && workFolder) {
            try {
                if (!workFolder.alias && !workFolder.parent.alias && workFolder.exists &&
                    workFolder.getFiles().length === 0 && !workFolder.remove()) {
                    shared.log('WARNING','TEMP_CLEANUP',workFolder.fsName,workFolder.error);
                }
            } catch (stageCleanupError) {
                shared.log('WARNING','TEMP_CLEANUP',workFolder.fsName,String(stageCleanupError));
            }
        }
        if (locked && !launched) try { shared.releaseLock(id); } catch (lockError) { shared.log('ERROR','RELEASE_LOCK','',String(lockError)); }
        shared.progress.close(); app.scriptPreferences.enableRedraw=oldRedraw; app.scriptPreferences.userInteractionLevel=oldInteraction;
        shared.log('END','SCRIPT_EXIT',mtIsCS4 ? cs4DocumentName || '' : (doc ? doc.name : ''),launched ? 'WAITING_CALLBACK' : 'finished');
        if (transportFailed && outcome==='Succeeded') outcome=launched ? 'PartialSubmitted' : 'Failed';
        else if (launched && outcome==='Succeeded') outcome='Submitted';
        perf.report(id,outcome,'scope_items='+scopeCount+'; checked='+checked+'; prepared='+rows.length+'; skipped='+skipped);
        if (cancelReport) MTUI.alert(cancelReport,'MT-Script',false,'warning');
    }
}

// Даже при одинаковых часах и случайном числе разные версии InDesign
// получают разные имена каталога при работе с одной публикацией.
var runId = 'fc-' + String(mtHostVersion).replace('.', '_') + '-' +
    new Date().getTime() + '-' + Math.floor(Math.random() * 2147483647);
try {
    MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
} catch (profileError) {
    MTUI.alert(MTUI.errorText(profileError), 'MT-Script', true);
    return;
}
var shared=MTFindShared(String($.fileName),runId);
MTFindMain(shared);
})();
