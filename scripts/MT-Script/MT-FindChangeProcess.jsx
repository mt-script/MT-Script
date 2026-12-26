#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
/* MT-FindChangeProcess. Refactored from the supplied MT-FindChange(1).jsx, 11 October 2026. */
(function () {
    // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
    var mtHostVersion = parseFloat(app.version);
    var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;

    // Модуль загружается рядом с выполняемым JSX только в тех версиях,
    // где этому скрипту нужен старый вариант операции.
    var MTCS4DocumentId;
    if (mtIsCS4) {
        var mtLegacyFile = new File(new File($.fileName).parent.fullName + '/MT-Legacy.jsx');
        if (!mtLegacyFile.exists) {
            throw Error('Не найден модуль совместимости / Missing compatibility module: ' + mtLegacyFile.fsName);
        }
        var createLegacyTools = $.evalFile(mtLegacyFile);
        var mtLegacy = createLegacyTools(mtLegacyFile);
        MTCS4DocumentId = mtLegacy.documentId;
    }



/* MT-UI-LANGUAGE-BEGIN */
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
            parent = new Folder(parent.fsName || parent.fullName || String(parent));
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
// Поля путей MTGate и Link.filePath хранят полные пути ОС. При
// восстановлении File/Folder защищаем буквальный процент, чтобы папка
// «%20» не была принята за соседнюю папку с пробелом.
function cs4FindNativePath(path) {
    return path && path.fullName ? path.fullName : String(path).replace(/%/g, '%25');
}


// Путь из запроса доступен даже после закрытия исходной публикации.
function cs4PublicationFolder(nativePath) {
    return new File(cs4FindNativePath(nativePath)).parent;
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
    if (mtIsCS4 && state.pending && state.pending.type === 'FindChangeConvert' &&
            state.pending.documentPath && (!requestId || requestId === state.pending.id)) {
        // Привязываем журнал к папке, сохранённой при отправке запроса.
        // Здесь ещё нельзя читать filePath у отложенной ссылки на документ.
        journal = new File(cs4PublicationFolder(state.pending.documentPath).fullName + '/mt-script.log');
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
        bind:function(doc) { journal=new File(doc.filePath.fullName+'/mt-script.log'); }};
}
/* MT-FindChange callback. ES3; metadata only, no FileTools or MTEF inspection. */
function MTFindProcess(shared) {
    var state = shared.state, p = null, pending = null, doc = null, settings = null,
        id = '', runId = '', ru = false, claimed = false, mayFinish = false, release = false,
        gateOwnsLock = false, manualLock = false, requestStage = null,
        updated = 0, failed = 0, layoutApplied = 0, warningCount = 0,
        layouts = [], restores = [], allocations = {}, notes = [],
        i, r = null, row = null, output = null, destination = null, data = null,
        raw = null, status = '', globalStatus = '', result = null, succeeded = 0;
    var perf=shared.perf(shared.logAllows('PERF'),'PERF_FINDCHANGE_PROCESS'), outcome='Failed',
        requested=0, cancelledCount=0, itemStarted;
    var FSO = {path: shared.pathKey};
    var MTJournal = {error: function(action, error) {audit('ERROR', action, '', errorText(error));}};

    function tr(en, russian) {var selected = ru ? russian : en; return String(en).length >= 24 ? MTUI.record(selected, en, russian) : selected;}
    function errorText(e) {return String(e && e.message ? e.message : e);}
    function audit(level, action, subject, detail) {
        try {shared.log(level, action, subject || '', 'RequestId=' + id + '; ' + (detail || ''));}
        catch (logError) {if (notes.length < 32) notes.push('Log: ' + errorText(logError));}
    }
    function warn(row, message) {row.warnings.push(message);}
    function fail(message) {throw Error(message);}
    function oneLine(message) {return String(message).replace(/[\r\n\x00]+/g, ' ');}
    function get(section, key, required) {return shared.get(p, section, key, required);}
    function terminal(value) {return /^(Succeeded|Warning|Failed|Cancelled|LaunchFailed)$/.test(value);}
    function pathEquals(a, b) {
        return shared.pathKey(new File(mtIsCS4 ? cs4FindNativePath(a) : a)) ===
            shared.pathKey(new File(mtIsCS4 ? cs4FindNativePath(b) : b));
    }
    function step(stage, current, total, subject, force) {
        if (shared.progress) shared.progress.update(stage, current, total, subject || '', force);
    }
    function finishProcessing(cancelledCount) {
        perf.phase('finish_processing');
        shared.progress.lockCancellation();
        status = failed || warningCount ? (updated ? 'Warning' : 'Failed') : 'Succeeded';
        if (cancelledCount) status = updated ? 'Warning' : 'Cancelled';
        else if (globalStatus === 'Cancelled' && !updated) status = 'Cancelled';
        var report = tr('Find/Change: requested ', 'Поиск/замена: отправлено ') + pending.rows.length +
            tr('; replaced ', '; заменено ') + updated + tr('; layout applied ', '; оформлено ') + layoutApplied +
            tr('; failed ', '; ошибок ') + failed + tr('; warnings ', '; предупреждений ') + warningCount;
        MTUI.record(report,
            'Find/Change: requested ' + pending.rows.length + '; replaced ' + updated + '; layout applied ' + layoutApplied + '; failed ' + failed + '; warnings ' + warningCount,
            'Поиск/замена: отправлено ' + pending.rows.length + '; заменено ' + updated + '; оформлено ' + layoutApplied + '; ошибок ' + failed + '; предупреждений ' + warningCount);
        if (cancelledCount) report += '\n' + tr('Stopped by user. Equations left unapplied: ',
            'Остановлено пользователем. Не применено формул: ') + cancelledCount;
        if (notes.length) report += '\n' + notes.join('\n');
        var values = {Status:status, Requested:pending.rows.length, Updated:updated, LayoutApplied:layoutApplied,
            Failed:failed, Message:oneLine(report), DetailCount:0, CompletedUTC:shared.utcNow()};
        if (cancelledCount) values.Cancelled = cancelledCount;
        result = receipt(values, report); release = true;
        perf.phase('write_processing_final');
        shared.writeProcessing(id, values);
        // После записи итогового статуса удаляем лишь известный снимок и свою
        // пустую папку. Если остались ошибки, исходники или другие файлы —
        // сохраняем их. Чужие каталоги и старый плоский корень не обходим.
        if (requestStage && !pending.stageWriteUncertain && updated === requested && requested > 0) {
            try {
                if (!requestStage.alias && !requestStage.parent.alias) {
                    if (pending.preferencesFile) {
                        var prefFile = new File(requestStage.fullName + '/preferences-' + id + '.eqp');
                        if (!prefFile.alias && prefFile.exists && !prefFile.remove()) {
                            audit('WARNING', 'TEMP_CLEANUP', prefFile.fsName, prefFile.error);
                        }
                    }
                    if (requestStage.exists && requestStage.getFiles().length === 0 && !requestStage.remove()) {
                        audit('WARNING', 'TEMP_CLEANUP', requestStage.fsName, requestStage.error);
                    }
                }
            } catch (cleanupError) {
                audit('WARNING', 'TEMP_CLEANUP', requestStage.fsName, errorText(cleanupError));
            }
        }
        outcome=status;
        audit(cancelledCount ? 'CANCEL' : 'END', 'PROCESS', '', report);
        return result;
    }
    function remember(object, name, value) {
        restores.push({object:object, name:name, value:object[name]});
        object[name] = value;
    }
    function receipt(values, report) {
        var item = {iniPath:shared.iniFile.fsName, values:values, report:report,
            status:values.Status, updated:updated, layoutApplied:layoutApplied, failed:failed};
        if (!state.completed) state.completed = {};
        if (!state.order) state.order = [];
        state.completed['$' + id] = item;
        state.order.push(id);
        while (state.order.length > 20) delete state.completed['$' + state.order.shift()];
        if (state.pending && state.pending.id === id) state.pending = null;
        return item;
    }
    function binary(file) {
        var f = new File(file.fullName), value, error;
        f.encoding = 'BINARY';
        if (!f.open('r')) throw MTUI.prefix(Error('Cannot read: ' + f.fsName + '; ' + f.error), "Cannot read: ", "Не удалось прочитать: ");
        try {
            f.encoding = 'BINARY';
            if (!f.seek(0, 0)) throw MTUI.prefix(Error('Cannot seek: ' + f.fsName), "Cannot seek: ", "Не удалось перейти к позиции в файле: ");
            value = f.read(); error = f.error;
            if (error || typeof value !== 'string' || value.length !== f.length)
                throw MTUI.prefix(Error('Incomplete file read: ' + f.fsName + '; ' + error), "Incomplete file read: ", "Неполное чтение файла: ");
        } finally {f.close();}
        return value;
    }
    function sameBytes(a, b) {
        var x = new File(a.fullName), y = new File(b.fullName), left, right;
        if (!x.exists || !y.exists || x.length !== y.length) return false;
        x.encoding = y.encoding = 'BINARY';
        if (!x.open('r')) throw MTUI.prefix(Error('Cannot read: ' + x.fsName), "Cannot read: ", "Не удалось прочитать: ");
        try {
            if (!y.open('r')) throw MTUI.prefix(Error('Cannot read: ' + y.fsName), "Cannot read: ", "Не удалось прочитать: ");
            try {
                x.encoding = y.encoding = 'BINARY';
                if (!x.seek(0, 0) || !y.seek(0, 0)) throw MTUI.prefix(Error('Cannot seek copied file'), "Cannot seek copied file", "Не удалось перейти к позиции в скопированном файле");
                while (!x.eof) {
                    left = x.read(65536); right = y.read(65536);
                    if (x.error || y.error) throw Error(x.error || y.error);
                    if (left !== right) return false;
                }
                return y.eof;
            } finally {y.close();}
        } finally {x.close();}
    }
    function eq(file) {return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(File.decode(file.name));}
    function normal(number) {return String(number).replace(/^0+(?=\d)/, '');}
    function compare(a, b) {
        a = normal(a); b = normal(b);
        return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 : 1));
    }
    function increment(number) {
        var text = normal(number).split(''), at = text.length - 1;
        while (at >= 0 && text[at] === '9') text[at--] = '0';
        if (at < 0) text.unshift('1'); else text[at] = String(Number(text[at]) + 1);
        return text.join('');
    }
    function allocate(source) {
        var folder = source.parent, key = '$' + shared.pathKey(folder), a = allocations[key],
            width = eq(source)[1].length, files, i, match, number, target;
        if (!a) {
            a = {max:'0'};
            files = folder.getFiles();
            for (i = 0; i < files.length; i++) if (files[i] instanceof File && (match = eq(files[i])))
                if (compare(match[1], a.max) > 0) a.max = normal(match[1]);
            allocations[key] = a;
        }
        number = increment(a.max);
        while (true) {
            while (number.length < width) number = '0' + number;
            target = new File(folder.fullName + '/Eqn' + number + '.' + pending.format);
            if (!target.exists) break;
            number = increment(number);
        }
        a.max = normal(number);
        return target;
    }
    function checkContainer(bytes, extension) {
        var p = bytes.substr(0, 4) === '\xD7\xCD\xC6\x9A' ? 22 : 0;
        if (extension === 'eps' && (bytes.substr(0, 4) === '%!PS' || bytes.substr(0, 4) === '\xC5\xD0\xD3\xC6')) return;
        if (extension === 'gif' && /^(GIF87a|GIF89a)/.test(bytes)) return;
        if (extension === 'wmf' && bytes.length >= p + 18 &&
            (bytes.charCodeAt(p) === 1 || bytes.charCodeAt(p) === 2) && bytes.charCodeAt(p + 1) === 0 &&
            bytes.charCodeAt(p + 2) === 9 && bytes.charCodeAt(p + 3) === 0 &&
            bytes.charCodeAt(p + 4) === 0 && (bytes.charCodeAt(p + 5) === 1 || bytes.charCodeAt(p + 5) === 3)) return;
        throw MTUI.prefix(Error('Output container does not match ' + extension + ': ' + destination.fsName), "Output container does not match ", "Контейнер выходного файла не соответствует формату ");
    }
    function resolveItem(item) {
        var frame = item.frame || doc.rectangles.itemByID(Number(item.frameId)), graphic, link, source;
        frame = concrete(frame);
        if (!valid(frame) || String(frame.id) !== String(item.frameId)) throw MTUI.prefix(Error('Original frame unavailable'), "Original frame unavailable", "Исходный фрейм недоступен");
        // Параметр запроса фиксирует конкретное открытие публикации. Поиск
        // исходного фрейма по его собственному id дополняется проверкой владельца.
        if (String(mtIsCS4 ? MTCS4DocumentId(documentOf(frame), true) : documentOf(frame).id) !== pending.documentId)
            throw MTUI.prefix(Error('Frame belongs to another document'), "Frame belongs to another document", "Фрейм принадлежит другой публикации");
        checkFrame(frame); graphic = currentGraphic(frame); link = graphic.itemLink;
        if (String(graphic.id) !== String(item.graphicId) || String(graphic.parent.id) !== String(item.frameId))
            throw MTUI.prefix(Error('Original graphic was removed or replaced'), "Original graphic was removed or replaced", "Исходное изображение удалено или заменено");
        if (!valid(link) || String(link.id) !== String(item.linkId) || link.status === LinkStatus.LINK_EMBEDDED ||
            link.status === LinkStatus.LINK_MISSING || !pathEquals(link.filePath, item.sourcePath))
            throw MTUI.prefix(Error('Original equation link changed or is unavailable'), "Original equation link changed or is unavailable", "Исходная связь формулы изменилась или недоступна");
        // В CS4 статуса LINK_INACCESSIBLE нет. Ниже по-прежнему проверяются
        // существование исходного файла и его соответствие отправленной версии.
        if ((!mtIsCS4 && link.status === LinkStatus.LINK_INACCESSIBLE) || link.status === LinkStatus.LINK_OUT_OF_DATE)
            throw MTUI.prefix(Error('Original equation link is inaccessible or out of date'), "Original equation link is inaccessible or out of date", "Исходная связь формулы недоступна или устарела");
        source = new File(mtIsCS4 ? cs4FindNativePath(item.sourcePath) : item.sourcePath);
        if (!source.exists) throw MTUI.prefix(Error('Source file missing: ' + item.sourcePath), "Source file missing: ", "Исходный файл отсутствует: ");
        if ((item.sourceLength !== undefined && Number(source.length) !== item.sourceLength) ||
            (item.sourceModified !== undefined && String(source.modified) !== item.sourceModified))
            throw MTUI.prefix(Error('Source file changed while MTGateCC was working: ' + source.fsName), "Source file changed while MTGateCC was working: ", "Исходный файл изменился во время работы MTGateCC: ");
        return {frame:frame, graphic:graphic};
    }
    // Путь, записанный в MTGate.ini, — системный. Сначала защищаем буквальный
    // процент от повторного URI-декодирования в конструкторе File/Folder.
    function stagedFile(path) {
        return new File(cs4FindNativePath(path));
    }


    function verifyRequestStage() {
        var root = new Folder(doc.filePath.fullName + '/.mt-stage');
        var isolated = pending.stageLayout === 2;
        var expected = root;
        if (isolated) {
            if (!/^fc-[0-9]+(?:_[0-9]+)?-[0-9]+-[0-9]+$/.test(id)) {
                fail(tr('Invalid FindChange staging identity.', 'Неверный идентификатор рабочей папки FindChange.'));
            }
            expected = new Folder(root.fullName + '/' + id);
        }
        // Состояние старой версии не содержит stageLayout. Такой запрос может
        // ссылаться только на общий корень. В нём никогда не удаляем сам каталог.
        if (!expected.exists || root.alias || expected.alias ||
            new Folder(cs4FindNativePath(pending.workFolder)).fullName !== expected.fullName ||
            new Folder(cs4FindNativePath(get('Context', 'WorkFolder', true))).fullName !== expected.fullName) {
            fail(tr('FindChange staging folder does not match the request.',
                'Рабочая папка FindChange не соответствует запросу.'));
        }
        return isolated ? expected : null;
    }


    function verifyItemStage(item, number) {
        var input = stagedFile(item.mtefPath);
        var expected = new File(requestStage.fullName + '/MTEF-' + id + '-' + number + '.txt');
        var output = stagedFile(item.outputPath);
        if (input.fullName !== expected.fullName || output.parent.fullName !== requestStage.fullName ||
            input.alias || output.alias || stagedFile(item.sourcePath).fullName === output.fullName) {
            fail(tr('Unexpected staged files for item ', 'Неверные промежуточные файлы объекта ') + number);
        }
    }


    function cleanItemFiles(item) {
        var paths = [item.mtefPath, item.outputPath], i, file;
        step(MTUI.text('Removing used temporary files', 'Удаление использованных временных файлов'), 0, 2, item.sourcePath);
        for (i = 0; i < paths.length; i++) {
            if (pending.stageLayout === 2) {
                // Для нового запроса совпадение пути проверяется без повторного
                // декодирования процентов, в том числе и в версиях CC.
                file = stagedFile(paths[i]);
                if (!requestStage || requestStage.alias || requestStage.parent.alias ||
                    file.alias || file.parent.fullName !== requestStage.fullName ||
                    file.fullName === stagedFile(item.sourcePath).fullName) continue;
            } else {
                file = new File(mtIsCS4 ? cs4FindNativePath(paths[i]) : paths[i]);
                // Совместимость с уже подготовленными строками прежней плоской схемы.
                if (shared.pathKey(file.parent) !== shared.pathKey(
                        new Folder(mtIsCS4 ? cs4FindNativePath(pending.workFolder) : pending.workFolder)) ||
                    pathEquals(file.fsName, item.sourcePath)) continue;
            }
            try {
                if (file.exists && !file.remove()) audit('WARNING', 'TEMP_CLEANUP', file.fsName, file.error || 'Cannot remove used temporary file');
            } catch (cleanupError) {audit('WARNING', 'TEMP_CLEANUP', file.fsName, errorText(cleanupError));}
        }
    }

    /* Tested current ConvertProcess metadata and layout routines are inserted below. */
    function kind(o) {
    try {
        return o.constructor.name;
    } catch (_) {
        return '';
    }
}

function valid(o) {
    return o !== null && o !== undefined && o.isValid !== false;
}

function concrete(o) {
    return o.getElements ? o.getElements()[0] : o;
}

function key(o) {
    if (!valid(o)) throw MTUI.prefix(new Error(tr('The object is no longer available.', 'Объект больше недоступен.')), 'The object is no longer available.', 'Объект больше недоступен.');
    var id = optional(o, 'id');
    if (id !== null && id !== undefined) return kind(o) + ':' + id;
    return o.toSpecifier();
}

function optional(o, name) {
    try {
        return o[name];
    } catch (_) {
        return null;
    }
}

function anchorOf(item) {
    var child = item,
        p, i = 0;
    while (valid(child) && i++ < 100) {
        p = optional(child, 'parent');
        if (kind(p) === 'Character') return {
            root: child,
            character: concrete(p)
        };
        if (!valid(p) || /^(Page|Spread|MasterSpread|Document|Application|Cell)$/.test(kind(p))) return null;
        child = p;
    }
    return null;
}

function checkFrame(frame) {
    if (frame.graphics.length !== 1) throw MTUI.prefix(Error(tr('The frame must contain exactly one graphic.',
        'Фрейм должен содержать ровно одно изображение.')), 'The frame must contain exactly one graphic.', 'Фрейм должен содержать ровно одно изображение.');
    var a = anchorOf(frame);
    if (a && a.root.allGraphics.length !== 1) throw MTUI.prefix(Error(tr(
        'An anchored group with several graphics cannot be aligned as one equation.',
        'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.')), 'An anchored group with several graphics cannot be aligned as one equation.', 'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.');
}

function documentOf(item) {
    var o = item,
        i = 0;
    while (valid(o) && i++ < 100) {
        if (kind(o) === 'Document') return o;
        o = optional(o, 'parent');
    }
    throw MTUI.prefix(Error(tr('Unable to determine the equation document.', 'Не удалось определить публикацию формулы.')), 'Unable to determine the equation document.', 'Не удалось определить публикацию формулы.');
}

function baselineFromData(data, extension) {
    var length = data.length, value = null, p, stop, n, fn, count, c,
        packed, tag, label, size, appId, payload, s = data, m;

    function need(at, bytes) {
        if (at < 0 || bytes < 0 || at > length || bytes > length - at)
            throw MTUI.prefix(Error('Truncated ' + extension.toUpperCase() + ' baseline metadata.'), 'Truncated ' + extension.toUpperCase() + ' baseline metadata.', 'Неполные метаданные базовой линии ' + extension.toUpperCase() + '.');
    }
    function readByte(at) { need(at, 1); return data.charCodeAt(at) & 255; }
    function word(at) { need(at, 2); return readByte(at) + readByte(at + 1) * 256; }
    function dword(at) { need(at, 4); return word(at) + word(at + 2) * 65536; }
    function signature(at, text) {
        return at >= 0 && at <= length && text.length <= length - at &&
            data.substr(at, text.length) === text;
    }
    // Skip GIF data blocks; retain at most six metadata bytes.
    function blocks(collect) {
        var out = '', size;
        while (true) {
            size = readByte(p++);
            if (!size) break;
            need(p, size);
            if (collect && out.length < 6)
                out += data.substr(p, Math.min(size, 6 - out.length));
            p += size;
        }
        return out;
    }

    if (extension === 'eps') {
        if (signature(0, '\xC5\xD0\xD3\xC6')) {
            need(0, 30);
            p = dword(4); n = dword(8);
            need(p, n);
            if (p < 30 || n < 4 || !signature(p, '%!PS'))
                throw MTUI.prefix(Error('Invalid EPS PostScript section for baseline metadata.'), "Invalid EPS PostScript section for baseline metadata.", "Некорректная секция PostScript EPS с метаданными базовой линии.");
            s = data.substr(p, n);
        } else if (!signature(0, '%!PS')) return null;
        // indexOf в CS4 может пропустить строку после первого байта NUL.
        // Бинарный блок EPS допустим перед меткой. Обратный поиск проверяет
        // её наличие, а разбор DSC ниже определяет действительное значение.
        if ((mtIsCS4 ? s.lastIndexOf('%%Baseline:') : s.indexOf('%%Baseline:')) < 0) return null;
        var nextLine = /([^\r\n]*)(?:\r\n|\r|\n|$)/g, line, depth = 0;
        while (nextLine.lastIndex < s.length) {
            line = nextLine.exec(s)[1];
            if (line.charAt(0) === '%') {
                // DSC payload can contain arbitrary bytes, including fake DSC comments.
                m = /^%%BeginData:[ \t]*(\d+)(?:[ \t]+(?:Hex|Binary|ASCII))?(?:[ \t]+(Bytes|Lines))?[ \t]*$/.exec(line) ||
                    /^%%BeginBinary:[ \t]*(\d+)[ \t]*$/.exec(line);
                if (m) {
                    count = Number(m[1]);
                    if (m[2] === 'Lines') {
                        while (count > 0 && nextLine.lastIndex < s.length) {
                            nextLine.exec(s);
                            count--;
                        }
                    } else {
                        nextLine.lastIndex = Math.min(s.length, nextLine.lastIndex + count);
                    }
                    continue;
                }
                if (/^%%BeginDocument[ \t]*:/.test(line)) {
                    depth++;
                    continue;
                }
                if (/^%%EndDocument[ \t]*$/.test(line)) {
                    if (depth > 0) depth--;
                    continue;
                }
            }
            if (depth === 0 && line.indexOf('%%Baseline:') >= 0) {
                m = /^[ \t]*%%Baseline:[ \t]*([+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)(?=[ \t]|$)/.exec(line);
                if (m && isFinite(Number(m[1]))) return Number(m[1]);
            }
        }
        return null;
    }
    if (extension === 'wmf') {
        p = signature(0, '\xD7\xCD\xC6\x9A') ? 22 : 0;
        need(p, 18);
        if ((word(p) !== 1 && word(p) !== 2) || word(p + 2) !== 9 ||
            (word(p + 4) !== 0x100 && word(p + 4) !== 0x300)) return null;
        stop = p + dword(p + 6) * 2;
        if (stop < p + 18 || stop > length)
            throw MTUI.prefix(Error('Invalid WMF length for baseline metadata.'), "Invalid WMF length for baseline metadata.", "Некорректная длина WMF при чтении метаданных базовой линии.");
        p += 18;
        while (p < stop) {
            if (stop - p < 6) throw MTUI.prefix(Error('Truncated WMF record for baseline metadata.'), "Truncated WMF record for baseline metadata.", "Неполная запись WMF с метаданными базовой линии.");
            n = dword(p) * 2; fn = word(p + 4);
            if (n < 6 || n > stop - p)
                throw MTUI.prefix(Error('Invalid WMF record length for baseline metadata.'), "Invalid WMF record length for baseline metadata.", "Некорректная длина записи WMF с метаданными базовой линии.");
            if (fn === 0) {
                if (n !== 6 || p + n !== stop)
                    throw MTUI.prefix(Error('Invalid WMF end record for baseline metadata.'), "Invalid WMF end record for baseline metadata.", "Некорректная конечная запись WMF при чтении метаданных базовой линии.");
                return value;
            }
            if (fn === 0x626 && n >= 10 && word(p + 6) === 15) {
                count = word(p + 8); c = p + 10;
                if (count > n - 10)
                    throw MTUI.prefix(Error('Invalid WMF comment length for baseline metadata.'), "Invalid WMF comment length for baseline metadata.", "Некорректная длина комментария WMF с метаданными базовой линии.");
                if (count >= 10 && signature(c, 'MathType') && word(c + 8) === 0) {
                    if (count < 12)
                        throw MTUI.prefix(Error('Truncated WMF MathType baseline metadata.'), "Truncated WMF MathType baseline metadata.", "Неполные метаданные базовой линии MathType в WMF.");
                    if (value === null) value = word(c + 10) / 16;
                }
            }
            p += n;
        }
        throw MTUI.prefix(Error('WMF end record missing for baseline metadata.'), "WMF end record missing for baseline metadata.", "Конечная запись WMF отсутствует при чтении метаданных базовой линии.");
    }
    if (extension === 'gif') {
        if (!signature(0, 'GIF87a') && !signature(0, 'GIF89a')) return null;
        need(0, 13); p = 13; packed = readByte(10);
        if (packed & 128) {
            n = 3 * Math.pow(2, (packed & 7) + 1);
            need(p, n); p += n;
        }
        while (p < length) {
            tag = readByte(p++);
            if (tag === 0x3B) return value;
            if (tag === 0x21) {
                label = readByte(p++);
                if (label === 0xFF) {
                    size = readByte(p++); need(p, size);
                    appId = data.substr(p, size); p += size;
                    payload = blocks(size === 11 && appId === 'MathType002');
                    if (size === 11 && appId === 'MathType002') {
                        if (payload.length < 6)
                            throw MTUI.prefix(Error('Truncated GIF MathType baseline metadata.'), "Truncated GIF MathType baseline metadata.", "Неполные метаданные базовой линии MathType в GIF.");
                        if (value === null)
                            value = (payload.charCodeAt(0) & 255) +
                                (payload.charCodeAt(1) & 255) * 256;
                    }
                } else blocks(false);
            } else if (tag === 0x2C) {
                need(p, 9); packed = readByte(p + 8); p += 9;
                if (packed & 128) {
                    n = 3 * Math.pow(2, (packed & 7) + 1);
                    need(p, n); p += n;
                }
                need(p, 1); p++; // LZW minimum code size.
                blocks(false);
            } else throw MTUI.prefix(Error('Invalid GIF record for baseline metadata.'), "Invalid GIF record for baseline metadata.", "Некорректная запись GIF при чтении метаданных базовой линии.");
        }
        throw MTUI.prefix(Error('GIF trailer missing for baseline metadata.'), "GIF trailer missing for baseline metadata.", "Завершающая запись GIF отсутствует при чтении метаданных базовой линии.");
    }
    return null;
}

function setWrap(row, singleLine) {
    
    var w = row.frame.textWrapPreferences,
        parent;
    if (settings.myDisableTextWrap) {
        row.wrapDisabled = false;
        row.graphic.textWrapPreferences.textWrapMode = TextWrapModes.NONE;
        w.textWrapMode = TextWrapModes.NONE;
        parent = row.frame.parent;
        while (kind(parent) === 'Group') {
            parent.textWrapPreferences.textWrapMode = TextWrapModes.NONE;
            parent = parent.parent;
        }
        row.wrapDisabled = true;
    } else {
        w.inverse = false;
        w.textWrapMode = TextWrapModes.JUMP_OBJECT_TEXT_WRAP;
        // CS4 отклоняет пару [верх, низ] в этом режиме (ошибка 30477).
        // Для CS4 используем полный массив [верх, лево, низ, право].
        if (mtHostVersion >= 7 && mtHostVersion < 9) {
            w.textWrapOffset = [0, singleLine ? settings.myDopShifting : settings.myBetaFormula];
        } else {
            w.textWrapOffset = [0, 0, singleLine ? settings.myDopShifting : settings.myBetaFormula, 0];
        }
    }
}

function finishSpacing(rows) {
    
    var i, anchor, single, paragraph;
    if (!rows.length) return;
    try {
        doc.recompose();
    } catch (e) {
        MTJournal.error('RECOMPOSE_OR_SPACING', e);
        for (i = 0; i < rows.length; i++)
            if (rows[i].layoutPrepared) rows[i].errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                errorText(e));
        return;
    }
    for (i = 0; i < rows.length; i++) {
        if (!rows[i].layoutPrepared || rows[i].errors.length) continue;
        try {

            single = false;
            if (!settings.myDisableTextWrap && settings.myDopShiftingFlag) {
                anchor = anchorOf(rows[i].frame);
                paragraph = anchor.character.paragraphs.item(0);
                single = paragraph.lines.length === 1;
            }
            setWrap(rows[i], single);
        } catch (e) {
            MTJournal.error('RECOMPOSE_OR_SPACING', e);
            rows[i].errors.push(tr('Final spacing: ', 'Итоговый интервал: ') + errorText(e));
        }
    }
    try {
        doc.recompose();
    } catch (e) {
        MTJournal.error('RECOMPOSE_OR_SPACING', e);
        for (i = 0; i < rows.length; i++)
            if (rows[i].layoutPrepared) rows[i].errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                errorText(e));
    }
    // Complete only after the final spacing pass and recomposition succeeded.
    for (i = 0; i < rows.length; i++) {
        if (rows[i].layoutPrepared && !rows[i].errors.length) rows[i].layoutApplied = true;
    }
}

function baselineInPoints(row, raw) {
    if (raw === null || row.format !== 'gif') return raw;
    var ppi = optional(row.graphic, 'actualPpi');
    if (ppi && typeof ppi !== 'number' && ppi.length === 2) ppi = ppi[1];
    ppi = Number(ppi);
    if (!isFinite(ppi) || ppi <= 0) {
        warn(row, tr('GIF resolution is unavailable; baseline alignment was skipped.',
            'Разрешение GIF недоступно; выравнивание по базовой линии пропущено.'));
        return null;
    }
    return raw * 72 / ppi;
}

function currentGraphic(frame) {
    if (!valid(frame) || frame.graphics.length !== 1) throw MTUI.prefix(Error(tr('The equation graphic is unavailable.',
        'Изображение формулы недоступно.')), 'The equation graphic is unavailable.', 'Изображение формулы недоступно.');
    return concrete(frame.graphics.item(0));
}

function updateConverted(frame, source, row) {
    var fresh = currentGraphic(frame),
        current = fresh.itemLink;
    var before = Number(current.status); // Read the current status, as in Formula_Resize.
    current.update(); // Always call, even for identical bytes, names and extensions.
    fresh = currentGraphic(frame);
    current = fresh.itemLink;
    if (!valid(current))
        throw MTUI.prefix(Error(tr('The updated graphic has no valid link. Expected file: ',
            'У обновлённой графики нет доступной связи. Ожидаемый файл: ') + source.fsName), 'The updated graphic has no valid link. Expected file: ', 'У обновлённой графики нет доступной связи. Ожидаемый файл: ');
    var actual = new File(mtIsCS4 ? cs4FindNativePath(current.filePath) : current.filePath),
        after = Number(current.status);
    if (FSO.path(actual) !== FSO.path(source))
        throw MTUI.prefix(Error(tr('The updated link points to a different file.',
                'Обновлённая связь указывает на другой файл.') + '\n' +
            tr('Expected file: ', 'Ожидаемый файл: ') + source.fsName + '\n' +
            tr('Actual file: ', 'Фактический файл: ') + actual.fsName), 'The updated link points to a different file.', 'Обновлённая связь указывает на другой файл.');
    audit('INFO', 'LINK_STATUS', source.fsName, 'before=' + before + '; after=' + after);
    // A returned update must not abort layout merely because the immediately
    // read status is still OUT_OF_DATE. Report it explicitly, without hiding it.
    if (after === Number(LinkStatus.LINK_OUT_OF_DATE) && row)
        warn(row, tr(
            'Link update() returned, but InDesign still reports LINK_OUT_OF_DATE. Check this link after the script finishes.',
            'Вызов update() завершён, но InDesign всё ещё сообщает LINK_OUT_OF_DATE. Проверьте эту связь после завершения скрипта.'
            ));
    return fresh;
}

function relinkConverted(frame, destination, source, row) {
    var fresh, restored = false;
    try {
        fresh = currentGraphic(frame);
        fresh.itemLink.relink(destination);
        return updateConverted(frame, destination, row);
    } catch (e) {
        MTJournal.error('RELINK_CONVERTED', e);
        try {
            fresh = currentGraphic(frame);
            fresh.itemLink.relink(source);
            fresh = currentGraphic(frame);
            fresh.itemLink.update();
            if (mtIsCS4) {
                var restoredPath = currentGraphic(frame).itemLink.filePath;
                restored = FSO.path(new File(cs4FindNativePath(restoredPath))) === FSO.path(source);
            } else {
                restored = FSO.path(new File(currentGraphic(frame).itemLink.filePath)) === FSO.path(source);
            }
        } catch (ignore) {
            MTJournal.error('RESTORE_LINK', ignore);
        }
        throw Error(errorText(e) + '\n' + (restored ? tr('The original link was restored.',
                'Исходная связь восстановлена.') :
            tr('Check the link manually. Recovery file: ',
                'Проверьте связь вручную. Файл для восстановления: ') + destination.fsName));
    }
}

function applyEquation(row, knownBaseline) {
    
    // Baseline metadata was read from the output bytes before relinking.
    var frame = row.frame,
        g = row.graphic,
        anchor, raw, scale, baseline, height, anchorFrame, groupCorrection = 0;
    row.stage = tr('Frame structure and text anchor', 'Структура фрейма и привязка к тексту');
    if (frame.graphics.length !== 1) fail(tr(
        'More than one graphic shares this frame; individual alignment is ambiguous.',
        'В одном фрейме несколько изображений: индивидуальное выравнивание неоднозначно.'));
    anchor = anchorOf(frame);
    if (!anchor) fail(tr('The equation has no text anchor. Layout was not changed.',
        'У формулы нет привязки к тексту. Оформление не изменено.'));
    anchorFrame = anchor.root;
    if (key(anchorFrame) !== key(frame) && anchorFrame.allGraphics.length !== 1) {
        if (settings.myDisableTextWrap) {
            row.stage = tr('Disabling text wrap in a group', 'Отключение обтекания группы');
            setWrap(row, false);
            fail(tr('Text wrap was disabled. A group with several graphics cannot be aligned as one equation; scale and positioning were preserved.',
                'Обтекание отключено. Группу с несколькими изображениями нельзя выровнять как одну формулу; масштаб и положение сохранены.'
                ));
        }
        fail(tr('A group with several graphics cannot be aligned as one equation. Layout was not changed.',
            'Группу с несколькими изображениями нельзя выровнять как одну формулу. Оформление не изменено.'
            ));
    }
    row.stage = tr('Link update and baseline metadata', 'Обновление связи и чтение базовой линии');
    raw = knownBaseline;
    g = row.graphic;
    row.stage = tr('Reading equation scale', 'Чтение масштаба формулы');
    // Even typeof g.someProperty can throw for an unsupported ExtendScript DOM property.
    // Keep the existing fallback to verticalScale/horizontalScale, reading optional values safely.
    scale = Number(settings.myScaleFlag ? settings.myScaleFormula :
        (typeof optional(g, 'absoluteVerticalScale') === 'number' ? optional(g, 'absoluteVerticalScale') : g.verticalScale));
    
    if (!isFinite(scale) || scale === 0) fail(tr('Invalid equation scale.', 'Некорректный масштаб формулы.'));
    row.stage = tr('Applying text wrap', 'Применение обтекания');
    setWrap(row, false);
    row.stage = tr('Applying equation scale', 'Применение масштаба формулы');
    if (settings.myScaleFlag) {
        if (typeof optional(g, 'absoluteVerticalScale') === 'number' && typeof optional(g,
                'absoluteHorizontalScale') === 'number') {
            g.absoluteHorizontalScale = settings.myScaleFormula;
            g.absoluteVerticalScale = settings.myScaleFormula;
        } else {
            g.horizontalScale = settings.myScaleFormula;
            g.verticalScale = settings.myScaleFormula;
        }
    }
    scale = Number(typeof optional(g, 'absoluteVerticalScale') === 'number' ? optional(g,
        'absoluteVerticalScale') : g.verticalScale);
    
    if (!isFinite(scale) || scale === 0) fail(tr('Invalid equation scale.', 'Некорректный масштаб формулы.'));
    row.stage = tr('Fitting the frame to the equation', 'Подгонка фрейма по формуле');
    frame.fit(FitOptions.FRAME_TO_CONTENT);
    row.stage = tr('Aligning the equation baseline', 'Выравнивание по базовой линии');
    if (Number(anchorFrame.anchoredObjectSettings.anchoredPosition) !== Number(AnchorPosition.INLINE_POSITION)) {
        warn(row, tr(
            'Baseline alignment and leading were skipped: the anchor is not inline. Existing anchor offsets and character formatting were preserved.',
            'Выравнивание по базовой линии и интерлиньяж пропущены: привязка не строчная. Сдвиги привязки и оформление символа сохранены.'
            ));
        row.layoutPrepared = true;
        return;
    }
    raw = baselineInPoints(row, raw);
    if (key(anchorFrame) !== key(frame)) groupCorrection = Number(anchorFrame.geometricBounds[2]) - Number(frame.geometricBounds[2]);
    if (raw !== null) {
        baseline = (raw - settings.myBLS) * Math.abs(scale) / 100;
        
        anchorFrame.anchoredObjectSettings.anchorYoffset = -(baseline + groupCorrection);
        anchor.character.baselineShift = 0;
        anchor.character.position = Position.NORMAL;
        audit('OK', 'BASELINE', row.source || row.path || row.name, 'ItemId=' + row.itemId + '; format=' + row.format + '; baselinePt=' + raw +
            '; scale=' + scale + '; correctionPt=' + settings.myBLS + '; anchorYoffset=' + anchorFrame.anchoredObjectSettings.anchorYoffset);
    } else {
        baseline = -Number(anchorFrame.anchoredObjectSettings.anchorYoffset) - groupCorrection;
        if (!isFinite(baseline)) baseline = 0;
        warn(row, tr('Baseline metadata is unavailable; the existing anchor offset was preserved.',
            'Данные базовой линии недоступны; существующий сдвиг привязки сохранён.'));
    }
    row.stage = tr('Applying leading', 'Применение интерлиньяжа');
    if (settings.myLeadingFlag) {
        if (settings.myAlfaFormula === -100) anchor.character.leading = Leading.AUTO;
        else {
            height = Number(frame.geometricBounds[2]) - Number(frame.geometricBounds[0]);
            if (!isFinite(height)) fail(tr('Unable to measure equation height.',
                'Не удалось определить высоту формулы.'));
            anchor.character.leading = Math.max(1, height - baseline + settings.myAlfaFormula);
        }
    }
    row.layoutPrepared = true;
}

function layoutConverted(row, knownBaseline) {
    if (anchorOf(row.frame)) {
        applyEquation(row, knownBaseline);
        return true;
    }
    setWrap(row, false);
    if (settings.myScaleFlag) {
        if (typeof optional(row.graphic, 'absoluteHorizontalScale') === 'number' && typeof optional(row.graphic,
                'absoluteVerticalScale') === 'number') {
            row.graphic.absoluteHorizontalScale = settings.myScaleFormula;
            row.graphic.absoluteVerticalScale = settings.myScaleFormula;
        } else {
            row.graphic.horizontalScale = settings.myScaleFormula;
            row.graphic.verticalScale = settings.myScaleFormula;
        }
    }
    row.frame.fit(FitOptions.FRAME_TO_CONTENT);
    row.layoutApplied = true;
    row.information = tr('Page equation: scale, frame fit and wrap applied; no text baseline/leading.',
        'Формула на странице: применены масштаб, подгонка фрейма и обтекание; текстовая базовая линия и интерлиньяж неприменимы.'
        );
    return false;
}

    try {
        perf.phase('read_ini');
        p = shared.readIni();
        id = get('Command', 'RequestId', true); runId = id;
        perf.phase('validate_request');
        // A direct, manual retry has no caller reservation. Acquire our own
        // only when the reply could need a write, then validate the fresh file.
        if (!shared.requestId && !terminal(get('Processing', 'Status', true)) &&
            /^(Succeeded|Partial|Failed|Cancelled)$/.test(get('Result', 'Status', true))) {
            if (!/^[A-Za-z0-9_-]{1,128}$/.test(id))
                throw Error(tr('Invalid request identifier.', 'Недопустимый идентификатор запроса.'));
            shared.acquireLock(id);
            manualLock = true;
            p = shared.readIni();
            if (get('Command', 'RequestId', true) !== id)
                throw Error(tr('The request changed before recovery.', 'Запрос изменился до восстановления.'));
        }
        // MTGateCC keeps its lock until this callback (including its final alert) returns.
        // Manual recovery has no ownership marker and retains the existing release path.
        gateOwnsLock = !!(app.scriptArgs && app.scriptArgs.isDefined('MTGateCC.LockOwner') &&
            String(app.scriptArgs.getValue('MTGateCC.LockOwner')) === id);
        var notificationPath = get('Context', 'DocumentPath', false);
        if (notificationPath) MTUI.configureNotifications(null, shared.scriptFolder,
            mtIsCS4 ? cs4PublicationFolder(notificationPath) : new File(notificationPath).parent);
        if (shared.requestId && String(shared.requestId) !== id) throw MTUI.prefix(Error('Callback RequestId mismatch'), "Callback RequestId mismatch", "Идентификатор запроса обработчика не совпадает");
        if (get('Command', 'ProtocolVersion', true) !== '1' || !/^(ConvertEquations|3)$/i.test(get('Command', 'Type', true)))
            throw MTUI.prefix(Error('Expected ConvertEquations protocol 1'), "Expected ConvertEquations protocol 1", "Ожидался протокол ConvertEquations версии 1");
        if (!state || get('Context', 'SessionId', true) !== state.id) throw MTUI.prefix(Error('Original InDesign session unavailable'), "Original InDesign session unavailable", "Исходный сеанс InDesign недоступен");
        if (get('Result', 'RequestId', true) !== id || get('Processing', 'RequestId', true) !== id)
            throw MTUI.prefix(Error('Result RequestId mismatch'), "Result RequestId mismatch", "Идентификатор запроса результата не совпадает");
        if (!pathEquals(get('Context', 'ScriptsFolder', true), shared.scriptFolder.fsName) ||
            !pathEquals(get('Context', 'CallbackScript', true), new File(shared.scriptFolder.fullName + '/MT-FindChangeProcess.jsx').fsName) ||
            get('Context', 'CallbackEngine', true) !== 'MTEditEqAsync') throw MTUI.prefix(Error('Callback context changed'), "Callback context changed", "Контекст обработчика изменился");
        result = state.completed && state.completed['$' + id];
        if (result) {
            if (!pathEquals(result.iniPath, shared.iniFile.fsName)) throw MTUI.prefix(Error('Receipt INI path changed'), "Receipt INI path changed", "Путь INI сохранённого результата изменился");
            if (!terminal(get('Processing', 'Status', true))) {
                perf.phase('write_processing_final');
                shared.writeProcessing(id, result.values);
                outcome='ReceiptRestored';
            } else outcome='AlreadyComplete';
            release = true;
            return result;
        }
        if (terminal(get('Processing', 'Status', true))) {
            if (state.pending && state.pending.id === id && state.pending.type === 'FindChangeConvert') state.pending = null;
            release = true; outcome='AlreadyComplete';
            return {status:get('Processing', 'Status', true), report:get('Processing', 'Message', false)};
        }
        pending = state.pending;
        if (!pending || pending.id !== id || pending.type !== 'FindChangeConvert' ||
            (pending.iniPath && !pathEquals(pending.iniPath, shared.iniFile.fsName))) throw MTUI.prefix(Error('Original FindChange context unavailable'), "Original FindChange context unavailable", "Исходный контекст поиска и замены недоступен");
        requested=pending.rows.length;
        settings = pending.settings; ru = settings.myLanguage === 'Russian'; doc = pending.document;
        MTUI.configureNotifications(settings, shared.scriptFolder,
            mtIsCS4 ? cs4PublicationFolder(pending.documentPath) : doc);
        globalStatus = get('Result', 'Status', true);
        if (/^(Pending|Running)$/.test(globalStatus)) {
            outcome='NotReady';
            return {pending:true, report:tr('MTGateCC has not finished.', 'MTGateCC ещё не завершил преобразование.')};
        }
        if (!/^(Succeeded|Partial|Failed|Cancelled)$/.test(globalStatus)) throw MTUI.prefix(Error('Unknown batch status: ' + globalStatus), "Unknown batch status: ", "Неизвестный статус пакета: ");
        if (pending.stage === 'processing' || get('Processing', 'Status', true) === 'Running') throw MTUI.prefix(Error('Batch is already being processed'), "Batch is already being processed", "Пакет уже обрабатывается");
        // The matching terminal reply belongs to this pending command. Validation failures
        // may now finish it as Failed, without modifying any publication object.
        mayFinish = true;
        if (!valid(doc) ||
            String(mtIsCS4 ? MTCS4DocumentId(doc, true) : doc.id) !== pending.documentId ||
            !pathEquals(doc.fullName.fsName, pending.documentPath))
            throw MTUI.prefix(Error('Original document unavailable or changed'), "Original document unavailable or changed", "Исходная публикация недоступна или изменилась");
        if (get('Context', 'DocumentId', true) !== pending.documentId || !pathEquals(get('Context', 'DocumentPath', true), pending.documentPath) ||
            get('Context', 'Format', true) !== pending.format || !pathEquals(get('Context', 'WorkFolder', true), pending.workFolder) ||
            get('Context', 'ItemCount', true) !== String(pending.rows.length) || get('Result', 'ItemCount', true) !== String(pending.rows.length))
            throw MTUI.prefix(Error('Batch context changed'), "Batch context changed", "Контекст пакета изменился");
        if (pending.preferencesFile !== undefined) {
            var preference = get('Context', 'PreferencesFile', false);
            if ((preference === '') !== (pending.preferencesFile === '') ||
                (preference !== '' && !pathEquals(preference, pending.preferencesFile))) throw MTUI.prefix(Error('Preferences context changed'), "Preferences context changed", "Контекст настроек изменился");
        }
        requestStage = verifyRequestStage();
        if (requestStage && pending.preferencesFile) {
            var snapshot = stagedFile(pending.preferencesFile);
            if (snapshot.alias || snapshot.fullName !== new File(requestStage.fullName + '/preferences-' + id + '.eqp').fullName) {
                fail(tr('Unexpected staged preferences file.', 'Неверный путь к снимку настроек.'));
            }
        }
        perf.phase('validate_results');
        for (i = 0; i < pending.rows.length; i++) {
            step(MTUI.text('Checking the conversion results', 'Проверка результатов преобразования'), i, pending.rows.length, '');
            if (shared.progress.cancelled()) {
                cancelledCount = requested;
                return finishProcessing(cancelledCount);
            }
            r = pending.rows[i];
            if (requestStage) verifyItemStage(r, i + 1);
            if (get('Item' + (i + 1), 'ItemId', true) !== String(i + 1) ||
                get('Item' + (i + 1), 'FrameId', true) !== String(r.frameId) ||
                get('Item' + (i + 1), 'GraphicId', true) !== String(r.graphicId) ||
                get('Item' + (i + 1), 'LinkId', true) !== String(r.linkId) ||
                get('Item' + (i + 1), 'InputFormat', true) !== r.inputFormat ||
                !pathEquals(get('Item' + (i + 1), 'SourcePath', true), r.sourcePath) ||
                !pathEquals(get('Item' + (i + 1), 'MTEFFile', true), r.mtefPath) ||
                !pathEquals(get('Item' + (i + 1), 'OutputPath', true), r.outputPath)) throw MTUI.prefix(Error('Item context changed: ' + (i + 1)), "Item context changed: ", "Контекст объекта изменился: ");
            if (get('Result' + (i + 1), 'RequestId', true) !== id || get('Result' + (i + 1), 'ItemId', true) !== String(i + 1))
                throw MTUI.prefix(Error('Item result identity mismatch: ' + (i + 1)), "Item result identity mismatch: ", "Идентификатор результата объекта не совпадает: ");
            status = get('Result' + (i + 1), 'Status', true);
            if (!/^(Succeeded|Failed|Cancelled|Skipped)$/.test(status)) throw MTUI.prefix(Error('Item result is not terminal: ' + (i + 1)), "Item result is not terminal: ", "Результат объекта не является окончательным: ");
            if (status === 'Succeeded') succeeded++;
            output = requestStage ? stagedFile(r.outputPath) :
                new File(mtIsCS4 ? cs4FindNativePath(r.outputPath) : r.outputPath);
            if (!eq(new File(mtIsCS4 ? cs4FindNativePath(r.sourcePath) : r.sourcePath)) || !eq(output) || eq(output)[2].toLowerCase() !== pending.format ||
                shared.pathKey(output.parent) !== shared.pathKey(
                    new Folder(mtIsCS4 ? cs4FindNativePath(pending.workFolder) : pending.workFolder)))
                throw MTUI.prefix(Error('Invalid equation paths'), "Invalid equation paths", "Некорректные пути файлов формулы");
            if (status === 'Succeeded' && !pathEquals(get('Result' + (i + 1), 'OutputPath', true), r.outputPath))
                throw MTUI.prefix(Error('Converted output path changed: ' + (i + 1)), "Converted output path changed: ", "Путь преобразованного выходного файла изменился: ");
        }
        status = get('Result', 'Changed', true);
        if (!/^(0|1)$/.test(status) || (status === '1') !== (succeeded > 0))
            throw MTUI.prefix(Error('Result.Changed disagrees with item results'), "Result.Changed disagrees with item results", "Признак изменения результата не соответствует результатам объектов");
        step(MTUI.text('Checking the conversion results', 'Проверка результатов преобразования'), requested, requested, '', true);
        if (shared.progress.cancelled()) {
            cancelledCount=requested;
            return finishProcessing(cancelledCount);
        }
        perf.phase('write_processing_start');
        shared.writeProcessing(id, {Status:'Running', Requested:pending.rows.length, Updated:0, LayoutApplied:0, Failed:0,
            Message:'', DetailCount:0, CompletedUTC:''});
        claimed = true; pending.stage = 'processing';
        perf.phase('configure_document');
        remember(app.scriptPreferences, 'enableRedraw', false);
        // В CS4 единицы геометрии задаются двумя линейками документа ниже.
        // Они сохраняются через remember() и восстанавливаются в finally.
        // Начиная с CS5 действует также исходная настройка единиц для скрипта.
        if (!mtIsCS4) {
            remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
        }
        remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
        remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
        perf.phase('apply_items');
        for (i = 0; i < pending.rows.length; i++) {
            r = pending.rows[i]; row = null; destination = null; raw = null;
            step(MTUI.text('Processing equation', 'Обработка формулы'), i, pending.rows.length, r.sourcePath);
            if (shared.progress.cancelled()) {
                cancelledCount += pending.rows.length - i;
                break;
            }
            try {
                status = get('Result' + (i + 1), 'Status', true);
                if (status === 'Cancelled') {
                    cancelledCount++;
                    audit('CANCEL', 'ITEM', r.sourcePath, get('Result' + (i + 1), 'Message', false));
                    continue;
                }
                if (status !== 'Succeeded') throw MTUI.prefix(Error('MTGateCC: ' + status + '; ' + get('Result' + (i + 1), 'Message', false)), 'MTGateCC: ' + status, 'MTGateCC: ' + ({Failed: 'Ошибка', Skipped: 'Пропущено'})[status]);
                step(MTUI.text('Checking the source link', 'Проверка исходной связи'), i, pending.rows.length, r.sourcePath);
                row = resolveItem(r);
                row.name = File.decode(new File(mtIsCS4 ? cs4FindNativePath(r.sourcePath) : r.sourcePath).name); row.itemId = i + 1; row.format = pending.format;
                row.errors = []; row.warnings = [];
                output = requestStage ? stagedFile(r.outputPath) :
                    new File(mtIsCS4 ? cs4FindNativePath(r.outputPath) : r.outputPath);
                if (!output.exists) throw MTUI.prefix(Error('Converted output missing: ' + output.fsName), "Converted output missing: ", "Преобразованный выходной файл отсутствует: ");
                destination = allocate(new File(mtIsCS4 ? cs4FindNativePath(r.sourcePath) : r.sourcePath));
                step(MTUI.text('Copying converted equation', 'Копирование преобразованной формулы'), i, pending.rows.length, destination.fsName);
                if (shared.progress.cancelled()) {
                    cancelledCount += pending.rows.length - i;
                    break;
                }
                itemStarted=perf.now();
                try {
                    if (destination.exists || !output.copy(destination.fullName) || !sameBytes(output, destination))
                        throw MTUI.prefix(Error('Copy verification failed: ' + destination.fsName), "Copy verification failed: ", "Проверка копирования не выполнена: ");
                } finally { perf.add('copy_and_verify',itemStarted); }
                step(MTUI.text('Reading baseline metadata', 'Чтение базовой линии'), i, pending.rows.length, destination.fsName);
                data = binary(destination); checkContainer(data, pending.format);
                try {raw = baselineFromData(data, pending.format);}
                catch (baselineError) {warn(row, MTUI.record('Baseline: ' + errorText(baselineError), 'Baseline: ' + errorText(baselineError), 'Базовая линия: ' + MTUI.display(errorText(baselineError)))); audit('WARNING', 'BASELINE', destination.fsName, errorText(baselineError));}
                data = null;
                resolveItem(r);
                step(MTUI.text('Updating the equation link', 'Обновление связи формулы'), i, pending.rows.length, destination.fsName);
                itemStarted=perf.now();
                try {
                    row.graphic = relinkConverted(row.frame, destination,
                        new File(mtIsCS4 ? cs4FindNativePath(r.sourcePath) : r.sourcePath), row);
                }
                finally { perf.add('relink',itemStarted); }
                row.destination = destination.fsName; row.source = r.sourcePath; row.updated = true; updated++;
                audit('OK', 'RELINK', destination.fsName, 'ItemId=' + (i + 1));
                step(MTUI.text('Applying equation layout', 'Оформление формулы'), i, pending.rows.length, destination.fsName);
                itemStarted=perf.now();
                try { if (layoutConverted(row, raw)) layouts.push(row); else layoutApplied++; }
                finally { perf.add('layout',itemStarted); }
                if (!row.layoutPrepared) {
                    warningCount += row.warnings.length;
                    for (var w = 0; w < row.warnings.length; w++) audit('WARNING', 'LAYOUT', destination.fsName, row.warnings[w]);
                }
            } catch (itemError) {
                if (!row || !row.updated) failed++;
                else {warningCount++; if (notes.length < 32) notes.push('[' + (i + 1) + '] ' + errorText(itemError));}
                audit('ERROR', 'ITEM', r.sourcePath, errorText(itemError));
            } finally {
                if (row && row.updated) cleanItemFiles(r);
                data = null; raw = null; row = null; output = null; destination = null;
            }
            step(MTUI.text('Equation processed', 'Формула обработана'), i + 1, pending.rows.length, r.sourcePath);
        }
        // Already updated equations still need their final spacing and a terminal result.
        shared.progress.lockCancellation();
        perf.phase('finish_layout');
        step(MTUI.text('Final spacing and recomposition', 'Итоговые интервалы и перекомпоновка'), 0, layouts.length, '');
        finishSpacing(layouts);
        for (i = 0; i < layouts.length; i++) {
            row = layouts[i];
            if (row.layoutApplied) layoutApplied++; else warningCount++;
            warningCount += row.warnings.length;
            for (var e = 0; e < row.errors.length; e++) audit('ERROR', 'LAYOUT', row.destination, row.errors[e]);
            for (var w = 0; w < row.warnings.length; w++) audit('WARNING', 'LAYOUT', row.destination, row.warnings[w]);
            layouts[i] = null;
        }
        layouts = [];
        return finishProcessing(cancelledCount);
    } catch (processError) {
        outcome='Failed';
        perf.phase('error_handling');
        audit('ERROR', 'PROCESS', '', errorText(processError));
        if ((claimed || mayFinish) && pending) {
            var message = errorText(processError) + '\n' + tr('Replaced: ', 'Заменено: ') + updated;
            var finalValues = {Status:updated ? 'Warning' : 'Failed', Requested:pending.rows.length, Updated:updated,
                LayoutApplied:layoutApplied, Failed:Math.max(failed, pending.rows.length - updated), Message:oneLine(message),
                DetailCount:0, CompletedUTC:shared.utcNow()};
            if (!result) result = receipt(finalValues, message);
            release = true;
            perf.phase('write_processing_final');
            try {shared.writeProcessing(id, result.values);}
            catch (writeError) {
                audit('ERROR', 'PROCESSING_WRITE', '', errorText(writeError));
                return {status:'Failed', report:result.report + '\n' + tr(
                    'The result could not be saved. Retry this handler in the same InDesign session. Completed changes will not be repeated.',
                    'Не удалось записать результат. Повторите запуск обработчика в том же сеансе InDesign. Готовые изменения не повторятся.') +
                    '\n' + errorText(writeError)};
            }
            outcome=result.status;
            return result;
        }
        throw processError;
    } finally {
        perf.phase('cleanup');
        for (i = restores.length - 1; i >= 0; i--) try {restores[i].object[restores[i].name] = restores[i].value;}
        catch (restoreError) {audit('ERROR', 'RESTORE_SETTING', '', errorText(restoreError));}
        if (shared.progress) try {shared.progress.close();} catch (ignoreProgress) {}
        if (manualLock || (release && id && shared.requestId && !gateOwnsLock)) try {shared.releaseLock(id);} catch (unlockError) {audit('ERROR', 'UNLOCK', '', errorText(unlockError));}
        perf.report(id,outcome,'requested='+requested+'; converted='+succeeded+'; updated='+updated+
            '; layout_applied='+layoutApplied+'; failed='+failed+'; cancelled='+cancelledCount);
        p = pending = doc = settings = r = row = output = destination = data = layouts = allocations = restores = null;
    }
}

var requestId='';
try {
    if (app.scriptArgs && app.scriptArgs.isDefined('MTGateCC.RequestId')) requestId=String(app.scriptArgs.getValue('MTGateCC.RequestId'));
    else if (typeof arguments!=='undefined' && arguments.length) requestId=String(arguments[0]);
} catch (argumentError) {}
// Ошибка маршрута должна вернуться в MTGateCC как отказ COM-вызова.
MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
var shared=MTFindShared(String($.fileName),requestId), result;
try {
    if (!mtIsCS4 && shared.state.pending && shared.state.pending.document) {
        shared.bind(shared.state.pending.document);
    }
    shared.progress.update(MTUI.ru ? 'Приём результата MTGate':'Receiving MTGate result',0,1,'');
    result=MTFindProcess(shared);
    if (result && result.report) MTUI.alert(MTUIMessage(result.report),'MT-Script',result.status==='Failed',MTUI.notificationType(result.status));
} catch (e) {
    shared.log('ERROR','CALLBACK','',String(e.message || e));
    MTUI.alert(MTUIMessage(MTUI.errorText(e)),'MT-Script',true);
} finally { shared.progress.close(); result=null; }
}).apply(this,typeof arguments!=='undefined' ? arguments:[]);
