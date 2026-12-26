/* MT-Convert / MT-ConvertProcess, r27, 2026-11-13-reviewed-copy-status.
Convert: validate MTEF, snapshot inputs/preferences, reserve one MTGateCC/MTGateConvert.ini
request and launch MTGateCC.exe asynchronously. Empty PreferencesFile preserves
each formula's existing preferences after MTXFormReset.
Process: MTEF control disabled; read baseline locally and apply only successful ResultN, including partial/cancelled batches.
Inline formulas: TreatEq baseline/leading. Above-line/custom: preserve offsets
and leading. Page objects: scale, fit, wrap without text positioning.
Same extension: replace the source file and update its existing link.
Changed extension: create the next Eqn file and relink; retain the source.
New requests use .mt-convert-stage/<RequestId>. Existing pending requests retain their recorded work folder.
A successful terminal receipt allows cleanup of this request's MTEF and preference snapshots. Converted graphics are retained.
*/
#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
#include "MT-FormulaLabel-FileDigest.jsxinc"

(
    
    function(arguments) {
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
    // До чтения DocumentPath активное окно CS4 может относиться к чужому INDD.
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
        ['Skipped after cancellation: ', 'Пропущено из-за отмены: '],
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
        var MTJournal = (function() {
            var scriptName = 'MT-ConvertProcess.jsx';
            var logAllows = MTCreatePublicationLogFilter(String($.fileName));
            var scope = 'entry';
            var documentFolder = '';
            var commonLog = '';
            var runId = 'startup';
            var sequence = 0;
            var writingLog = false;
            var journalMs = 0, journalCalls = 0;
            var finished = false;
            var LIMIT = 100 * 1024 * 1024;
        
            function property(value, name) {
                try {
                    return value === null || value === undefined ? undefined : value[name];
                } catch (ignored) {
                    return undefined;
                }
            }
        
            function string(value) {
                try {
                    return value === null || value === undefined ? '' : String(value);
                } catch (ignored) {
                    return '[unavailable]';
                }
            }
        
            function errorInfo(original) {
                var result = string(property(original, 'message')) || string(original);
                var names = ['name', 'number', 'line', 'fileName'];
                var i, value;
                for (i = 0; i < names.length; i++) {
                    value = property(original, names[i]);
                    if (value !== null && value !== undefined && string(value) !== '') {
                        result += '\n' + names[i] + ': ' + string(value);
                    }
                }
                return result;
            }
        
            function protect(callback) {
                return function() {
                    try {
                        return callback.apply(null, arguments);
                    } catch (ignored) {
                        return '';
                    }
                };
            }
        
            function pad(value, width) {
                var result = string(value);
                while (result.length < width) result = '0' + result;
                return result;
            }
        
            function timestamp() {
                var date = new Date();
                var zone = -date.getTimezoneOffset();
                var absolute = Math.abs(zone);
                return date.getFullYear() + '-' + pad(date.getMonth() + 1, 2) + '-' +
                    pad(date.getDate(), 2) + 'T' + pad(date.getHours(), 2) + ':' +
                    pad(date.getMinutes(), 2) + ':' + pad(date.getSeconds(), 2) + '.' +
                    pad(date.getMilliseconds(), 3) + (zone < 0 ? '-' : '+') +
                    pad(Math.floor(absolute / 60), 2) + ':' + pad(absolute % 60, 2);
            }
        
            function writeFile(path, data) {
                var file = new File(path);
                var opened = false, problem = '', ok;
                try {
                    file.encoding = 'UTF-8';
                    if (!file.open('a')) throw Error('Open log: ' + file.fsName + '; ' + file.error);
                    opened = true;
                    file.encoding = 'UTF-8';
                    file.error = '';
                    ok = file.write(data);
                    if (!ok || file.error) problem = 'Write log: ' + file.fsName + '; ' + file.error;
                } catch (writeError) {
                    problem = errorInfo(writeError);
                } finally {
                    if (opened) {
                        try {
                            if (!file.close()) problem += '\nClose log: ' + file.fsName + '; ' + file.error;
                        } catch (closeError) {
                            problem += '\n' + errorInfo(closeError);
                        }
                    }
                }
                if (problem) throw Error(problem);
            }
        
            function utf8Size(text) {
                var count = 0, i, code;
                for (i = 0; i < text.length; i++) {
                    code = text.charCodeAt(i);
                    if (code < 128) count++;
                    else if (code < 2048) count += 2;
                    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length &&
                        text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) {
                        count += 4;
                        i++;
                    } else count += 3;
                }
                return count;
            }
        
            function appendCommon(path, line) {
                var folder = new File(path).parent;
                var lockPath = folder.fullName + '/mt-script.log.lock';
                var candidate = new Folder(folder.fullName + '/mt-script.log.claim-' + runId + '-' + sequence);
                var locked = false, log, backup;
                try {
                    if (!candidate.create()) throw Error('Cannot create log lock: ' + candidate.error);
                    if (!candidate.rename('mt-script.log.lock')) return false;
                    locked = true;
                    log = new File(path);
                    var bytes = utf8Size(line) + 3;
                    if (bytes > LIMIT) throw Error('Log record exceeds 100 MiB.');
                    if (log.exists && log.length + bytes > LIMIT) {
                        backup = new File(folder.fullName + '/mt-script.bak');
                        if (backup.exists && !backup.remove()) throw Error('Cannot remove log backup: ' + backup.error);
                        if (!log.rename('mt-script.bak')) throw Error('Cannot rotate log: ' + log.error);
                    }
                    writeFile(path, line);
                    return true;
                } finally {
                    try {
                        if (locked) new Folder(lockPath).remove();
                        else if (candidate.exists) candidate.remove();
                    } catch (ignoredUnlock) {}
                }
            }
        
            function bind(doc) {
                if (!doc) return;
                var folder = property(doc, 'filePath');
                var path = string(property(folder, 'fullName'));
                if (!path || !new Folder(path).exists) return;
                if (path !== documentFolder) {
                    documentFolder = path;
                    commonLog = '';
                }
            }
        
            function write(level, action, subject, detail) {
                if (!logAllows(level, action)) return true;
                if (writingLog) return false;
                writingLog = true;
                var writeStarted = new Date().getTime();
                try {
                    sequence++;
                    var line = timestamp() + ' [' + scriptName + '] [' + string(level) + '] [run=' + runId +
                        '] [seq=' + sequence + '] ' + string(action) + ' | ' + string(subject) + ' | ' + string(detail);
                    line = line.replace(/\r\n|\r|\n/g, '\\n').replace(/\t/g, '\\t') + '\r\n';
                    var paths = [], candidate, duplicate, i, j;
                    if (documentFolder) paths.push(documentFolder + '/mt-script.log');
                    try { paths.push(Folder.userData.fullName + '/mt-script.log'); } catch (ignoredUserData) {}
                    try { paths.push(Folder.temp.fullName + '/mt-script.log'); } catch (ignoredTemp) {}
                    for (i = 0; i < paths.length; i++) {
                        candidate = paths[i];
                        duplicate = false;
                        for (j = 0; j < i; j++) if (paths[j] === candidate) duplicate = true;
                        if (duplicate) continue;
                        try {
                            if (appendCommon(candidate, line)) {
                                commonLog = candidate;
                                return true;
                            }
                        } catch (ignoredWrite) {}
                    }
                    return false;
                } finally {
                    journalMs += Math.max(0, new Date().getTime() - writeStarted);
                    journalCalls++;
                    writingLog = false;
                }
            }
        
            function error(action, original) {
                return write('ERROR', action, '', errorInfo(original));
            }
        
            function path() {
                return commonLog ? new File(commonLog).fsName : '';
            }
        
            function finish() {
                if (finished) return;
                finished = true;
                write('END', 'SCRIPT_EXIT', '', 'scope=' + scope);
            }
        
            var api = {
                bind: protect(bind),
                write: protect(write),
                allows: function(level, action) { return logAllows(level, action); },
                error: protect(error),
                errorInfo: protect(errorInfo),
                path: protect(path),
                profile: function() { return 'journal_ms=' + journalMs + '; journal_calls=' + journalCalls; },
                finish: protect(finish)
            };
            try {
                runId = string(new Date().getTime()) + '-' + string(Math.floor(Math.random() * 2147483647));
            } catch (ignoredRunId) {}
            // В CS4 выбранный по имени DOM-объект ещё не проверен. До чтения
            // DocumentPath используем запасной журнал приложения.
            if (!mtIsCS4) {
                try {
                    api.bind((function() { var doc = null; try { var state = $.global[MTGateSessionKey($.fileName)]; if (state && state.pending) doc = state.pending.document; if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
                } catch (ignoredInitialDocument) {}
            }
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
            return api;
        })();
        try {
            MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
            (
                /**
                 * Изолирует переменные обработчика результата Convert, принимает аргументы callback и вызывает main().
                 * Использует MTGateConvert.ini и память исходного движка MTEditEqAsync для применения результата к сохранённым
                 * объектам публикации.
                 */
                function(callbackArgs) {
                    var STATE_KEY = MTGateSessionKey($.fileName),
                        PROTOCOL_MAX_BYTES = 24 * 1024 * 1024;
                    var title = 'MT-ConvertProcess',
                        ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                    var scriptFolder = new File($.fileName).parent,
                        gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
                    var requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
                    var iniFile = new File(gateFolder.fullName + '/MTGateConvert.ini'),
                        doc, settings, notes = [],
                        restored = [],
                        progress = null,
                        progressUpdatedAt = 0,
                        cancelRequested = false,
                        acceptsCancellation = false;
                    var lastReport = '',
                        reportError = false,
                        log = null,
                        runId = '';
                    var perfValues = {}, perfNames = [], perfStarted = new Date().getTime();

                    var timingEnabled = MTJournal.allows('PERF');
                    function perfNow() { return timingEnabled ? new Date().getTime() : 0; }

                    function perfAdd(name, started) {
                        if (!timingEnabled) return;
                        var entry = perfValues[name];
                        if (!entry) {
                            entry = perfValues[name] = {ms: 0, calls: 0};
                            perfNames.push(name);
                        }
                        entry.ms += Math.max(0, perfNow() - started);
                        entry.calls++;
                    }

                    function perfSummary(profile) {
                        if (!timingEnabled) return;
                        var fields = [
                            'request_id=' + (runId || 'unknown'),
                            'status=' + profile.status,
                            'requested=' + profile.requested,
                            'converted=' + profile.converted,
                            'updated=' + profile.updated,
                            'formatted=' + profile.formatted,
                            'overwritten=' + profile.overwritten,
                            'failed=' + profile.failed,
                            'cancelled=' + (profile.cancelled || 0),
                            'format=' + profile.format,
                            'total_before_dialog_ms=' + Math.max(0, perfNow() - perfStarted),
                            MTJournal.profile()
                        ];
                        for (var i = 0; i < perfNames.length; i++) {
                            var name = perfNames[i], entry = perfValues[name];
                            fields.push(name + '_ms=' + entry.ms, name + '_calls=' + entry.calls);
                        }
                        MTJournal.write('PERF', 'PERF_CONVERT_APPLY', '', fields.join('; '));
                    }

                    var MTLog = (
                        
                        function() {
                            /** Читает поле исключения по прежним правилам, возвращая null при отказе getter. */
                            function property(value, name) {
                                try {
                                    return value[name];
                                } catch (ignored) {
                                    return null;
                                }
                            }

                            /**
                             * Сохраняет прежний формат текста для отчётов и полей рабочего протокола:
                             * message, number, line, fileName. Расширенные сведения пишет MTJournal.
                             */
                            function errorInfo(error) {
                                try {
                                    var message = property(error, 'message');
                                    var result = message ? String(message) : String(error);
                                    var names = ['number', 'line', 'fileName'];
                                    var i, value;
                                    for (i = 0; i < names.length; i++) {
                                        value = property(error, names[i]);
                                        if (value !== null && value !== undefined && String(value) !== '') {
                                            result += '\n' + names[i] + ': ' + String(value);
                                        }
                                    }
                                    return result;
                                } catch (LogFormatError) {
                                    MTJournal.error('ERROR_FORMAT', LogFormatError);
                                    return MTJournal.errorInfo(error);
                                }
                            }

                            /** Передаёт запись в общий журнал и журнал запуска без исключений наружу. */
                            function write(level, action, subject, detail) {
                                MTJournal.write(level, action, subject, detail);
                            }

                            function attempt(level, action, subject, detail) {
                                MTJournal.write(level, action, subject, detail);
                                return '';
                            }

                            function open(doc, name, scriptPath) {
                                MTJournal.bind(doc);
                                
                                MTJournal.write('START', 'RUN', name, scriptPath);
                                return {
                                    write: write,
                                    attempt: attempt,
                                    path: MTJournal.path(),
                                    error:
                                        
                                        function() {
                                            return null;
                                        }
                                };
                            }

                            return {open: open, errorInfo: errorInfo};
                        })();

                    function tr(en, russian) {
                        var selected = ru ? russian : en;
                        return String(en).length >= 24 ? MTUI.record(selected, en, russian) : selected;
                    }

                    function reportPartEnd(report, start, limit) {
                        var end = Math.min(start + limit, report.length);
                        if (end === report.length) return end;
                        var newline = report.lastIndexOf('\n', end - 1);
                        if (newline >= start + limit / 2) return newline + 1;
                        var before = report.charCodeAt(end - 1), after = report.charCodeAt(end);
                        if ((before === 13 && after === 10) ||
                            (before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff))
                            end--;
                        return end;
                    }

                    function message(s, bad, type, profile) {
                        var reportStarted = perfNow();
                        var report = String(s), level = bad ? 'ERROR' : type === 'warning' ? 'WARNING' : 'INFO';
                        var first = reportPartEnd(report, 0, 8000), offset = first;
                        var logged = MTJournal.allows(level, 'CALLBACK_REPORT');
                        if (logged) {
                            logged = MTJournal.write(level, 'CALLBACK_REPORT', '', report.substring(0, first));
                            // The full journal preserves the existing report layout and bounded record size.
                            for (var part = 2; offset < report.length; part++) {
                                var end = reportPartEnd(report, offset, 65536);
                                if (!MTJournal.write(level, 'CALLBACK_REPORT_DETAIL', 'part=' + part,
                                    report.substring(offset, end))) logged = false;
                                offset = end;
                            }
                        }
                        var showPages = !logged && first < report.length;
                        lastReport = report.substring(0, first);
                        if (logged && first < report.length) lastReport += '\n\n' +
                            tr('The remaining details are in the CALLBACK_REPORT_DETAIL entries in mt-script.log.',
                                'Остальные подробности находятся в записях CALLBACK_REPORT_DETAIL журнала mt-script.log.');
                        reportError = !!bad;
                        perfAdd('report_log', reportStarted);
                        var displayStarted = perfNow();
                        var displayedReport = MTUIMessage(lastReport);
                        perfAdd('report_localize', displayStarted);
                        var notifyStarted = perfNow();
                        MTUI.notify(displayedReport, type || (bad ? 'error' : 'info'));
                        perfAdd('report_notify', notifyStarted);
                        // A modal dialog waits for the operator. Leave that wait outside the profile.
                        if (profile) perfSummary(profile);
                        if (lastReport.length < 1400) {
                            MTUI.alert(displayedReport, 'MT-Script', reportError, 'none');
                            return;
                        }
                        var w = new Window('dialog', 'MT-Script'),
                            e = w.add('edittext', undefined, displayedReport, {
                                multiline: true,
                                scrolling: true,
                                readonly: true
                            });
                        e.preferredSize = [760, 400];
                        if (showPages) {
                            var navigation = w.add('group'),
                                previous = navigation.add('button', undefined, MTUI.text('Previous', 'Назад')),
                                pageLabel = navigation.add('statictext', undefined, ''),
                                next = navigation.add('button', undefined, MTUI.text('Next', 'Далее')),
                                page = 0, pageOffsets = [0, first];
                            while (pageOffsets[pageOffsets.length - 1] < report.length)
                                pageOffsets.push(reportPartEnd(report, pageOffsets[pageOffsets.length - 1], 8000));
                            var pageCount = pageOffsets.length - 1;
                            pageLabel.preferredSize = [84, 20];
                            var setPage = function() {
                                e.text = MTUIMessage(report.substring(pageOffsets[page], pageOffsets[page + 1]));
                                pageLabel.text = (page + 1) + ' / ' + pageCount;
                                previous.enabled = page > 0;
                                next.enabled = page + 1 < pageCount;
                            };
                            previous.onClick = function() { if (page > 0) { page--; setPage(); } };
                            next.onClick = function() { if (page + 1 < pageCount) { page++; setPage(); } };
                            setPage();
                        }
                        w.add('button', undefined, MTUI.text('OK', 'ОК'), {
                            name: 'ok'
                        });
                        w.show();
                    }

                    /**
                     * Возвращает текущий момент UTC в формате YYYY-MM-DDTHH:MM:SSZ. Используется в полях CreatedUTC и CompletedUTC
                     * протокола.
                     */
                    function utcNow() {
                        var d = new Date();

                        /**
                         * Дополняет компонент UTC-даты нулём слева для чисел меньше десяти. Используется только внутри utcNow().
                         */
                        function pad(n) {
                            return n < 10 ? '0' + n : String(n);
                        }
                        return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + 'Z';
                    }

                    function rememberCompleted(state, id, receipt) {

                        state.completed['$' + id] = receipt;
                        state.order.push(id);
                        while (state.order.length > 20) delete state.completed['$' + state.order.shift()];
                        if (state.pending && state.pending.id === id) state.pending = null;
                        // После обычного callback CS4 больше не должен слушать afterSave.
                        // При пустом pending наблюдатель только отсоединяет свой обработчик.
                        if (mtIsCS4 && !state.pending && typeof state.checkCS4ConvertCancellation === 'function') {
                            state.checkCS4ConvertCancellation();
                        }
                    }

                    /**
                     * Загружает настройки именно переданного документа через MTSettings.load() и возвращает объект values. Не
                     * заменяет исходный документ активной публикацией при наличии явного target.
                     */
                    function loadSettings(target) {
                        return MTSettings.load(scriptFolder, target).values;
                    }

                    /**
                     * Преобразует значение в строку INI и запрещает CR, LF и NUL, чтобы значение не создало дополнительную строку
                     * или ключ. null и undefined превращает в пустую строку.
                     */
                    function scalar(value) {
                        var s = String(value === undefined || value === null ? '' : value);
                        if (/[\r\n\x00]/.test(s)) throw MTUI.prefix(Error(tr('An INI value contains a line break or NUL.',
                            'Значение INI содержит перевод строки или NUL.')), 'An INI value contains a line break or NUL.', 'Значение INI содержит перевод строки или NUL.');
                        return s;
                    }

                    function oneLine(value) {
                        return String(value === undefined ? '' : value).replace(/[\r\n\x00]+/g, ' | ');
                    }

                    function readProtocol() {

                        if (!iniFile.exists) throw MTUI.prefix(Error(tr('Request file not found: ', 'Не найден файл запроса: ') + iniFile.fsName), 'Request file not found: ', 'Не найден файл запроса: ');
                        
                        var protocolStarted = new Date().getTime();
                        MTJournal.write('BEGIN', 'READ_PROTOCOL', iniFile.fsName, '');
                        var protocolText = MTSettings.readText(iniFile, PROTOCOL_MAX_BYTES);
                        if (protocolText.indexOf('\x00') >= 0)
                            throw MTUI.prefix(Error('Invalid NUL in conversion INI: ' + iniFile.fsName),
                                'Invalid NUL in conversion INI: ', 'Недопустимый нулевой символ в INI преобразования: ');
                        MTJournal.write('OK', 'READ_PROTOCOL_TEXT', iniFile.fsName,
                            'characters=' + protocolText.length + '; elapsed_ms=' + (new Date().getTime() - protocolStarted));
                        var parseStarted = perfNow();
                        var parsed = MTSettings.parseConvertProtocol(protocolText, iniFile);
                        protocolText = null;

                        if (!parsed.isIni) throw MTUI.prefix(Error('MTGateConvert.ini is not an INI file.'),
                            'MTGateConvert.ini is not an INI file.', 'MTGateConvert.ini не имеет формата INI.');
                        perfAdd('protocol_parse_strict', parseStarted);
                        MTJournal.write('OK', 'READ_PROTOCOL', iniFile.fsName,
                            'lines=' + parsed.lines.length + '; elapsed_ms=' + (new Date().getTime() - protocolStarted));
                        return parsed;
                    }

                    /**
                     * Читает строковое значение из указанной секции протокола. Если ключ обязателен, отсутствие или пустое
                     * значение вызывает исключение; необязательное отсутствующее значение возвращает как пустую строку.
                     */
                    function get(p, s, k, required) {
                        var v = MTSettings.get(p, s, k);
                        if (required && (v === undefined || v === '')) throw MTUI.prefix(Error(tr('Missing INI value: ',
                            'Не задано значение INI: ') + s + '/' + k), 'Missing INI value: ', 'Не задано значение INI: ');
                        return v === undefined ? '' : String(v);
                    }

                    /**
                     * Определяет окончательные состояния Processing: Succeeded, Warning, Failed, Cancelled и LaunchFailed без
                     * учёта регистра. Pending, Running и Waiting окончательными не считает.
                     */
                    function terminal(value) {
                        return /^(Succeeded|Warning|Failed|Cancelled|LaunchFailed)$/i.test(value);
                    }

                    function processingWrite(id, values) {
                        var processingStarted = new Date().getTime();
                        MTJournal.write('BEGIN', 'WRITE_PROCESSING', iniFile.fsName, 'Status=' + values.Status);
                        
                        var p = readProtocol();
                        if (protocolId(p) !== id) throw MTUI.prefix(Error(tr('The request changed; its result was not overwritten.',
                            'Запрос изменился; его результат не перезаписан.')), 'The request changed; its result was not overwritten.', 'Запрос изменился; его результат не перезаписан.');
                        var input = p.lines,
                            output = [],
                            inside = false,
                            inserted = false,
                            rewrittenSections = 0,
                            canMark = terminal(values.Status) && get(p, 'Processing', 'RequestId', false) === id,
                            keys = {'$requestid': true},
                            i, m, section;

                        /**
                         * Добавляет в формируемый INI секцию Processing, RequestId и проверенные значения результата. Устанавливает
                         * inserted, чтобы секция была вставлена ровно один раз.
                         */
                        function append() {
                            output.push('[Processing]');
                            output.push('RequestId=' + id);
                            for (var k in values) {
                                if (!values.hasOwnProperty(k)) continue;
                                if (canMark) {
                                    var key = '$' + k.toLowerCase();
                                    if (keys[key] || !/^[A-Za-z][A-Za-z0-9]*$/.test(k)) canMark = false;
                                    else keys[key] = true;
                                }
                                output.push(k + '=' + scalar(values[k]));
                            }
                            output.push('');
                            inserted = true;
                        }
                        for (i = 0; i < input.length; i++) {
                            m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(input[i]);
                            if (m) {
                                rewrittenSections++;
                                section = m[1].replace(/^\s+|\s+$/g, '').toLowerCase();
                                if (section === 'processing') {
                                    if (!inserted) append();
                                    inside = true;
                                    continue;
                                }
                                inside = false;
                            }
                            if (!inside) output.push(input[i]);
                        }
                        // Keep the regular recovery check if any original header went unrecognized during the rewrite.
                        canMark = canMark && inserted && rewrittenSections === p.sectionCount;
                        if (!inserted) append();
                        while (output.length && output[output.length - 1] === '') output.pop();
                        MTSettings.writeProtocol(output.join('\r\n') + '\r\n', id);
                        if (canMark) requestState.markComplete(iniFile, id, values.Status,
                            get(p, 'Result', 'RequestId', false), get(p, 'Result', 'Status', false),
                            get(p, 'Result', 'ErrorCode', false), undefined, MTJournal);
                        MTJournal.write('OK', 'WRITE_PROCESSING', iniFile.fsName,
                            'Status=' + values.Status + '; elapsed_ms=' + (new Date().getTime() - processingStarted));
                    }

                    /**
                     * Поднимается по parent от DOM-объекта до его Document с ограничением в сто шагов. Возвращает исходную
                     * публикацию объекта либо сообщает, что определить её не удалось.
                     */
                    function documentOf(item) {
                        var o = item,
                            i = 0;
                        while (valid(o) && i++ < 100) {
                            if (kind(o) === 'Document') return o;
                            o = optional(o, 'parent');
                        }
                        throw MTUI.prefix(Error(tr('Unable to determine the equation document.', 'Не удалось определить публикацию формулы.')), 'Unable to determine the equation document.', 'Не удалось определить публикацию формулы.');
                    }

                    /**
                     * Записывает действие через открытый журнал, добавляя текущий RequestId к подробностям. Если журнал ещё не
                     * создан, вызов ничего не записывает.
                     */
                    function audit(level, action, subject, detail) {
                        if (log) log.write(level, action, subject, 'RequestId=' + runId + '; ' + (detail || ''));
                    }

                    /**
                     * Возвращает имя конструктора DOM-объекта для определения его типа. При недоступном constructor возвращает
                     * пустую строку.
                     */
                    function kind(o) {
                        try {
                            return o.constructor.name;
                        } catch (_) {
                            return '';
                        }
                    }

                    /**
                     * Проверяет, что значение не null и не undefined и объект не помечен isValid=false. Это предварительная
                     * проверка доступности, а не проверка полного состава объекта.
                     */
                    function valid(o) {
                        return o !== null && o !== undefined && o.isValid !== false;
                    }

                    /**
                     * Разрешает DOM-спецификатор через getElements()[0], если метод доступен. Для уже конкретного объекта
                     * возвращает переданное значение.
                     */
                    function concrete(o) {
                        return o.getElements ? o.getElements()[0] : o;
                    }

                    /**
                     * Создаёт ключ DOM-объекта из типа и id, а при отсутствии id использует toSpecifier(). Недоступный объект
                     * вызывает исключение; ключ используется для сопоставления и удаления повторов.
                     */
                    function key(o) {
                        if (!valid(o)) throw MTUI.prefix(new Error(tr('The object is no longer available.', 'Объект больше недоступен.')), 'The object is no longer available.', 'Объект больше недоступен.');
                        var id = optional(o, 'id');
                        if (id !== null && id !== undefined) return kind(o) + ':' + id;
                        return o.toSpecifier();
                    }

                    /**
                     * Делает снимок коллекции или массива в обычный массив, разрешая каждый DOM-спецификатор. Для коллекций
                     * InDesign использует item(i), для массивов — индекс.
                     */
                    function list(c) {
                        if (!c) return [];
                        var a = [],
                            i;
                        for (i = 0; i < c.length; i++) a.push(concrete(c.item ? c.item(i) : c[i]));
                        return a;
                    }

                    /**
                     * Безопасно читает необязательное свойство DOM-объекта. Если чтение свойства вызывает исключение, возвращает
                     * null.
                     */
                    function optional(o, name) {
                        try {
                            return o[name];
                        } catch (_) {
                            return null;
                        }
                    }

                    /**
                     * Ищет текстовую привязку фрейма или его родительской группы, поднимаясь до Character. Возвращает корень
                     * привязанного объекта и символ привязки, либо null для объекта без текстовой привязки.
                     */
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

                    function errorText(e) {
                        return MTLog.errorInfo(e);
                    }

                    /**
                     * Проверяет, что фрейм содержит ровно одно изображение и корень его текстовой привязки не объединяет несколько
                     * графических объектов. При неоднозначной структуре запрещает индивидуальное оформление одной формулы.
                     */
                    function checkFrame(frame) {
                        if (frame.graphics.length !== 1) throw MTUI.prefix(Error(tr('The frame must contain exactly one graphic.',
                            'Фрейм должен содержать ровно одно изображение.')), 'The frame must contain exactly one graphic.', 'Фрейм должен содержать ровно одно изображение.');
                        var a = anchorOf(frame);
                        if (a && a.root.allGraphics.length !== 1) throw MTUI.prefix(Error(tr(
                            'An anchored group with several graphics cannot be aligned as one equation.',
                            'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.')), 'An anchored group with several graphics cannot be aligned as one equation.', 'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.');
                    }

                    var MTSettings = (
                        /**
                         * Создаёт модуль MTSettings со схемой общих параметров и локальных настроек операции Convert. Модуль читает
                         * старый позиционный формат и INI, применяет локальные переопределения и предоставляет запись протокола.
                         */
                        function() {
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
                            var serial = 0;

                            /**
                             * Выбирает русский или английский текст ошибок настроек по $.locale. Этот выбор не зависит от рабочего флага
                             * ru внешнего скрипта.
                             */
                            function text(en, ru) {
                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                            }

                            /**
                             * Удаляет пробельные символы в начале и конце строкового значения настройки. Возвращает новую строку.
                             */
                            function trim(value) {
                                return String(value).replace(/^\s+|\s+$/g, "");
                            }

                            /**
                             * Бросает локализованное исключение настроек с дополнительным описанием, если оно передано. Используется при
                             * неверном формате, значении или отказе доступа к файлу.
                             */
                            function fail(en, ru, detail) {
                                throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")),
                                    en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : ""));
                            }

                            /**
                             * Создаёт объект стандартных значений из schema. Платформу определяет по File.fs, язык — по $.locale.
                             */
                            function defaults() {
                                var result = {},
                                    i;
                                for (i = 0; i < schema.length; i++) result[schema[i][2]] = schema[i][4];
                                result.myCompType = File.fs === "Macintosh" ? "Mac" : "PC";
                                result.myLanguage = String($.locale).toLowerCase().indexOf("ru") === 0 ? "Russian" : "English";
                                return result;
                            }

                            /**
                             * Разбирает конечное числовое значение, принимая десятичную запятую и экспоненциальную запись. Для
                             * синтаксически неверного или бесконечного числа возвращает null.
                             */
                            function number(value) {
                                var s = trim(value).replace(",", ".");
                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                var n = Number(s);
                                return isFinite(n) ? n : null;
                            }

                            /**
                             * Преобразует значение настройки по типу записи schema: строка, число, положительный масштаб, Boolean,
                             * платформа, язык или расширение. Неверное значение вызывает исключение с именем секции и ключа.
                             */
                            function convert(entry, value) {
                                var s = trim(value),
                                    lower = s.toLowerCase(),
                                    n;
                                switch (entry[3]) {
                                    case "string":
                                        return String(value);
                                    case "number":
                                    case "scale":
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
                                fail("Invalid setting", "Некорректное значение настройки", entry[0] + "/" + entry[1] + " = " +
                                    value);
                            }

                            function checkProtocolSize(file, size, limit) {
                                if (limit !== undefined && size > limit)
                                    fail("Conversion INI exceeds " + (limit / (1024 * 1024)) + " MiB",
                                        "Размер INI преобразования превышает " + (limit / (1024 * 1024)) + " МиБ", file.fsName);
                            }

                            /** Reads the file as binary and bounds reads of the conversion protocol. */
                            function readBytes(file, limit) {
                                var f = new File(file.fullName),
                                    result, error, size;
                                f.encoding = "BINARY";
                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
                                try {
                                    f.encoding = "BINARY";
                                    if (!f.seek(0, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName +
                                        "\n" + f.error);
                                    if (limit === undefined) result = f.read();
                                    else {
                                        size = f.length;
                                        checkProtocolSize(f, size, limit);
                                        result = size > 0 ? f.read(size) : "";
                                    }
                                    error = f.error;
                                    if (error || typeof result !== "string" || result.length !== f.length ||
                                            (limit !== undefined && result.length !== size))
                                        fail("Unable to read the complete file", "Не удалось прочитать файл полностью", f.fsName + (error ? "\n" + error : ""));
                                } catch (diagnosticReadError) {
                                    MTJournal.error('SETTINGS_READ', diagnosticReadError);
                                    throw diagnosticReadError;
                                } finally {
                                    f.close();
                                }
                                return result;
                            }

                            // Keep ordinary settings on the original codec. Validate the host bulk primitive once.
                            var bulkCharCodes;

                            function tryCodeBlock(codes) {
                                try {
                                    var value = String.fromCharCode.apply(null, codes);
                                    return value.length === codes.length ? value : null;
                                } catch (unsupported) {
                                    return null;
                                }
                            }

                            function canUseBulkCharCodes() {
                                if (bulkCharCodes === undefined) {
                                    var sample = "\x00\x80\xFF\u0416\uFEFF\uD83E\uDDEA\uD800\uFFFF";
                                    while (sample.length < 1024) sample += sample;
                                    sample = sample.substr(0, 1024);
                                    var codes = [];
                                    for (var i = 0; i < sample.length; i++) codes[i] = sample.charCodeAt(i);
                                    bulkCharCodes = tryCodeBlock(codes) === sample;
                                }
                                return bulkCharCodes;
                            }

                            function utf16LEBytesBulk(source) {
                                var blocks = ["\xFF\xFE"], codes = [], index = 0, i, code, chunk;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    codes[index++] = code & 255;
                                    codes[index++] = code >>> 8;
                                    if (index === 1024) {
                                        chunk = tryCodeBlock(codes);
                                        if (chunk === null) return null;
                                        blocks.push(chunk);
                                        index = 0;
                                    }
                                }
                                if (index) {
                                    codes.length = index;
                                    chunk = tryCodeBlock(codes);
                                    if (chunk === null) return null;
                                    blocks.push(chunk);
                                }
                                return blocks.join("");
                            }

                            function utf16TextBulk(raw, skip, little) {
                                var blocks = [], codes = [], index = 0, i, chunk;
                                for (i = skip; i < raw.length; i += 2) {
                                    codes[index++] = little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) << 8) :
                                        (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1);
                                    if (index === 1024) {
                                        chunk = tryCodeBlock(codes);
                                        if (chunk === null) return null;
                                        blocks.push(chunk);
                                        index = 0;
                                    }
                                }
                                if (index) {
                                    codes.length = index;
                                    chunk = tryCodeBlock(codes);
                                    if (chunk === null) return null;
                                    blocks.push(chunk);
                                }
                                return blocks.join("").replace(/^\uFEFF/, "");
                            }

                            /** Encodes UTF-16LE with BOM in bounded blocks. */
                            function utf16LEBytes(source) {
                                var blocks = ["\xFF\xFE"], chars = [], i, code;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    chars.push(String.fromCharCode(code & 255, code >>> 8));
                                    if (chars.length === 4096) {
                                        blocks.push(chars.join(""));
                                        chars = [];
                                    }
                                }
                                if (chars.length) blocks.push(chars.join(""));
                                return blocks.join("");
                            }

                            /** Decodes the working UTF-16 format with bounded character blocks. */
                            function readText(file, limit) {
                                var readStarted = limit !== undefined ? perfNow() : 0;
                                var raw = readBytes(file, limit),
                                    f, result, encoding = "CP1251",
                                    skip = 0,
                                    error, chars, blocks, i, little;
                                if (limit !== undefined) {
                                    perfAdd('protocol_read_binary', readStarted);
                                    readStarted = perfNow();
                                }
                                if (limit !== undefined && raw.substr(0, 2) !== "\xFF\xFE")
                                    fail("Conversion INI must use UTF-16LE with BOM",
                                        "INI преобразования должен иметь кодировку UTF-16LE с BOM", file.fsName);
                                if (raw.substr(0, 2) === "\xFF\xFE") {
                                    encoding = "UTF-16LE";
                                    skip = 2;
                                } else if (raw.substr(0, 2) === "\xFE\xFF") {
                                    encoding = "UTF-16BE";
                                    skip = 2;
                                } else if (raw.substr(0, 3) === "\xEF\xBB\xBF") {
                                    encoding = "UTF-8";
                                    skip = 3;
                                } else if (raw.length > 1 && raw.charCodeAt(1) === 0) encoding = "UTF-16LE";
                                else if (raw.length > 1 && raw.charCodeAt(0) === 0) encoding = "UTF-16BE";
                                if (encoding === "UTF-16LE" || encoding === "UTF-16BE") {
                                    if ((raw.length - skip) % 2 !== 0)
                                        fail("Incomplete UTF-16 settings file", "Неполный файл настроек UTF-16", file.fsName);
                                    little = encoding === "UTF-16LE";
                                    result = null;
                                    if (limit !== undefined && canUseBulkCharCodes()) {
                                        result = utf16TextBulk(raw, skip, little);
                                        if (result === null) bulkCharCodes = false;
                                    }
                                    if (result === null) {
                                        chars = [];
                                        blocks = [];
                                        for (i = skip; i < raw.length; i += 2) {
                                            chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) <<
                                                8) :
                                                (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
                                            if (chars.length === 4096) {
                                                blocks.push(chars.join(""));
                                                chars = [];
                                            }
                                        }
                                        if (chars.length) blocks.push(chars.join(""));
                                        result = blocks.join("").replace(/^\uFEFF/, "");
                                    }
                                    if (limit !== undefined) perfAdd('protocol_decode_utf16', readStarted);
                                    return result;
                                }
                                if (!File.isEncodingAvailable(encoding)) fail("Unsupported text encoding",
                                    "Не поддерживается кодировка", encoding);
                                raw = null;
                                f = new File(file.fullName);
                                f.encoding = encoding;
                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
                                try {
                                    f.encoding = encoding;
                                    if (!f.seek(skip, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName);
                                    result = f.read();
                                    error = f.error;
                                    if (error || typeof result !== "string") fail("Unable to read file",
                                        "Не удалось прочитать файл", f.fsName + (error ? "\n" + error : ""));
                                } catch (diagnosticReadError) {
                                    MTJournal.error('SETTINGS_TEXT_READ', diagnosticReadError);
                                    throw diagnosticReadError;
                                } finally {
                                    f.close();
                                }
                                return result.replace(/^\uFEFF/, "");
                            }

                            /**
                             * Разбирает текст INI в исходные lines и карту values с приведёнными к нижнему регистру именами секций и
                             * ключей. Пропускает пустые строки и комментарии, снимает парные кавычки вокруг значения.
                             */
                            function parse(source) {
                                
                                var lines = String(source).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
                                var result = {
                                        lines: lines,
                                        values: {},
                                        isIni: false
                                    },
                                    section = "",
                                    m, i, s, k, v;
                                for (i = 0; i < lines.length; i++) {
                                    s = trim(lines[i]);
                                    if (!s || /^[;#]/.test(s)) continue;
                                    m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
                                    if (m) {
                                        section = trim(m[1]).toLowerCase();
                                        result.isIni = true;
                                        continue;
                                    }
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

                            function parseConvertProtocol(source, file) {
                                var lines = String(source).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
                                var result = {lines: lines, sections: {}, isIni: false, sectionCount: 0};
                                var section = "", values, sectionHasSlash, slashKeys = {}, invalidBeforeSection = 0;
                                var i, s, m, k, key, value, fullKey;

                                function malformed(lineNumber) {
                                    throw MTUI.prefix(Error('Malformed conversion INI entry: ' + file.fsName + ':' + lineNumber),
                                        'Malformed conversion INI entry: ', 'Некорректная строка в INI преобразования: ');
                                }

                                function duplicate(fullKey) {
                                    throw MTUI.prefix(Error(tr('Duplicate INI key: ', 'Повторяющийся ключ INI: ') + fullKey),
                                        'Duplicate INI key: ', 'Повторяющийся ключ INI: ');
                                }

                                for (i = 0; i < lines.length; i++) {
                                    s = trim(lines[i]);
                                    if (!s || s.charAt(0) === ';' || s.charAt(0) === '#') continue;
                                    m = s.charAt(0) === '[' ? /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s) : null;
                                    if (m) {
                                        if (invalidBeforeSection) malformed(invalidBeforeSection);
                                        section = trim(m[1]).toLowerCase();
                                        if (result.sections["$" + section]) throw MTUI.prefix(Error(tr('Duplicate INI section: ',
                                            'Повторяющийся раздел INI: ') + section), 'Duplicate INI section: ', 'Повторяющийся раздел INI: ');
                                        values = result.sections["$" + section] = {};
                                        result.sectionCount++;
                                        sectionHasSlash = section.indexOf("/") >= 0;
                                        result.isIni = true;
                                        continue;
                                    }
                                    k = s.indexOf("=");
                                    if (s.charAt(0) === '[' || k < 1 || !section) {
                                        if (result.isIni) malformed(i + 1);
                                        if (!invalidBeforeSection) invalidBeforeSection = i + 1;
                                        continue;
                                    }
                                    key = trim(s.substring(0, k)).toLowerCase();
                                    if (values["$" + key] !== undefined) duplicate(section + "/" + key);
                                    // Preserve the original duplicate rule for unusual keys or sections containing "/".
                                    if (sectionHasSlash || key.indexOf("/") >= 0) {
                                        fullKey = "$" + section + "/" + key;
                                        if (slashKeys[fullKey]) duplicate(fullKey.substr(1));
                                        slashKeys[fullKey] = true;
                                    }
                                    value = trim(s.substring(k + 1));
                                    if (value.length >= 2 && ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
                                            (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'")))
                                        value = value.substring(1, value.length - 1);
                                    values["$" + key] = value;
                                }
                                return result;
                            }

                            /**
                             * Возвращает значение из карты разобранного INI по секции и ключу без учёта регистра. Для отсутствующего ключа
                             * возвращает undefined.
                             */
                            function get(doc, section, key) {
                                if (doc.sections) {
                                    var values = doc.sections["$" + section.toLowerCase()];
                                    return values ? values["$" + key.toLowerCase()] : undefined;
                                }
                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                            }

                            /**
                             * Читает и разбирает существующий файл настроек. Для отсутствующего файла или пустой ссылки возвращает null.
                             */
                            function read(file) {
                                return file && file.exists ? parse(readText(file)) : null;
                            }

                            /**
                             * Накладывает распознанные значения файла на объект настроек по schema. Поддерживает INI и проверенный старый
                             * позиционный формат; неизвестные ключи не преобразует.
                             */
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
                                        try {
                                            settings[e[2]] = convert(e, value);
                                        } catch (error) {
                                            throw new Error(String(error) + "\n" + file.fsName);
                                        }
                                    }
                                }
                                return settings;
                            }

                            /**
                             * Изменяет или добавляет ключ в массиве строк INI и удаляет повторные записи этого ключа в той же секции. При
                             * отсутствии секции создаёт её, сохраняя остальные строки.
                             */
                            function set(lines, sectionName, keyName, value) {
                                var section = "",
                                    match, i, first = -1,
                                    insertAt = -1,
                                    keyPos, s;
                                for (i = 0; i < lines.length; i++) {
                                    s = trim(lines[i]);
                                    match = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
                                    if (match) section = trim(match[1]).toLowerCase();
                                    if (section !== sectionName.toLowerCase()) continue;
                                    insertAt = i + 1;
                                    if (match || !s || /^[;#]/.test(s)) continue;
                                    keyPos = lines[i].indexOf("=");
                                    if (keyPos < 0 || trim(lines[i].substring(0, keyPos)).toLowerCase() !== keyName.toLowerCase()) continue;
                                    if (first < 0) {
                                        lines[i] = keyName + "=" + value;
                                        first = i;
                                    } else {
                                        lines.splice(i, 1);
                                        i--;
                                        insertAt--;
                                    }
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

                            /**
                             * Удаляет пустые строки в конце массива и собирает текст INI с окончаниями CRLF. Возвращает текст с одним
                             * завершающим переводом строки.
                             */
                            function finish(lines) {
                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                return lines.join("\r\n") + "\r\n";
                            }

                            /**
                             * Сериализует все известные параметры schema, сохраняя имеющиеся строки и неизвестные ключи INI. Проверяет
                             * типы значений и запрещает переводы строк и NUL внутри значений.
                             */
                            function format(settings, previous) {
                                var lines = previous && previous.isIni ? previous.lines.slice(0) : [],
                                    i, e, value;
                                // Stable, readable section order in newly created files.
                                if (!lines.length) lines = ["[General]", "", "[Equations]", "", "[Conversion]"];
                                for (i = 0; i < schema.length; i++) {
                                    e = schema[i];
                                    value = convert(e, settings[e[2]]);
                                    if (e[3] === "bool") value = value ? "1" : "0";
                                    else value = String(value);
                                    if (/[\r\n\x00]/.test(value)) fail("A setting contains a line break or NUL",
                                        "Настройка содержит перевод строки или NUL", e[1]);
                                    set(lines, e[0], e[1], value);
                                }
                                return finish(lines);
                            }

                            /**
                             * Сравнивает fullName двух файлов, игнорируя регистр на Windows. Используется для защиты от повторной записи в
                             * тот же файл и смешения глобального и локального INI.
                             */
                            function sameFile(a, b) {
                                var x = a.fullName,
                                    y = b.fullName;
                                if (File.fs === "Windows") {
                                    x = x.toLowerCase();
                                    y = y.toLowerCase();
                                }
                                return x === y;
                            }

                            /**
                             * Возвращает путь к mtscript.ini в указанной папке. Сам файл не создаёт.
                             */
                            function iniIn(folder) {
                                return new File(folder.fullName + "/mtscript.ini");
                            }

                            /** Writes one UTF-16LE file as exact binary bytes, with a recovery copy. */
                            function writeText(file, source, limit) {
                                var f = new File(file.fullName),
                                    stamp = String(new Date().getTime()) + "-" + (++serial),
                                    temp = new File(f.fullName + ".mt-tmp-" + stamp),
                                    rollback = new File(f.fullName + ".mt-rollback-" + stamp),
                                    existed = f.exists, moved = false, err, install, bytes;
                                source = String(source);
                                checkProtocolSize(f, 2 + 2 * source.length, limit);
                                if (!f.parent.exists) fail("Settings folder does not exist",
                                    "Папка настроек не существует", f.parent.fsName);
                                if (temp.exists || rollback.exists) fail("Temporary file already exists",
                                    "Временный файл уже существует", temp.fsName);
                                try {
                                    var writeStarted = limit !== undefined ? perfNow() : 0;
                                    bytes = null;
                                    if (limit !== undefined && canUseBulkCharCodes()) {
                                        bytes = utf16LEBytesBulk(source);
                                        if (bytes === null) bulkCharCodes = false;
                                    }
                                    if (bytes === null) bytes = utf16LEBytes(source);
                                    if (limit !== undefined) {
                                        perfAdd('protocol_encode_utf16', writeStarted);
                                        writeStarted = perfNow();
                                    }
                                    temp.encoding = "BINARY";
                                    if (!temp.open("w")) fail("Unable to create temporary file",
                                        "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                                    try {
                                        temp.encoding = "BINARY";
                                        if (!temp.write(bytes) || temp.error) fail("Unable to write settings",
                                            "Не удалось записать настройки", temp.fsName + "\n" + temp.error);
                                    } finally {
                                        if (!temp.close()) fail("Unable to close settings file",
                                            "Не удалось закрыть файл настроек", temp.fsName);
                                    }
                                    if (limit !== undefined) {
                                        perfAdd('protocol_write_temp', writeStarted);
                                        writeStarted = perfNow();
                                    }
                                    if (readBytes(temp, limit) !== bytes)
                                        fail("Settings verification failed", "Не прошла проверка записанных настроек", temp.fsName);
                                    if (limit !== undefined) perfAdd('protocol_verify_temp', writeStarted);
                                    bytes = null;
                                    if (existed) {
                                        if (!f.copy(f.fullName + ".bak")) fail("Unable to create backup",
                                            "Не удалось создать резервную копию", f.fsName + ".bak");
                                        // rename() changes the File object; preserve f, temp and rollback paths.
                                        install = new File(f.fullName);
                                        if (!install.rename(rollback.name)) fail("Unable to replace settings file",
                                            "Не удалось заменить файл настроек", f.fsName + "\n" + install.error);
                                        moved = true;
                                    }
                                    install = new File(temp.fullName);
                                    if (!install.rename(f.name)) fail("Unable to install settings file",
                                        "Не удалось установить файл настроек", f.fsName + "\n" + install.error);
                                } catch (error) {
                                    try { MTJournal.error('SETTINGS_WRITE', error); } catch (ignoredLogError) {}
                                    err = error && error.message ? error.message : String(error);
                                    if (moved) {
                                        try {
                                            if (!new File(rollback.fullName).rename(f.name)) err += "\n" + text(
                                                "Restore from backup: ", "Восстановите из резервной копии: ") + f.fsName + ".bak";
                                        } catch (restoreError) {
                                            err += "\n" + text("Restore from backup: ", "Восстановите из резервной копии: ") +
                                                f.fsName + ".bak";
                                        }
                                    }
                                    try { if (temp.exists) temp.remove(); } catch (ignoredTempCleanup) {}
                                    throw new Error(err);
                                }
                                // The new file is installed; cleanup cannot change the outcome.
                                if (moved) try { new File(rollback.fullName).remove(); } catch (ignoredRollbackCleanup) {}
                            }
                            /* Общая модель: глобальный INI обязателен; локальный создаётся один раз.
                               Только Dialog меняет общие настройки. Операции сохраняют свои локальные ключи. */
                            var kitFolder = new File($.fileName).parent;

                            /**
                             * Требует действующий сохранённый документ и доступную папку его файла. Возвращает Folder публикации для
                             * локальных настроек и рабочих файлов.
                             */
                            function documentFolder(target) {
                                if (!target || target.isValid === false || !target.saved)
                                    fail('Open and save the active InDesign document first.',
                                        'Сначала откройте и сохраните активную публикацию InDesign.');
                                var folder;
                                try {
                                    folder = new Folder(target.filePath.fullName);
                                } catch (_) {
                                    fail('Save the InDesign document first.', 'Сначала сохраните публикацию InDesign.');
                                }
                                if (!folder.exists) fail('Document folder is unavailable', 'Папка публикации недоступна', folder.fsName);
                                return folder;
                            }

                            /**
                             * Записывает факт загрузки или сохранения локальных настроек в уже открытый журнал операции. При отсутствии
                             * подходящего журнала отдельный журнал не создаёт.
                             */
                            function localNotice(level, action, file) {
                                // Используем уже открытый журнал операции, если он предусмотрен скриптом.
                                if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName,
                                    'mtscript.ini; RequestId=' + runId);
                            }

                            function load(folder, target) {
                                folder = new Folder(folder);
                                kitFolder = folder;
                                if (!target) target = app.documents.length ? app.activeDocument : null;
                                var localFolder = documentFolder(target),
                                    globalFile = iniIn(folder),
                                    localFile = iniIn(localFolder);
                                if (sameFile(globalFile, localFile)) fail(
                                    'The document and scripts must be in different folders.',
                                    'Публикация и скрипты должны находиться в разных папках: глобальный и локальный INI не могут быть одним файлом.'
                                    );
                                if (!globalFile.exists) fail(
                                    'Global settings are missing. Run MT-Dialog first.',
                                    'Глобальный mtscript.ini отсутствует. Установите параметры через MT-Dialog и повторите запуск.',
                                    globalFile.fsName);
                                var globalDoc = read(globalFile),
                                    localDoc = read(localFile),
                                    values = defaults();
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
                                // При создании локального INI сохраняются все неизвестные глобальные ключи.
                                if (globalFile.exists && (!localDoc || !localDoc.isIni)) {
                                    writeText(localFile, format(values, localDoc || globalDoc));
                                    localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE', localFile);
                                }
                                var context = {
                                    folder: folder,
                                    globalFile: globalFile,
                                    documentFile: localFile,
                                    document: target,
                                    values: values
                                };
                                localNotice('OK', 'LOAD_SETTINGS', localFile);
                                MTUI.configureNotifications(values, folder, target);
                                return context;
                            }

                            /** Writes the conversion protocol in the same file that the callback reads. */
                            function writeProtocol(source, writeId) {
                                requestState.invalidate(iniFile, writeId);
                                writeText(iniFile, source, PROTOCOL_MAX_BYTES);
                            }
                            return {
                                load: load,
                                parse: parse,
                                parseConvertProtocol: parseConvertProtocol,
                                get: get,
                                readText: readText,
                                writeProtocol: writeProtocol
                            };

                        })();

                    var FSO = (
                        /**
                         * Создаёт модуль FSO для чтения и проверки файлов, копирования нового результата, перезаписи существующего
                         * файла и назначения нового номера Eqn. Возвращает методы, нужные применению результата Convert.
                         */
                        function() {
                            var serial = 0;

                            /**
                             * Декодирует имя объекта File через File.decode() и возвращает имя без каталога. Используется для
                             * распознавания маски Eqn и читаемых подписей.
                             */
                            function name(f) {
                                return File.decode(f.name);
                            }

                            /**
                             * Возвращает полный путь для сравнения, по возможности разрешая alias. На Windows приводит путь к нижнему
                             * регистру.
                             */
                            function path(f) {
                                var s = f.fullName;
                                try {
                                    if (f.alias) {
                                        var r = f.resolve();
                                        if (r) s = r.fullName;
                                    }
                                } catch (_) {}
                                return File.fs === 'Windows' ? s.toLowerCase() : s;
                            }

                            /**
                             * Проверяет имя файла по маске Eqn, одна или более десятичных цифр и расширение EPS, WMF или GIF без учёта
                             * регистра. Возвращает совпадение с номером и расширением либо null.
                             */
                            function eq(f) {
                                return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(name(f));
                            }

                            /**
                             * Удаляет лишние ведущие нули из десятичного номера, оставляя одну цифру. Номер хранится строкой, чтобы не
                             * терять точность длинных значений.
                             */
                            function norm(n) {
                                return String(n).replace(/^0+(?=\d)/, '');
                            }

                            /**
                             * Сравнивает десятичные номера как строки: по длине без ведущих нулей и затем лексикографически. Возвращает
                             * -1, 0 или 1 без преобразования всего номера в Number.
                             */
                            function cmp(a, b) {
                                a = norm(a);
                                b = norm(b);
                                return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 :
                                1));
                            }

                            /**
                             * Прибавляет единицу к десятичному номеру, хранящемуся строкой, с переносом разрядов. Не преобразует весь
                             * номер в Number, поэтому сохраняет точность длинных индексов.
                             */
                            function inc(n) {
                                var a = norm(n).split(''),
                                    i = a.length - 1;
                                for (; i >= 0 && a[i] === '9'; i--) a[i] = '0';
                                if (i < 0) a.unshift('1');
                                else a[i] = String(Number(a[i]) + 1);
                                return a.join('');
                            }

                            /**
                             * Дополняет десятичный номер нулями слева до заданной ширины. Более длинный номер сохраняет полностью.
                             */
                            function padded(n, w) {
                                n = norm(n);
                                while (n.length < w) n = '0' + n;
                                return n;
                            }

                            /**
                             * Обходит непосредственные файлы папки с маской Eqn и собирает максимальный номер и частоты ширины номера.
                             * Подпапки не обходит и файлы не изменяет.
                             */
                            function scan(folder) {
                                var files = folder.exists ? folder.getFiles() : [],
                                    r = {
                                        max: '0',
                                        widths: {}
                                    },
                                    i, m;
                                for (i = 0; i < files.length; i++)
                                    if (files[i] instanceof File && (m = eq(files[i]))) {
                                        if (cmp(m[1], r.max) > 0) r.max = norm(m[1]);
                                        r.widths['$' + m[1].length] = (r.widths['$' + m[1].length] || 0) + 1;
                                    } return r;
                            }

                            function binary(f) {
                                var expectedLength, readFailure = null;
                                
                                f = new File(f.fullName);
                                f.encoding = 'BINARY';
                                if (!f.open('r')) throw MTUI.prefix(Error('Cannot read: ' + f.fsName + ' ' + f.error), "Cannot read: ", "Не удалось прочитать: ");
                                try {
                                    // File.open may detect a BOM and alter both encoding and read position.
                                    f.encoding = 'BINARY';
                                    expectedLength = f.length;
                                    if (expectedLength > 16 * 1024 * 1024) {
                                        var sizeError = MTUI.prefix(new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName), 'MTFileTools [FILE_LIMIT]: Equation snapshot exceeds 16 MiB: ', 'MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ');
                                        sizeError.mtftCode = 'FILE_LIMIT';
                                        throw sizeError;
                                    }
                                    if (!f.seek(0, 0)) throw MTUI.prefix(Error('Cannot seek: ' + f.fsName + ' ' + f.error), "Cannot seek: ", "Не удалось перейти к позиции в файле: ");
                                    var s = (expectedLength > 0 ? f.read(expectedLength) : '');
                                    if (f.error || s.length !== f.length || s.length !== expectedLength) throw MTUI.prefix(Error('Incomplete binary read: ' + f.fsName +
                                        ' ' + f.error), "Incomplete binary read: ", "Неполное чтение двоичных данных: ");
                                    return s;
                                } catch (LogReadError) {
                                    readFailure = LogReadError;
                                    MTJournal.error('EQUATION_READ', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    try {
                                        if (!f.close() && !readFailure)
                                            throw MTUI.prefix(new Error('Cannot close: ' + f.fsName + '; ' + f.error), "Cannot close: ", "Не удалось закрыть: ");
                                    } catch (closeFailure) {
                                        if (!readFailure) throw closeFailure;
                                    }
                                }
                            }

                            /**
                             * Сравнивает существование, длину и содержимое двух файлов по блокам 65536 байт. Возвращает Boolean; ошибки
                             * чтения сообщает исключением.
                             * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
                             */
                            function sameBytes(a, b) {
                                a = new File(a.fullName); b = new File(b.fullName);
                                if (!a.exists || !b.exists || a.length !== b.length) return false;
                                var length = a.length, remaining = length, count, x, y;
                                a.encoding = b.encoding = 'BINARY';
                                if (!a.open('r')) throw Error(a.error);
                                try {
                                    a.encoding = 'BINARY';
                                    if (!a.seek(0, 0)) throw Error(a.error || 'Cannot seek: ' + a.fsName);
                                    if (!b.open('r')) throw Error(b.error);
                                    try {
                                        b.encoding = 'BINARY';
                                        if (!b.seek(0, 0)) throw Error(b.error || 'Cannot seek: ' + b.fsName);
                                        while (remaining > 0) {
                                            count = Math.min(65536, remaining);
                                            x = a.read(count); y = b.read(count);
                                            if (a.error || b.error || x.length !== count || y.length !== count)
                                                throw Error(tr('Incomplete binary read: ', 'Неполное двоичное чтение: ') + a.fsName + ' / ' + b.fsName);
                                            if (x !== y) return false;
                                            remaining -= count;
                                        }
                                        return a.eof && b.eof && a.length === length && b.length === length;
                                    } finally { b.close(); }
                                } finally { a.close(); }
                            }

                            function logCopyFailure(source, stage, destination, originalError) {

                                try {
                                    MTJournal.error('COPY_FILE', originalError);
                                } catch (ignoredLogError) {}
                            }

                            /**
                             * Копирует файл на новый незанятый путь через временный файл в папке назначения и проверяет побайтовое
                             * совпадение. Переименованием устанавливает конечное имя и удаляет только оставшийся исходный временный путь.
                             */
                            function copy(source, dest) {
                                if (!source.exists) throw MTUI.prefix(Error('Source missing: ' + source.fsName), "Source missing: ", "Исходный файл отсутствует: ");
                                if (dest.exists) throw MTUI.prefix(Error('File already exists: ' + dest.fsName), "File already exists: ", "Файл уже существует: ");
                                var stage, stagePath;
                                do {
                                    stage = new File(dest.parent.fullName + '/.mt-convert-' + new Date().getTime() + '-' + (++
                                        serial) + '.tmp');
                                } while (stage.exists);
                                stagePath = stage.fullName;
                                try {
                                    if (!source.copy(stagePath) || !sameBytes(source, stage)) throw MTUI.prefix(Error(
                                        'Copy verification failed: ' + source.fsName), "Copy verification failed: ", "Проверка копирования не выполнена: ");
                                    // On Windows, rename in the same folder refuses an existing destination.
                                    // Never use File.copy directly onto the final Eqn name: it could overwrite it.
                                    if (new File(dest.fullName).exists || !stage.rename(dest.name)) throw MTUI.prefix(Error(
                                        'Cannot install new file: ' + dest.fsName + '; ' + stage.error), "Cannot install new file: ", "Не удалось установить новый файл: ");
                                    if (!sameBytes(source, dest)) throw MTUI.prefix(Error(
                                        'Installed copy verification failed; file retained: ' + dest.fsName), "Installed copy verification failed; file retained: ", "Проверка установленной копии не выполнена; файл сохранён: ");
                                } catch (LogCopyError) {
                                    logCopyFailure(source, stagePath, dest, LogCopyError);
                                    throw LogCopyError;
                                } finally {
                                    // rename can change the File object; only clean the ORIGINAL temporary path.
                                    var remaining = new File(stagePath);
                                    if (remaining.exists) remaining.remove();
                                }
                                return dest;
                            }

                            function sourceMatches(file, sha256) {
                                if (!file.exists || file.alias || typeof sha256 !== 'string' ||
                                    !/^[0-9a-f]{64}$/.test(sha256)) return false;
                                var length = Number(file.length);
                                return length <= 16 * 1024 * 1024 &&
                                    MTFormulaLabelFileDigest(file, length) === sha256;
                            }

                            function replace(source, dest, data, sourceSha256) {
                                if (typeof sourceSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sourceSha256))
                                    throw Error(tr('The original file has no verified snapshot; run Convert again.',
                                        'Отпечаток исходного файла отсутствует. Запустите Convert заново.'));
                                var backup, stage, original = new File(dest.fullName);
                                if (original.alias)
                                    throw Error(tr('The original file is an alias: ', 'Исходный файл является псевдонимом: ') +
                                        original.fsName);
                                if (original.readonly)
                                    throw Error(tr('The original file is read-only: ', 'Исходный файл доступен только для чтения: ') +
                                        original.fsName);
                                // Both base names are ASCII. Keep the original URI for paths in the surrounding folder.
                                var destinationName = dest.name;
                                do {
                                    var stem = dest.parent.fullName + '/.mt-convert-' + new Date().getTime() + '-' + (++serial);
                                    backup = new File(stem + '.rollback');
                                    stage = new File(stem + '.tmp');
                                } while (backup.exists || stage.exists);
                                var stagePath = stage.fullName, saved = false, installed = false;
                                try {
                                    // Verify the staged output before moving the original.
                                    if (!source.copy(stagePath) || binary(stage) !== data)
                                        throw MTUI.prefix(Error('Copy verification failed: ' + source.fsName),
                                            'Copy verification failed: ', 'Проверка копирования не выполнена: ');
                                    if (original.readonly || backup.exists || !original.rename(backup.name))
                                        throw MTUI.prefix(Error('Cannot set aside the original equation: ' + dest.fsName + '; ' +
                                            original.error), 'Cannot set aside the original equation: ',
                                            'Не удалось сохранить исходную формулу для восстановления: ');
                                    saved = true;
                                    if (backup.readonly)
                                        throw Error(tr('The original file is read-only: ', 'Исходный файл доступен только для чтения: ') +
                                            dest.fsName);
                                    // Compare the file actually moved, closing the gap between a path check and a rename.
                                    if (!sourceMatches(backup, sourceSha256))
                                        throw Error(tr('The source equation changed while MTGate was working: ',
                                            'Исходная формула изменилась во время работы MTGate: ') + dest.fsName);
                                    // Same no-overwrite rule used by copy() on Windows.
                                    if (new File(dest.fullName).exists || !stage.rename(destinationName))
                                        throw MTUI.prefix(Error('Cannot install converted file: ' + dest.fsName + '; ' + stage.error),
                                            'Cannot install converted file: ', 'Не удалось установить преобразованный файл: ');
                                    installed = true;
                                    if (binary(dest) !== data)
                                        throw MTUI.prefix(Error('Installed output verification failed: ' + dest.fsName),
                                            'Installed output verification failed: ', 'Проверка установленной формулы не выполнена: ');
                                    return backup;
                                } catch (e) {
                                    MTJournal.error('OVERWRITE_FILE', e);
                                    var detail = errorText(e), restored = false;
                                    if (saved) {
                                        // An external writer may have claimed the source name. Retain both files in that case.
                                        if (!installed) {
                                            try {
                                                restored = !new File(dest.fullName).exists &&
                                                    new File(backup.fullName).rename(destinationName);
                                            } catch (restoreError) {
                                                MTJournal.error('RESTORE_ORIGINAL_FILE', restoreError);
                                                detail += '\n' + errorText(restoreError);
                                            }
                                        }
                                        detail += '\n' + (restored ? tr('The original file was restored.',
                                                'Исходный файл восстановлен.') :
                                            tr('Recovery file: ', 'Файл для восстановления: ') + backup.fsName);
                                    }
                                    throw Error(detail);
                                } finally {
                                    // rename can update the File object; clean only the uninstalled staging name.
                                    try {
                                        var remainingStage = new File(stagePath);
                                        if (remainingStage.exists) remainingStage.remove();
                                    } catch (ignore) {}
                                }
                            }

                            /**
                             * Подбирает следующий свободный путь Eqn в папке начиная с max+1 и дополняет номер до заданной ширины.
                             * Обновляет max состояния, но сам файл не создаёт.
                             */
                            function allocate(state, ext) {
                                var n = inc(state.max),
                                    f;
                                while (true) {
                                    f = new File(state.folder.fullName + '/Eqn' + padded(n, state.width) + '.' + ext);
                                    if (!f.exists) break;
                                    n = inc(n);
                                }
                                state.max = n;
                                return f;
                            }
                            return {
                                name: name,
                                path: path,
                                eq: eq,
                                scan: scan,
                                binary: binary,
                                copy: copy,
                                replace: replace,
                                sourceMatches: sourceMatches,
                                allocate: allocate
                            };
                        })();

                    // Drop the original only after every targeted link of this source was confirmed.
                    function finishSourceGroup(group, details) {
                        var installed = group.installed;
                        if (!installed) return;
                        group.installed = null;
                        var backup = installed.backup, detail = '';
                        if (group.remaining === 0 && !group.incomplete) {
                            try {
                                if (!backup.exists) return;
                                if (FSO.sourceMatches(backup, installed.sourceSha256) && backup.remove()) return;
                            } catch (backupError) {
                                MTJournal.error('REMOVE_ROLLBACK_FILE', backupError);
                                detail = '\n' + errorText(backupError);
                            }
                        }
                        details.push(tr('Original equation: ', 'Исходная формула: ') + installed.original +
                            '\n' + tr('Recovery copy retained: ', 'Сохранена копия для восстановления: ') +
                            backup.fsName + detail);
                    }

                    /**
                     * Собирает сообщение, ErrorCode и DetailN из Result либо указанной секции ResultN. Проверяет числовой
                     * DetailCount и ограничение до тысячи деталей.
                     */
                    function resultText(p, section) {
                        section = section || 'Result';
                        var out = [],
                            v = get(p, section, 'Message', false),
                            code = get(p, section, 'ErrorCode', false),
                            n = get(p, section, 'DetailCount', false),
                            i;
                        if (v) out.push(v);
                        if (code) out.push(tr('Error code: ', 'Код ошибки: ') + code);
                        if (n !== '') {
                            if (!/^\d+$/.test(n) || Number(n) > 1000) throw MTUI.prefix(Error(tr('Invalid Result.DetailCount.',
                                'Некорректное Result.DetailCount.')), 'Invalid Result.DetailCount.', 'Некорректное Result.DetailCount.');
                            for (i = 1; i <= Number(n); i++) out.push(get(p, section, 'Detail' + i, true));
                        }
                        return out.join('\n');
                    }

                    /**
                     * Сохраняет прежнее значение настройки среды в restored, затем устанавливает временное значение. Обратное
                     * восстановление выполняет restoreAll().
                     */
                    function remember(object, name, value) {
                        restored.push({
                            object: object,
                            name: name,
                            value: object[name]
                        });
                        object[name] = value;
                    }

                    /**
                     * Добавляет предупреждение в массив warnings строки результата. Не показывает отдельный диалог и не прекращает
                     * обработку.
                     */
                    function warn(row, s) {
                        row.warnings.push(s);
                    }

                    /**
                     * Бросает Error с переданным текстом ошибки оформления. Исключение перехватывается уровнем обработки
                     * конкретной формулы или пакета.
                     */
                    function fail(s) {
                        throw new Error(s);
                    }

                    /** Checks basic container bounds without decoding MTEF or rendering the file. */
                    function checkConvertedData(data, expected, sourcePath) {
                        function readByte(at) { return data.charCodeAt(at) & 255; }
                        function word(at) { return readByte(at) + readByte(at + 1) * 256; }
                        function dword(at) { return word(at) + word(at + 2) * 65536; }
                        var actual = '', offset = 0;
                        if (data.length > 4 && /^%!PS/.test(data)) actual = 'eps';
                        else if (data.length >= 30 && dword(0) === 0xC6D3D0C5) {
                            var psOffset = dword(4), psLength = dword(8);
                            if (psOffset >= 30 && psLength > 4 && psOffset + psLength <= data.length &&
                                data.substr(psOffset, 4) === '%!PS') actual = 'eps';
                        } else if (data.length >= 14 && /^GIF8[79]a/.test(data)) {
                            var packed = readByte(10);
                            var paletteBytes = (packed & 128) ? 3 * Math.pow(2, (packed & 7) + 1) : 0;
                            if (data.length >= 14 + paletteBytes && word(6) > 0 && word(8) > 0) actual = 'gif';
                        } else {
                            if (data.length >= 4 && dword(0) === 0x9AC6CDD7) offset = 22;
                            if (data.length >= offset + 18 && (word(offset) === 1 || word(offset) === 2) &&
                                    word(offset + 2) === 9 && (word(offset + 4) === 0x100 || word(offset + 4) === 0x300) &&
                                    dword(offset + 6) >= 12 && dword(offset + 6) * 2 + offset <= data.length &&
                                    word(offset + 16) === 0) actual = 'wmf';
                        }
                        if (!data.length || actual !== expected) throw Error(tr('Converted file container mismatch: expected=',
                            'Формат содержимого преобразованного файла не совпадает: ожидался=') + expected +
                            tr('; detected=', '; обнаружен=') + (actual || '?') + '; ' + sourcePath);
                        return actual;
                    }

                    function baselineFromData(data, extension, row) {
                        var length = data.length, value = null, p, stop, n, fn, count, c,
                            packed, tag, label, size, appId, payload, s = data, m;

                        function need(at, bytes) {
                            if (at < 0 || bytes < 0 || at > length || bytes > length - at) {
                                if (extension === 'gif') throw Error(tr('Truncated GIF container.', 'Файл GIF усечён.'));
                                throw MTUI.prefix(Error('Truncated ' + extension.toUpperCase() + ' baseline metadata.'), 'Truncated ' + extension.toUpperCase() + ' baseline metadata.', 'Неполные метаданные базовой линии ' + extension.toUpperCase() + '.');
                            }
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
                            // В старом ExtendScript indexOf() теряет метку после NUL
                            // внутри двоичного DSC-блока. Порядок разбора не меняется.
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
                            var shortBaseline = false;
                            if (!signature(0, 'GIF87a') && !signature(0, 'GIF89a')) return null;
                            need(0, 13); p = 13; packed = readByte(10);
                            if (packed & 128) {
                                n = 3 * Math.pow(2, (packed & 7) + 1);
                                need(p, n); p += n;
                            }
                            while (p < length) {
                                tag = readByte(p++);
                                if (tag === 0x3B) {
                                    if (shortBaseline && row) warn(row, tr('Truncated GIF MathType baseline metadata.',
                                        'Неполные метаданные базовой линии MathType в GIF.'));
                                    return shortBaseline ? null : value;
                                }
                                if (tag === 0x21) {
                                    label = readByte(p++);
                                    if (label === 0xFF) {
                                        size = readByte(p++); need(p, size);
                                        appId = data.substr(p, size); p += size;
                                        payload = blocks(size === 11 && appId === 'MathType002');
                                        if (size === 11 && appId === 'MathType002') {
                                            if (payload.length < 6) shortBaseline = true;
                                            else if (value === null)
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
                                } else throw Error(tr('Invalid GIF record.', 'Некорректная запись GIF.'));
                            }
                            throw Error(tr('GIF trailer missing.', 'Завершающая запись GIF отсутствует.'));
                        }
                        return null;
                    }

                    function readConvertedBaseline(data, extension, row, ignoredAction) {
                        // A malformed GIF container must fail before any copy or replacement.
                        if (extension === 'gif') return baselineFromData(data, extension, row);
                        try {
                            return baselineFromData(data, extension);
                        } catch (error) {
                            MTJournal.error(ignoredAction, error);
                            warn(row, tr('Baseline metadata ignored: ', 'Метаданные baseline пропущены: ') + errorText(error));
                            return null;
                        }
                    }

                    /**
                     * Применяет параметры обтекания к фрейму формулы. При DisableTextWrap отключает обтекание у графики, фрейма и
                     * родительских групп; иначе задаёт JUMP_OBJECT_TEXT_WRAP и нижний интервал по режиму singleLine.
                     * Перед обращением к DOM запоминает объект, режим интервала и действующие настройки обтекания.
                     */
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

                    function perfRecompose(target) {
                        var started = perfNow();
                        try { target.recompose(); }
                        finally { perfAdd('document_recompose', started); }
                    }

                    /**
                     * Выполняет итоговые интервалы после первичного оформления привязанных формул и перекомпоновки документа. При
                     * необходимости определяет однострочный абзац, повторно задаёт обтекание и помечает layoutApplied только после
                     * успешной окончательной перекомпоновки.
                     * Ошибки перекомпоновки и интервалов сохраняет с текущей строкой и доступными входными значениями.
                     */
                    function finishSpacing(rows) {
                        
                        var i, anchor, single, paragraph;
                        if (!rows.length) return;
                        try {
                            perfRecompose(doc);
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
                            perfRecompose(doc);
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

                    /**
                     * Преобразует baseline GIF из пикселей в пункты по вертикальному actualPpi актуальной графики. При недоступном
                     * разрешении добавляет предупреждение и возвращает null; baseline EPS и WMF возвращает без изменения.
                     */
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

                    function restoreAll() {
                        for (var i = restored.length - 1; i >= 0; i--) {
                            try {
                                restored[i].object[restored[i].name] = restored[i].value;
                            } catch (e) {
                                MTJournal.error('RESTORE_SETTING', e);
                                notes.push(tr('Unable to restore ', 'Не удалось восстановить ') + restored[i].name + ': ' +
                                    errorText(e));
                            }
                        }
                        closeProgress();
                    }

                    function closeProgress() {
                        var palette = progress;
                        progress = null;
                        acceptsCancellation = false;
                        if (palette) try {
                            palette.close();
                        } catch (e) {
                            MTJournal.error('PROGRESS_CLOSE', e);
                        }
                    }

                    function requestCancellation() {
                        if (!acceptsCancellation || cancelRequested) return;
                        cancelRequested = true;
                        try {
                            progress.cancelButton.enabled = false;
                            progress.label.text = tr('Stopping at the next safe point…',
                                'Остановка после завершения текущего действия…');
                        } catch (e) {
                            MTJournal.error('PROGRESS_UPDATE', e);
                        }
                    }

                    function disableProgressCancellation() {
                        if (!acceptsCancellation) return;
                        acceptsCancellation = false;
                        if (progress) try {
                            progress.cancelButton.enabled = false;
                        } catch (e) {
                            MTJournal.error('PROGRESS_UPDATE', e);
                        }
                    }

                    /**
                     * Создаёт немодальную палитру прогресса обработчика для ненулевого числа элементов. Показывает этап, текущий
                     * файл и полосу выполнения независимо от ShowProgress; ошибки создания не прекращают применение результата.
                     * Сохраняет исходную ошибку создания и уже полученные total/phase перед прежней очисткой.
                     */
                    function openProgress(total, phase) {
                        closeProgress();
                        if (total === 0) return;
                        try {
                            progress = new Window('palette', 'MT-Script');
                            progress.alignChildren = 'fill';
                            progress.label = progress.add('statictext', undefined, MTUI.display(phase || MTUI.text('Processing equations...',
                                'Обработка формул...')));
                            progress.label.preferredSize = [520, 24];
                            progress.currentFile = progress.add('statictext', undefined, '');
                            progress.currentFile.preferredSize = [520, 24];
                            progress.bar = progress.add('progressbar', undefined, 0, total);
                            progress.bar.preferredSize = [520, 16];
                            progress.cancelButton = progress.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                            progress.cancelButton.onClick = requestCancellation;
                            progress.onClose = function() {
                                if (!progress) return true;
                                requestCancellation();
                                return false;
                            };
                            acceptsCancellation = true;
                            progress.show();
                            stepProgress(0, total, phase, '');
                        } catch (_) {
                            MTJournal.error('PROGRESS_OPEN', _);
                            closeProgress();
                        }
                    }

                    /**
                     * Обновляет палитру прогресса обработки, ограничивая значение полосы диапазоном 0..total. Показывает этап и
                     * имя текущего файла; исключения интерфейса игнорирует.
                     * Сохраняет исходную ошибку и уже полученные параметры этапа; прежнее продолжение не меняется.
                     */
                    function stepProgress(done, total, phase, path, force) {
                        if (!progress) return;
                        var now = new Date().getTime();
                        if (!force && done < total && (done > 0 || progressUpdatedAt) &&
                            now >= progressUpdatedAt && now - progressUpdatedAt < 150) return;
                        progressUpdatedAt = now;
                        var updateStarted = perfNow();
                        try {
                            progress.bar.maxvalue = Math.max(1, total);
                            progress.bar.value = Math.max(0, Math.min(done, total));
                            if (!acceptsCancellation || !cancelRequested)
                                progress.label.text = MTUI.display(phase || MTUI.text('Processing equations...', 'Обработка формул...')) +
                                    '  ' + done + ' / ' + total;
                            progress.currentFile.text = path ? FSO.name(new File(path)) : '';
                            if (progress.visible) progress.update();
                        } catch (_) {
                            MTJournal.error('PROGRESS_UPDATE', _);
                        } finally {
                            perfAdd('progress_update', updateStarted);
                        }
                    }

                    /**
                     * Проверяет, что сохранённый объект документа действителен и его id присутствует среди открытых app.documents.
                     * Не активирует документ и не открывает его с диска.
                     */
                    function documentAvailable(target) {
                        if (!valid(target)) return false;
                        var a = list(app.documents);
                        for (var i = 0; i < a.length; i++)
                            if (String(a[i].id) === String(target.id)) return true;
                        return false;
                    }


                    /**
                     * Проверяет маркер исходного открытия и его присутствие у одного из
                     * открытых документов CS4. Отсутствие маркера сразу отклоняет callback.
                     * Чтение списка документов не создаёт маркеров и не активирует окно.
                     */
                    function cs4DocumentAvailable(target, expectedId) {
                        if (!valid(target)) return false;
                        var instanceId = MTCS4DocumentId(target, true);
                        if (instanceId === null || String(instanceId) !== expectedId) return false;

                        var openDocuments = list(app.documents);
                        for (var i = 0; i < openDocuments.length; i++) {
                            if (MTCS4DocumentId(openDocuments[i], true) === instanceId) return true;
                        }
                        return false;
                    }

                    /**
                     * Проверяет соответствие ItemN сохранённым идентификаторам и путям, существование исходных объектов и
                     * неизменность связи. Контроль MTEF отключён. Для уже перезаписанного общего
                     * исходника проверяет только точные байты установленного результата.
                     */
                    function validateItemContext(p, r, index, pending, installed) {
                        var section = 'Item' + index;
                        if (get(p, section, 'ItemId', true) !== String(index) || get(p, section, 'FrameId', true) !== String(r.frameId) || get(p, section, 'GraphicId', true) !== String(r.graphicId) || get(p, section, 'LinkId',
                                true) !== String(r.linkId)) throw MTUI.prefix(Error(tr('The recorded object identifiers changed.',
                            'Записанные идентификаторы объекта изменились.')), 'The recorded object identifiers changed.', 'Записанные идентификаторы объекта изменились.');
                        if (FSO.path(new File(get(p, section, 'SourcePath', true))) !== FSO.path(new File(r.sourcePath)) || FSO.path(new File(get(p, section, 'OutputPath', true))) !== FSO.path(new File(r.outputPath))) throw MTUI.prefix(Error(
                            tr('The item paths in the request changed.', 'Пути элемента в запросе изменились.')), 'The item paths in the request changed.', 'Пути элемента в запросе изменились.');
                        if (!valid(r.frame) || !valid(r.graphic) || r.frame.id !== r.frameId || r.graphic.id !== r.graphicId)
                        throw MTUI.prefix(Error(tr('The original equation was removed or replaced.',
                                'Исходная формула удалена или заменена.')), 'The original equation was removed or replaced.', 'Исходная формула удалена или заменена.');
                        if ((mtIsCS4 ? String(MTCS4DocumentId(documentOf(r.frame), true)) : String(documentOf(r.frame).id)) !== pending.documentId) throw MTUI.prefix(Error(tr(
                            'The equation was moved to another document.', 'Формула перенесена в другую публикацию.')), 'The equation was moved to another document.', 'Формула перенесена в другую публикацию.');
                        if (r.frame.graphics.length !== 1 || r.frame.graphics.item(0).id !== r.graphicId || r.graphic.parent.id !==
                            r.frameId) throw MTUI.prefix(Error(tr('The equation was moved or replaced.', 'Формула перемещена или заменена.')), 'The equation was moved or replaced.', 'Формула перемещена или заменена.');
                        var link = r.graphic.itemLink;
                        if (!valid(link) || link.status === LinkStatus.LINK_EMBEDDED || link.id !== r.linkId || FSO.path(new File(
                                link.filePath)) !== FSO.path(new File(r.sourcePath))) throw MTUI.prefix(Error(tr(
                            'The source link changed while MTGate was working.',
                            'Исходная связь изменилась во время работы MTGate.')), 'The source link changed while MTGate was working.', 'Исходная связь изменилась во время работы MTGate.');
                        checkFrame(r.frame);
                        var input = new File(r.sourcePath);
                        if (!input.exists) throw MTUI.prefix(Error(tr('The source file no longer exists: ',
                            'Исходный файл больше не существует: ') + input.fsName), 'The source file no longer exists: ', 'Исходный файл больше не существует: ');
                        // A repeated placement must refer to the same original snapshot and installed bytes.
                        if (installed && (r.inputFormat !== installed.inputFormat || r.sourceSha256 !== installed.sourceSha256 ||
                                FSO.binary(input) !== installed.data))
                            throw MTUI.prefix(Error(tr('The source equation changed after installation.',
                                'Исходная формула изменилась после установки результата.')), 'The source equation changed after installation.', 'Исходная формула изменилась после установки результата.');
                        return link;
                    }

                    /**
                     * Заново получает единственную текущую графику из стабильного фрейма и разрешает её DOM-спецификатор.
                     * Недоступный фрейм или другое количество изображений вызывает исключение.
                     */
                    function currentGraphic(frame) {
                        if (!valid(frame) || frame.graphics.length !== 1) throw MTUI.prefix(Error(tr('The equation graphic is unavailable.',
                            'Изображение формулы недоступно.')), 'The equation graphic is unavailable.', 'Изображение формулы недоступно.');
                        return concrete(frame.graphics.item(0));
                    }

                    // First update the link, then resolve its current graphic for equation layout.

                    /**
                     * Безусловно вызывает update() текущей связи, затем заново получает графику и связь из фрейма и проверяет
                     * ожидаемый путь. Записывает статусы до и после; оставшийся LINK_OUT_OF_DATE добавляет как предупреждение, не
                     * блокируя последующее оформление.
                     */
                    function updateConverted(frame, source, row) {
                        var fresh = currentGraphic(frame),
                            current = fresh.itemLink;
                        var before = Number(current.status); // Read the current status, as in Formula_Resize.
                        var updateStarted = perfNow();
                        try {
                            current.update(); // Always call, even for identical bytes, names and extensions.
                        } finally {
                            perfAdd('link_update_api', updateStarted);
                        }
                        fresh = currentGraphic(frame);
                        current = fresh.itemLink;
                        if (!valid(current))
                            throw MTUI.prefix(Error(tr('The updated graphic has no valid link. Expected file: ',
                                'У обновлённой графики нет доступной связи. Ожидаемый файл: ') + source.fsName), 'The updated graphic has no valid link. Expected file: ', 'У обновлённой графики нет доступной связи. Ожидаемый файл: ');
                        var actual = new File(current.filePath),
                            after = Number(current.status),
                            confirmed = after === Number(LinkStatus.NORMAL);
                        if (FSO.path(actual) !== FSO.path(source))
                            throw MTUI.prefix(Error(tr('The updated link points to a different file.',
                                    'Обновлённая связь указывает на другой файл.') + '\n' +
                                tr('Expected file: ', 'Ожидаемый файл: ') + source.fsName + '\n' +
                                tr('Actual file: ', 'Фактический файл: ') + actual.fsName), 'The updated link points to a different file.', 'Обновлённая связь указывает на другой файл.');
                        audit('INFO', 'LINK_STATUS', source.fsName, 'before=' + before + '; after=' + after);
                        if (!confirmed && after !== Number(LinkStatus.LINK_OUT_OF_DATE))
                            throw Error(tr('The updated link is unavailable; status=', 'Обновлённая связь недоступна; статус=') + after + '; ' + source.fsName);
                        // A returned update must not abort layout merely because the immediately
                        // read status is still OUT_OF_DATE. Report it explicitly, without hiding it.
                        if (row) {
                            row.linkConfirmed = confirmed;
                            if (!row.linkConfirmed) warn(row, tr(
                                'Link update() returned, but InDesign still reports LINK_OUT_OF_DATE. Check this link after the script finishes.',
                                'Вызов update() завершён, но InDesign всё ещё сообщает LINK_OUT_OF_DATE. Проверьте эту связь после завершения скрипта.'
                                ));
                        }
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
                                var restoredLink = currentGraphic(frame).itemLink;
                                restored = valid(restoredLink) && Number(restoredLink.status) === Number(LinkStatus.NORMAL) &&
                                    FSO.path(new File(restoredLink.filePath)) === FSO.path(source);
                            } catch (ignore) {
                                MTJournal.error('RESTORE_LINK', ignore);
                            }
                            throw Error(errorText(e) + '\n' + (restored ? tr('The original link was restored.',
                                    'Исходная связь восстановлена.') :
                                tr('Check the link manually. Recovery file: ',
                                    'Проверьте связь вручную. Файл для восстановления: ') + destination.fsName));
                        }
                    }

                    /**
                     * Применяет встроенную логику оформления привязанной формулы: обтекание, выбранный масштаб, подгонку фрейма,
                     * baseline и интерлиньяж для строчной привязки. Для иной привязки сохраняет её сдвиги и оформление символа и
                     * подготавливает только общее оформление.
                     * Запоминает состояние цели и вычисленные числовые параметры до их изменения для последующего разбора ошибки.
                     */
                    function applyEquation(row, knownBaseline, anchor) {
                        
                        // Baseline metadata was read from the output bytes before relinking.
                        var frame = row.frame,
                            g = row.graphic,
                            raw, scale, baseline, height, anchorFrame, groupCorrection = 0;
                        row.stage = tr('Frame structure and text anchor', 'Структура фрейма и привязка к тексту');
                        if (frame.graphics.length !== 1) fail(tr(
                            'More than one graphic shares this frame; individual alignment is ambiguous.',
                            'В одном фрейме несколько изображений: индивидуальное выравнивание неоднозначно.'));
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

                    /**
                     * Требует ProtocolVersion=1 и команду ConvertEquations либо её числовое обозначение 3. Возвращает обязательный
                     * RequestId протокола.
                     */
                    function protocolId(p) {
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1' || !/^(ConvertEquations|3)$/i.test(get(p, 'Command',
                                'Type', true)))
                            throw MTUI.prefix(Error('Expected ConvertEquations protocol 1'), "Expected ConvertEquations protocol 1", "Ожидался протокол ConvertEquations версии 1");
                        return get(p, 'Command', 'RequestId', true);
                    }

                    /**
                     * Выбирает ветвь оформления после обновления связи: привязанную формулу передаёт applyEquation(), объект
                     * страницы оформляет масштабом, обтеканием и подгонкой фрейма. Возвращает true для строки, требующей итогового
                     * finishSpacing(), и false для объекта страницы.
                     */
                    function layoutConverted(row, knownBaseline) {
                        var anchor = anchorOf(row.frame);
                        if (anchor) {
                            applyEquation(row, knownBaseline, anchor);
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

                    /**
                     * Находит панель Links либо «Связи» и скрывает её, если она действительна и видима. После операции прежнюю
                     * видимость не восстанавливает.
                     */
                    function hideLinksPanel() {
                        var panel = app.panels.itemByName('Links');

                        if (!panel.isValid)
                            panel = app.panels.itemByName('Связи');

                        if (panel.isValid && panel.visible)
                            panel.visible = false;
                    }

                    function main() {

                        var state, pending = null,
                            p, id = '',
                            claimed = false,
                            globalStatus = '',
                            external = '',
                            report = '',
                            finalStatus = 'Failed',
                            updated = 0,
                            formatted = 0,
                            failed = 0,
                            cancelled = 0,
                            cancelBeforeApply = {},
                            exeOK = 0,
                            results = [],
                            details = [],
                            fatal = '',
                            count = 0,
                            redelivering = false,
                            overwritten = 0;
                        var phaseStarted, operationStarted;
                        try {
                            
                            phaseStarted = perfNow();
                            p = readProtocol();
                            perfAdd('read_result_ini', phaseStarted);
                            p.lines = null;
                            
                            id = protocolId(p);
                            runId = id;
                            ru = get(p, 'Context', 'Language', false) === 'Russian';
                            // DocumentPath содержит fsName. Сохраняем буквальный % в пути журнала CS4.
                            var docFile = new File(mtIsCS4
                                ? get(p, 'Context', 'DocumentPath', true).replace(/%/g, '%25')
                                : get(p, 'Context', 'DocumentPath', true));
                            MTUI.configureNotifications(null, scriptFolder, docFile.parent);
                            try {
                                MTJournal.bind({filePath: docFile.parent, name: docFile.name});
                            } catch (LogReadError) {
                                
                            }
                            log = MTLog.open({
                                filePath: docFile.parent,
                                name: docFile.name
                            }, 'MT-ConvertProcess.jsx', String($.fileName) + '; RequestId=' + id);
                            
                            audit('BEGIN', 'CALLBACK', docFile.fsName, '');
                            var callbackId = '',
                                hasCallback = false;
                            if (app.scriptArgs && app.scriptArgs.isDefined('MTGateCC.RequestId')) {
                                callbackId = String(app.scriptArgs.getValue('MTGateCC.RequestId'));
                                hasCallback = true;
                            } else if (callbackArgs && callbackArgs.length) {
                                callbackId = String(callbackArgs[0]);
                                hasCallback = true;
                            }
                            if (hasCallback && callbackId !== id) throw MTUI.prefix(Error(tr('This callback belongs to another request.',
                                'Этот вызов относится к другому запросу.')), 'This callback belongs to another request.', 'Этот вызов относится к другому запросу.');
                            if (get(p, 'Result', 'RequestId', true) !== id || get(p, 'Processing', 'RequestId', true) !== id)
                            throw MTUI.prefix(Error('Result/Processing RequestId mismatch'), "Result/Processing RequestId mismatch", "Идентификаторы запроса в результате и обработке не совпадают");
                            state = $.global[STATE_KEY];

                            if (!state || state.id !== get(p, 'Context', 'SessionId', true)) throw MTUI.prefix(Error(tr(
                                'Run the handler in the original InDesign session. Retain converted files for manual recovery after a restart.',
                                'Запустите обработчик в исходном сеансе InDesign. После перезапуска сохраните преобразованные файлы для ручного восстановления.'
                                )), 'Run the handler in the original InDesign session. Retain converted files for manual recovery after a restart.', 'Запустите обработчик в исходном сеансе InDesign. После перезапуска сохраните преобразованные файлы для ручного восстановления.');
                            if (FSO.path(new Folder(get(p, 'Context', 'ScriptsFolder', true))) !== FSO.path(scriptFolder))
                            throw MTUI.prefix(Error('ScriptsFolder mismatch'), "ScriptsFolder mismatch", "Папка скриптов не совпадает");
                            if (state.completed['$' + id]) {
                                var receipt = state.completed['$' + id];
                                if (receipt.values && !terminal(get(p, 'Processing', 'Status', true))) {
                                    if (receipt.iniPath !== iniFile.fsName) throw MTUI.prefix(Error('Receipt INI path mismatch'), "Receipt INI path mismatch", "Путь INI в сохранённом результате не совпадает");
                                    redelivering = true;
                                    processingWrite(id, receipt.values);
                                    audit('OK', 'REDELIVER_PROCESSING', iniFile.fsName, '');
                                }
                                // Повторная доставка квитанции не повторяет ни конвертацию,
                                // ни перевёрстку. Входные снимки нужны до записи статуса.
                                if (receipt.stageInputs && receipt.values && receipt.values.Status === 'Succeeded' &&
                                        receipt.iniPath === iniFile.fsName &&
                                        (redelivering || get(p, 'Processing', 'Status', true) === 'Succeeded') &&
                                        receipt.stageInputs.finish(id, false)) delete receipt.stageInputs;
                                message(tr('This batch was already processed. No changes were repeated.\n',
                                        'Пакет уже обработан. Изменения не повторялись.\n') + (receipt.report || receipt),
                                    false, MTUI.notificationType(receipt.values ? receipt.values.Status : ''));
                                return;
                            }
                            if (terminal(get(p, 'Processing', 'Status', true))) {
                                message(tr('Request already complete.\n', 'Запрос уже завершён.\n') + get(p, 'Processing',
                                    'Message', false), false, MTUI.notificationType(get(p, 'Processing', 'Status', true)));
                                return;
                            }
                            pending = state.pending;
                            
                            if (!pending || pending.id !== id || pending.type !== 'ConvertEquations' || pending.iniPath !== iniFile.fsName) throw MTUI.prefix(Error('Original batch context unavailable'), "Original batch context unavailable", "Исходный контекст пакета недоступен");
                            // Use the recorded folder, including the flat folder of an older pending request.
                            var workFolder = new Folder(pending.workFolder);
                            if (pending.stage === 'processing' || get(p, 'Processing', 'Status', true) === 'Running') throw MTUI.prefix(Error(
                                tr('The batch is already being processed.', 'Пакет уже обрабатывается.')), 'The batch is already being processed.', 'Пакет уже обрабатывается.');
                            count = pending.rows.length;
                            if (get(p, 'Context', 'ItemCount', true) !== String(count) || get(p, 'Result', 'ItemCount', true) !==
                                String(count)) throw MTUI.prefix(Error('ItemCount mismatch'), "ItemCount mismatch", "Количество объектов не совпадает");
                            if (get(p, 'Context', 'Format', true) !== pending.format || FSO.path(new Folder(get(p, 'Context',
                                    'WorkFolder', true))) !== FSO.path(workFolder) ||
                                get(p, 'Context', 'DocumentId', true) !== pending.documentId || get(p, 'Context', 'DocumentPath',
                                    true) !== pending.documentPath ||
                                get(p, 'Context', 'PreferencesFile', false) !== pending.preferencesFile) throw MTUI.prefix(Error(
                                'Batch context changed'), "Batch context changed", "Контекст пакета изменился");
                            globalStatus = get(p, 'Result', 'Status', true);
                            if (/^(Pending|Running)$/i.test(globalStatus)) {
                                message(tr('MTGateCC has not written the final batch result.',
                                    'MTGateCC ещё не записал окончательный результат пакета.'), false);
                                return;
                            }
                            if (!/^(Succeeded|Partial|Failed|Cancelled)$/.test(globalStatus)) throw MTUI.prefix(Error('Unknown batch result: ' +
                                globalStatus), "Unknown batch result: ", "Неизвестный результат пакета: ");
                            external = resultText(p);
                            openProgress(count, MTUI.text('Preparing result processing', 'Подготовка обработки результата'));
                            // Claim before any file or document changes. An early cancellation
                            // still validates the result and writes the final receipt without applying it.
                            if (!cancelRequested) {
                                phaseStarted = perfNow();
                                processingWrite(id, {
                                    Status: 'Running',
                                    Requested: count,
                                    Updated: '0',
                                    LayoutApplied: '0',
                                    Failed: '0',
                                    Message: '',
                                    DetailCount: '0',
                                    CompletedUTC: ''
                                });
                                perfAdd('write_processing_start', phaseStarted);
                            }
                            claimed = true;
                            pending.stage = 'processing';
                            notes = pending.notes.slice(0);
                            var i, r, row, section, status, explanation, output, link, original, folderKey, allocation, dest, data,
                                baseline;
                            var sourceGroups = {}, groupsByRow = [];
                            // Verify the complete response structure before applying any item.
                            phaseStarted = perfNow();
                            for (i = 0; i < count; i++) {
                                stepProgress(i, count, MTUI.text('Checking the MTGate result', 'Проверка результата MTGate'), pending.rows[
                                    i].sourcePath);
                                var countedSource = '$' + FSO.path(new File(pending.rows[i].sourcePath));
                                var group = sourceGroups[countedSource];
                                if (!group) group = sourceGroups[countedSource] = {key: countedSource, remaining: 0};
                                group.remaining++;
                                groupsByRow[i] = group;
                                delete pending.rows[i].payload;
                                section = 'Result' + (i + 1);
                                if (get(p, section, 'RequestId', true) !== id || get(p, section, 'ItemId', true) !== String(i + 1))
                                    throw MTUI.prefix(Error('Result identity mismatch: ' + section), "Result identity mismatch: ", "Идентификатор результата не совпадает: ");
                                status = get(p, section, 'Status', true);
                                if (!/^(Succeeded|Failed|Skipped|Cancelled)$/.test(status)) throw MTUI.prefix(Error('Non-final item result: ' +
                                    section + '/' + status), "Non-final item result: ", "Результат объекта не является окончательным: ");
                                if (status === 'Succeeded') {
                                    exeOK++;
                                    if (FSO.path(new File(get(p, section, 'OutputPath', true))) !== FSO.path(new File(pending.rows[
                                            i].outputPath))) throw MTUI.prefix(Error('OutputPath mismatch: ' + section), "OutputPath mismatch: ", "Путь выходного файла не совпадает: ");
                                }
                            }
                            if ((get(p, 'Result', 'Changed', true) === '1') !== (exeOK > 0)) throw MTUI.prefix(Error(
                                'Result.Changed disagrees with item results'), "Result.Changed disagrees with item results", "Признак изменения результата не соответствует результатам объектов");
                            perfAdd('validate_result_items', phaseStarted);
                            phaseStarted = perfNow();
                            var destinations = {},
                                anchored = [];
                            if (exeOK) stepProgress(0, count,
                                MTUI.text('Reading layout settings', 'Считывание настроек оформления'), pending.documentPath);
                            if (exeOK && !cancelRequested) {
                                doc = pending.document;
                                if (!mtIsCS4) MTJournal.bind(doc);
                                if ((mtIsCS4
                                        ? !cs4DocumentAvailable(doc, pending.documentId)
                                        : !documentAvailable(doc) || String(doc.id) !== pending.documentId) || FSO.path(doc.fullName) !==
                                    FSO.path(new File(mtIsCS4
                                        ? pending.documentPath.replace(/%/g, '%25')
                                        : pending.documentPath))) throw MTUI.prefix(Error(tr(
                                    'Original document closed or saved under another path; converted files retained.',
                                    'Исходная публикация закрыта или сохранена по другому пути; преобразованные файлы сохранены.'
                                    )), 'Original document closed or saved under another path; converted files retained.', 'Исходная публикация закрыта или сохранена по другому пути; преобразованные файлы сохранены.');
                                if (mtIsCS4) MTJournal.bind(doc);
                                settings = loadSettings(doc);
                                ru = settings.myLanguage === 'Russian';
                                hideLinksPanel();
                                remember(app.scriptPreferences, 'enableRedraw', false);
                                // CS4 читает координаты в единицах линеек документа.
                                // Обе линейки ниже переключаются в пункты. restoreAll()
                                // восстанавливает каждую настройку даже при ошибке обработки.
                                if (!mtIsCS4) {
                                    remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
                                }
                                remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
                                remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
                            }
                            perfAdd('prepare_layout', phaseStarted);
                            phaseStarted = perfNow();
                            // With no outputs to install, report the actual worker results even if cancellation was requested.
                            if (!exeOK) disableProgressCancellation();
                            for (i = 0; i < count; i++) {
                                r = pending.rows[i];
                                stepProgress(i, count, MTUI.text('Processing equation', 'Обработка формулы'), r.sourcePath);
                                if (cancelRequested && exeOK) break;
                                var sourceGroup = groupsByRow[i], installed = null;
                                groupsByRow[i] = null;
                                row = {
                                    itemId: i + 1,
                                    frame: r.frame,
                                    graphic: r.graphic,
                                    name: FSO.name(new File(r.sourcePath)),
                                    format: pending.format,
                                    warnings: [],
                                    errors: [],
                                    done: true,
                                    updated: false,
                                    destination: '',
                                    layoutPrepared: false,
                                    layoutApplied: false
                                };
                                results.push(row);
                                
                                try {
                                    section = 'Result' + (i + 1);
                                    status = get(p, section, 'Status', true);
                                    explanation = resultText(p, section);
                                    if (status !== 'Succeeded') throw MTUI.prefix(Error('MTGateCC: ' + status + (explanation ? '\n' +
                                        explanation : '')), 'MTGateCC: ' + status, 'MTGateCC: ' + ({Failed: 'Ошибка', Cancelled: 'Отменено', Skipped: 'Пропущено'})[status]);
                                    audit('BEGIN', 'APPLY_ITEM', r.sourcePath, 'ItemId=' + (i + 1));
                                    output = new File(r.outputPath);
                                    stepProgress(i, count, MTUI.text('Reading converted equation', 'Чтение преобразованной формулы'),
                                        output.fsName);
                                    if (cancelRequested) throw cancelBeforeApply;
                                    operationStarted = perfNow();
                                    data = FSO.binary(output);
                                    perfAdd('read_output_file', operationStarted);
                                    operationStarted = perfNow();
                                    
                                    var outputExtension = /\.(eps|wmf|gif)$/i.exec(FSO.name(output));
                                    if (!data.length) throw MTUI.prefix(Error('Converted file is empty: ' + output.fsName), "Converted file is empty: ", "Преобразованный файл пуст: ");
                                    if (!outputExtension || outputExtension[1].toLowerCase() !== pending.format)
                                        throw MTUI.prefix(Error('Converted format does not match request'), "Converted format does not match request", "Преобразованный формат не соответствует запросу");
                                    checkConvertedData(data, pending.format, output.fsName);
                                    baseline = readConvertedBaseline(data, pending.format, row, 'BASELINE_METADATA_IGNORED');
                                    perfAdd('validate_output_and_baseline', operationStarted);
                                    audit('OK', 'READ_OUTPUT', output.fsName, 'ItemId=' + (i + 1) + '; bytes=' + data.length);
                                    original = new File(r.sourcePath);
                                    installed = sourceGroup.installed;
                                    stepProgress(i, count, MTUI.text('Checking the source link', 'Проверка исходной связи'), r.sourcePath);
                                    if (cancelRequested) throw cancelBeforeApply;
                                    operationStarted = perfNow();
                                    link = validateItemContext(p, r, i + 1, pending, installed);
                                    perfAdd('validate_source_link', operationStarted);
                                    if (r.inputFormat === pending.format) {
                                        dest = original;
                                        row.destination = dest.fsName;
                                        var replaceSource = !installed;
                                        if (replaceSource) {
                                            stepProgress(i, count, MTUI.text('Replacing source file', 'Перезапись исходного файла'), dest.fsName);
                                            if (cancelRequested) throw cancelBeforeApply;
                                            audit('BEGIN', 'OVERWRITE_FILE', dest.fsName, 'ItemId=' + (i + 1));
                                            operationStarted = perfNow();
                                            var backup = FSO.replace(output, dest, data, r.sourceSha256);
                                            // Keep the verified original and recognize our installed bytes
                                            // even when subsequent link updates fail or are cancelled.
                                            installed = {
                                                data: data,
                                                inputFormat: r.inputFormat,
                                                sourceSha256: r.sourceSha256,
                                                original: row.destination,
                                                backup: backup
                                            };
                                            sourceGroup.installed = installed;
                                            overwritten++;
                                            perfAdd('overwrite_source_file', operationStarted);
                                            audit('OK', 'OVERWRITE_FILE', dest.fsName, 'ItemId=' + (i + 1));
                                        } else {
                                            data = installed.data;
                                            operationStarted = perfNow();
                                            try {
                                                baseline = readConvertedBaseline(data, pending.format, row, 'INSTALLED_BASELINE_METADATA_IGNORED');
                                            } finally {
                                                perfAdd('baseline_reused_source', operationStarted);
                                            }
                                        }
                                        stepProgress(i, count, MTUI.text('Updating link', 'Обновление связи'), dest.fsName);
                                        // Finish a row that has already replaced its source.
                                        if (!replaceSource && cancelRequested) throw cancelBeforeApply;
                                        audit('BEGIN', 'UPDATE_LINK', dest.fsName, 'ItemId=' + (i + 1));
                                        operationStarted = perfNow();
                                        row.graphic = updateConverted(r.frame, dest, row);
                                        perfAdd('update_link', operationStarted);
                                    } else {
                                        folderKey = '$' + FSO.path(original.parent);
                                        allocation = destinations[folderKey];
                                        if (!allocation) {
                                            operationStarted = perfNow();
                                            allocation = {
                                                folder: original.parent,
                                                width: r.width,
                                                max: FSO.scan(original.parent).max
                                            };
                                            destinations[folderKey] = allocation;
                                            perfAdd('scan_destination_folder', operationStarted);
                                        }
                                        dest = FSO.allocate(allocation, pending.format);
                                        row.destination = dest.fsName;
                                        stepProgress(i, count, MTUI.text('Copying converted equation',
                                            'Копирование преобразованной формулы'), dest.fsName);
                                        if (cancelRequested) throw cancelBeforeApply;
                                        audit('BEGIN', 'COPY_OUTPUT', dest.fsName, 'ItemId=' + (i + 1));
                                        operationStarted = perfNow();
                                        FSO.copy(output, dest);
                                        // Detect a concurrently changed output after validation, before relinking.
                                        if (FSO.binary(dest) !== data) throw MTUI.prefix(Error(
                                            'Converted output changed during copying; copy retained: ' + dest.fsName), "Converted output changed during copying; copy retained: ", "Преобразованный файл изменился при копировании; копия сохранена: ");
                                        perfAdd('copy_output_and_verify', operationStarted);
                                        audit('OK', 'COPY_OUTPUT', dest.fsName, 'ItemId=' + (i + 1));
                                        stepProgress(i, count, MTUI.text('Relinking equation', 'Переключение связи'), dest.fsName);
                                        audit('BEGIN', 'UPDATE_LINK', dest.fsName, 'ItemId=' + (i + 1));
                                        operationStarted = perfNow();
                                        row.graphic = relinkConverted(r.frame, dest, original, row);
                                        perfAdd('relink_and_update', operationStarted);
                                        if (FSO.eq(dest)[1].length > allocation.width) warn(row, tr(
                                            'Equation number width was expanded.', 'Ширина номера формулы увеличена.'));
                                    }
                                    row.updated = true;
                                    updated++;
                                    row.name = FSO.name(dest);
                                    row.source = dest.fsName;
                                    audit('OK', 'UPDATE_LINK', dest.fsName, 'ItemId=' + (i + 1));
                                    stepProgress(i, count, MTUI.text('Applying equation layout', 'Оформление формулы'), dest.fsName);
                                    audit('BEGIN', 'LAYOUT', dest.fsName, 'ItemId=' + (i + 1));
                                    
                                    operationStarted = perfNow();
                                    if (layoutConverted(row, baseline)) anchored.push(row);
                                    perfAdd('apply_item_layout', operationStarted);
                                    audit('OK', 'LAYOUT', dest.fsName, 'ItemId=' + (i + 1) + '; ' + (row.information || '') + '; ' +
                                        row.warnings.join(' | '));
                                } catch (itemError) {
                                    if (itemError === cancelBeforeApply) {
                                        results.pop();
                                        break;
                                    }
                                    MTJournal.error(row.stage || 'APPLY_ITEM', itemError);
                                    row.errors.push(errorText(itemError));
                                    if (log) {
                                        var le = log.attempt('ERROR', 'ITEM', r.sourcePath, 'RequestId=' + id + '; ItemId=' + (i +
                                            1) + '; ' + errorText(itemError));
                                        if (le) throw Error(le);
                                    }
                                } finally {
                                    if (!row.updated || !row.linkConfirmed || row.errors.length) sourceGroup.incomplete = true;
                                    if (--sourceGroup.remaining === 0) {
                                        finishSourceGroup(sourceGroup, details);
                                        delete sourceGroups[sourceGroup.key];
                                    }
                                    data = null;
                                    installed = null;
                                    if (results.length > i) {
                                        if (i + 1 === count) disableProgressCancellation();
                                        stepProgress(i + 1, count, MTUI.text('Item processing complete', 'Обработка элемента завершена'), r.sourcePath);
                                    }
                                }
                            }
                            disableProgressCancellation();
                            perfAdd('apply_items', phaseStarted);
                            phaseStarted = perfNow();
                            stepProgress(results.length, count,
                                MTUI.text('Final layout and recomposition', 'Итоговое оформление и перекомпоновка'), '', true);
                            if (anchored.length) audit('BEGIN', 'FINISH_SPACING', doc.fullName.fsName, 'items=' + anchored.length);
                            finishSpacing(anchored);
                            if (anchored.length) {
                                for (i = 0; i < anchored.length; i++)
                                    if (!anchored[i].layoutApplied) break;
                                if (i === anchored.length) audit('OK', 'FINISH_SPACING', doc.fullName.fsName, 'items=' + anchored.length);
                            }
                            if (!anchored.length && updated) try {
                                audit('BEGIN', 'RECOMPOSE', doc.fullName.fsName, '');
                                perfRecompose(doc);
                                audit('OK', 'RECOMPOSE', doc.fullName.fsName, '');
                            } catch (composeError) {
                                MTJournal.error('RECOMPOSE', composeError);
                                for (i = 0; i < results.length; i++)
                                    if (results[i].updated) results[i].errors.push(errorText(composeError));
                            }
                            perfAdd('finish_layout', phaseStarted);
                            stepProgress(results.length, count, results.length === count ?
                                MTUI.text('Processing complete', 'Обработка завершена') :
                                MTUI.text('Processing stopped', 'Обработка остановлена'), '', true);
                        } catch (e) {
                            MTJournal.error('CONVERT_PROCESS', e);
                            fatal = (redelivering ? tr('Retry final status delivery: ', 'Повторите запись итогового статуса: ') :
                                '') + errorText(e);
                        } finally {
                            phaseStarted = perfNow();
                            restoreAll();
                            perfAdd('restore_indesign_state', phaseStarted);
                        }
                        p = null;
                        groupsByRow = null;
                        if (sourceGroups) {
                            for (var sourceKey in sourceGroups)
                                if (sourceGroups.hasOwnProperty(sourceKey))
                                    finishSourceGroup(sourceGroups[sourceKey], details);
                            sourceGroups = null;
                        }
                        destinations = null;
                        anchored = null;
                        if (claimed) {
                            phaseStarted = perfNow();
                            cancelled = cancelRequested && !fatal ? count - results.length : 0;
                            failed = cancelled;
                            if (!cancelled) {
                                for (var j = results.length; j < count; j++) results.push({
                                    name: '',
                                    errors: [fatal || tr('Processing stopped.', 'Обработка остановлена.')],
                                    warnings: [],
                                    updated: false,
                                    layoutApplied: false,
                                    destination: ''
                                });
                            }
                            var unembed = pending.unembedSummary;
                            var warning = details.length > 0 || notes.length > 0 || pending.skipped > 0 ||
                                !!(unembed && ((unembed.errors && unembed.errors.length) || (unembed.notes && unembed.notes.length)));
                            for (var k = 0; k < results.length; k++) {
                                var item = results[k];
                                if (item.layoutPrepared && !item.layoutApplied && !item.errors.length)
                                    item.errors.push(tr('Final spacing was not completed; the updated link was retained.',
                                        'Итоговый интервал не применён полностью; обновлённая связь сохранена.'));
                                if (item.updated && item.layoutApplied && !item.errors.length) formatted++;
                                else failed++;
                                var label = '[ItemId=' + (k + 1) + '] ' + pending.rows[k].sourcePath + (item.destination ? ' -> ' +
                                    item.destination : '');
                                if (item.errors.length) details.push(label + '\n' + item.errors.join('\n'));
                                if (item.warnings.length) {
                                    warning = true;
                                    details.push(label + '\n' + item.warnings.join('\n'));
                                }
                                if (item.information) details.push(label + '\n' + item.information);
                            }
                            report = tr('Submitted: ', 'Отправлено: ') + count + '\n' + tr('Converted by MathType: ',
                                    'Преобразовано MathType: ') + exeOK + '\n' +
                                tr('Files overwritten: ', 'Перезаписано файлов: ') + overwritten + '\n' + tr('Links updated: ',
                                    'Обновлено связей: ') + updated + '\n' + tr('Formatted: ', 'Оформлено: ') + formatted + '\n' +
                                tr('Not fully processed: ', 'Не обработано полностью: ') + failed + '\n' +
                                tr('Skipped during preparation: ', 'Пропущено при подготовке: ') + pending.skipped;
                            MTUI.record(report,
                                'Submitted: ' + count + '\nConverted by MathType: ' + exeOK + '\nFiles overwritten: ' + overwritten + '\nLinks updated: ' + updated + '\nFormatted: ' + formatted + '\nNot fully processed: ' + failed + '\nSkipped during preparation: ' + pending.skipped,
                                'Отправлено: ' + count + '\nПреобразовано MathType: ' + exeOK + '\nПерезаписано файлов: ' + overwritten + '\nОбновлено связей: ' + updated + '\nОформлено: ' + formatted + '\nНе обработано полностью: ' + failed + '\nПропущено при подготовке: ' + pending.skipped);
                            if (cancelled) report += '\n' + tr('Skipped after cancellation: ', 'Пропущено из-за отмены: ') +
                                cancelled + '\n' + tr('Application in InDesign cancelled. Links already updated were retained.',
                                    'Обработка в InDesign отменена. Уже обновлённые связи сохранены.');
                            if (unembed) {
                                report = tr('Equation extraction: ', 'Извлечение формул: ') + '\n' + tr('Candidates: ',
                                        'Кандидатов: ') + unembed.total + '\n' +
                                    tr('Extracted: ', 'Извлечено: ') + unembed.done + '\n' + tr('Skipped: ', 'Пропущено: ') +
                                    unembed.skipped + '\n' +
                                    tr('Errors: ', 'Ошибок: ') + (unembed.errors ? unembed.errors.length : 0) + '\n\n' + tr(
                                        'Conversion: ', 'Преобразование: ') + '\n' + report;
                                if (unembed.errors)
                                    for (var u = 0; u < unembed.errors.length; u++) details.push('Unembed: ' + unembed.errors[u]);
                                if (unembed.notes)
                                    for (u = 0; u < unembed.notes.length; u++) details.push('Unembed: ' + unembed.notes[u]);
                            }
                            if (fatal) details.unshift(fatal);
                            if (external) details.unshift('MTGateCC: ' + external);
                            for (var z = 0; z < notes.length; z++) details.push(notes[z]);
                            details.push(tr('Operation files retained: ', 'Файлы операции сохранены: ') + pending.workFolder);
                            finalStatus = cancelled && globalStatus !== 'Failed' ? 'Cancelled' :
                                failed ? (updated ? 'Warning' : globalStatus === 'Cancelled' && !fatal ? 'Cancelled' :
                                    'Failed') :
                                (globalStatus === 'Succeeded' && !warning ? 'Succeeded' : 'Warning');
                            var full = report + '\n\n' + details.join('\n\n');
                            var record = {
                                Status: finalStatus,
                                Requested: count,
                                Converted: exeOK,
                                Updated: updated,
                                LayoutApplied: formatted,
                                Failed: failed,
                                Message: oneLine(report),
                                DetailCount: 0,
                                CompletedUTC: utcNow()
                            };
                            if (cancelled) record.Cancelled = cancelled;
                            // Keep the complete report in the receipt and log.
                            // Limit the report text added to the conversion INI.
                            var detailBudget = 60000,
                                entry, shortened, detailsTruncated = false;
                            for (z = 0; z < details.length; z++) {
                                entry = oneLine(details[z]);
                                shortened = entry.substr(0, Math.min(1500, detailBudget));
                                if (shortened.length < entry.length) detailsTruncated = true;
                                if (!shortened) break;
                                record['Detail' + (++record.DetailCount)] = shortened;
                                detailBudget -= shortened.length;
                            }
                            record.DetailsTruncated = detailsTruncated || z < details.length ? '1' : '0';
                            var receipt = {
                                report: full,
                                iniPath: iniFile.fsName,
                                values: record
                            };
                            // Этот манифест существует только в памяти у новых запросов.
                            // При частичном результате, отмене или ошибке сохраняем все файлы.
                            if (pending.stageInputs && finalStatus === 'Succeeded' && !fatal &&
                                    !cancelRequested && count > 0 && exeOK === count &&
                                    updated === count && formatted === count) {
                                receipt.stageInputs = pending.stageInputs;
                            }
                            rememberCompleted(state, id, receipt);
                            perfAdd('build_final_report', phaseStarted);
                            phaseStarted = perfNow();
                            try {
                                processingWrite(id, receipt.values);
                                if (receipt.stageInputs && receipt.stageInputs.finish(id, false)) delete receipt.stageInputs;
                            } catch (writeError) {
                                MTJournal.error('WRITE_PROCESSING', writeError);
                                full += '\n' + tr(
                                        'Resolve the INI write error and retry this handler; no links will be changed again.\n',
                                        'Устраните ошибку записи INI и повторите обработчик; связи повторно меняться не будут.\n') +
                                    errorText(writeError);
                                finalStatus = 'Failed';
                            } finally {
                                perfAdd('write_processing_final', phaseStarted);
                            }
                            report = full;
                        } else report = tr('Batch result not applied.\n', 'Результат пакета не применён.\n') + (fatal ||
                            MTUI.record('No final result', 'No final result', 'Нет окончательного результата'));
                        if (log) {
                            var endError = log.attempt(finalStatus === 'Failed' ? 'ERROR' : 'END', 'PROCESSING', iniFile.fsName,
                                'RequestId=' + id + '; Status=' + finalStatus + '; Updated=' + updated +
                                    '; LayoutApplied=' + formatted + '; Failed=' + failed + '; Cancelled=' + cancelled);
                            if (endError) {
                                report += '\n' + endError;
                                finalStatus = 'Failed';
                            }
                        }
                        message(report, finalStatus === 'Failed', MTUI.notificationType(finalStatus), {
                            status: finalStatus, requested: count, converted: exeOK,
                            updated: updated, formatted: formatted, overwritten: overwritten,
                            failed: failed, cancelled: cancelled, format: pending ? pending.format : ''
                        });
                    }

                    main();
                })(typeof arguments !== "undefined" ? arguments : []);
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTJournal.finish();
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

