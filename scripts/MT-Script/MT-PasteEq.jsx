/*
Единая модель INI, 3 октября 2026. Глобальный файл сохраняет только MT-Dialog.
Общие настройки меняет MT-Dialog; дополнительные ключи операции сохраняются только локально.
MT-PasteEq.jsx — Общие настройки только читаются; папка в локальном INI; 3 октября 2026.
Актуальная автономная версия комплекта на основе 111.zip. Комментарии описывают входные данные,
результат, изменения состояния и обработку ошибок каждой функции. Исполняемые функции из MT-Common
не загружаются.
*/
#target "InDesign"
#include "MT-PublicationLog.jsxinc"

/* MT-PasteEq.jsx — standalone ExtendScript (ES3).
   Source baseline: 111.zip; settings contract: the updated MT-Dialog.
   Usage: save the document at least once, then select text, text frames or cells.
   Each file is checked for native MTEF before creating a frame. Failed checks retain the tag.
   mt-script.log is written beside the document; over 100 MiB it rotates to mt-script.bak.
   A cursor alone never expands the scope. Nested tables and selected anchors are included.
   Reads global and local mtscript.ini settings in the current or legacy format.
   Selection only. No version/license/EXE gates; no external executable includes.
   Text/table/anchor ranges are collected before any document mutation.
   Baseline readers revised 2026-10-03: EPS header, WMF type=0, GIF 16-bit pixels.
   GIF pixels are converted to points using actual vertical PPI before scaling.
   Baseline and leading are applied only to INLINE_POSITION; other anchor modes are preserved.
   Missing baseline metadata preserves the current anchor offset and adds a report note.
   Multi-graphic groups are reported if individual baseline alignment is ambiguous.
   Document changes form one Undo step. Common settings are read-only. The last folder is stored in the local INI.
   DOM references: https://developer.adobe.com/indesign/dom/api/t/Text/
                   https://developer.adobe.com/indesign/dom/api/a/AnchoredObjectSetting/
*/
(
    
    function(arguments) {
        // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
        var mtHostVersion = parseFloat(app.version);
        var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;


        var MTJournal = (function() {
            var scriptName = 'MT-PasteEq.jsx';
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

                    function run(scriptPath, startupError) {
                        // doScript может создавать новый контекст выполнения. Версию и путь
                        // определяем внутри транзакции, не обращаясь к внешнему замыканию.
                        var runHostVersion = parseFloat(app.version);
                        var mtIsCS4 = runHostVersion >= 6 && runHostVersion < 7;

                        if (runHostVersion >= 6 && runHostVersion < 9 && !scriptPath && !startupError) {
                            scriptPath = app.scriptArgs.getValue('MT.Legacy.PasteEq.ScriptPath');
                            if (!scriptPath) {
                                throw Error('MT-PasteEq.jsx: missing script path / не указан путь скрипта.');
                            }

                            // Ниже исходный код вызывает рабочую функцию через apply(this, arguments).
                            // doScript не передавал позиционных параметров: формируем первый явно.
                            arguments[0] = scriptPath;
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
                        var MTUI = MTCreateUI(new File(scriptPath).parent);
                        function MTUIMessage(value) {
                            var raw = value === null || value === undefined ? '' : String(value), lines = raw.split(/\r\n|\r|\n/), i, j;
                            var known = [
                                ['Open log: ', 'Не удалось открыть журнал: '],
                                ['Write log: ', 'Не удалось записать журнал: '],
                                ['Close log: ', 'Не удалось закрыть журнал: '],
                                ['Cannot create log lock: ', 'Не удалось создать блокировку журнала: '],
                                ['Log record exceeds 100 MiB.', 'Размер записи журнала превышает 100 МиБ.'],
                                ['Cannot remove log backup: ', 'Не удалось удалить резервную копию журнала: '],
                                ['Cannot rotate log: ', 'Не удалось выполнить ротацию журнала: ']
                            ];
                            for (i = 0; i < lines.length; i++)
                                for (j = 0; j < known.length; j++) MTUI.prefix(lines[i], known[j][0], known[j][1]);
                            return MTUI.display(raw);
                        }

                        var MTJournal = (function() {
                            var scriptName = 'MT-PasteEq.jsx';
                            var policyFile = new File(new File(scriptPath).parent.fullName +
                                '/MT-PublicationLog.jsxinc');
                            var logAllows = $.evalFile(policyFile)(scriptPath);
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
                                function(scriptPath, startupError) {
                                    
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

                                    var log = null;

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

                                    function attempt(level, action, subject, detail) {
                                        if (log) log.attempt(level, action, subject, detail);
                                    }

                                    /* Проверка MathType и извлечение MTEF делегированы постоянному MTFileTools.
                                       Путь JSX сохраняется до evalFile, в том числе при запуске через doScript/COM. */
                                    var mtNativeAdapter = null,
                                        mtNativeScriptFile = scriptPath;

                                    /** Загружает общий клиент один раз для этого запуска; MathType разбирается в MTFileTools. */
                                    function mtFileTools() {
                                        if (!mtNativeAdapter) {
                                            var helper = new File(new File(mtNativeScriptFile).parent.fullName + '/MT-FileTools.jsxinc');
                                            if (!helper.exists) throw MTUI.prefix(Error('MTFileTools client not found: ' + helper.fsName), 'MTFileTools client not found: ', 'Клиент MTFileTools не найден: ');
                                            var factory = $.evalFile(helper);
                                            if (!factory || typeof factory.createAdapter !== 'function') throw MTUI.prefix(Error('Invalid MTFileTools client: ' + helper.fsName), 'Invalid MTFileTools client: ', 'Некорректный клиент MTFileTools: ');
                                            mtNativeAdapter = factory.createAdapter(mtNativeScriptFile);
                                        }
                                        return mtNativeAdapter;
                                    }

                                    var MTSettings = (
                                        /**
                                         * Создаёт автономный модуль MTSettings с OWNER=PasteEq, схемой общих параметров и локальным контекстом
                                         * загрузки. Предоставляет чтение настроек и сохранение разрешённого локального пути без внешних include.
                                         */
                                        function() {
                                            var OWNER = "PasteEq";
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
                                             * Выбрасывает локализованную ошибку настроек, добавляя необязательные подробности. Используется для отказа при
                                             * неверном значении, адресе или файловой операции.
                                             */
                                            function fail(en, ru, detail) {
                                                throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")),
                                                en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : ""));
                                            }

                                            /**
                                             * Копирует в новый объект только известные значения по schema. Не копирует неизвестные свойства исходного
                                             * объекта и не пишет INI.
                                             */
                                            function copy(source) {
                                                var result = {},
                                                    i;
                                                for (i = 0; i < schema.length; i++) result[schema[i][2]] = source[schema[i][2]];
                                                return result;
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
                                                    try {
                                                        if (error || typeof result !== "string" || result.length !== f.length)
                                                            fail("Unable to read the complete file", "Не удалось прочитать файл полностью", f.fsName + (error ? "\n" + error : ""));
                                                    } finally {

                                                    }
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
                                                var bytes = ["\xFF\xFE"],
                                                    i, code;
                                                source = String(source);
                                                for (i = 0; i < source.length; i++) {
                                                    code = source.charCodeAt(i);
                                                    bytes.push(String.fromCharCode(code & 255, code >>> 8));
                                                }
                                                return bytes.join("");
                                            }

                                            /**
                                             * Определяет UTF-16LE, UTF-16BE или UTF-8 по BOM либо нулевым первым байтам; без этих признаков использует
                                             * CP1251. Декодирует текст, проверяет целостность UTF-16 и убирает начальный BOM.
                                             */
                                            function readText(file) {
                                                var raw = readBytes(file),
                                                    f, result, encoding = "CP1251",
                                                    skip = 0,
                                                    error, chars, i, little;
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
                                                    for (i = skip; i < raw.length; i += 2) {
                                                        chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i +
                                                                1) << 8) :
                                                            (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
                                                    }
                                                    return chars.join("").replace(/^\uFEFF/, "");
                                                }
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
                                            var current = null,
                                                kitFolder = new File($.fileName).parent;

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
                                             * Формирует исходные локальные ключи согласно OWNER: папку, параметры нумерации, конвертации или экспорта. Для
                                             * OWNER, которому отдельные ключи не назначены, возвращает пустой объект.
                                             */
                                            function ownDefaults(target, values) {
                                                var folder = documentFolder(target),
                                                    equations = folder.fullName + '/Equations';
                                                if (OWNER === 'RenameEqn' || OWNER === 'UnembedEq') return {
                                                    Folder: equations,
                                                    FirstNumber: '1',
                                                    Mask: '####'
                                                };
                                                if (OWNER === 'PasteEq') return {
                                                    Folder: folder.fullName
                                                };
                                                if (OWNER === 'NewEq') return {
                                                    Folder: equations
                                                };
                                                if (OWNER === 'Convert') return {
                                                    Format: values.myEPS_WMF,
                                                    PreferencesFile: values.mySetPrefFile
                                                };
                                                if (OWNER === 'WordExport') return {
                                                    MergeTextFrames: '0',
                                                    IncludeFigureText: '0',
                                                    PlaceImagesInText: '0',
                                                    MinimumCharacters: '10'
                                                };
                                                if (OWNER === 'FindChange') return {
                                                    ReturnCode: 'Cancel',
                                                    WindowX: '30',
                                                    WindowY: '50',
                                                    GreekWindowX: '0',
                                                    FindCharCodes: '',
                                                    FindStyle: '0',
                                                    FindSize: '0',
                                                    FindTemplate: '0',
                                                    ReplaceCharCodes: '',
                                                    ReplaceStyle: '1',
                                                    ReplaceSize: '0',
                                                    ReplaceTemplate: '0',
                                                    OtherSize: '0',
                                                    ResetNudge: '0',
                                                    UseGrep: '0',
                                                    ClearEmbellishments: '0',
                                                    ResetSmallLarge: '0',
                                                    ClearOtherSize: '0',
                                                    MathTypePath: '',
                                                    Format: values.myEPS_WMF,
                                                    PreferencesFile: values.mySetPrefFile,
                                                    UserFunctionCount: '7',
                                                    UserFunction1: 'tg',
                                                    UserFunction2: '\\(',
                                                    UserFunction3: ')',
                                                    UserFunction4: '\\[',
                                                    UserFunction5: ']',
                                                    UserFunction6: '{',
                                                    UserFunction7: '}'
                                                };
                                                return {};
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
                                             * Загружает обязательный глобальный INI и переопределения сохранённого документа, создавая или дополняя
                                             * локальный INI собственными ключами операции. Возвращает context с файлами, документом и значениями;
                                             * сохраняет этот context для следующих обращений.
                                             */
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
                                                if (!globalFile.exists && OWNER !== 'Dialog') fail(
                                                    'Global settings are missing. Run MT-Dialog first.',
                                                    'Глобальный mtscript.ini отсутствует. Установите параметры через MT-Dialog и повторите запуск.',
                                                    globalFile.fsName);
                                                var globalDoc = read(globalFile),
                                                    localDoc = read(localFile),
                                                    values = defaults(),
                                                    lines, extras, k, changed = false,
                                                    v;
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
                                                lines = localDoc ? (localDoc.isIni ? localDoc.lines.slice(0) : parse(format(values,
                                                        localDoc)).lines) :
                                                    parse(format(values, globalDoc)).lines;
                                                extras = ownDefaults(target, values);
                                                for (k in extras)
                                                    if (extras.hasOwnProperty(k)) {
                                                        v = localDoc && localDoc.isIni ? get(localDoc, OWNER, k) : undefined;
                                                        if (v === undefined || (k === 'Folder' && !trim(v))) {
                                                            set(lines, OWNER, k, extras[k]);
                                                            changed = true;
                                                        }
                                                    }
                                                if (globalFile.exists && (!localDoc || changed || !localDoc.isIni)) {
                                                    writeBatch([{
                                                        file: localFile,
                                                        text: finish(lines)
                                                    }]);
                                                    localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE',
                                                    localFile);
                                                    localDoc = read(localFile);
                                                }
                                                var context = {
                                                    folder: folder,
                                                    globalFile: globalFile,
                                                    documentFile: localFile,
                                                    document: target,
                                                    values: values
                                                };
                                                current = context;
                                                MTUI.configureNotifications(values, folder, target);
                                                values.myPath = localValue(context, OWNER, 'Folder', localFolder.fullName + '/Equations');
                                                if (OWNER === 'Convert' || OWNER === 'FindChange') {
                                                    v = localValue(context, OWNER, 'Format', values.myEPS_WMF);
                                                    if (!/^\.(eps|wmf|gif)$/i.test(v)) fail('Invalid equation format',
                                                        'Неверный формат формулы', OWNER + '/Format=' + v);
                                                    values.myEPS_WMF = v.toLowerCase();
                                                    values.mySetPrefFile = localValue(context, OWNER, 'PreferencesFile', values.mySetPrefFile);
                                                }
                                                localNotice('OK', 'LOAD_SETTINGS', localFile);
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

                                            /**
                                             * Сохраняет только разрешённые собственные ключи OWNER в локальном INI исходного документа. Проверяет адрес
                                             * назначения, права на ключи и однострочность значений; при отсутствии изменений запись не выполняет.
                                             */
                                            function saveLocal(context, changes) {
                                                if (!context) context = current;
                                                if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
                                                var expected = iniIn(documentFolder(context.document)),
                                                    allowed = ownDefaults(context.document, context.values),
                                                    k, value, changed = false;
                                                if (!sameFile(expected, context.documentFile) || sameFile(expected, context.globalFile))
                                                    fail('Invalid local settings destination', 'Неверный путь локальных настроек');
                                                var previous = read(expected);
                                                if (!previous) {
                                                    context = load(context.folder, context.document);
                                                    previous = read(expected);
                                                }
                                                var lines = previous.isIni ? previous.lines.slice(0) : parse(format(context.values,
                                                    previous)).lines;
                                                for (k in changes)
                                                    if (changes.hasOwnProperty(k)) {
                                                        if (!allowed.hasOwnProperty(k) || (OWNER === 'RenameEqn' && k !== 'Folder'))
                                                            fail('The script cannot change this setting',
                                                                'Скрипту запрещено менять этот параметр', OWNER + '/' + k);
                                                        value = String(changes[k]);
                                                        if (/[\r\n\x00]/.test(value)) fail('Invalid setting value',
                                                            'Значение настройки содержит перевод строки или NUL', OWNER + '/' + k);
                                                        if (get(previous, OWNER, k) !== value) {
                                                            set(lines, OWNER, k, value);
                                                            changed = true;
                                                        }
                                                    }
                                                if (!changed) return;
                                                var output = finish(lines);
                                                if (output !== readText(expected)) writeBatch([{
                                                    file: expected,
                                                    text: output
                                                }]);
                                                localNotice('OK', 'LOCAL_SETTINGS_SAVE', expected);
                                            }

                                            /**
                                             * Удаляет из подготовленного глобального INI известные секции отдельных операций и Equations/Folder.
                                             * Возвращает разобранный очищенный текст для последующего сохранения общих настроек в ветви Dialog.
                                             */
                                            function globalLines(parsed) {
                                                var lines = parsed && parsed.isIni ? parsed.lines : [],
                                                    out = [],
                                                    section = '',
                                                    m, i, key;
                                                for (i = 0; i < lines.length; i++) {
                                                    m = /^\s*\[([^\]]+)\]/.exec(lines[i]);
                                                    if (m) section = trim(m[1]).toLowerCase();
                                                    if (/^(renameeqn|unembedeq|pasteeq|neweq|convert|wordexport|findchange)$/.test(section))
                                                        continue;
                                                    key = /^\s*([^=]+)=/.exec(lines[i]);
                                                    if (section === 'equations' && key && trim(key[1]).toLowerCase() === 'folder') continue;
                                                    out.push(lines[i]);
                                                }
                                                return parse(finish(out));
                                            }

                                            /**
                                             * Разрешает сохранение общих настроек только при OWNER=Dialog. Проверяет локальный адрес и существующие
                                             * настройки, затем одной writeBatch записывает глобальный и локальный INI и обновляет значения context.
                                             */
                                            function save(context, values) {
                                                if (OWNER !== 'Dialog') fail('Only MT-Dialog can save common settings',
                                                    'Общие настройки сохраняет только MT-Dialog');
                                                var localFile = iniIn(documentFolder(context.document));
                                                if (!sameFile(localFile, context.documentFile) || sameFile(localFile, context.globalFile))
                                                    fail('Invalid settings destination', 'Неверный путь настроек');
                                                var globalDoc = read(context.globalFile),
                                                    localDoc = read(localFile);
                                                merge(globalDoc, defaults(), context.globalFile);
                                                merge(localDoc, defaults(), localFile);
                                                writeBatch([{
                                                    file: context.globalFile,
                                                    text: format(values, globalLines(globalDoc))
                                                }, {
                                                    file: localFile,
                                                    text: format(values, localDoc)
                                                }]);
                                                context.values = copy(values);
                                                localNotice('OK', 'DIALOG_SETTINGS_SAVE', localFile);
                                            }

                                            /**
                                             * Проверяет, что каждый элемент записи направлен только в MTGate/MTGate.ini рядом с комплектом, и передаёт его
                                             * во внутреннюю writeBatch. В текущем сценарии этого скрипта внешний протокол через этот метод не
                                             * записывается.
                                             */
                                            function writeProtocol(items) {
                                                var gate = new File(kitFolder.fullName + '/MTGate/MTGate.ini'),
                                                    i;
                                                for (i = 0; i < items.length; i++)
                                                    if (!sameFile(items[i].file, gate))
                                                        fail('Only MTGate protocol can be written here',
                                                            'Здесь разрешена запись только протокола MTGate', items[i].file.fsName);
                                                writeBatch(items);
                                            }
                                            return {
                                                load: load,
                                                save: save,
                                                saveLocal: saveLocal,
                                                localValue: localValue,
                                                context:
                                                    /**
                                                     * Возвращает сохранённый context последней загрузки настроек. Новый документ и новые файлы самостоятельно не
                                                     * выбирает.
                                                     */
                                                    function() {
                                                        return current;
                                                    },
                                                defaults: defaults,
                                                copy: copy,
                                                number: number,
                                                parse: parse,
                                                get: get,
                                                merge: merge,
                                                read: read,
                                                readText: readText,
                                                readBytes: readBytes,
                                                utf16LEBytes: utf16LEBytes,
                                                writeBatch: writeProtocol
                                            };

                                        })();
                                    // All runtime functions are local to this script; no MT-Common / MT-Load calls.
                                    var title = 'MT-PasteEq';
                                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                                    var doc, settings, context, progress = null,
                                        cancelRequested = false,
                                        cancelAvailable = true,
                                        preparationSteps = 0,
                                        ranges = [];
                                    var rangeSeen = {},
                                        itemSeen = {};
                                    var notes = [],
                                        results = [],
                                        restored = [],
                                        scriptFolder;

                                    /**
                                     * Выбирает русский или английский вариант текста по рабочему флагу ru, который уточняется после загрузки
                                     * настроек. Переданные строки не изменяет.
                                     */
                                    function tr(en, russian) {
                                        var original = ru ? russian : en;
                                        return en.length < 8 || russian.length < 8 ? original : MTUI.record(original, en, russian);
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
                                     * Возвращает false для null, undefined и isValid=false, а для остальных значений — true. Это предварительная
                                     * проверка доступности, не проверка поддержки всех свойств DOM.
                                     */
                                    function valid(o) {
                                        return o !== null && o !== undefined && o.isValid !== false;
                                    }

                                    /**
                                     * Проверяет доступность DOM-объекта и разрешает его через getElements()[0], когда метод поддерживается. Пустой
                                     * или недоступный результат сообщает как ошибку, чтобы не использовать undefined вместо выбранного текста.
                                     */
                                    function concrete(o) {
                                        if (!valid(o)) throw new Error(tr('The object is no longer available.', 'Объект больше недоступен.'));
                                        if (!o.getElements) return o;
                                        var resolved = o.getElements();
                                        if (!resolved || !resolved.length || !valid(resolved[0]))
                                            throw new Error(tr('Unable to resolve the selected object: ',
                                                'Не удалось получить выбранный объект: ') + kind(o));
                                        return resolved[0];
                                    }

                                    /**
                                     * Безопасно получает элемент текстовой коллекции по обычному или отрицательному индексу. Проверяет границы,
                                     * пробует индексное обращение и item(), затем разрешает действующий объект через concrete; отсутствующий
                                     * элемент возвращает null.
                                     */
                                    function collectionItem(collection, index) {
                                        if (!collection) return null;
                                        var count = Number(collection.length),
                                            value;
                                        if (index < 0 && isFinite(count)) index += count;
                                        if (index < 0 || (isFinite(count) && index >= count)) return null;
                                        value = optional(collection, index);
                                        if (!valid(value) && collection.item) value = collection.item(index);
                                        return valid(value) ? concrete(value) : null;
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
                                     * Делает массив конкретных ссылок из коллекции DOM или массива. Отсутствующую коллекцию превращает в пустой
                                     * массив; оригинальный состав коллекции не меняет.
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
                                        text = concrete(text);
                                        var sourceKind = kind(text),
                                            points = optional(text, 'insertionPoints'),
                                            nested;
                                        if (!points) {
                                            nested = collectionItem(optional(text, 'texts'), 0);
                                            if (nested) {
                                                text = nested;
                                                points = optional(text, 'insertionPoints');
                                            }
                                        }
                                        var first = collectionItem(points, 0),
                                            last = collectionItem(points, -1);
                                        if (!first || !last)
                                            throw new Error(tr('Unable to obtain the text selection boundaries: ',
                                                'Не удалось получить границы выделенного текста: ') + sourceKind);

                                        var owner = ownerOf(first),
                                            start = offset(first, owner),
                                            end = offset(last, owner);
                                        if (key(owner) !== key(ownerOf(last)) || !isFinite(start) || !isFinite(end) || end < start)
                                            throw new Error(tr('Invalid text selection boundaries.',
                                                'Некорректные границы выделенного текста.'));
                                        return {
                                            owner: owner,
                                            ownerKey: key(owner),
                                            start: start,
                                            end: end
                                        };
                                    }

                                    /**
                                     * Восстанавливает единый Text по owner и полуинтервалу start/end, затем разрешает его через collectionItem.
                                     * При недоступном тексте сообщает контейнер и границы, не расширяя область поиска.
                                     */
                                    function rangeText(r) {
                                        // A Characters range is a multi-object specifier. Resolve its single Text span
                                        // before calling findGrep(), reading contents or removing the whole tag.
                                        var span = r.owner.characters.itemByRange(r.start, r.end - 1);
                                        var text = collectionItem(optional(span, 'texts'), 0);
                                        if (!text) throw new Error(tr('Unable to obtain the selected text range: ',
                                                'Не удалось получить выделенный текстовый диапазон: ') + r.ownerKey + '; ' + r.start +
                                            ':' + r.end);
                                        return text;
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
                                            addText(cells[i]);
                                        }
                                    }

                                    /**
                                     * Добавляет в очередь текст выбранного диапазона, фрейма, контура, ячейки или сноски; Table/Row/Column
                                     * разворачивает через addCells. Нетекстовый тип заносит в notes; отдельный курсор не становится областью всей
                                     * публикации.
                                     */
                                    function addSelection(o) {
                                        var n = kind(o);
                                        if (/^(Table|Row|Column)$/.test(n)) addCells(o);
                                        else if (/^(Cell|TextFrame|EndnoteTextFrame|TextPath|Footnote|Endnote|Story|XmlStory)$/.test(n))
                                            addText(o);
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
                                     * Обходит принятый привязанный объект или группу, добавляя встреченные текстовые фреймы в ranges. Использует
                                     * itemSeen, чтобы один контейнер не обойти дважды; существующую графику не собирает.
                                     */
                                    function collectItem(item) {
                                        var id = '$' + key(item),
                                            n = kind(item),
                                            a, g, name, i;
                                        if (itemSeen[id]) return;
                                        itemSeen[id] = true;
                                        if (/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(n)) {
                                            addText(item);
                                            return;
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
                                     * Разрешает явное выделение в текстовые диапазоны и дополняет очередь вложенными таблицами, сносками и
                                     * текстовыми привязанными объектами. Каждый вложенный объект допускается только по своему маркеру внутри уже
                                     * принятого диапазона.
                                     */
                                    function collectSelection(selection) {
                                        var i, j, a, r, t, anchor, roots;
                                        for (i = 0; i < selection.length; i++) {
                                            if (preparationCancelled()) return;

                                            if (!valid(selection[i])) throw new Error(tr('The selected object is unavailable.',
                                                'Выбранный объект недоступен.'));
                                            roots = selection[i].getElements ? selection[i].getElements() : [selection[i]];
                                            if (!roots || !roots.length) throw new Error(tr('Unable to resolve the selection.',
                                                'Не удалось получить выделение.'));
                                            for (j = 0; j < roots.length; j++) {

                                                if (!valid(roots[j])) throw new Error(tr('The selected object is unavailable.',
                                                    'Выбранный объект недоступен.'));
                                                audit('INFO', 'SELECTION_ITEM', kind(roots[j]), 'selectionIndex=' + i + '; objectIndex=' + j);
                                                addSelection(roots[j]);
                                            }
                                        }
                                        // The queue grows only from tables, footnotes and anchors INSIDE an admitted range.
                                        for (i = 0; i < ranges.length; i++) {
                                            if (preparationCancelled()) return;
                                            r = ranges[i];
                                            
                                            t = rangeText(r);

                                            a = list(optional(t, 'tables'));
                                            for (j = 0; j < a.length; j++)
                                                if (contains(r, a[j].storyOffset)) addCells(a[j]);
                                            a = list(optional(t, 'footnotes'));
                                            for (j = 0; j < a.length; j++)
                                                if (contains(r, a[j].storyOffset)) addText(a[j]);
                                            a = list(optional(t, 'allPageItems'));
                                            for (j = 0; j < a.length; j++) {
                                                if (preparationCancelled()) return;
                                                anchor = anchorOf(a[j]);
                                                if (anchor && contains(r, anchor.character.insertionPoints.item(0))) collectItem(a[j]);
                                            }
                                        }
                                    }

                                    function errorText(e) {
                                        return MTLog.errorInfo(e);
                                    }

                                    /**
                                     * Добавляет примечание в row.warnings и записывает его в журнал с подписью тега. Само предупреждение не
                                     * добавляет ошибку в row.errors.
                                     */
                                    function warn(row, s) {
                                        row.warnings.push(s);
                                        audit('WARN', 'EQUATION', rowLabel(row), s);
                                    }

                                    function rowLabel(row) {
                                        return row.name + ' [' + row.ownerKey + ', ' + row.start + ']';
                                    }

                                    /**
                                     * Выбрасывает Error с указанным текстом, прекращая текущий этап. За учёт ошибки, восстановление среды и отчёт
                                     * отвечает вызывающая процедура.
                                     */
                                    function fail(s) {
                                        throw new Error(s);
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
                                        audit('OK', 'SET_ENVIRONMENT', name, String(value));
                                    }

                                    /**
                                     * Восстанавливает сохранённые свойства среды в обратном порядке, очищает restored и закрывает progress. Ошибки
                                     * восстановления дополняют notes и записываются безопасным методом журнала.
                                     */
                                    function restoreAll() {
                                        for (var i = restored.length - 1; i >= 0; i--) {
                                            try {
                                                restored[i].object[restored[i].name] = restored[i].value;
                                                attempt('OK', 'RESTORE_ENVIRONMENT', restored[i].name, 'Previous value restored');
                                            } catch (e) {
                                                MTJournal.error('RESTORE_ENVIRONMENT', e);
                                                notes.push(tr('Unable to restore ', 'Не удалось восстановить ') + restored[i].name + ': ' +
                                                    errorText(e));
                                                attempt('ERROR', 'RESTORE_ENVIRONMENT', restored[i].name, errorText(e));
                                            }
                                        }
                                        restored = [];
                                        closeProgress();
                                    }

                                    function closeProgress() {
                                        var window = progress;
                                        progress = null;
                                        if (window) try {
                                            window.close();
                                        } catch (e) {
                                            MTJournal.error('PROGRESS_CLOSE', e);
                                            notes.push(errorText(e));
                                            attempt('WARN', 'PROGRESS_CLOSE', title, errorText(e));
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

                                    /**
                                     * При включённом myCP и ненулевом объёме создаёт palette со шкалой прогресса. Сбой создания интерфейса
                                     * закрывает частичное окно и оставляет обработку без индикатора.
                                     */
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
                                        } catch (e) {
                                            MTJournal.error('PROGRESS_UPDATE', e);
                                            closeProgress();
                                        }
                                    }

                                    /**
                                     * Читает весь исходный файл в BINARY, проверяя начало чтения, размер, ошибки и закрытие. Возвращает двоичную
                                     * строку либо исходную ошибку; Unicode-декодирование не выполняется.
                                     */
                                    function binary(file) {
                                        var expectedLength;
                                        var f = new File(file.fullName),
                                            data, problem = null;
                                        f.encoding = 'BINARY';
                                        
                                        if (!f.open('r')) fail(tr('Unable to open file: ', 'Не удалось открыть файл: ') + f.fsName + '\n' + f.error);
                                        try {
                                            f.encoding = 'BINARY';
                                            expectedLength = f.length;
                                            if (expectedLength > 16 * 1024 * 1024) {
                                                var sizeError = new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName);
                                                sizeError.mtftCode = 'FILE_LIMIT';
                                                throw sizeError;
                                            }
                                            if (!f.seek(0, 0)) fail('Seek: ' + f.fsName + '\n' + f.error);
                                            data = (expectedLength > 0 ? f.read(expectedLength) : '');
                                            try {
                                                if (f.error || typeof data !== 'string' || data.length !== f.length || data.length !== expectedLength)
                                                    fail(tr('Unable to read the complete file: ', 'Не удалось прочитать файл полностью: ') + f.fsName + '\n' + f.error);
                                            } finally {
                                                // Сохраняются и неполные bytes; исходная ошибка чтения уже проверена.
                                                
                                            }
                                        } catch (e) {
                                            // Сохраняет первичную причину до исходного finally; поле problem заполняется как прежде.
                                            try {
                                                MTJournal.error('BINARY_READ', e);
                                            } catch (ignoredLogFailure) {}
                                            problem = e;
                                        } finally {
                                            try {
                                                if (!f.close() && !problem) problem = new Error('Close: ' + f.fsName + '\n' + f.error);
                                            } catch (closeFailure) {
                                                if (!problem) problem = closeFailure;
                                            }
                                        }
                                        if (problem) throw problem;
                                        return data;
                                    }

                                    /**
                                     * Получает baseline точного снимка через MTFileTools в совместимом режиме legacy.
                                     * Отсутствие метаданных возвращает null, повреждённая структура вызывает ошибку до создания фрейма.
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

                                    /**
                                     * Читает конкретный файл заново, проверяет контейнер и MTEF, сохраняет определённый по байтам формат в row и
                                     * извлекает baseline из тех же данных. Отказ происходит до создания фрейма.
                                     */
                                    function fileBaseline(file, row) {
                                        
                                        audit('BEGIN', 'MATHTYPE_CHECK', file.fsName, 'Read file and validate MTEF');
                                        var data = binary(file),
                                            info = mtFileTools().inspect(data, false, file.fsName);
                                        if (!info.extension) fail(tr('Not a MathType equation: ', 'Файл не является формулой MathType: ') + file.fsName + '\n' + info.reason);
                                        audit('OK', 'MATHTYPE_CHECK', file.fsName, 'format=' + info.extension + '; ' + info.reason);
                                        if (row) row.format = info.extension;
                                        return baselineFromData(data, info.extension);
                                    }

                                    /**
                                     * Для уже размещённой строки пытается получить baseline из внешней связи; встроенная или отсутствующая связь
                                     * даёт null. Устаревшую связь обновляет и заново получает graphic из фрейма; сбой превращает в предупреждение.
                                     */
                                    function currentBaseline(row) {
                                        var link = optional(row.graphic, 'itemLink'),
                                            f, value;
                                        if (!valid(link)) return null;
                                        try {
                                            if (link.status === LinkStatus.LINK_EMBEDDED) return null;
                                            f = new File(link.filePath);
                                            if (!f.exists) return null;
                                            if (link.status === LinkStatus.LINK_OUT_OF_DATE) {
                                                link.update();
                                                row.graphic = concrete(row.frame.graphics.item(0));
                                            }
                                            value = fileBaseline(f, row);
                                            return value;
                                        } catch (e) {
                                            MTJournal.error('CURRENT_BASELINE', e);
                                            warn(row, errorText(e));
                                            return null;
                                        }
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
                                     * Применяет встроенный алгоритм TreatEq к одной размещённой формуле: проверяет фрейм и привязку, задаёт
                                     * обтекание и масштаб, подгоняет фрейм и при строчной привязке рассчитывает baseline и интерлиньяж.
                                     * knownBaseline позволяет использовать уже прочитанные метаданные; полное основное оформление отмечает
                                     * layoutApplied.
                                     */
                                    function applyEquation(row, knownBaseline) {

                                        row.stage = 'MATHTYPE_CHECK';
                                        var verifiedBaseline = knownBaseline === undefined ? currentBaseline(row) : knownBaseline;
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
                                        raw = knownBaseline === undefined ? verifiedBaseline : knownBaseline;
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
                                        audit('OK', 'TEXT_WRAP', rowLabel(row), 'disabled=' + settings.myDisableTextWrap);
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
                                        frame.fit(FitOptions.FRAME_TO_CONTENT);
                                        audit('OK', 'FIT_FRAME', rowLabel(row), 'scale=' + scale);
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
                                        
                                        if (key(anchorFrame) !== key(frame)) groupCorrection = Number(anchorFrame.geometricBounds[2]) - Number(
                                            frame.geometricBounds[2]);
                                        if (raw !== null) {
                                            baseline = (raw - settings.myBLS) * Math.abs(scale) / 100;
                                            anchorFrame.anchoredObjectSettings.anchorYoffset = -(baseline + groupCorrection);
                                            anchor.character.baselineShift = 0;
                                            anchor.character.position = Position.NORMAL;
                                            audit('OK', 'BASELINE', row.source || row.path || row.name, 'format=' + row.format +
                                                '; baselinePt=' + raw +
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
                                        row.layoutApplied = true;
                                        audit('OK', 'LAYOUT', rowLabel(row), 'anchorYoffset=' + anchorFrame.anchoredObjectSettings.anchorYoffset + '; applyLeading=' + settings.myLeadingFlag);
                                    }

                                    /**
                                     * Перекомпоновывает документ, уточняет нижний отступ успешно оформленных строк по числу строк абзаца и
                                     * выполняет повторную перекомпоновку. Ошибки дополняют row.errors; finalized ставит только после успешного
                                     * завершения для строк без ошибок.
                                     */
                                    function finishSpacing(rows) {
                                        var i, anchor, single, paragraph;
                                        if (!rows.length) return;
                                        
                                        try {
                                            doc.recompose();
                                            audit('OK', 'RECOMPOSE', doc.name, '');
                                        } catch (e) {
                                            MTJournal.error('RECOMPOSE', e);
                                            if (e.mtLogFailure) throw e;
                                            audit('ERROR', 'RECOMPOSE', doc.name, errorText(e));
                                            for (i = 0; i < rows.length; i++)
                                                if (rows[i].layoutApplied) rows[i].errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                                                    errorText(e));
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
                                                audit('OK', 'FINAL_SPACING', rowLabel(rows[i]), 'singleLine=' + single + '; wrapDisabled=' +
                                                    settings.myDisableTextWrap);
                                            } catch (e) {
                                                MTJournal.error('FINAL_SPACING', e);
                                                if (e.mtLogFailure) throw e;
                                                rows[i].errors.push(tr('Final spacing: ', 'Итоговый интервал: ') + errorText(e));
                                                audit('ERROR', 'FINAL_SPACING', rowLabel(rows[i]), errorText(e));
                                            }
                                        }
                                        
                                        try {
                                            doc.recompose();
                                            for (i = 0; i < rows.length; i++)
                                                if (rows[i].layoutApplied && !rows[i].errors.length) rows[i].finalized = true;
                                            audit('OK', 'RECOMPOSE', doc.name, 'Final spacing complete');
                                        } catch (e) {
                                            MTJournal.error('RECOMPOSE', e);
                                            if (e.mtLogFailure) throw e;
                                            audit('ERROR', 'RECOMPOSE', doc.name, errorText(e));
                                            for (i = 0; i < rows.length; i++)
                                                if (rows[i].layoutApplied) rows[i].errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                                                    errorText(e));
                                        }
                                    }

                                    /**
                                     * Ищет в ranges теги <<Eqn<цифры>.eps/.wmf/.gif>> через findGrep, дополнительно проверяет точные границы и
                                     * исключает повторы. Восстанавливает пользовательские GREP-параметры и сортирует найденные теги от конца
                                     * каждого контейнера к началу.
                                     */
                                    function findTags() {
                                        var prefs = app.findGrepPreferences.properties,
                                            options = app.findChangeGrepOptions.properties;
                                        var hits = [],
                                            seen = {},
                                            i, j, a, d, m, id, optionNames, old;
                                        try {
                                            app.findGrepPreferences = NothingEnum.NOTHING;
                                            app.findGrepPreferences.findWhat = '(?i)<<Eqn[0-9]+\\.(eps|wmf|gif)>>';
                                            // Search only explicit ranges. Footnote text is added separately by its marker.
                                            optionNames = ['includeFootnotes', 'includeHiddenLayers', 'includeMasterPages'];
                                            for (i = 0; i < optionNames.length; i++) app.findChangeGrepOptions[optionNames[i]] = i !== 0;
                                            for (i = 0; i < ranges.length; i++) {
                                                if (preparationCancelled()) return hits;
                                                a = rangeText(ranges[i]).findGrep();
                                                if (preparationCancelled(true)) return hits;
                                                for (j = 0; j < a.length; j++) {
                                                    if (preparationCancelled()) return hits;
                                                    d = descriptor(a[j]);
                                                    if (d.ownerKey !== ranges[i].ownerKey || d.start < ranges[i].start || d.end > ranges[i].end)
                                                        continue;
                                                    m = /^<<(Eqn[0-9]+\.(?:eps|wmf|gif))>>$/i.exec(String(a[j].contents));
                                                    if (!m) continue;
                                                    id = '$' + d.ownerKey + ':' + d.start + ':' + d.end;
                                                    if (seen[id]) continue;
                                                    seen[id] = true;
                                                    d.name = m[1];
                                                    d.tag = String(a[j].contents);
                                                    d.errors = [];
                                                    d.warnings = [];
                                                    d.done = false;
                                                    hits.push(d);
                                                }
                                            }
                                        } catch (searchError) {
                                            MTJournal.error('FIND_TAGS', searchError);
                                            throw searchError;
                                        } finally {
                                            try {
                                                app.findGrepPreferences = NothingEnum.NOTHING;
                                                app.findGrepPreferences.properties = prefs;
                                            } catch (e) {
                                                MTJournal.error('RESTORE_GREP', e);
                                                notes.push(tr('Unable to restore GREP preferences: ',
                                                    'Не удалось восстановить параметры GREP: ') + errorText(e));
                                                attempt('ERROR', 'RESTORE_GREP', title, errorText(e));
                                            }
                                            try {
                                                app.findChangeGrepOptions.properties = options;
                                            } catch (e) {
                                                MTJournal.error('RESTORE_SEARCH_OPTIONS', e);
                                                notes.push(tr('Unable to restore search options: ',
                                                    'Не удалось восстановить параметры поиска: ') + errorText(e));
                                                attempt('ERROR', 'RESTORE_SEARCH_OPTIONS', title, errorText(e));
                                            }
                                        }
                                        // Freeze ranges before editing. Reverse offsets avoid skipped adjacent tags.
                                        hits.sort(
                                            /**
                                             * Сортирует теги по ownerKey, а внутри одного контейнера по убыванию start. Это сохраняет границы ещё не
                                             * заменённых тегов при удалении текста.
                                             */
                                            function(a, b) {
                                                return a.ownerKey < b.ownerKey ? -1 : a.ownerKey > b.ownerKey ? 1 : b.start - a.start;
                                            });
                                        return hits;
                                    }

                                    /** Составляет компактный список уже вычисленных границ, не разыменовывая владельцев Story. */

                                    /**
                                     * Описывает рабочую строку через её готовые поля и конкретные Frame/Graphic. Не дублирует полный текст
                                     * одного Story в каждом элементе массива формул; исходные тег и абзац хранятся отдельными входами.
                                     */

                                    /**
                                     * Регистрирует уже известные строки и пути файлов перед общей перекомпоновкой. Это даёт её ошибке
                                     * контекст всего затронутого набора, не выполняя новых операций над графикой или текстом.
                                     */

                                    function placeOne(row, folder) {

                                        perfPhase('check_source');
                                        var file = new File(folder.fullName + '/' + row.name),
                                            frame = null,
                                            g, raw, stage = 'CHECK_SOURCE';
                                        var subject = rowLabel(row) + '; ' + file.fsName;
                                        row.path = file.fsName;
                                        
                                        try {
                                            audit('BEGIN', 'PLACE_EQUATION', subject, row.tag);
                                            if (!file.exists) fail(tr('File not found: ', 'Файл не найден: ') + file.fsName);
                                            if (String(rangeText(row).contents) !== row.tag) fail(tr('The tag changed before placement.',
                                                'Тег изменился до размещения.'));
                                            perfPhase('read_baseline');
                                            stage = 'MATHTYPE_CHECK';
                                            raw = fileBaseline(file, row);
                                            perfPhase('create_frame');
                                            stage = 'CREATE_FRAME';
                                            // The source tag is intact until placement and layout both succeed.
                                            frame = row.owner.insertionPoints.item(row.end).rectangles.add();
                                            row.frame = frame;
                                            
                                            frame.strokeWeight = 0;
                                            frame.fillColor = doc.swatches.item(0);
                                            // В CS4 нет автоподгонки при изменении размеров фрейма. Отключать
                                            // её не требуется; явные операции с размерами остаются в обычном порядке.
                                            if (!mtIsCS4) {
                                                frame.frameFittingOptions.autoFit = false;
                                            }
                                            frame.geometricBounds = [0, 0, 10, 10];
                                            frame.anchoredObjectSettings.anchoredPosition = AnchorPosition.INLINE_POSITION;
                                            frame.anchoredObjectSettings.anchorYoffset = 0;
                                            audit('OK', stage, subject, 'frameId=' + frame.id);
                                            perfPhase('place_file');
                                            stage = 'IMPORT_FILE';
                                            frame.place(file, false);
                                            if (frame.graphics.length !== 1) fail(tr('The file did not produce one graphic.',
                                                'Файл не создал единственное изображение.'));
                                            g = concrete(frame.graphics.item(0));
                                            row.graphic = g;
                                            
                                            audit('OK', stage, subject, 'graphicId=' + g.id);
                                            g.horizontalScale = 100;
                                            g.verticalScale = 100;
                                            perfPhase('format_equation');
                                            stage = 'LAYOUT';
                                            applyEquation(row, raw);
                                            perfPhase('remove_tag');
                                            stage = 'REMOVE_TAG';
                                            rangeText(row).remove();
                                            // Commit before logging: a log failure must not delete an already inserted equation.
                                            row.placed = true;
                                            audit('OK', 'REMOVE_TAG', subject, 'Original tag removed');
                                            audit('OK', 'PLACE_EQUATION', subject, 'frameId=' + frame.id + '; graphicId=' + g.id);
                                        } catch (e) {
                                            perfPhase('recover_item');
                                            MTJournal.error(stage === 'LAYOUT' ? row.stage : stage, e);
                                            row.errors.push(errorText(e));
                                            attempt('ERROR', e.mtLogFailure ? 'LOG_WRITE' : stage, subject, errorText(e));
                                            if (!row.placed) {
                                                row.layoutApplied = false;
                                                if (valid(frame)) {
                                                    try {
                                                        frame.remove();
                                                        attempt('OK', 'REMOVE_TEMP_FRAME', subject, 'Original tag retained');
                                                    } catch (cleanupError) {
                                                        MTJournal.error('REMOVE_TEMP_FRAME', cleanupError);
                                                        row.errors.push(tr('Unable to remove the temporary frame: ',
                                                            'Не удалось удалить временный фрейм: ') + errorText(cleanupError));
                                                        attempt('ERROR', 'REMOVE_TEMP_FRAME', subject, errorText(cleanupError));
                                                    }
                                                }
                                            }
                                            if (e.mtLogFailure) throw e;
                                            if (log && log.error()) throw log.error();
                                        } finally {
                                            row.done = true;
                                        }
                                    }

                                    /**
                                     * Читает последний путь PasteEq/Folder из локального INI. Если папка больше недоступна, пишет предупреждение и
                                     * предлагает папку публикации.
                                     */
                                    function lastEquationFolder() {
                                        var stored = MTSettings.localValue(context, 'PasteEq', 'Folder', doc.filePath.fullName),
                                            folder = new Folder(stored);
                                        if (folder.exists) return folder;
                                        audit('WARN', 'LAST_FOLDER', folder.fsName, 'Folder unavailable; using document folder');
                                        return new Folder(doc.filePath.fullName);
                                    }

                                    function rememberEquationFolder(folder) {
                                        MTSettings.saveLocal(context, {
                                            Folder: folder.fullName
                                        });
                                        audit('OK', 'REMEMBER_FOLDER', folder.fsName, '[PasteEq] Folder in local mtscript.ini');
                                    }

                                    /**
                                     * Предлагает последнюю папку формул, сохраняет выбор в локальном INI, находит теги и размещает каждый через
                                     * placeOne с индикатором. Затем уточняет интервалы; отмена выбора папки возвращает false.
                                     */
                                    function paste() {
                                        perfPhase('folder_dialog');
                                        var folder = Folder.selectDialog(MTUI.text('Select the folder containing the equation files',
                                            'Выберите папку с файлами формул'), lastEquationFolder());
                                        if (!folder) {
                                            audit('CANCEL', 'SELECT_FOLDER', title, 'No folder selected');
                                            return false;
                                        }
                                        
                                        perfPhase('save_folder');
                                        audit('OK', 'SELECT_FOLDER', folder.fsName, '');
                                        rememberEquationFolder(folder);
                                        perfPhase('find_tags');
                                        openProgress(0, MTUI.text('Searching for equation tags...', 'Поиск тегов формул...'));
                                        if (cancelRequested) return true;
                                        audit('BEGIN', 'FIND_TAGS', doc.name, 'ranges=' + ranges.length);
                                        results = findTags();
                                        audit(cancelRequested ? 'CANCEL' : 'OK', 'FIND_TAGS', doc.name, 'tags=' + results.length);
                                        if (cancelRequested) return true;
                                        perfPhase('progress');
                                        if (results.length) openProgress(results.length);
                                        for (var i = 0; i < results.length && !cancelRequested; i++) {
                                            // Прогрев ограничен 16 точными снимками. Исходный binary ниже перечитывает файл:
                                            // совпадение только по байтам; после изменения файла старый результат не используется.
                                            if (i % 16 === 0) {
                                                perfPhase('batch_prefetch');
                                                var nativeFiles = [], nativeEnd = Math.min(i + 16, results.length);
                                                for (var nativeIndex = i; nativeIndex < nativeEnd; nativeIndex++) {
                                                    try {
                                                        nativeFiles.push(new File(folder.fullName + '/' + results[nativeIndex].name));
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
                                                stepProgress(i, results.length);
                                                if (cancelRequested) break;
                                            }
                                            placeOne(results[i], folder);
                                            perfPhase('progress');
                                            if (i + 1 < results.length) stepProgress(i + 1, results.length);
                                        }
                                        if (i) {
                                            stepProgress(i, results.length, true);
                                            perfPhase('final_spacing');
                                            finishSpacing(results);
                                        }
                                        if (cancelRequested) audit('CANCEL', 'PROGRESS', doc.name, 'processed=' + i);
                                        return true;
                                    }

                                    /**
                                     * Показывает число найденных тегов, успехов и строк с ошибками, отдельно учитывая размещённые частичные
                                     * результаты. Собирает подробности строк и общие notes в прокручиваемое окно либо показывает короткий alert.
                                     */
                                    function report(hadFatal) {
                                        var ok = 0,
                                            bad = 0,
                                            pending = 0,
                                            partial = 0,
                                            details = [],
                                            i, j, row, label, summary, win, field;
                                        for (i = 0; i < results.length; i++) {
                                            row = results[i];
                                            if (!row.done && cancelRequested) {
                                                pending++;
                                                continue;
                                            }
                                            if (!row.done) row.errors.push(tr('Not processed because execution stopped.',
                                                'Не обработано из-за остановки скрипта.'));
                                            if (row.errors.length) {
                                                bad++;
                                                if (row.placed) partial++;
                                            } else ok++;
                                            label = row.name + (row.ownerKey ? ' [' + row.ownerKey + ', ' + row.start + ']' : ' [ID ' + row.frame.id + ']');
                                            for (j = 0; j < row.errors.length; j++) details.push(label + ': ' + row.errors[j]);
                                            for (j = 0; j < row.warnings.length; j++) details.push(label + ': ' + tr('Note: ', 'Примечание: ') +
                                                row.warnings[j]);
                                        }
                                        summary = tr('Tags found: ', 'Найдено тегов: ') + results.length +
                                            '\n' + tr('Successful: ', 'Успешно: ') + ok + '\n' + tr('With errors: ', 'С ошибками: ') + bad;
                                        if (cancelRequested) {
                                            summary = MTUI.text('Operation cancelled.\n', 'Операция отменена.\n') + summary;
                                            summary += '\n' + MTUI.text('Not processed: ', 'Не обработано: ') + pending;
                                        }
                                        if (partial) summary += '\n' + tr('Of these, placed but not fully formatted: ',
                                            'Из них размещено, но настройки применены не полностью: ') + partial;
                                        for (i = 0; i < notes.length; i++) details.push(notes[i]);
                                        MTUI.notify(MTUIMessage(summary), bad || hadFatal ? (ok || partial ? 'warning' : 'error') : (details.length ? 'warning' : (cancelRequested ? 'info' : (ok ? 'success' : 'info'))));
                                        if (!details.length) {
                                            MTUI.alert(MTUIMessage(summary), 'MT-Script', false, 'none');
                                            return;
                                        }
                                        win = new Window('dialog', 'MT-Script');
                                        win.orientation = 'column';
                                        win.alignChildren = 'fill';
                                        win.add('statictext', undefined, MTUIMessage(summary), {
                                            multiline: true
                                        });
                                        field = win.add('edittext', undefined, MTUIMessage(details.join('\r\n\r\n')), {
                                            multiline: true,
                                            scrolling: true,
                                            readonly: true
                                        });
                                        field.preferredSize = [760, 350];
                                        win.add('button', undefined, MTUI.text('OK', 'ОК'), {
                                            name: 'ok'
                                        });
                                        win.show();
                                    }

                                    /**
                                     * Находит палитру Links или её русское имя Связи и закрывает её, если она существует и видима. Видимость после
                                     * обработки автоматически не восстанавливает.
                                     */
                                    function hideLinksPanel() {
                                        var panel = app.panels.itemByName('Links');

                                        if (!panel.isValid)
                                            panel = app.panels.itemByName('Связи');

                                        if (panel.isValid && panel.visible)
                                            panel.visible = false;
                                    }

                                    /**
                                     * Проверяет открытый документ и непустую явную текстовую область, загружает настройки, скрывает Links и
                                     * временно устанавливает пункты и отключает перерисовку. Выполняет paste, в finally восстанавливает среду и
                                     * дополняет итоговые записи каждой строки, затем показывает отчёт.
                                     */
                                    function main() {
                                        var showReport = false,
                                            fatal = null,
                                            selection, outcome = 'SKIP',
                                            i, row, placed = 0,
                                            failed = 0,
                                            pending = 0;
                                        if (app.documents.length === 0) {
                                            MTJournal.write('CANCEL', 'DOCUMENT_CHECK', '', 'No open document');
                                            MTUI.alert(MTUI.text('No active document. Open a document first.',
                                                'Нет активной публикации. Сначала откройте документ.'), 'MT-Script', true);
                                            return;
                                        }
                                        doc = app.activeDocument;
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
                                                MTUI.alert(ambiguity, 'MT-Script', true, 'none');
                                                return;
                                            }
                                        }
                                        MTJournal.bind(doc);
                                        perfStart();
                                        try {
                                            log = MTLog.open(doc, 'MT-PasteEq.jsx', scriptPath);
                                            audit('INFO', 'SCRIPT_IDENTITY', scriptPath, 'build=2026-10-03-paste-readonly-1; operation=paste');
                                            scriptFolder = new File(scriptPath).parent;
                                            context = MTSettings.load(scriptFolder);
                                            settings = context.values;

                                            ru = settings.myLanguage === 'Russian';
                                            selection = app.selection;
                                            
                                            if (!selection || !selection.length) {
                                                audit('SKIP', 'SELECTION', doc.name, 'No selection');
                                                MTUI.alert(MTUI.text('Select text, a text frame, or table cells.',
                                                    'Выделите текст, текстовый фрейм или ячейки таблицы.'), 'MT-Script', false, 'warning');
                                                return;
                                            }
                                            scriptFolder = new File(scriptPath).parent;
                                            audit('BEGIN', 'LOAD_SETTINGS', scriptFolder.fsName, '');

                                            audit('OK', 'LOAD_SETTINGS', context.globalFile.fsName, 'documentIni=' + (context.documentFile ?
                                                    context.documentFile.fsName : '') +
                                                '; globalExists=' + context.globalFile.exists + '; localExists=' + !!(context.documentFile && context.documentFile.exists) +
                                                '; disableWrap=' + settings.myDisableTextWrap + '; scaleEnabled=' + settings.myScaleFlag +
                                                '; scale=' + settings.myScaleFormula +
                                                '; baselineCorrection=' + settings.myBLS + '; leadingEnabled=' + settings.myLeadingFlag +
                                                '; above=' + settings.myAlfaFormula +
                                                '; below=' + settings.myBetaFormula + '; singleLineEnabled=' + settings.myDopShiftingFlag +
                                                '; singleLineBelow=' + settings.myDopShifting);
                                            perfPhase('collect_selection');
                                            openProgress(0, MTUI.text('Collecting the text selection...', 'Сбор выделенного текста...'));
                                            if (!cancelRequested) collectSelection(selection);
                                            if (cancelRequested) {
                                                outcome = 'CANCEL';
                                                showReport = true;
                                                audit('CANCEL', 'COLLECT_SELECTION', doc.name, 'User cancelled selection scan');
                                            } else {
                                            
                                                audit('OK', 'COLLECT_SELECTION', doc.name, 'selected=' + selection.length + '; ranges=' + ranges.length);
                                                if (!ranges.length) {
                                                    audit('SKIP', 'SELECTION', doc.name, 'No text ranges');
                                                    MTUI.alert(MTUI.text('Select text. A text cursor or a selected graphic is not a text range.',
                                                        'Выделите текст. Текстовый курсор или выбранное изображение не являются диапазоном текста.'
                                                        ), 'MT-Script', false, 'warning');
                                                    return;
                                                }

                                                hideLinksPanel();

                                                remember(app.scriptPreferences, 'enableRedraw', false);
                                                // В CS4 единицы скрипта берутся из настроек документа. Обе его линейки
                                                // переключаются в пункты ниже и восстанавливаются имеющимся механизмом.
                                                if (!mtIsCS4) {
                                                    remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
                                                }
                                                remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
                                                remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
                                                showReport = paste();
                                                outcome = showReport && !cancelRequested ? 'OK' : 'CANCEL';
                                            }
                                        } catch (e) {
                                            MTJournal.error('RUN', e);
                                            fatal = errorText(e);
                                            showReport = true;
                                            outcome = 'ERROR';
                                            notes.push(tr('Processing stopped: ', 'Обработка остановлена: ') + fatal);
                                            attempt('ERROR', 'RUN', doc.name, fatal);
                                        } finally {
                                            perfPhase('restore');
                                            restoreAll();
                                            perfPhase('record_results');
                                            for (i = 0; i < results.length; i++) {
                                                row = results[i];
                                                if (row.placed) placed++;
                                                if (row.placed && row.layoutApplied && !row.finalized && !row.errors.length)
                                                    row.errors.push(tr('Placed, but final spacing did not complete.',
                                                        'Формула размещена, но итоговая обработка интервалов не завершена.'));
                                                if (!row.done) {
                                                    pending++;
                                                    if (cancelRequested) continue;
                                                    row.errors.push(tr('Not processed because execution stopped.',
                                                        'Не обработано из-за остановки скрипта.'));
                                                    row.done = true;
                                                }
                                                if (row.errors.length) failed++;
                                                attempt(row.errors.length ? 'ERROR' : 'OK', 'EQUATION_RESULT', rowLabel(row) + '; ' + (row.path || row.name),
                                                    'placed=' + !!row.placed + '; layout=' + !!row.layoutApplied + '; errors=' + row.errors.join(' | ') + '; warnings=' + row.warnings.join(' | '));
                                            }
                                            for (i = 0; i < notes.length; i++) attempt('WARN', 'RUN_NOTE', doc.name, notes[i]);
                                            if (failed && outcome === 'OK') outcome = 'WITH_ERRORS';
                                            else if (notes.length && outcome === 'OK') outcome = 'WITH_WARNINGS';
                                            attempt('END', 'RUN', doc.name, 'result=' + outcome + '; found=' + results.length + '; placed=' +
                                                placed + '; failed=' + failed + '; pending=' + pending);
                                            if (log && log.error() && !fatal) {
                                                notes.push(errorText(log.error()));
                                                if (!showReport) MTUI.alert(MTUIMessage(MTUI.errorText(log.error())), 'MT-Script', true);
                                                showReport = true;
                                            }
                                            if (perfRun) perfReport('PERF_PASTE_EQ', doc.name,
                                                'result=' + outcome + '; found=' + results.length + '; placed=' + placed +
                                                    '; failed=' + failed + '; pending=' + pending);
                                        }
                                        if (showReport) report(!!fatal);
                                        else MTUI.alert(MTUI.text('Cancelled. No equations were placed or changed.',
                                            'Отменено. Формулы не размещены и не изменены.'), 'MT-Script');
                                    }
                                    if (startupError) {
                                        MTJournal.error('DO_SCRIPT', startupError);
                                        // До main() проверка экземпляра публикации CS4 не выполнялась.
                                        if (!mtIsCS4 && app.documents.length) {
                                            log = MTLog.open(app.activeDocument, 'MT-PasteEq.jsx', scriptPath);
                                            log.write('ERROR', 'DO_SCRIPT', scriptPath, errorText(startupError));
                                            log.write('END', 'RUN', scriptPath, 'result=ERROR');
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

                    // doScript may execute without the outer closure. Pass only the captured path.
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
                    var executingPath = String($.fileName);
                    var MTUI = MTCreateUI(new File(executingPath).parent);
                    function MTUIMessage(value) {
                        var raw = value === null || value === undefined ? '' : String(value), lines = raw.split(/\r\n|\r|\n/), i, j;
                        var known = [
                            ['Open log: ', 'Не удалось открыть журнал: '],
                            ['Write log: ', 'Не удалось записать журнал: '],
                            ['Close log: ', 'Не удалось закрыть журнал: '],
                            ['Cannot create log lock: ', 'Не удалось создать блокировку журнала: '],
                            ['Log record exceeds 100 MiB.', 'Размер записи журнала превышает 100 МиБ.'],
                            ['Cannot remove log backup: ', 'Не удалось удалить резервную копию журнала: '],
                            ['Cannot rotate log: ', 'Не удалось выполнить ротацию журнала: ']
                        ];
                        for (i = 0; i < lines.length; i++)
                            for (j = 0; j < known.length; j++) MTUI.prefix(lines[i], known[j][0], known[j][1]);
                        return MTUI.display(raw);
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
                                throw Error('MT-PasteEq.jsx: missing script path / не указан путь скрипта.');
                            }
                            app.scriptArgs.save();
                            try {
                                app.scriptArgs.setValue('MT.Legacy.PasteEq.ScriptPath', executingPath);
                                app.doScript(run, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, 'MT-PasteEq.jsx');
                            } finally {
                                app.scriptArgs.restore();
                            }
                        } else {
                            app.doScript(run, ScriptLanguage.JAVASCRIPT, [executingPath], UndoModes.ENTIRE_SCRIPT, 'MT-PasteEq.jsx');
                        }
                    } catch (error) {
                        var startupMessage = startupErrorInfo(error) + '\n' + executingPath;
                        try {
                            run(executingPath, error);
                        } catch (logError) {
                            startupMessage += '\n' + startupErrorInfo(logError);
                        }
                        MTUI.alert(MTUIMessage(startupMessage), 'MT-Script', true);
                    }
                })();
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTJournal.finish();
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

