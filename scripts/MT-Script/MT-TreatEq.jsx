/*
Единая модель INI, 3 октября 2026. Глобальный файл сохраняет только MT-Dialog.
MT-TreatEq.jsx — восстановлена исходная обработка без обхода блокировок; 2 октября 2026, редакция 4; проверка MathType и журнал.
Актуальная автономная версия комплекта на основе 111.zip. Комментарии описывают входные данные,
результат, изменения состояния и обработку ошибок каждой функции. Исполняемые функции из MT-Common
не загружаются.
*/
#target "InDesign"
#include "MT-PublicationLog.jsxinc"

/* MT-TreatEq.jsx — standalone ExtendScript (ES3).
   Source baseline: 111.zip; settings contract: the updated MT-Dialog.
   Usage: open a saved document, then select text, text frames or cells; the log is stored beside it.
   A cursor alone never expands the scope. Nested tables and selected anchors are included.
   Reads global and local mtscript.ini settings in the current or legacy format.
   MT.TreatEq.BatchRanges/1 accepts explicit updated text ranges from LaTeX conversion.
   Text/table/anchor ranges are collected before any document mutation.
   MTEF validation revised 2026-10-04: container, native header, EPS checksum; DOS EPS requires %!PS.
   Baseline readers revised 2026-10-03: EPS header, WMF type=0, GIF 16-bit pixels.
   GIF pixels are converted to points using actual vertical PPI before scaling.
   Baseline and leading are applied only to INLINE_POSITION; other anchor modes are preserved.
   Missing baseline metadata preserves the current anchor offset and adds a report note.
   Multi-graphic groups are reported if individual baseline alignment is ambiguous.
   Standalone document changes form one Undo step. Batch mode runs in the caller context.
   DOM references: https://developer.adobe.com/indesign/dom/api/t/Text/
                   https://developer.adobe.com/indesign/dom/api/a/AnchoredObjectSetting/
*/
(
    
    function(arguments) {
        // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
        var mtHostVersion = parseFloat(app.version);
        var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;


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
    // В CS4 назначаем публикацию для уведомлений после проверки контекста.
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

var MTUI = MTCreateUI((function() { try { return new File($.fileName).parent; } catch (ignoredScriptFolder) { return null; } })());
function MTAnnotateUIError(error) {
    var choices = [
        ["MTFileTools [FILE_LIMIT]: Equation snapshot exceeds 16 MiB: ", "MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: "],
        ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
        ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
        ["File was not read completely: ", "Неполное чтение файла: "],
        ["Link is unavailable: status=", "Связь недоступна: status="],
        ["Cannot close: ", "Не удалось закрыть файл: "]
    ], original = '';
    try { original = String(error.message); } catch (ignoredMessage) { return error; }
    for (var i = 0; i < choices.length; i++)
        if (original.indexOf(choices[i][0]) === 0 || original.indexOf(choices[i][1]) === 0)
            return MTUI.prefix(error, choices[i][0], choices[i][1]);
    return error;
}
function MTRememberUIError(error) {
    try { if (error && error.mtUiMessage) MTUI.record(error.message, error.mtUiMessage, error.mtUiMessage); } catch (ignoredUIMessage) {}
}
function MTRecordUIString(original, en, russian, enTail, russianTail) {
    var value = String(original), tail;
    if (value.indexOf(en) === 0) tail = value.substring(en.length);
    else if (value.indexOf(russian) === 0) tail = value.substring(russian.length);
    else return original;
    if (russianTail !== undefined && tail === russianTail) tail = MTUI.text(enTail, russianTail);
    if (en === '\nRECOVERY ERROR: ') {
        var marker = '\nПапка для восстановления: ', position = tail.lastIndexOf(marker), folder;
        if (position >= 0) {
            folder = tail.substring(position + marker.length);
            var details = MTUI.display(tail.substring(0, position));
            MTUI.record(value, en + details + '\nRecovery folder: ' + (folder === 'не создана' ? 'not created' : folder),
                russian + details + marker + folder);
            return original;
        }
    }
    tail = MTUI.display(tail);
    MTUI.record(value, en + tail, russian + tail);
    return original;
}

        var MTJournal = (function() {
            var scriptName = 'MT-TreatEq.jsx';
            var logAllows = MTCreatePublicationLogFilter(String($.fileName));
            var scope = 'entry';
            var documentFolder = '';
            var commonLog = '';
            var runId = 'startup';
            var sequence = 0;
            var writingLog = false;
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
                finish: protect(finish)
            };
            try {
                runId = string(new Date().getTime()) + '-' + string(Math.floor(Math.random() * 2147483647));
            } catch (ignoredRunId) {}
            // В CS4 привязываем журнал после проверки выбранной публикации.
            if (!mtIsCS4) {
                try {
                    api.bind((function() { var doc = null; try { if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
                } catch (ignoredInitialDocument) {}
            }
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope);
            return api;
        })();
        try {
            (
                
                function() {

                    function run(executingPath, startupError, batchRanges) {
                        // doScript может создавать новый контекст выполнения. Версию и путь
                        // определяем внутри транзакции, не обращаясь к внешнему замыканию.
                        var runHostVersion = parseFloat(app.version);
                        var mtIsCS4 = runHostVersion >= 6 && runHostVersion < 7;

                        if (!batchRanges && runHostVersion >= 6 && runHostVersion < 9 && !executingPath && !startupError) {
                            executingPath = app.scriptArgs.getValue('MT.Legacy.TreatEq.ScriptPath');
                            if (!executingPath) {
                                throw Error('MT-TreatEq.jsx: missing script path / не указан путь скрипта.');
                            }

                            // Ниже исходный код вызывает рабочую функцию через apply(this, arguments).
                            // doScript не передавал позиционных параметров: формируем первый явно.
                            arguments[0] = executingPath;
                            arguments.length = 1;
                        }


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
    // В CS4 назначаем публикацию для уведомлений после проверки контекста.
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

var MTUI = MTCreateUI((function() { try { return new File(executingPath).parent; } catch (ignoredScriptFolder) { return null; } })());
function MTAnnotateUIError(error) {
    var choices = [
        ["MTFileTools [FILE_LIMIT]: Equation snapshot exceeds 16 MiB: ", "MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: "],
        ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
        ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
        ["File was not read completely: ", "Неполное чтение файла: "],
        ["Link is unavailable: status=", "Связь недоступна: status="],
        ["Cannot close: ", "Не удалось закрыть файл: "]
    ], original = '';
    try { original = String(error.message); } catch (ignoredMessage) { return error; }
    for (var i = 0; i < choices.length; i++)
        if (original.indexOf(choices[i][0]) === 0 || original.indexOf(choices[i][1]) === 0)
            return MTUI.prefix(error, choices[i][0], choices[i][1]);
    return error;
}
function MTRememberUIError(error) {
    try { if (error && error.mtUiMessage) MTUI.record(error.message, error.mtUiMessage, error.mtUiMessage); } catch (ignoredUIMessage) {}
}
function MTRecordUIString(original, en, russian, enTail, russianTail) {
    var value = String(original), tail;
    if (value.indexOf(en) === 0) tail = value.substring(en.length);
    else if (value.indexOf(russian) === 0) tail = value.substring(russian.length);
    else return original;
    if (russianTail !== undefined && tail === russianTail) tail = MTUI.text(enTail, russianTail);
    if (en === '\nRECOVERY ERROR: ') {
        var marker = '\nПапка для восстановления: ', position = tail.lastIndexOf(marker), folder;
        if (position >= 0) {
            folder = tail.substring(position + marker.length);
            var details = MTUI.display(tail.substring(0, position));
            MTUI.record(value, en + details + '\nRecovery folder: ' + (folder === 'не создана' ? 'not created' : folder),
                russian + details + marker + folder);
            return original;
        }
    }
    tail = MTUI.display(tail);
    MTUI.record(value, en + tail, russian + tail);
    return original;
}

                        var MTJournal = (function() {
                            var scriptName = 'MT-TreatEq.jsx';
                            var policyFile = new File(new File(executingPath).parent.fullName +
                                '/MT-PublicationLog.jsxinc');
                            var logAllows = $.evalFile(policyFile)(executingPath);
                            var scope = 'operation';
                            var documentFolder = '';
                            var commonLog = '';
                            var runId = 'startup';
                            var sequence = 0;
                            var writingLog = false;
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
                                finish: protect(finish)
                            };
                            try {
                                runId = string(new Date().getTime()) + '-' + string(Math.floor(Math.random() * 2147483647));
                            } catch (ignoredRunId) {}
                            // В CS4 привязываем журнал после проверки выбранной публикации.
                            if (!mtIsCS4) {
                                try {
                                    api.bind((function() { var doc = null; try { if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
                                } catch (ignoredInitialDocument) {}
                            }
                            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope);
                            return api;
                        })();
                        try {
                            return (
                                /** Выполняет исходную операцию с прежними параметрами, this и arguments. */
                                function(executingPath, startupError, batchRanges) {
                                    var BUILD = '2026-10-03-baseline';
                                    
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
                                    /* End MTLog. */

                                    /* Проверка MathType и извлечение MTEF делегированы постоянному MTFileTools.
                                       Путь JSX сохраняется до evalFile, в том числе при запуске через doScript/COM. */
                                    var mtNativeAdapter = null,
                                        mtNativeScriptFile = executingPath;

                                    /** Загружает общий клиент один раз для этого запуска; MathType разбирается в MTFileTools. */
                                    function mtFileTools() {
                                        if (!mtNativeAdapter) {
                                            var helper = new File(new File(mtNativeScriptFile).parent.fullName + '/MT-FileTools.jsxinc');
                                            if (!helper.exists) throw MTAnnotateUIError(Error('MTFileTools client not found: ' + helper.fsName));
                                            var factory = $.evalFile(helper);
                                            if (!factory || typeof factory.createAdapter !== 'function') throw MTAnnotateUIError(Error('Invalid MTFileTools client: ' + helper.fsName));
                                            mtNativeAdapter = factory.createAdapter(mtNativeScriptFile);
                                        }
                                        return mtNativeAdapter;
                                    }

                                    var MTSettings = (
                                        /**
                                         * Создаёт автономный MTSettings с OWNER=TreatEq и общей схемой параметров. Загружает контекст документа и
                                         * предоставляет методы работы с INI; общие параметры этой операцией не сохраняются.
                                         */
                                        function() {
                                            var OWNER = "TreatEq";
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
                                             * Выбирает английский или русский текст по текущей локали ExtendScript. Используется в сообщениях встроенного
                                             * модуля настроек.
                                             */
                                            function text(en, ru) {
                                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                                            }

                                            /**
                                             * Приводит значение к строке и удаляет пробельные символы с обоих краёв. Внутренние пробелы сохраняет.
                                             */
                                            function trim(value) {
                                                return String(value).replace(/^\s+|\s+$/g, "");
                                            }

                                            /**
                                             * Выбрасывает локализованную ошибку модуля настроек с необязательными подробностями. Прерывает текущую
                                             * проверку или файловую операцию.
                                             */
                                            function fail(en, ru, detail) {
                                                throw MTUI.prefix(new Error(text(en, ru) + (detail ? "\n" + detail : "")), en, ru);
                                            }

                                            /**
                                             * Создаёт новый объект значений по schema и уточняет платформу и язык по File.fs и $.locale. Не читает INI и
                                             * не меняет сохранённые настройки.
                                             */
                                            function defaults() {
                                                var result = {},
                                                    i;
                                                for (i = 0; i < schema.length; i++) result[schema[i][2]] = schema[i][4];
                                                result.myCompType = File.fs === "Macintosh" ? "Mac" : "PC";
                                                result.myLanguage = String($.locale).toLowerCase().indexOf("ru") === 0 ? "Russian" :
                                                    "English";
                                                return result;
                                            }

                                            /**
                                             * Разбирает конечное число из строки, разрешая десятичную запятую и экспоненциальную запись. Для неподходящего
                                             * текста или бесконечного результата возвращает null.
                                             */
                                            function number(value) {
                                                var s = trim(value).replace(",", ".");
                                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                                var n = Number(s);
                                                return isFinite(n) ? n : null;
                                            }

                                            /**
                                             * Проверяет и приводит значение настройки к типу из schema: число, положительный масштаб, boolean, платформа,
                                             * язык, формат или строка. Недопустимое значение вызывает локализованную ошибку с секцией, ключом и исходным
                                             * значением.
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
                                                fail("Invalid setting", "Некорректное значение настройки", entry[0] + "/" + entry[1] +
                                                    " = " + value);
                                            }

                                            /**
                                             * Читает файл настроек целиком в режиме BINARY с возвратом к началу после открытия. Проверяет ошибку чтения и
                                             * совпадение количества байтов с длиной файла, затем закрывает дескриптор.
                                             */
                                            function readBytes(file) {

                                                var f = new File(file.fullName),
                                                    result, error;
                                                f.encoding = "BINARY";
                                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" +
                                                    f.error);
                                                try {
                                                    f.encoding = "BINARY";
                                                    if (!f.seek(0, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName +
                                                        "\n" + f.error);
                                                    result = f.read();
                                                    error = f.error;
                                                    if (error || typeof result !== "string" || result.length !== f.length)
                                                        fail("Unable to read the complete file", "Не удалось прочитать файл полностью", f.fsName + (error ? "\n" + error : ""));
                                                } catch (LogReadFailure) {
                                                    // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                                    try {
                                                        MTJournal.error('SETTINGS_READ_BYTES', LogReadFailure);
                                                    } catch (ignoredLogFailure) {}
                                                    throw LogReadFailure;
                                                } finally {
                                                    f.close();
                                                }
                                                return result;
                                            }

                                            /**
                                             * Кодирует текст в двоичную строку UTF-16LE с BOM FF FE. Полученная строка используется для записи INI через
                                             * режим BINARY.
                                             */
                                            function utf16LEBytes(source) {
                                                var blocks = ["\xFF\xFE"], bytes = [],
                                                    i, code;
                                                source = String(source);
                                                for (i = 0; i < source.length; i++) {
                                                    code = source.charCodeAt(i);
                                                    bytes.push(String.fromCharCode(code & 255, code >>> 8));
                                                    if (bytes.length === 4096) {
                                                        blocks.push(bytes.join(""));
                                                        bytes = [];
                                                    }
                                                }
                                                if (bytes.length) blocks.push(bytes.join(""));
                                                bytes = null;
                                                return blocks.join("");
                                            }

                                            /**
                                             * Определяет UTF-16LE, UTF-16BE или UTF-8 по BOM либо нулевым первым байтам; без этих признаков использует
                                             * CP1251. Декодирует текст, проверяет целостность UTF-16 и убирает начальный BOM.
                                             */
                                            function readText(file) {
                                                var raw = readBytes(file),
                                                    f, result, encoding = "CP1251",
                                                    skip = 0,
                                                    error, chars, blocks, i, little;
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
                                                    chars = [];
                                                    blocks = [];
                                                    for (i = skip; i < raw.length; i += 2) {
                                                        chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i +
                                                                1) << 8) :
                                                            (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
                                                        if (chars.length === 4096) {
                                                            blocks.push(chars.join(""));
                                                            chars = [];
                                                        }
                                                    }
                                                    if (chars.length) blocks.push(chars.join(""));
                                                    chars = null;
                                                    raw = null;
                                                    return blocks.join("").replace(/^\uFEFF/, "");
                                                }
                                                raw = null;
                                                if (!File.isEncodingAvailable(encoding)) fail("Unsupported text encoding",
                                                    "Не поддерживается кодировка", encoding);
                                                f = new File(file.fullName);
                                                f.encoding = encoding;
                                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" +
                                                    f.error);
                                                try {
                                                    f.encoding = encoding;
                                                    if (!f.seek(skip, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName);
                                                    result = f.read();
                                                    error = f.error;
                                                    if (error || typeof result !== "string") fail("Unable to read file",
                                                        "Не удалось прочитать файл", f.fsName + (error ? "\n" + error : ""));
                                                } catch (LogReadFailure) {
                                                    // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                                    try {
                                                        MTJournal.error('SETTINGS_READ_TEXT', LogReadFailure);
                                                    } catch (ignoredLogFailure) {}
                                                    throw LogReadFailure;
                                                } finally {
                                                    f.close();
                                                }
                                                return result.replace(/^\uFEFF/, "");
                                            }

                                            /**
                                             * Разбирает текст INI в {lines, values, isIni}, сохраняя исходные строки для последующей записи. Секции и
                                             * ключи приводит к нижнему регистру, пропускает комментарии и снимает парные кавычки со значений.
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

                                            /**
                                             * Возвращает значение разобранного INI по секции и ключу без учёта регистра. Отсутствующий ключ даёт
                                             * undefined.
                                             */
                                            function get(doc, section, key) {
                                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                                            }

                                            /**
                                             * Если переданный File существует, читает и разбирает его как файл настроек. Для отсутствующего файла
                                             * возвращает null.
                                             */
                                            function read(file) {
                                                return file && file.exists ? parse(readText(file)) : null;
                                            }

                                            /**
                                             * Накладывает значения разобранного файла на объект настроек, проверяя каждое известное значение по schema.
                                             * Поддерживает секционный INI и прежний построчный формат; ошибку дополняет путём исходного файла.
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
                                             * Изменяет массив строк INI: заменяет первый указанный ключ, удаляет повторения этого ключа и при
                                             * необходимости добавляет секцию. Остальные строки и неизвестные настройки сохраняет.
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
                                             * Удаляет пустые строки в конце массива и соединяет оставшиеся строки разделителями CRLF с одним завершающим
                                             * CRLF. Возвращает подготовленный текст INI.
                                             */
                                            function finish(lines) {
                                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                                return lines.join("\r\n") + "\r\n";
                                            }

                                            /**
                                             * Сериализует известные настройки из schema, сохраняя остальные строки предыдущего секционного INI.
                                             * Нормализует boolean в 0/1, проверяет значения и запрещает переводы строк или NUL внутри них.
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
                                             * Сравнивает fullName двух файлов с игнорированием регистра в Windows. Используется для проверки адресов
                                             * сохранения и исключения повторной записи в один путь.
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

                                            function writeBatch(items) {
                                                
                                                var staged = [],
                                                    stamp = String(new Date().getTime()) + "-" + (++serial),
                                                    i, j, item, f, temp, state, err, bytes;
                                                try {
                                                    for (i = 0; i < items.length; i++) {
                                                        item = items[i];
                                                        f = new File(item.file.fullName);
                                                        for (j = 0; j < staged.length; j++)
                                                            if (sameFile(staged[j].file, f)) fail("Duplicate save target",
                                                                "Повторная запись в один файл", f.fsName);
                                                        if (!f.parent.exists) fail("Settings folder does not exist",
                                                            "Папка настроек не существует", f.parent.fsName);
                                                        temp = new File(f.fullName + ".mt-tmp-" + stamp);
                                                        state = {
                                                            file: f,
                                                            temp: temp,
                                                            rollback: new File(f.fullName + ".mt-rollback-" + stamp),
                                                            existed: f.exists,
                                                            moved: false,
                                                            installed: false
                                                        };
                                                        if (temp.exists || state.rollback.exists) fail("Temporary file already exists",
                                                            "Временный файл уже существует", temp.fsName);
                                                        staged.push(state);
                                                        bytes = utf16LEBytes(item.text);
                                                        
                                                        temp.encoding = "BINARY";
                                                        if (!temp.open("w")) fail("Unable to create temporary file",
                                                            "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                                                        try {
                                                            temp.encoding = "BINARY";
                                                            if (!temp.write(bytes) || temp.error) fail("Unable to write settings",
                                                                "Не удалось записать настройки", temp.fsName + "\n" + temp.error);
                                                        } catch (LogWriteError) {
                                                            
                                                            try {
                                                                MTJournal.error('SETTINGS_WRITE_BYTES', LogWriteError);
                                                            } catch (ignoredLogError) {}
                                                            throw LogWriteError;
                                                        } finally {
                                                            if (!temp.close()) fail("Unable to close settings file",
                                                                "Не удалось закрыть файл настроек", temp.fsName);
                                                        }
                                                        if (readBytes(temp) !== bytes) fail("Settings verification failed",
                                                            "Не прошла проверка записанных настроек", temp.fsName);
                                                        bytes = null;
                                                        if (state.existed && !f.copy(f.fullName + ".bak")) fail("Unable to create backup",
                                                            "Не удалось создать резервную копию", f.fsName + ".bak");
                                                    }
                                                    for (i = 0; i < staged.length; i++) {
                                                        state = staged[i];
                                                        // Use fresh objects: File.rename() changes the path of the File object itself.
                                                        if (state.existed) {
                                                            f = new File(state.file.fullName);
                                                            if (!f.rename(state.rollback.name)) fail("Unable to replace settings file",
                                                                "Не удалось заменить файл настроек", state.file.fsName + "\n" + f.error);
                                                            state.moved = true;
                                                        }
                                                        temp = new File(state.temp.fullName);
                                                        if (!temp.rename(state.file.name)) fail("Unable to install settings file",
                                                            "Не удалось установить файл настроек", state.file.fsName + "\n" + temp.error
                                                            );
                                                        state.installed = true;
                                                    }
                                                } catch (error) {
                                                    
                                                    try {
                                                        MTJournal.error('SETTINGS_WRITE', error);
                                                    } catch (ignoredLogError) {}
                                                    err = error && error.message ? error.message : String(error);
                                                    for (i = staged.length - 1; i >= 0; i--) {
                                                        state = staged[i];
                                                        if (state.installed && !new File(state.file.fullName).remove()) err += "\n" + text(
                                                            "Unable to roll back: ", "Не удалось откатить: ") + state.file.fsName;
                                                        if (state.moved && !new File(state.rollback.fullName).rename(state.file.name))
                                                            err += "\n" + text("Restore from backup: ",
                                                            "Восстановите из резервной копии: ") + state.file.fsName + ".bak";
                                                        if (state.temp.exists) state.temp.remove();
                                                    }
                                                    throw new Error(err);
                                                }
                                                for (i = 0; i < staged.length; i++)
                                                    if (staged[i].moved) new File(staged[i].rollback.fullName).remove();
                                            }
                                            /* Общая модель: глобальный INI обязателен; локальный создаётся один раз.
                                               Только Dialog меняет общие настройки. Операции сохраняют свои локальные ключи. */

                                            /**
                                             * Требует действующий и ранее сохранённый документ и возвращает его существующую папку на диске. Не подменяет
                                             * её папкой скрипта.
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
                                                if (!folder.exists) fail('Document folder is unavailable', 'Папка публикации недоступна',
                                                    folder.fsName);
                                                return folder;
                                            }

                                            /**
                                             * Записывает действие с локальными настройками в доступный журнал log или operationLog. Если подходящего
                                             * журнала нет, ничего не делает.
                                             */
                                            function localNotice(level, action, file) {
                                                // Используем уже открытый журнал операции, если он предусмотрен скриптом.
                                                if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName,
                                                    'mtscript.ini');
                                                else if (typeof operationLog !== 'undefined' && operationLog && operationLog.write)
                                                    operationLog.write(level, action, file.fsName);
                                            }

                                            /**
                                             * Загружает обязательный глобальный INI и переопределения сохранённого документа. При необходимости создаёт
                                             * локальный INI или переводит прежний построчный формат в секционный. Возвращает context с файлами,
                                             * документом и проверенными значениями.
                                             */
                                            function load(folder, target) {
                                                folder = new Folder(folder);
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
                                                    values = defaults(),
                                                    lines;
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
                                                if (!localDoc || !localDoc.isIni) lines = localDoc ? parse(format(values, localDoc)).lines :
                                                    parse(format(values, globalDoc)).lines;
                                                // Сохраняем повторную проверку документа перед возможной записью локального INI.
                                                documentFolder(target);
                                                if (globalFile.exists && (!localDoc || !localDoc.isIni)) {
                                                    writeBatch([{
                                                        file: localFile,
                                                        text: finish(lines)
                                                    }]);
                                                    localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE',
                                                    localFile);
                                                }
                                                var context = {
                                                    folder: folder,
                                                    globalFile: globalFile,
                                                    documentFile: localFile,
                                                    document: target,
                                                    values: values
                                                };
                                                globalDoc = null;
                                                localDoc = null;
                                                lines = null;
                                                values.myPath = localValue(context, OWNER, 'Folder', localFolder.fullName + '/Equations');
                                                localNotice('OK', 'LOAD_SETTINGS', localFile);
                                                MTUI.configureNotifications(values, folder, target);
                                                return context;
                                            }

                                            /**
                                             * Повторно читает локальный INI из context и возвращает указанный ключ либо fallback. Общие значения и
                                             * глобальный INI не изменяет.
                                             */
                                            function localValue(context, section, key, fallback) {
                                                var parsed = read(context.documentFile),
                                                    value = parsed ? get(parsed, section, key) : undefined;
                                                return value === undefined ? fallback : value;
                                            }

                                            return {
                                                load: load
                                            };

                                        })();
                                    // All runtime functions are local to this script; no MT-Common / MT-Load calls.
                                    var title = 'MT-TreatEq [' + BUILD + ']';
                                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                                    var doc, settings, context, progress = null,
                                        cancelRequested = false,
                                        cancelAvailable = true,
                                        preparationSteps = 0,
                                        ranges = [],
                                        equations = [];
                                    var rangeSeen = {},
                                        itemSeen = {},
                                        graphicSeen = {};
                                    var notes = [],
                                        results = [],
                                        restored = [],
                                        scriptFolder;

                                    /**
                                     * Запоминает первые фактически прочитанные байты каждого файла настроек. Текущие байты также
                                     * передаёт MTJournal; служебная запись не меняет файл и не может прервать основную операцию.
                                     */

                                    var log = null,
                                        runOutcome = 'OK',
                                        filtered = 0;

                                    /**
                                     * Сохраняет ошибку вместе с уже прочитанными входами и доступным состоянием строки результата.
                                     * Исключения основной операции не заменяет и не меняет её статусы или массивы ошибок.
                                     */
                                    function logTreatError(stage, error, row) {
                                        
                                        MTJournal.error(stage, error);
                                    }

                                    // Accumulate phase totals and write one publication record for the batch.
                                    var perfRun = null;

                                    function perfStart() {
                                        if (!MTJournal.allows('PERF')) return;
                                        var now = new Date().getTime();
                                        perfRun = {started: now, phaseStarted: now, phase: 'load_settings', phases: {}};
                                    }

                                    function perfPhase(name) {
                                        if (!perfRun) return;
                                        var now = new Date().getTime(), previous = perfRun.phase;
                                        if (previous) {
                                            var entry = perfRun.phases[previous];
                                            if (!entry) entry = perfRun.phases[previous] = {ms: 0, calls: 0};
                                            entry.ms += Math.max(0, now - perfRun.phaseStarted);
                                            entry.calls++;
                                        }
                                        perfRun.phase = name;
                                        perfRun.phaseStarted = now;
                                    }

                                    function perfReport(action, subject, counts) {
                                        if (!perfRun) return;
                                        perfPhase('');
                                        var duration = Math.max(0, perfRun.phaseStarted - perfRun.started);
                                        var fields = [counts, 'total_ms=' + duration], dialogTime = 0;
                                        for (var phase in perfRun.phases) {
                                            if (!Object.prototype.hasOwnProperty.call(perfRun.phases, phase)) continue;
                                            var entry = perfRun.phases[phase];
                                            fields.push(phase + '_ms=' + entry.ms, phase + '_calls=' + entry.calls);
                                            if (/_dialog$/.test(phase)) dialogTime += entry.ms;
                                        }
                                        fields.push('work_ms=' + Math.max(0, duration - dialogTime));
                                        perfRun = null;
                                        MTJournal.write('PERF', action, subject, fields.join('; '));
                                    }

                                    function audit(level, action, subject, detail) {
                                        if (log) log.write(level, action, subject, detail);
                                    }

                                    /**
                                     * Выбрасывает Error с признаком mtSkip, чтобы treat отличил проверенный отказ в допуске формулы от ошибки её
                                     * оформления. Самостоятельно отчёт не показывает.
                                     */
                                    function rejectEquation(reason) {
                                        var error = new Error(reason);
                                        error.mtSkip = true;
                                        throw error;
                                    }

                                    /**
                                     * Выбирает русский или английский вариант текста по рабочему флагу ru, который уточняется после загрузки
                                     * настроек. Переданные строки не изменяет.
                                     */
                                    function tr(en, russian) {
                                        return ru ? russian : en;
                                    }

                                    /**
                                     * Возвращает constructor.name объекта, а при ошибке чтения — пустую строку. Позволяет отличать типы DOM при
                                     * обходе контейнеров.
                                     */
                                    function kind(o) {
                                        try {
                                            return o.constructor.name;
                                        } catch (_) {
                                            return '';
                                        }
                                    }

                                    /**
                                     * Проверяет, что ссылка не null/undefined и её isValid не false; исключение чтения isValid также считает
                                     * недоступностью. Не проверяет поддержку остальных DOM-свойств.
                                     */
                                    function valid(o) {
                                        if (o === null || o === undefined) return false;
                                        try {
                                            return o.isValid !== false;
                                        } catch (_) {
                                            return false;
                                        }
                                    }

                                    /**
                                     * Разрешает DOM-спецификатор через getElements()[0], когда метод доступен. Остальные объекты возвращает без
                                     * изменения; ошибки разрешения не подавляет.
                                     */
                                    function concrete(o) {
                                        return o.getElements ? o.getElements()[0] : o;
                                    }

                                    /**
                                     * Строит ключ доступного DOM-объекта из типа и ID, а без ID использует toSpecifier(). Ключи применяются для
                                     * устранения повторов в одном запуске.
                                     */
                                    function key(o) {
                                        if (!valid(o)) throw new Error(tr('The object is no longer available.', 'Объект больше недоступен.'));
                                        // ID ячейки уникален только внутри таблицы. Для CS4–CS6
                                        // добавляем ID её таблицы, в том числе для вложенных таблиц.
                                        if (runHostVersion >= 6 && runHostVersion < 9 && kind(o) === 'Cell') {
                                            return 'Table:' + String(o.parentRow.parent.id) + ':Cell:' + String(o.id);
                                        }
                                        var id = optional(o, 'id');
                                        if (id !== null && id !== undefined) return kind(o) + ':' + id;
                                        return o.toSpecifier();
                                    }

                                    /**
                                     * Делает снимок коллекции DOM или массива в обычный массив конкретных ссылок. Отсутствующая коллекция даёт
                                     * пустой массив.
                                     */
                                    function list(c) {
                                        if (!c) return [];
                                        var a = [],
                                            i;
                                        for (i = 0; i < c.length; i++) a.push(concrete(c.item ? c.item(i) : c[i]));
                                        return a;
                                    }

                                    /**
                                     * Пытается прочитать указанное свойство DOM-объекта и возвращает null при исключении. Используется для
                                     * необязательных коллекций и свойств разных типов.
                                     */
                                    function optional(o, name) {
                                        try {
                                            return o[name];
                                        } catch (_) {
                                            return null;
                                        }
                                    }

                                    /**
                                     * Поднимается от точки или символа к Story, XmlStory, Cell, Footnote либо Endnote; для текстового фрейма или
                                     * контура использует parentStory. Ограничивает подъём 100 шагами и сообщает ошибку, если текстовый контейнер
                                     * определить нельзя.
                                     */
                                    function ownerOf(point) {
                                        var o = concrete(point),
                                            n, limit = 0;
                                        while (valid(o) && limit++ < 100) {
                                            n = kind(o);
                                            // У текста примечания собственные индексы, отличные от индексов Story или Cell.
                                            if (runHostVersion >= 6 && runHostVersion < 9 && n === 'Note') return o;
                                            if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(n)) return o;
                                            if (/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(n)) return o.parentStory;
                                            o = o.parent;
                                        }
                                        throw new Error(tr('Unable to determine the text container.',
                                            'Не удалось определить контейнер текста.'));
                                    }

                                    /**
                                     * Вычисляет индекс точки относительно первой insertionPoint текстового контейнера. Возвращает числовое
                                     * смещение для описания границ диапазона.
                                     */
                                    function offset(point, owner) {
                                        return Number(point.index) - Number(owner.insertionPoints.item(0).index);
                                    }

                                    /**
                                     * Создаёт описание диапазона {owner, ownerKey, start, end}, где end не входит в диапазон. Проверяет общий
                                     * контейнер обеих границ, конечность смещений и их порядок.
                                     */
                                    function descriptor(text) {
                                        var first = concrete(text.insertionPoints.item(0));
                                        var last = concrete(text.insertionPoints.item(-1));
                                        var owner = ownerOf(first),
                                            start = offset(first, owner),
                                            end = offset(last, owner),
                                            ownerKey = key(owner);
                                        if (ownerKey !== key(ownerOf(last)) || !isFinite(start) || !isFinite(end) || end < start)
                                            throw new Error(tr('Invalid text selection boundaries.',
                                                'Некорректные границы выделенного текста.'));
                                        return {
                                            owner: owner,
                                            ownerKey: ownerKey,
                                            start: start,
                                            end: end
                                        };
                                    }

                                    /**
                                     * Получает Text по сохранённому диапазону characters.itemByRange и разрешает составной спецификатор через
                                     * concrete. Это позволяет далее обходить настоящие объекты таблиц, сносок и привязок.
                                     */
                                    function rangeText(r) {
                                        return concrete(r.owner.characters.itemByRange(r.start, r.end - 1).texts.item(0));
                                    }

                                    /**
                                     * Проверяет принадлежность точки контейнеру диапазона и полуинтервалу [start, end). Этим условием
                                     * ограничиваются вложенные таблицы, сноски и привязанные объекты.
                                     */
                                    function contains(r, point) {
                                        var owner = ownerOf(point),
                                            p = offset(point, owner);
                                        return key(owner) === r.ownerKey && p >= r.start && p < r.end;
                                    }

                                    /**
                                     * Добавляет непустой текстовый диапазон в ranges, исключая совпадения контейнера и обеих границ через
                                     * rangeSeen. Содержимое документа не меняет.
                                     */
                                    function addText(text) {
                                        var r = descriptor(text),
                                            id = r.ownerKey + ':' + r.start + ':' + r.end;
                                        // Диапазон примечания не относится к основному тексту. Явное выделение
                                        // внутри него отклоняем до запуска обработки формул.
                                        if (runHostVersion >= 6 && runHostVersion < 9 && kind(r.owner) === 'Note') {
                                            throw Error(tr('Select text outside the editorial note.',
                                                'Выделите текст вне редакторского примечания.'));
                                        }
                                        if (r.end <= r.start || rangeSeen['$' + id]) return;
                                        rangeSeen['$' + id] = true;
                                        if (batchRanges) r.text = concrete(text);
                                        ranges.push(r);
                                    }

                                    /**
                                     * Добавляет текст каждой ячейки таблицы, строки или столбца в отдельный диапазон. Это сохраняет собственные
                                     * индексы каждой ячейки.
                                     */
                                    function addCells(o) {
                                        var cells = list(o.cells),
                                            i;
                                        for (i = 0; i < cells.length; i++) {
                                            if (preparationCancelled()) return;
                                            addText(cells[i].texts.item(0));
                                        }
                                    }

                                    /**
                                     * Добавляет текст выбранного фрейма, контура, диапазона, ячейки или сноски; таблицы, строки и столбцы
                                     * разворачивает по ячейкам. Нетекстовый тип добавляет в notes, не расширяя область обработки.
                                     */
                                    function addSelection(o) {
                                        var n = kind(o);
                                        if (/^(Table|Row|Column)$/.test(n)) addCells(o);
                                        else if (/^(Cell|TextFrame|EndnoteTextFrame|TextPath|Footnote|Endnote|Story|XmlStory)$/.test(n))
                                            addText(o.texts.item(0));
                                        else if (/^(Text|TextStyleRange|TextColumn|Paragraph|Line|Word|Character)$/.test(n)) addText(o);
                                        else notes.push(tr('Not a text selection: ', 'Нетекстовое выделение пропущено: ') + n);
                                    }

                                    /**
                                     * Ищет привязку объекта или его родительской группы к Character, поднимаясь по parent не более 100 раз.
                                     * Возвращает {root, character} или null для непривязанного объекта страницы.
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
                                            if (!valid(p) || /^(Page|Spread|MasterSpread|Document|Application|Cell)$/.test(kind(p)))
                                        return null;
                                            child = p;
                                        }
                                        return null;
                                    }

                                    /**
                                     * Получает имя связи и допускает только Eqn<цифры>.eps/.wmf/.gif без учёта регистра. Для остальных имён
                                     * увеличивает filtered, пишет SKIP/NAME_CHECK и возвращает пустую строку; содержимое файла здесь не читает.
                                     */
                                    function equationName(graphic) {
                                        var link = optional(graphic, 'itemLink'),
                                            name = '',
                                            subject = 'Graphic ID=' + optional(graphic, 'id');
                                        if (valid(link)) name = String(link.name || '');
                                        try {
                                            name = File.decode(name);
                                        } catch (_) {}
                                        if (/^Eqn[0-9]+\.(eps|wmf|gif)$/i.test(name)) return name;
                                        filtered++;
                                        audit('SKIP', 'NAME_CHECK', subject + '; ' + name, 'Требуется имя Eqn<цифры>.eps/.wmf/.gif');
                                        return '';
                                    }

                                    /**
                                     * Собирает графику принятого объекта и его групп в equations, исключая повторы по ID и проверяя имена через
                                     * equationName. Текстовые фреймы вместо обработки как графики добавляет в ranges.
                                     */
                                    function collectItem(item) {
                                        
                                        var id = '$' + key(item),
                                            n = kind(item),
                                            a, g, name, graphicKey, i;
                                        if (itemSeen[id]) return;
                                        itemSeen[id] = true;
                                        if (/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(n)) {
                                            addText(item.texts.item(0));
                                            return;
                                        }
                                        a = list(optional(item, 'graphics'));
                                        for (i = 0; i < a.length; i++) {
                                            if (preparationCancelled()) return;
                                            g = a[i];
                                            name = equationName(g);
                                            if (!name) continue;
                                            graphicKey = '$' + key(g);
                                            if (!graphicSeen[graphicKey]) {
                                                graphicSeen[graphicKey] = true;
                                                equations.push({
                                                    graphic: g,
                                                    frame: item,
                                                    name: name,
                                                    errors: [],
                                                    warnings: [],
                                                    done: false
                                                });
                                            }
                                        }
                                        if (n === 'Group') {
                                            a = list(item.pageItems);
                                            for (i = 0; i < a.length; i++) {
                                                if (preparationCancelled()) return;
                                                collectItem(a[i]);
                                            }
                                        }
                                    }

                                    /**
                                     * Создаёт ranges из явного выделения и обходит вложенные таблицы, сноски и привязанные pageItems только внутри
                                     * этих границ. Принимает найденную графику через collectItem и исключает повторный обход.
                                     */
                                    function collectSelection(selection) {
                                        var i, j, roots;
                                        for (i = 0; i < selection.length; i++) {
                                            if (preparationCancelled()) return;
                                            
                                            roots = selection[i].getElements ? selection[i].getElements() : [selection[i]];
                                            for (j = 0; j < roots.length; j++) addSelection(roots[j]);
                                        }
                                        collectRanges();
                                    }

                                    function collectRanges() {
                                        var i, j, r, t, a, anchor;
                                        // The queue grows only from tables, footnotes and anchors INSIDE an admitted range.
                                        for (i = 0; i < ranges.length; i++) {
                                            if (preparationCancelled()) return;
                                            r = ranges[i];
                                            
                                            t = batchRanges ? r.text : rangeText(r);
                                            
                                            a = list(optional(t, 'tables'));
                                            for (j = 0; j < a.length; j++)
                                                if (contains(r, a[j].storyOffset)) addCells(a[j]);
                                            a = list(optional(t, 'footnotes'));
                                            for (j = 0; j < a.length; j++)
                                                if (contains(r, a[j].storyOffset)) addText(a[j].texts.item(0));
                                            a = list(optional(t, 'allPageItems'));
                                            for (j = 0; j < a.length; j++) {
                                                if (preparationCancelled()) return;
                                                anchor = anchorOf(a[j]);
                                                if (anchor && contains(r, anchor.character.insertionPoints.item(0))) collectItem(a[j]);
                                            }
                                        }
                                    }

                                    function batchDocumentId(object) {
                                        var depth = 0;
                                        while (valid(object) && depth++ < 100) {
                                            if (kind(object) === 'Document')
                                                return String(mtIsCS4 ? object.fullName.fullName : object.id);
                                            object = optional(object, 'parent');
                                        }
                                        return '';
                                    }

                                    function collectBatchRanges() {
                                        var args = app.scriptArgs,
                                            data = args.isDefined('MT.TreatEq.Ranges') ? args.getValue('MT.TreatEq.Ranges') : '',
                                            expected = batchDocumentId(doc),
                                            specs = data ? data.split('\n') : [],
                                            seen = {},
                                            errors = 0,
                                            i, spec, resolved;

                                        for (i = 0; i < specs.length; i++) {
                                            if (preparationCancelled()) break;
                                            try {
                                                spec = decodeURIComponent(specs[i]);
                                                if (!spec) throw Error('Empty text specifier.');
                                                if (seen['$' + spec]) continue;
                                                seen['$' + spec] = true;
                                                resolved = typeof resolve === 'function' ? resolve(spec) : app.resolve(spec);
                                                if (optional(resolved, 'isValid') === true) resolved = resolved.getElements();
                                                if (!resolved || resolved.length !== 1 || !valid(resolved[0]) ||
                                                        kind(resolved[0]) !== 'Text' || batchDocumentId(resolved[0]) !== expected)
                                                    throw Error('The text range is unavailable or belongs to another publication.');
                                                addText(resolved[0]);
                                            } catch (invalidRange) {
                                                errors++;
                                                logTreatError('BATCH_RANGE', invalidRange);
                                            }
                                        }
                                        if (!cancelRequested) collectRanges();
                                        return errors;
                                    }

                                    function errorText(e, stage) {
                                        var value = MTLog.errorInfo(e);
                                        if (stage) value += '\n' + tr('Stage: ', 'Этап: ') + stage;
                                        return value;
                                    }

                                    /**
                                     * Добавляет предупреждение в row.warnings. Ошибку операции и статус завершения само предупреждение не
                                     * изменяет.
                                     */
                                    function warn(row, s) {
                                        row.warnings.push(s);
                                    }

                                    /**
                                     * Выбрасывает Error с указанным текстом, прекращая текущий этап. За учёт ошибки, восстановление среды и отчёт
                                     * отвечает вызывающая процедура.
                                     */
                                    function fail(s) {
                                        throw MTAnnotateUIError(new Error(s));
                                    }

                                    /**
                                     * Сохраняет прежнее значение свойства в restored и устанавливает временное значение. Позволяет после обработки
                                     * вернуть перерисовку и единицы измерения.
                                     */
                                    function remember(object, name, value) {
                                        restored.push({
                                            object: object,
                                            name: name,
                                            value: object[name]
                                        });
                                        object[name] = value;
                                    }

                                    function restoreAll() {
                                        for (var i = restored.length - 1; i >= 0; i--) {
                                            try {
                                                restored[i].object[restored[i].name] = restored[i].value;
                                            } catch (e) {
                                                logTreatError('RESTORE_ENVIRONMENT', e);
                                                runOutcome = 'PARTIAL';
                                                notes.push(tr('Unable to restore ', 'Не удалось восстановить ') + restored[i].name + ': ' +
                                                    errorText(e));
                                                if (log) log.attempt('ERROR', 'RESTORE_ENVIRONMENT', restored[i].name, MTLog.errorInfo(e));
                                            }
                                        }
                                        restored.length = 0;
                                        closeProgress();
                                    }

                                    function closeProgress() {
                                        var window = progress;
                                        progress = null;
                                        if (window) try {
                                            window.close();
                                        } catch (e) {
                                            MTJournal.error('PROGRESS_CLOSE', e);
                                        }
                                    }

                                    function requestProgressCancel() {
                                        if (!progress || !cancelAvailable || cancelRequested) return;
                                        cancelRequested = true;
                                        try {
                                            progress.cancelButton.enabled = false;
                                            progress.label.text = MTUI.text('Stopping after the current equation…',
                                                'Остановка после текущей формулы…');
                                        } catch (uiError) {
                                            MTJournal.error('PROGRESS_CANCEL', uiError);
                                            closeProgress();
                                        }
                                    }

                                    function openProgress(total, phase) {
                                        if (!settings.myCP || cancelRequested) return;
                                        try {
                                            if (!progress) {
                                                var palette = new Window('palette', 'MT-Script');
                                                progress = palette;
                                                palette.label = palette.add('statictext', undefined, '');
                                                palette.bar = palette.add('progressbar', undefined, 0, Math.max(1, total));
                                                palette.bar.preferredSize = [420, 16];
                                                palette.cancelButton = palette.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                                                palette.cancelButton.onClick = function() {
                                                    if (progress === palette) requestProgressCancel();
                                                };
                                                palette.onClose = function() {
                                                    if (progress !== palette) return true;
                                                    requestProgressCancel();
                                                    return false;
                                                };
                                            }
                                            progress.label.text = phase || MTUI.text('Processing equations...', 'Обработка формул...');
                                            progress.bar.maxvalue = Math.max(1, total);
                                            progress.bar.value = 0;
                                            if (!progress.visible) progress.show();
                                            if (progress.visible) progress.update();
                                        } catch (e) {
                                            MTJournal.error('PROGRESS_OPEN', e);
                                            closeProgress();
                                        }
                                    }

                                    // Read-only work can be batched. Each native call still runs to its return point.
                                    function preparationCancelled(force) {
                                        if (progress && !cancelRequested && (force || ++preparationSteps % 64 === 0)) try {
                                            if (progress.visible) progress.update();
                                        } catch (e) {
                                            MTJournal.error('PROGRESS_UPDATE', e);
                                            closeProgress();
                                        }
                                        return cancelRequested;
                                    }

                                    function stepProgress(done, total, finishing) {
                                        if (finishing) cancelAvailable = false;
                                        if (!progress) return;
                                        try {
                                            if (!progress.visible) return;
                                            progress.bar.value = done;
                                            if (finishing) {
                                                progress.cancelButton.enabled = false;
                                                progress.label.text = MTUI.text('Finalizing formatting…', 'Завершение оформления…');
                                            } else progress.label.text = done + ' / ' + total;
                                            progress.update();
                                        } catch (_) {
                                            MTJournal.error('PROGRESS_UPDATE', _);
                                            closeProgress();
                                        }
                                    }

                                    function binary(file) {
                                        var expectedLength, readFailure = null;
                                        
                                        var f = new File(file.fullName),
                                            data;
                                        if (!f.open('r')) fail(tr('Unable to open file: ', 'Не удалось открыть файл: ') + f.fsName + '\n' + f.error);
                                        try {
                                            f.encoding = 'BINARY';
                                            expectedLength = f.length;
                                            if (expectedLength > 16 * 1024 * 1024) {
                                                var sizeError = MTAnnotateUIError(new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName));
                                                sizeError.mtftCode = 'FILE_LIMIT';
                                                throw sizeError;
                                            }
                                            if (!f.seek(0, 0)) fail(f.error);
                                            data = (expectedLength > 0 ? f.read(expectedLength) : '');
                                            if (f.error || data.length !== f.length || data.length !== expectedLength) fail('Неполное чтение файла: ' + f.fsName + '\n' + f.error);
                                        } catch (LogReadFailure) {
                                            readFailure = LogReadFailure;
                                            // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                            try {
                                                MTJournal.error('BINARY_READ', LogReadFailure);
                                            } catch (ignoredLogFailure) {}
                                            throw LogReadFailure;
                                        } finally {
                                            try {
                                                if (!f.close() && !readFailure)
                                                    throw MTAnnotateUIError(new Error('Cannot close: ' + f.fsName + '; ' + f.error));
                                            } catch (closeFailure) {
                                                if (!readFailure) throw closeFailure;
                                            }
                                        }
                                        return data;
                                    }

                                    /**
                                     * Получает baseline точного снимка через MTFileTools в совместимом режиме legacy.
                                     * Отсутствие метаданных возвращает null, повреждённая структура вызывает прежнюю ошибку строки.
                                     */
                                    function baselineFromData(data, extension) {
                                        return mtFileTools().baseline(data, extension, 'legacy');
                                    }

                                    /**
                                     * Для GIF переводит значение baseline из пикселей в пункты по фактическому вертикальному разрешению actualPpi.
                                     * При недоступном разрешении добавляет предупреждение и возвращает null; для остальных форматов сохраняет
                                     * значение.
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

                                    function linkedFormulaFile(link) {
                                        var path = link.filePath;
                                        return new File(batchRanges ? path.replace(/%/g, '%25') : path);
                                    }

                                    /**
                                     * Проверяет внешнюю связь, имя Eqn, существование файла и MTEF, затем читает baseline. Для LINK_OUT_OF_DATE
                                     * один раз вызывает update, заново получает графику и повторяет проверки; встроенные и непринятые данные
                                     * отклоняет через mtSkip. Снимок уже прочитанных байтов сохраняется до разбора и любых изменений.
                                     */
                                    function currentBaseline(row) {
                                        var link = optional(row.graphic, 'itemLink'),
                                            file, data, info, format, name, updated = false;
                                        while (true) {
                                            perfPhase('check_source');
                                            if (!valid(link)) fail(tr('The equation link is unavailable.', 'Связь формулы недоступна.'));
                                            if (link.status === LinkStatus.LINK_EMBEDDED)
                                                rejectEquation(tr('Embedded object: its contents cannot be verified.',
                                                    'Встроенный объект: его содержимое нельзя проверить.'));
                                            file = linkedFormulaFile(link);
                                            row.source = file.fsName;
                                            name = File.decode(file.name);
                                            if (!/^Eqn[0-9]+\.(eps|wmf|gif)$/i.test(name))
                                                rejectEquation(tr('Filename does not match Eqn<digits>: ',
                                                    'Имя не соответствует Eqn<цифры>: ') + name);
                                            if (!file.exists) fail(tr('File missing: ', 'Файл отсутствует: ') + file.fsName);
                                            perfPhase('read_file');
                                            data = binary(file);
                                            
                                            perfPhase('inspect_mtef');
                                            info = mtFileTools().inspect(data, false, file.fsName);
                                            format = info.extension;
                                            if (!format) rejectEquation(tr('File contents are not a supported MathType equation.',
                                                'Содержимое не распознано как формула MathType EPS/WMF/GIF.') + '\n' + info.reason);
                                            row.name = name;
                                            row.format = format;
                                            if (link.status !== LinkStatus.LINK_OUT_OF_DATE) break;
                                            if (updated) fail(tr('Link remains out of date.', 'Связь осталась устаревшей после обновления.'));
                                            if (row.frame.graphics.length !== 1) fail(tr('Several graphics share this frame.',
                                                'В одном фрейме несколько изображений.'));
                                            data = info = null;
                                            row.stage = 'UPDATE_LINK';
                                            audit('INFO', row.stage, row.source, 'Обновление устаревшей связи');
                                            perfPhase('update_link');
                                            link.update();
                                            updated = true;
                                            row.graphic = concrete(row.frame.graphics.item(0));
                                            link = optional(row.graphic, 'itemLink');
                                            audit('OK', row.stage, row.source, 'Связь обновлена');
                                            row.stage = 'MATHTYPE_CHECK';
                                        }
                                        if (link.status !== LinkStatus.NORMAL) fail('Связь недоступна: status=' + String(link.status));
                                        audit('OK', 'MATHTYPE_CHECK', row.source, 'frame=' + row.frame.id + '; format=' + format + '; ' + info.reason);
                                        info = null;
                                        return baselineFromData(data, format);
                                    }

                                    /**
                                     * Выключает обтекание графики, фрейма и родительских групп либо задаёт JUMP_OBJECT_TEXT_WRAP с нижним
                                     * отступом. Для однострочного абзаца выбирает специальный отступ, если вызывающий код передал singleLine.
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
                                            if (runHostVersion >= 7 && runHostVersion < 9) {
                                                w.textWrapOffset = [0, singleLine ? settings.myDopShifting : settings.myBetaFormula];
                                            } else {
                                                w.textWrapOffset = [0, 0, singleLine ? settings.myDopShifting : settings.myBetaFormula, 0];
                                            }
                                        }
                                    }
                                    // Общий расчёт baseline встроен в оба автономных скрипта; внешних include нет.

                                    /**
                                     * Сначала подтверждает MathType через currentBaseline, затем проверяет фрейм, текстовую привязку, состав
                                     * группы и масштаб. Применяет обтекание, масштаб и fit; для строчной формулы рассчитывает baseline и
                                     * интерлиньяж, для иных привязок сохраняет сдвиги и оформление символа.
                                     */
                                    function frameBounds(frame) {
                                        if (!batchRanges) return frame.geometricBounds;
                                        try { return frame.geometricBounds; }
                                        catch (unavailableGeometry) { return null; }
                                    }

                                    function applyEquation(row) {
                                        row.stage = 'MATHTYPE_CHECK';
                                        var verifiedBaseline = currentBaseline(row);
                                        perfPhase('format_equation');
                                        var frame = row.frame,
                                            g,
                                            anchor, raw, scale, baseline, height, anchorFrame,
                                            anchorBounds, bounds, groupCorrection = 0;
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
                                        raw = verifiedBaseline;
                                        g = row.graphic;
                                        row.stage = tr('Reading equation scale', 'Чтение масштаба формулы');
                                        // Even typeof g.someProperty can throw for an unsupported ExtendScript DOM property.
                                        // Keep the existing fallback to verticalScale/horizontalScale, reading optional values safely.
                                        scale = Number(settings.myScaleFlag ? settings.myScaleFormula :
                                            (typeof optional(g, 'absoluteVerticalScale') === 'number' ? optional(g,
                                                'absoluteVerticalScale') : g.verticalScale));
                                        if (!isFinite(scale) || scale === 0) fail(tr('Invalid equation scale.',
                                            'Некорректный масштаб формулы.'));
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
                                        if (!isFinite(scale) || scale === 0) fail(tr('Invalid equation scale.',
                                            'Некорректный масштаб формулы.'));
                                        row.stage = tr('Fitting the frame to the equation', 'Подгонка фрейма по формуле');
                                        if (batchRanges) {
                                            try { frame.fit(FitOptions.FRAME_TO_CONTENT); }
                                            catch (unavailableFit) {}
                                        } else frame.fit(FitOptions.FRAME_TO_CONTENT);
                                        row.stage = tr('Aligning the equation baseline', 'Выравнивание по базовой линии');
                                        if (Number(anchorFrame.anchoredObjectSettings.anchoredPosition) !== Number(AnchorPosition.INLINE_POSITION)) {
                                            warn(row, tr(
                                                'Baseline alignment and leading were skipped: the anchor is not inline. Existing anchor offsets and character formatting were preserved.',
                                                'Выравнивание по базовой линии и интерлиньяж пропущены: привязка не строчная. Сдвиги привязки и оформление символа сохранены.'
                                                ));
                                            row.layoutApplied = true;
                                            return;
                                        }
                                        raw = baselineInPoints(row, raw);
                                        if (key(anchorFrame) !== key(frame)) {
                                            anchorBounds = frameBounds(anchorFrame);
                                            bounds = frameBounds(frame);
                                            groupCorrection = anchorBounds && bounds ? Number(anchorBounds[2]) - Number(bounds[2]) : NaN;
                                        }
                                        if (raw !== null && (!batchRanges || isFinite(groupCorrection))) {
                                            baseline = (raw - settings.myBLS) * Math.abs(scale) / 100;
                                            anchorFrame.anchoredObjectSettings.anchorYoffset = -(baseline + groupCorrection);
                                            anchor.character.baselineShift = 0;
                                            anchor.character.position = Position.NORMAL;
                                            audit('OK', 'BASELINE', row.source || row.path || row.name, 'format=' + row.format +
                                                '; baselinePt=' + raw +
                                                '; scale=' + scale + '; correctionPt=' + settings.myBLS + '; anchorYoffset=' + anchorFrame.anchoredObjectSettings.anchorYoffset);
                                        } else {
                                            baseline = -Number(anchorFrame.anchoredObjectSettings.anchorYoffset) -
                                                (batchRanges && !isFinite(groupCorrection) ? 0 : groupCorrection);
                                            if (!isFinite(baseline)) baseline = 0;
                                            if (raw === null) warn(row, tr('Baseline metadata is unavailable; the existing anchor offset was preserved.',
                                                'Данные базовой линии недоступны; существующий сдвиг привязки сохранён.'));
                                        }
                                        row.stage = tr('Applying leading', 'Применение интерлиньяжа');
                                        if (settings.myLeadingFlag) {
                                            if (settings.myAlfaFormula === -100) anchor.character.leading = Leading.AUTO;
                                            else {
                                                if (bounds === undefined) bounds = frameBounds(frame);
                                                height = bounds ? Number(bounds[2]) - Number(bounds[0]) : NaN;
                                                if (!batchRanges && !isFinite(height)) fail(tr('Unable to measure equation height.',
                                                    'Не удалось определить высоту формулы.'));
                                                if (isFinite(height))
                                                    anchor.character.leading = Math.max(1, height - baseline + settings.myAlfaFormula);
                                            }
                                        }
                                        row.layoutApplied = true;
                                    }

                                    /**
                                     * Перекомпоновывает документ, затем уточняет нижний отступ для строк с применённым оформлением и без ошибок по
                                     * фактической однострочности абзаца. Повторно перекомпоновывает документ; ошибки записывает в строки
                                     * результата.
                                     */
                                    function finishSpacing(rows) {
                                        var i, anchor, single, paragraph;
                                        if (!rows.length) return;
                                        try {
                                            doc.recompose();
                                        } catch (e) {
                                            logTreatError('DOCUMENT_RECOMPOSE', e);
                                            for (i = 0; i < rows.length; i++)
                                                if (rows[i].layoutApplied) rows[i].errors.push(errorText(e, tr('Document recomposition',
                                                    'Перекомпоновка документа')));
                                            return;
                                        }
                                        for (i = 0; i < rows.length; i++) {
                                            if (!rows[i].layoutApplied || rows[i].errors.length) continue;
                                            
                                            try {
                                                single = false;
                                                if (!settings.myDisableTextWrap && settings.myDopShiftingFlag) {
                                                    anchor = anchorOf(rows[i].frame);
                                                    paragraph = anchor.character.paragraphs.item(0);
                                                    single = paragraph.lines.length === 1;
                                                }
                                                setWrap(rows[i], single);
                                            } catch (e) {
                                                logTreatError('FINAL_SPACING', e);
                                                rows[i].errors.push(errorText(e, tr('Final text wrap and spacing',
                                                    'Итоговое обтекание и интервалы')));
                                            }
                                        }
                                        try {
                                            doc.recompose();
                                        } catch (e) {
                                            logTreatError('DOCUMENT_RECOMPOSE', e);
                                            for (i = 0; i < rows.length; i++)
                                                if (rows[i].layoutApplied) rows[i].errors.push(errorText(e, tr('Document recomposition',
                                                    'Перекомпоновка документа')));
                                        }
                                    }

                                    function finishBatchSpacing(rows) {
                                        if (settings.myDisableTextWrap || !settings.myDopShiftingFlag ||
                                                settings.myDopShifting === settings.myBetaFormula) return;
                                        var composedStories = {}, row, anchor, story, storyKey, single, i;
                                        for (i = 0; i < rows.length; i++) {
                                            row = rows[i];
                                            if (!row.layoutApplied || row.errors.length) continue;
                                            try {
                                                anchor = anchorOf(row.frame);
                                                if (!anchor) continue;
                                                story = optional(anchor.character, 'parentStory');
                                                if (valid(story)) {
                                                    storyKey = '$' + key(story);
                                                    if (!composedStories[storyKey]) {
                                                        composedStories[storyKey] = true;
                                                        if (typeof story.recompose === 'function') story.recompose();
                                                    }
                                                }
                                                single = anchor.character.paragraphs.item(0).lines.length === 1;
                                            } catch (unavailableGeometry) {
                                                continue;
                                            }
                                            if (!single) continue;
                                            try {
                                                setWrap(row, true);
                                            } catch (e) {
                                                logTreatError('FINAL_SPACING', e);
                                                row.errors.push(errorText(e, tr('Final text wrap and spacing',
                                                    'Итоговое обтекание и интервалы')));
                                            }
                                        }
                                    }

                                    function treat() {
                                        var i, row, j, subject;
                                        results = equations;
                                        perfPhase('progress');
                                        if (results.length) openProgress(results.length);
                                        for (i = 0; i < results.length && !cancelRequested; i++) {
                                            // Прогрев ограничен 16 точными снимками. Исходный binary ниже перечитывает файл:
                                            // совпадение только по байтам; после изменения файла старый результат не используется.
                                            if (i % 16 === 0) {
                                                perfPhase('batch_prefetch');
                                                var nativeFiles = [], nativeEnd = Math.min(i + 16, results.length);
                                                for (var nativeIndex = i; nativeIndex < nativeEnd; nativeIndex++) {
                                                    try {
                                                        var nativeLink = results[nativeIndex].graphic.itemLink;
                                                        if (nativeLink && nativeLink.isValid && nativeLink.status !== LinkStatus.LINK_EMBEDDED)
                                                            nativeFiles.push(linkedFormulaFile(nativeLink));
                                                    } catch (nativeCandidateError) {
                                                        // Отказ предварительного DOM-чтения оставляем исходной проверке этой строки.
                                                    }
                                                }
                                                if (nativeFiles.length) {
                                                    try {
                                                        mtFileTools().prefetchFileSnapshots(nativeFiles);
                                                    } catch (nativePrefetchError) {
                                                        // Прогрев необязателен; исходная проверка точного снимка ниже сохраняется.
                                                        try {
                                                            MTJournal.error('MTFILETOOLS_PREFETCH', nativePrefetchError);
                                                        } catch (nativePrefetchLogError) {}
                                                    }
                                                }
                                                nativeFiles = nativeLink = null;
                                                stepProgress(i, results.length);
                                                if (cancelRequested) break;
                                            }
                                            row = results[i];
                                            
                                            subject = row.name + '; frame=' + (batchRanges ? optional(row.frame, 'id') : row.frame.id);
                                            audit('INFO', 'FORMAT_BEGIN', subject, 'Проверка и оформление формулы');
                                            try {
                                                applyEquation(row);
                                                audit('OK', 'LAYOUT', subject + '; ' + (row.source || ''),
                                                    'Основное оформление применено; итоговые интервалы будут рассчитаны после перекомпоновки'
                                                    );
                                            } catch (e) {
                                                perfPhase('recover_item');
                                                MTRememberUIError(e);
                                                if (e.mtSkip) {}
                                                else logTreatError(row.stage, e);
                                                if (e.mtLogFailure) throw e;
                                                if (e.mtSkip) {
                                                    row.skipped = true;
                                                    row.skipReason = errorText(e, row.stage);
                                                } else row.errors.push(errorText(e, row.stage));
                                                audit(e.mtSkip ? 'SKIP' : 'ERROR', row.stage, subject + '; ' + (row.source || ''), MTLog.errorInfo(e));
                                            }
                                            perfPhase('progress');
                                            row.done = true;
                                            if (i + 1 < results.length) stepProgress(i + 1, results.length);
                                        }
                                        var processed = i;
                                        if (processed) {
                                            stepProgress(processed, results.length, true);
                                            perfPhase('final_spacing');
                                            if (batchRanges) finishBatchSpacing(results);
                                            else finishSpacing(results);
                                        }
                                        if (cancelRequested) {
                                            runOutcome = 'CANCELLED';
                                            audit('CANCEL', 'PROGRESS', doc.name, 'processed=' + processed);
                                        }
                                        perfPhase('record_items');
                                        for (i = 0; i < processed; i++) results[i].finalized = true;
                                        for (i = 0; i < processed; i++) {
                                            row = results[i];
                                            
                                            subject = row.name + '; frame=' + (batchRanges ? optional(row.frame, 'id') : row.frame.id) + '; ' + (row.source || '');
                                            if (row.skipped) continue;
                                            if (row.errors.length) audit('ERROR', 'FORMAT_RESULT', subject, row.errors.join('\n') +
                                                '; layoutApplied=' + Boolean(row.layoutApplied) + '; wrapDisabled=' + Boolean(row.wrapDisabled));
                                            else audit('OK', 'FORMAT_RESULT', subject, 'Оформление и итоговые интервалы применены; format=' +
                                                row.format + '; wrapDisabled=' + Boolean(row.wrapDisabled));
                                            for (j = 0; j < row.warnings.length; j++) audit('WARN', 'FORMAT_RESULT', subject, row.warnings[j]);
                                        }
                                    }

                                    function report(hadFatal) {
                                        var ok = 0,
                                            bad = 0,
                                            pending = 0,
                                            skip = filtered,
                                            wraps = 0,
                                            details = [],
                                            i, j, row, label, summary, win, field;
                                        for (i = 0; i < results.length; i++) {
                                            row = results[i];
                                            if (row.skipped) {
                                                skip++;
                                                details.push(row.name + ': ' + MTUI.display(row.skipReason));
                                                continue;
                                            }
                                            if (!row.done && cancelRequested) {
                                                pending++;
                                                continue;
                                            }
                                            if (!row.done) row.errors.push(MTUI.text('Not processed because execution stopped.',
                                                'Не обработано из-за остановки скрипта.'));
                                            if (row.errors.length) {
                                                bad++;
                                            } else ok++;
                                            if (row.wrapDisabled) wraps++;
                                            label = row.name + ' [ID ' + row.frame.id + ']';
                                            for (j = 0; j < row.errors.length; j++) details.push(label + ': ' + MTUI.display(row.errors[j]));
                                            for (j = 0; j < row.warnings.length; j++) details.push(label + ': ' + MTUI.text('Note: ', 'Примечание: ') +
                                                MTUI.display(row.warnings[j]));
                                        }
                                        summary = MTUI.text('Equations found: ', 'Найдено формул: ') + results.length +
                                            '\n' + MTUI.text('Successful: ', 'Успешно: ') + ok + '\n' + MTUI.text('With errors: ', 'С ошибками: ') + bad +
                                            '\n' + MTUI.text('Skipped: ', 'Пропущено: ') + skip;
                                        if (cancelRequested) {
                                            summary = MTUI.text('Operation cancelled.\n', 'Операция отменена.\n') + summary;
                                            summary += '\n' + MTUI.text('Not processed: ', 'Не обработано: ') + pending;
                                        }
                                        if (settings && settings.myDisableTextWrap) summary += '\n' + MTUI.text(
                                            'Text wrap disabled: ', 'Обтекание отключено: ') + wraps;
                                        for (i = 0; i < notes.length; i++) details.push(MTUI.display(notes[i]));
                                        MTUI.notify(summary, bad || hadFatal ? (ok ? 'warning' : 'error') : (details.length ? 'warning' : (cancelRequested ? 'info' : (ok ? 'success' : 'info'))));
                                        if (!details.length) {
                                            results.length = equations.length = notes.length = 0;
                                            details = row = null;
                                            MTUI.alert(summary, 'MT-Script', false, 'none');
                                            return;
                                        }
                                        details.unshift(MTUI.text('Executed script: ', 'Запущенный скрипт: ') + executingPath);
                                        win = new Window('dialog', 'MT-Script');
                                        win.orientation = 'column';
                                        win.alignChildren = 'fill';
                                        win.add('statictext', undefined, summary, {
                                            multiline: true
                                        });
                                        field = win.add('edittext', undefined, details.join('\r\n\r\n'), {
                                            multiline: true,
                                            scrolling: true,
                                            readonly: true
                                        });
                                        field.preferredSize = [760, 350];
                                        win.add('button', undefined, 'OK', {
                                            name: 'ok'
                                        });
                                        results.length = equations.length = notes.length = 0;
                                        details = row = null;
                                        win.show();
                                    }

                                    /**
                                     * Требует открытый сохранённый документ и допустимую явную текстовую область, загружает настройки и собирает
                                     * формулы в её пределах. Временно отключает перерисовку и устанавливает пункты, вызывает treat,
                                     * восстанавливает среду и записывает итог запуска.
                                     */
                                    function main() {
                                        var showReport = false,
                                            fatal = null,
                                            selection, finishProblem = '',
                                            i, ok = 0,
                                            bad = 0,
                                            pending = 0,
                                            skip = 0,
                                            batchRangeErrors = 0;
                                        if (app.documents.length === 0) {
                                            MTJournal.write('CANCEL', 'DOCUMENT_CHECK', '', 'No open document');
                                            if (!batchRanges) MTUI.alert(MTUI.text('Open a document first.', 'Сначала откройте документ.'), 'MT-Script', false, 'warning');
                                            return;
                                        }
                                        doc = app.activeDocument;
                                        if (batchRanges) {
                                            var expected = String(app.scriptArgs.getValue('MT.TreatEq.Document'));
                                            if (!expected || expected !== batchDocumentId(doc)) {
                                                MTJournal.write('ERROR', 'DOCUMENT_CHECK', '', 'Unexpected active publication');
                                                return;
                                            }
                                        }
                                        if (mtIsCS4) {
                                            // CS4 разрешает спецификатор публикации по имени. При двух
                                            // открытых одноимённых файлах выбор и линейки ненадёжны.
                                            var documentName = String(doc.name), sameNameCount = 0;
                                            var windows = File.fs === 'Windows', openName;
                                            if (windows) documentName = documentName.toLowerCase();
                                            for (i = 0; i < app.documents.length; i++) {
                                                openName = String(app.documents.item(i).name);
                                                if (windows) openName = openName.toLowerCase();
                                                if (openName === documentName) sameNameCount++;
                                            }
                                            if (sameNameCount !== 1) {
                                                var ambiguity = MTUI.text(
                                                    'Unable to identify the active publication. Close any other open publication with the same name and retry.',
                                                    'Не удалось определить активную публикацию. Закройте другую открытую публикацию с тем же именем и повторите операцию.');
                                                MTJournal.write('ERROR', 'DOCUMENT_CHECK', '', ambiguity);
                                                if (!batchRanges) MTUI.alert(ambiguity, 'MT-Script', true, 'none');
                                                return;
                                            }
                                        }
                                        MTJournal.bind(doc);
                                        perfStart();
                                        
                                        try {
                                            log = MTLog.open(doc, 'MT-TreatEq.jsx', executingPath);
                                            if (!executingPath) fail(tr('Unable to determine the script folder.',
                                                'Не удалось определить папку скрипта.'));
                                            scriptFolder = new File(executingPath).parent;
                                            context = MTSettings.load(scriptFolder);
                                            settings = context.values;

                                            ru = settings.myLanguage === 'Russian';
                                            if (!batchRanges) selection = app.selection;

                                            if (!batchRanges && (!selection || !selection.length)) {
                                                runOutcome = 'CANCELLED';
                                                audit('CANCEL', 'SELECTION', doc.name, 'Нет выделения');
                                                MTUI.alert(MTUI.text('Select text, a text frame, or table cells.',
                                                    'Выделите текст, текстовый фрейм или ячейки таблицы.'), 'MT-Script', false, 'warning');
                                                return;
                                            }

                                            audit('OK', 'SETTINGS', scriptFolder.fsName, 'build=' + BUILD + '; scaleEnabled=' + settings.myScaleFlag +
                                                '; scale=' + settings.myScaleFormula + '; baselineCorrection=' + settings.myBLS +
                                                '; leadingEnabled=' + settings.myLeadingFlag +
                                                '; above=' + settings.myAlfaFormula + '; below=' + settings.myBetaFormula +
                                                '; disableWrap=' + settings.myDisableTextWrap);
                                            perfPhase('collect_selection');
                                            openProgress(0, MTUI.text('Collecting the text selection...', 'Сбор выделенного текста...'));
                                            if (!cancelRequested) {
                                                if (batchRanges) batchRangeErrors = collectBatchRanges();
                                                else collectSelection(selection);
                                            }
                                            if (cancelRequested) {
                                                runOutcome = 'CANCELLED';
                                                results = equations;
                                                showReport = true;
                                                audit('CANCEL', 'SELECTION', doc.name, 'User cancelled selection scan');
                                            } else {
                                            
                                                if (!batchRanges && !ranges.length) {
                                                    runOutcome = 'CANCELLED';
                                                    audit('CANCEL', 'SELECTION', doc.name, 'Нет допустимого текстового диапазона');
                                                    MTUI.alert(MTUI.text('Select text. A text cursor or a selected graphic is not a text range.',
                                                        'Выделите текст. Текстовый курсор или выбранное изображение не являются диапазоном текста.'
                                                        ), 'MT-Script', false, 'warning');
                                                    return;
                                                }
                                                audit('INFO', 'PLAN', doc.name, 'ranges=' + ranges.length + '; candidates=' + equations.length +
                                                    '; filtered=' + filtered);
                                                ranges.length = 0;
                                                rangeSeen = itemSeen = graphicSeen = null;
                                                selection = null;
                                                remember(app.scriptPreferences, 'enableRedraw', false);
                                                // В CS4 единицы скрипта берутся из настроек документа. Обе его линейки
                                                // переключаются в пункты ниже и восстанавливаются имеющимся механизмом.
                                                if (!mtIsCS4) {
                                                    remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
                                                }
                                                remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
                                                remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
                                                treat();
                                                showReport = true;
                                            }
                                        } catch (e) {
                                            logTreatError('RUN', e);
                                            fatal = e;
                                            runOutcome = 'FAILED';
                                            showReport = true;
                                            notes.push(tr('Processing stopped: ', 'Обработка остановлена: ') + errorText(e));
                                            if (log) log.attempt('ERROR', 'RUN', doc.name, MTLog.errorInfo(e));
                                        } finally {
                                            if (rangeSeen) {
                                                ranges.length = 0;
                                                rangeSeen = itemSeen = graphicSeen = null;
                                                selection = null;
                                            }
                                            perfPhase('restore');
                                            restoreAll();
                                            perfPhase('record_results');
                                            for (i = 0; i < results.length; i++) {
                                                if (results[i].layoutApplied && !results[i].finalized)
                                                    results[i].errors.push(tr('Primary layout was applied, but final spacing did not complete.',
                                                        'Основное оформление применено, но итоговая обработка интервалов не завершена.'));
                                                if (results[i].skipped) skip++;
                                                else if (!results[i].done && cancelRequested) pending++;
                                                else if (!results[i].done || results[i].errors.length) bad++;
                                                else ok++;
                                            }
                                            var resultCode = runOutcome === 'OK' && (bad || batchRangeErrors) ? 'PARTIAL' : runOutcome;
                                            var errorCount = bad + batchRangeErrors + (fatal ? 1 : 0), skippedCount = skip + filtered;
                                            if (batchRanges) {
                                                app.scriptArgs.setValue('MT.TreatEq.Result',
                                                    [resultCode, ok, errorCount, skippedCount, pending].join('|'));
                                            }
                                            if (log) finishProblem = log.attempt('END', 'RUN', doc.name, 'result=' + resultCode +
                                                '; successful=' + ok + '; errors=' + errorCount + '; skipped=' + skippedCount + '; pending=' + pending);
                                            if (!batchRanges && finishProblem && !(fatal && fatal.mtLogFailure))
                                                MTUI.alert(MTUI.display(finishProblem), 'MT-Script', true);
                                            if (perfRun) perfReport('PERF_TREAT_EQ', doc.name,
                                                'result=' + resultCode + '; candidates=' + results.length + '; successful=' + ok +
                                                    '; failed=' + errorCount + '; skipped=' + skippedCount + '; pending=' + pending);
                                        }
                                        if (!batchRanges && showReport) report(!!fatal);
                                    }
                                    if (startupError) {
                                        MTJournal.error('DO_SCRIPT', startupError);
                                        // До main() проверка экземпляра публикации CS4 не выполнялась.
                                        if (!mtIsCS4 && app.documents.length) {
                                            var failureLog = MTLog.open(app.activeDocument, 'MT-TreatEq.jsx', executingPath);
                                            failureLog.write('ERROR', 'DOSCRIPT', executingPath, MTLog.errorInfo(startupError));
                                            failureLog.write('END', 'RUN', executingPath, 'result=FAILED');
                                        }
                                    } else main();
                                }
                            ).apply(this, arguments);
                        } catch (LogUnhandled) {
                            MTJournal.error('UNHANDLED_OPERATION', LogUnhandled);
                            throw LogUnhandled;
                        } finally {
                            MTJournal.finish();
                        }
                    }

                    /**
                     * Формирует короткое сообщение об ошибке запуска через doScript из текста ошибки, number, line и fileName.
                     * Работает вне тела основной Undo-операции и не добавляет исходный код или стек.
                     */
                    function startupErrorInfo(error) {

                        function property(value, name) {
                            try {
                                return value[name];
                            } catch (_) {
                                return null;
                            }
                        }
                        var message = property(error, 'message'),
                            result = message ? String(message) : String(error);
                        var names = ['number', 'line', 'fileName'],
                            i, value;
                        for (i = 0; i < names.length; i++) {
                            value = property(error, names[i]);
                            if (value !== null && value !== undefined && String(value) !== '')
                                result += '\n' + names[i] + ': ' + String(value);
                        }
                        return result;
                    }

                    // Capture the JSX path before doScript changes the current script context.
                    // Pass it explicitly: doScript may execute the function without its outer closure.
                    var executingPath = '',
                        batchRequested = app.scriptArgs.isDefined('MT.TreatEq.BatchRanges') &&
                            app.scriptArgs.getValue('MT.TreatEq.BatchRanges') === '1',
                        usePathURI = batchRequested || (mtHostVersion >= 6 && mtHostVersion < 9);
                    try {
                        if ($.fileName) {
                            // Сохраняем URI, когда путь передаётся во вложенный запуск.
                            var scriptFile = new File($.fileName);
                            if (!batchRequested || scriptFile.exists)
                                executingPath = usePathURI ? scriptFile.fullName : scriptFile.fsName;
                        }
                    } catch (_) {}
                    if (!executingPath) {
                        try {
                            executingPath = usePathURI ? app.activeScript.fullName : new File(app.activeScript).fsName;
                        } catch (_) {}
                    }
                    if (batchRequested) {
                        app.scriptArgs.setValue('MT.TreatEq.Result', 'FAILED|0|1|0|0');
                        // The caller already runs this script synchronously after placement.
                        run(executingPath, null, true);
                        return;
                    }
                    try {
                        if (mtHostVersion >= 6 && mtHostVersion < 9) {
                            // Во вложенном вызове doScript старые версии могут терять
                            // позиционные параметры. Передаём путь через ScriptArg и сохраняем
                            // исходный режим Undo, чтобы всю операцию можно было отменить целиком.
                            if (!executingPath || !new File(executingPath).exists) {
                                // fullName сохраняет URI-экранирование имени скрипта.
                                executingPath = app.activeScript.fullName;
                            }
                            if (!executingPath || !new File(executingPath).exists) {
                                throw Error('MT-TreatEq.jsx: missing script path / не указан путь скрипта.');
                            }
                            app.scriptArgs.save();
                            try {
                                app.scriptArgs.setValue('MT.Legacy.TreatEq.ScriptPath', executingPath);
                                app.doScript(run, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, 'MT-TreatEq.jsx');
                            } finally {
                                app.scriptArgs.restore();
                            }
                        } else {
                            app.doScript(run, ScriptLanguage.JAVASCRIPT, [executingPath], UndoModes.ENTIRE_SCRIPT, 'MT-TreatEq.jsx');
                        }
                    } catch (error) {
                        MTRememberUIError(error);
                        var startupMessage = startupErrorInfo(error) + '\n' + executingPath;
                        var uiStartupMessage = MTUI.errorText(error) + '\n' + executingPath;
                        try {
                            run(executingPath, error);
                        } catch (logError) {
                            startupMessage += '\n' + startupErrorInfo(logError);
                            uiStartupMessage += '\n' + MTUI.errorText(logError);
                        }
                        MTUI.alert(uiStartupMessage, 'MT-Script', true);
                    }
                })();
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTJournal.finish();
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

