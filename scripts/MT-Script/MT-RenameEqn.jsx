/**
 * MT-RenameEqn.jsx — копирование связанных формул MathType в выбранную папку
 * с последовательными именами Eqn<номер> и перепривязкой размещений InDesign.
 * Формула распознаётся по MTEF в содержимом EPS/WMF/GIF; произвольное исходное имя допустимо.
 * Исходные файлы сохраняются. Уже подходящие имена в целевой папке пропускаются.
 * Общие настройки читаются; локальный RenameEqn/Folder запоминается после подтверждения диалога.
 * Назначение каждой функции описано перед ней; алгоритм, ветки и структуры данных — в конце.
 */
#target "InDesign"
#include "MT-PublicationLog.jsxinc"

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
        ["MTEF copy verification failed: ", "Не прошла проверка MTEF в копии файла: "],
        ["Copy verification failed: ", "Не прошла проверка копирования файла: "],
        ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
        ["Destination appeared: ", "Файл назначения уже существует: "],
        ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
        ["Copy failed: ", "Не удалось скопировать файл: "],
        ["Incomplete read: ", "Файл прочитан не полностью: "],
        ["Cannot read: ", "Не удалось прочитать файл: "],
        ["Cannot create: ", "Не удалось создать папку: "],
        ["Cannot create folder: ", "Не удалось создать папку: "],
        ["Cannot close: ", "Не удалось закрыть файл: "],
        ["Source missing: ", "Исходный файл не найден: "],
        ["Link verification failed", "Не прошла проверка связи"],
        ["File already exists: ", "Файл уже существует: "]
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
            var scriptName = 'MT-RenameEqn.jsx';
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
                    var SCRIPT_BUILD = "2026-10-11-rename-continue-1",
                        SCRIPT_PATH = String($.fileName);
                    /* Проверка MathType и извлечение MTEF делегированы постоянному MTFileTools.
                       Путь JSX сохраняется до evalFile, в том числе при запуске через doScript/COM. */
                    var mtNativeAdapter = null,
                        mtNativeScriptFile = SCRIPT_PATH;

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

                    /* MT-Script settings. ExtendScript / ECMAScript 3.
                       Standalone settings helpers; runtime entry points embed their own copy.
                       Общие параметры задаёт Dialog; этот модуль читает настройки и обслуживает локальный INI публикации.
                       Original setting names and defaults follow the source package 111.zip. */

                    /** Ключ сравнения Windows: ASCII и А–Я/Ё; URI остальных символов сохраняется. */
                    function mtWindowsPathKey(uri) {
                        return uri.toLowerCase().replace(/%d0%(?:81|[9a][0-9a-f])/g, function(letter) {
                            return File.encode(File.decode(letter).toLowerCase()).toLowerCase();
                        });
                    }

                    var MTSettings = (
                        /**
                         * Создаёт модуль MTSettings с OWNER=RenameEqn для чтения глобальных/локальных параметров и записи разрешённого
                         * локального Folder. Общая схема и последний context остаются внутри замыкания.
                         */
                        function() {
                            var OWNER = "RenameEqn";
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
                             * Выбирает русский или английский текст служебных сообщений настроек по текущей $.locale; возвращает одну из
                             * переданных строк.
                             */
                            function text(en, ru) {
                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                            }

                            /**
                             * Убирает начальные и конечные пробельные символы после приведения значения к строке. Используется при разборе
                             * INI и проверке пользовательского ввода.
                             */
                            function trim(value) {
                                return String(value).replace(/^\s+|\s+$/g, "");
                            }

                            /**
                             * Выбрасывает Error с локализованной причиной и необязательными подробностями. Через неё проверки настроек
                             * останавливают дальнейшую обработку.
                             */
                            function fail(en, ru, detail) {
                                throw MTUI.prefix(new Error(text(en, ru) + (detail ? "\n" + detail : "")), en, ru);
                            }

                            /**
                             * Создаёт новый объект только из параметров, перечисленных в schema, копируя их значения из source.
                             * Возвращённый объект можно менять при редактировании диалога, не меняя прежний context.values.
                             */
                            function copy(source) {
                                var result = {},
                                    i;
                                for (i = 0; i < schema.length; i++) result[schema[i][2]] = source[schema[i][2]];
                                return result;
                            }

                            /**
                             * Собирает исходные значения всех параметров schema, затем определяет Platform по File.fs и Language по
                             * $.locale. Возвращает самостоятельный объект настроек до наложения глобального и локального файлов.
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
                             * Разбирает десятичное число с точкой или запятой, знаком и необязательным экспоненциальным порядком.
                             * Возвращает конечное Number; пустые, посторонние и бесконечные значения дают null.
                             */
                            function number(value) {
                                var s = trim(value).replace(",", ".");
                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                var n = Number(s);
                                return isFinite(n) ? n : null;
                            }

                            /**
                             * Преобразует значение параметра согласно типу записи schema: число, положительный масштаб, логический флаг,
                             * платформа, язык, расширение или строка. Недопустимое значение вызывает локализованную ошибку с секцией и
                             * ключом.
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

                            function readBytes(file) {
                                
                                var f = new File(file.fullName),
                                    result, error;
                                f.encoding = "BINARY";
                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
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
                             * Кодирует строку как последовательность байтов UTF-16LE с начальным BOM FF FE. Возвращает двоичную строку для
                             * проверенной записи INI.
                             */
                            function utf16LEBytes(source) {
                                var bytes = [],
                                    result = "\xFF\xFE",
                                    i, code;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    bytes.push(String.fromCharCode(code & 255, code >>> 8));
                                    if (bytes.length === 4096) {
                                        result += bytes.join("");
                                        bytes = [];
                                    }
                                }
                                return result + bytes.join("");
                            }

                            /**
                             * Определяет кодировку по BOM либо расположению нулевых байтов: UTF-16LE, UTF-16BE или UTF-8; без этих
                             * признаков использует CP1251. Проверяет целостность UTF-16, читает текст и убирает начальный BOM.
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
                                    result = "";
                                    for (i = skip; i < raw.length; i += 2) {
                                        chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) <<
                                            8) :
                                            (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
                                        if (chars.length === 4096) {
                                            result += chars.join("");
                                            chars = [];
                                        }
                                    }
                                    return (result + chars.join("")).replace(/^\uFEFF/, "");
                                }
                                raw = null;
                                if (!File.isEncodingAvailable(encoding)) fail("Unsupported text encoding",
                                    "Не поддерживается кодировка", encoding);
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
                             * Разбирает текст настроек в {lines, values, isIni}: сохраняет исходные строки, распознаёт секции и пары
                             * ключ=значение, пропускает пустые строки и комментарии. Для поиска имена секций и ключей приводит к нижнему
                             * регистру, внешние парные кавычки значения снимает.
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
                             * Возвращает значение ключа из разобранного INI по секции и имени без учёта регистра. При отсутствии записи
                             * возвращает undefined, не меняя разобранные строки.
                             */
                            function get(doc, section, key) {
                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                            }

                            /**
                             * Если переданный File существует, читает его текст через readText и разбирает через parse; иначе возвращает
                             * null. Операция не создаёт файл.
                             */
                            function read(file) {
                                return file && file.exists ? parse(readText(file)) : null;
                            }

                            /**
                             * Накладывает только известные schema параметры разобранного файла на объект settings. Поддерживает секционный
                             * INI и прежний построчный формат, проверяя его признаки; каждое найденное значение проходит convert.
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
                             * В массиве строк INI заменяет значение указанного ключа, удаляя повторные записи этого ключа в секции. Если
                             * ключ или секция отсутствует, вставляет их, сохраняя остальные строки.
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
                             * Удаляет пустые строки в конце массива и собирает текст с переводами строк CRLF и завершающим CRLF.
                             * Возвращает готовый текст INI без записи на диск.
                             */
                            function finish(lines) {
                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                return lines.join("\r\n") + "\r\n";
                            }

                            /**
                             * Сериализует все параметры schema в секции INI, сохраняя неизвестные строки предыдущего INI. Логические
                             * значения записывает как 1/0, запрещает перевод строки и NUL внутри значения и возвращает текст через finish.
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
                             * Сравнивает полные пути двух File; в Windows игнорирует регистр. Используется для запрета совпадения
                             * глобального и локального INI и повторной записи в одну цель.
                             */
                            function sameFile(a, b) {
                                var x = a.fullName,
                                    y = b.fullName;
                                if (File.fs === "Windows") {
                                    x = mtWindowsPathKey(x);
                                    y = mtWindowsPathKey(y);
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
                                            "Не удалось установить файл настроек", state.file.fsName + "\n" + temp.error);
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
                                        if (state.moved && !new File(state.rollback.fullName).rename(state.file.name)) err +=
                                            "\n" + text("Restore from backup: ", "Восстановите из резервной копии: ") + state.file.fsName + ".bak";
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
                             * Требует действующий сохранённый документ и доступную папку target.filePath. Возвращает Folder публикации;
                             * отсутствие документа, сохранения или папки прерывает операцию.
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
                             * Возвращает начальные локальные ключи операции, выбранной OWNER: например, Folder/FirstNumber/Mask для
                             * RenameEqn и UnembedEq. Общие параметры schema в этот объект не добавляет; для OWNER=Dialog возвращает пустой
                             * объект.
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
                             * Если в текущем скрипте доступен log либо operationLog, записывает служебное действие над локальным
                             * mtscript.ini. При отсутствии такого журнала ничего не делает.
                             */
                            function localNotice(level, action, file) {
                                // Используем уже открытый журнал операции, если он предусмотрен скриптом.
                                if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName,
                                    'mtscript.ini');
                                else if (typeof operationLog !== 'undefined' && operationLog && operationLog.write) operationLog.write(level, action, file.fsName);
                            }

                            /**
                             * Загружает обязательный глобальный INI и локальный INI сохранённой публикации, накладывая локальные значения
                             * поверх глобальных. При необходимости создаёт/дополняет локальный INI ключами RenameEqn и запоминает context;
                             * общий глобальный файл не изменяет.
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
                                lines = localDoc ? (localDoc.isIni ? localDoc.lines.slice(0) : parse(format(values, localDoc)).lines) :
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
                                    localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE', localFile);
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
                                v = localDoc ? get(localDoc, OWNER, 'Folder') : undefined;
                                values.myPath = v === undefined ? localFolder.fullName + '/Equations' : v;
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
                             * Заново читает локальный файл context.documentFile и возвращает значение указанного ключа. Значение fallback
                             * используется только когда ключ отсутствует.
                             */
                            function localValue(context, section, key, fallback) {
                                var parsed = read(context.documentFile),
                                    value = parsed ? get(parsed, section, key) : undefined;
                                return value === undefined ? fallback : value;
                            }

                            /**
                             * Сохраняет только разрешённые собственные ключи OWNER в локальный INI текущей публикации; для RenameEqn
                             * разрешён только Folder. Проверяет путь, однострочность значений и необходимость изменения, затем записывает
                             * файл через внутренний writeBatch.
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
                                var lines = previous.isIni ? previous.lines.slice(0) : parse(format(context.values, previous)).lines;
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
                             * При подготовке глобального INI исключает секции отдельных операций RenameEqn, UnembedEq, PasteEq, NewEq,
                             * Convert, WordExport, FindChange и прежний Equations/Folder. Остальные строки сохраняет, чтобы глобальные
                             * настройки не содержали путей и параметров конкретной публикации.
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
                             * Общая процедура сохранения параметров требует OWNER=Dialog, поэтому в этом модуле RenameEqn её вызов сразу
                             * вызовет ошибку. Для допустимого владельца подготовила бы глобальный и локальный INI и записала их вместе.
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
                             * Публичная обёртка записи этого модуля: разрешает только цели с путём MTGate/MTGate.ini рядом со скриптом и
                             * передаёт их внутреннему writeBatch. В текущей операции этот метод не вызывается.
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
                                     * Возвращает сохранённый модулем current — контекст последнего load с путями INI, документом и рассчитанными
                                     * значениями. Не перечитывает и не изменяет файлы.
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

                    var FSO = (
                        /**
                         * Создаёт модуль FSO: распознавание имён Eqn, строковую нумерацию, чтение и проверку MTEF, проверенное
                         * копирование и перепривязку связи. Возвращает методы, оставляя счётчик временных папок локальным.
                         */
                        function() {

                            /**
                             * Возвращает constructor.name объекта o. Если объект недоступен или не имеет читаемого конструктора,
                             * возвращает пустую строку; используется для различения DOM-контейнеров без аварийного завершения обхода.
                             */
                            function kind(o) {
                                try {
                                    return o.constructor.name;
                                } catch (_) {
                                    return '';
                                }
                            }

                            /**
                             * Делает снимок индексируемой коллекции или массива в обычный массив, сохраняя текущий порядок. При пустом
                             * аргументе возвращает []; исходную коллекцию не изменяет.
                             */
                            function list(c, phase) {
                                var a = [], count = c ? c.length : 0, i;
                                showProgress(count, phase);
                                for (i = 0; i < count; i++) {
                                    if (i > 0 && i % 64 === 0) {
                                        tick(i);
                                        checkCancelled();
                                    }
                                    a.push(c[i]);
                                }
                                return a;
                            }

                            /**
                             * Декодирует имя объекта File f через File.decode и возвращает только имя без каталога. Используется перед
                             * распознаванием Eqn и для читаемых сообщений о файлах.
                             */
                            function name(f) {
                                return File.decode(f.name);
                            }

                            /**
                             * Возвращает нормализованный полный путь файла или папки f для сравнения. По возможности разрешает alias, в
                             * Windows игнорирует регистр; если alias нельзя разрешить, использует исходный fullName. Не определяет
                             * тождество жёстких ссылок по идентификатору файловой системы.
                             */
                            function path(f) {
                                var s = f.fullName;
                                try {
                                    if (f.alias) {
                                        var r = f.resolve();
                                        if (r) s = r.fullName;
                                    }
                                } catch (_) {}
                                return File.fs === 'Windows' ? mtWindowsPathKey(s) : s;
                            }

                            /**
                             * Проверяет декодированное имя File f по шаблону Eqn<цифры>.eps/.wmf/.gif без учёта регистра. Возвращает
                             * массив совпадения с номером в [1] и расширением в [2] либо null. Количество цифр не ограничивает и не
                             * преобразует номер в Number.
                             */
                            function eq(f) {
                                return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(name(f));
                            }

                            /**
                             * Нормализует десятичный номер, удаляя ведущие нули и оставляя хотя бы одну цифру. Возвращает строку;
                             * проверку, что вход состоит из цифр, должен выполнить вызывающий код.
                             */
                            function norm(n) {
                                return String(n).replace(/^0+(?=\d)/, '');
                            }

                            /**
                             * Сравнивает неотрицательные десятичные номера a и b как строки: сначала длину без ведущих нулей, затем
                             * лексикографический порядок. Возвращает -1, 0 или 1 без потери точности очень длинных номеров.
                             */
                            function cmp(a, b) {
                                a = norm(a);
                                b = norm(b);
                                return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 :
                                1));
                            }

                            /**
                             * Прибавляет единицу к десятичному строковому номеру n с переносом разрядов. Возвращает новую строку, не
                             * используя Number для всего номера; например, 999 становится 1000. Вход должен состоять из цифр.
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
                             * Нормализует строковый номер n и дополняет его слева нулями до ширины w. Если номер длиннее шаблона,
                             * сохраняет все цифры; не обрезает старшие разряды.
                             */
                            function padded(n, w) {
                                n = norm(n);
                                while (n.length < w) n = '0' + n;
                                return n;
                            }

                            /**
                             * Сканирует только непосредственные файлы folder с именами Eqn и расширениями EPS/WMF/GIF. Возвращает {max,
                             * count}: максимальный номер и количество файлов Eqn. Подкаталоги не обходит и файлы не меняет.
                             */
                            function scan(folder) {
                                var files = folder.exists ? folder.getFiles() : [],
                                    r = {
                                        max: '0',
                                        count: 0
                                    },
                                    i, m;
                                showProgress(files.length, MTUI.text('Scanning destination folder', 'Проверка папки назначения'));
                                for (i = 0; i < files.length; i++) {
                                    if (i % 64 === 0) tick(i);
                                    checkCancelled();
                                    if (files[i] instanceof File && (m = eq(files[i]))) {
                                        r.count++;
                                        if (cmp(m[1], r.max) > 0) r.max = norm(m[1]);
                                    }
                                }
                                tick(files.length);
                                checkCancelled();
                                return r;
                            }

                            /**
                             * Читает файл целиком как двоичную строку ExtendScript в кодировке BINARY. Использует отдельный File и
                             * закрывает дескриптор в finally; ошибки открытия или чтения передаются выше. Байты не декодируются как текст
                             * Unicode.
                             */
                            function binary(f) {
                                var expectedLength, readFailure = null;
                                f = new File(f.fullName);
                                f.encoding = 'BINARY';
                                
                                if (!f.open('r')) throw MTAnnotateUIError(Error('Cannot read: ' + f.fsName + ' ' + f.error));
                                try {
                                    // File.open может распознать BOM и изменить кодировку/позицию чтения.
                                    f.encoding = 'BINARY';
                                    expectedLength = f.length;
                                    if (expectedLength > 16 * 1024 * 1024) {
                                        var sizeError = MTAnnotateUIError(new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName));
                                        sizeError.mtftCode = 'FILE_LIMIT';
                                        throw sizeError;
                                    }
                                    if (!f.seek(0, 0)) throw MTAnnotateUIError(Error('Cannot read: ' + f.fsName + ' ' + f.error));
                                    var s = (expectedLength > 0 ? f.read(expectedLength) : '');
                                    try {
                                        if (f.error || s.length !== f.length || s.length !== expectedLength) throw MTAnnotateUIError(Error('Incomplete read: ' + f.fsName + ' ' + f.error));
                                    } finally {

                                    }
                                    return s;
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
                            }

                            /**
                             * Проверяет блок MTEF тем же модулем, что MT-UnembedEq. Возвращает {extension, reason}. Имя и расширение
                             * исходного файла не ограничивают поиск; формат определяется по байтам. Отсутствие MTEF даёт пустое extension;
                             * повреждение данных или ошибка чтения — исключение.
                             */
                            function formula(f) {
                                var result = inspectMathType(f);
                                return {extension: result.extension, reason: result.reason};
                            }

                            /**
                             * Сравнивает файлы a и b побайтно, блоками по 65536 байт, предварительно проверив существование и длину.
                             * Возвращает true только при полном совпадении и конце обоих файлов. Закрывает оба дескриптора при любом
                             * исходе; ошибки чтения выбрасывает, а не считает успешной проверкой.
                             */
                            function sameBytes(a, b) {
                                a = new File(a.fullName);
                                b = new File(b.fullName);
                                if (!a.exists || !b.exists || a.length !== b.length) return false;
                                a.encoding = b.encoding = 'BINARY';
                                if (!a.open('r')) throw Error(a.error);
                                try {
                                    if (!b.open('r')) throw Error(b.error);
                                    try {
                                        while (!a.eof) {
                                            if (a.read(65536) !== b.read(65536)) return false;
                                            if (a.error || b.error) throw Error(a.error || b.error);
                                        }
                                        return b.eof;
                                    } catch (LogReadFailure) {
                                        // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                        try {
                                            MTJournal.error('COMPARE_BYTES_READ', LogReadFailure);
                                        } catch (ignoredLogFailure) {}
                                        throw LogReadFailure;
                                    } finally {
                                        b.close();
                                    }
                                } catch (LogReadFailure) {
                                    // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                    try {
                                        MTJournal.error('COMPARE_BYTES_FILES', LogReadFailure);
                                    } catch (ignoredLogFailure) {}
                                    throw LogReadFailure;
                                } finally {
                                    a.close();
                                }
                            }
                            var serial = 0;

                            /**
                             * Создаёт уникальную служебную подпапку .mt-stage-<время>-<счётчик> внутри parent. Проверяет отсутствие
                             * коллизии, требует успешное create и возвращает Folder для временной копии.
                             */
                            function tempFolder(parent) {
                                var d;
                                do {
                                    d = new Folder(parent.fullName + '/.mt-stage-' + new Date().getTime() + '-' + (++serial));
                                } while (d.exists);
                                if (!d.create()) throw MTAnnotateUIError(Error('Cannot create: ' + d.fsName));
                                return d;
                            }

                            /**
                             * Копирует source сначала в собственную служебную папку, сравнивает байты и проверяет MTEF и expectedFormat
                             * подготовленной копии. Затем копирует в ранее отсутствующий dest и снова сравнивает байты; временный
                             * файл/папку очищает, а неопределённый конечный файл при сбое сохраняет.
                             */
                            function copy(source, dest, expectedFormat) {
                                if (!source.exists) throw MTAnnotateUIError(Error('Source missing: ' + source.fsName));
                                if (dest.exists) throw MTAnnotateUIError(Error('File already exists: ' + dest.fsName));
                                var dir = tempFolder(dest.parent),
                                    stage = new File(dir.fullName + '/' + dest.name),
                                    ok = false;

                                try {
                                    if (!source.copy(stage.fullName)) throw MTAnnotateUIError(Error('Copy failed: ' + source.fsName + ' -> ' +
                                        stage.fsName + '\n' + source.error));
                                    if (!sameBytes(source, stage)) throw MTAnnotateUIError(Error('Copy verification failed: ' + source.fsName +
                                        ' -> ' + stage.fsName));
                                    // Validate the exact staged bytes before publishing the destination.
                                    var info = formula(stage);
                                    if (!info.extension || info.extension !== expectedFormat)
                                        throw MTAnnotateUIError(Error('MTEF copy verification failed: ' + stage.fsName + '\n' + info.reason +
                                            '; expected=' + expectedFormat + '; actual=' + info.extension));
                                    // Copy to a never-used destination only. Verify both before relinking.
                                    if (new File(dest.fullName).exists) throw MTAnnotateUIError(Error('Destination appeared: ' + dest.fsName));
                                    if (!stage.copy(dest.fullName)) throw MTAnnotateUIError(Error('Copy failed: ' + stage.fsName + ' -> ' + dest.fsName + '\n' + stage.error));
                                    if (!sameBytes(stage, dest)) throw MTAnnotateUIError(Error('Copy verification failed: ' + dest.fsName));
                                    ok = true;
                                } catch (copyError) {
                                    // Сохраняем исходные и промежуточные файлы до штатного удаления stage.
                                    MTJournal.error('COPY_BEFORE_CLEANUP', copyError);
                                    throw copyError;
                                } finally {
                                    if (!ok && dest.exists) {
                                        /* Retain uncertain files; never remove a concurrently created file. */ }
                                    if (stage.exists) stage.remove();
                                    dir.remove();
                                }
                                return dest;
                            }

                            /**
                             * Перепривязывает link к dest, обновляет связь и проверяет фактический путь. Если любой шаг неуспешен,
                             * пытается восстановить прежнюю связь и сообщает результат отката через Error. Новую проверенную копию не
                             * удаляет: она остаётся для восстановления и Undo.
                             */
                            function relink(link, dest) {
                                var old = new File(link.filePath),
                                    oldPath = path(old);
                                try {
                                    link.relink(dest);
                                    link.update();
                                    if (path(new File(link.filePath)) !== path(dest)) throw MTAnnotateUIError(Error('Link verification failed'));
                                } catch (e) {
                                    MTJournal.error('RELINK_BEFORE_ROLLBACK', e);
                                    var restored = false,
                                        rollbackError = '';
                                    try {
                                        link.relink(old);
                                        link.update();
                                        restored = path(new File(link.filePath)) === oldPath;
                                    } catch (rollback) {
                                        MTJournal.error('RELINK_ROLLBACK', rollback);
                                        MTRememberUIError(rollback);
                                        rollbackError = MTRecordUIString('\nRollback: ' + MTLog.errorInfo(rollback), '\nRollback: ', '\nВосстановление: ');
                                    }
                                    // Retain the verified new copy even on rollback, for recovery and undo.
                                    throw Error(MTLog.errorInfo(e) + (restored ? MTUI.record('\nOriginal link restored.', '\nOriginal link restored.', '\nИсходная связь восстановлена.') :
                                        MTRecordUIString('\nCheck link manually; recovery file: ' + dest.fsName, '\nCheck link manually; recovery file: ', '\nПроверьте связь вручную; файл для восстановления: ')) + rollbackError);
                                }
                            }

                            /**
                             * Находит свободный путь Eqn<номер>.<ext> в state.folder начиная с state.next, если он задан, иначе с
                             * state.max + 1. Дополняет номер до state.width. Обновляет state.max и state.next; непосредственное
                             * копирование дополнительно проверяет коллизии.
                             */
                            function allocate(state, ext) {
                                var n = state.next || inc(state.max),
                                    f;
                                while (true) {
                                    f = new File(state.folder.fullName + '/Eqn' + padded(n, state.width) + '.' + ext);
                                    if (!state.missingPaths['$' + path(f)] && !f.exists && !new Folder(f.fullName).exists) break;
                                    n = inc(n);
                                }
                                state.max = n;
                                state.next = inc(n);
                                return f;
                            }
                            return {
                                kind: kind,
                                list: list,
                                name: name,
                                path: path,
                                eq: eq,
                                norm: norm,
                                cmp: cmp,
                                inc: inc,
                                padded: padded,
                                scan: scan,
                                binary: binary,
                                formula: formula,
                                sameBytes: sameBytes,
                                tempFolder: tempFolder,
                                copy: copy,
                                relink: relink,
                                allocate: allocate
                            };
                        })();

                    /**
                     * Безопасно получает itemLink выбранной графики, требуя действительность Graphic и Link. Если объект не
                     * поддерживает свойство либо ссылка недоступна, возвращает null.
                     */
                    function getGraphicLinkSafe(graphic) {
                        try {
                            if (graphic && graphic.isValid && graphic.itemLink && graphic.itemLink.isValid) {
                                return graphic.itemLink;
                            }
                        } catch (e) {}

                        return null;
                    }

                    var title = 'MT-RenameEqn';
                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0,
                        doc, settings, scriptFolder;
                    var reportRows = [],
                        uiReportRows = [],
                        done = 0,
                        skipped = 0,
                        total = 0,
                        progress = null,
                        cancelRequested = false;
                    var log = null,
                        runOutcome = 'OK';

                    /**
                     * Записывает событие в текущий журнал, если log открыт. Передаёт уровень, действие, объект и подробности без
                     * изменения результатов переименования.
                     */
                    function audit(level, action, subject, detail) {
                        if (log) log.write(level, action, subject, detail);
                    }

                    /**
                     * Отличает отказ сервиса от ошибки конкретного файла. При отказе допускается
                     * один повтор проверки на весь запуск, затем непроверенные объекты пропускаются.
                     * Ошибки чтения конкретного файла, лимита размера и MTEF остаются построчными.
                     */
                    function isFileToolsServiceError(error) {
                        return /^(?:CONFIG_READ|CONFIG_IP|CONFIG_PORT|CONFIG_TIMEOUT|START_FAILED|CONNECT|TIMEOUT|DISCONNECTED|WRITE|FRAME|FRAME_LIMIT|PROTOCOL|RESULT_COUNT|RESULT_ID|JSON_REPLY|UTF8_REPLY|BASE64_REPLY|SERVER_STATE|SERVER_BUSY|SERVER_STOPPING|INVALID_PROTOCOL|UNKNOWN_OPERATION|BAD_REQUEST)$/.test(error && error.mtftCode || '');
                    }

                    function operationError(action, subject, error) {
                        MTRememberUIError(error);
                        MTJournal.error(action, error);
                        if (error.mtLogFailure || /^(LICENSE_PENDING|CLIENT_SESSION|SERVICE_DISABLED)$/.test(error.mtftCode || '')) throw error;
                        var detail = MTLog.errorInfo(error);
                        reportRows.push(subject + ': ' + detail);
                        uiReportRows.push({subject: subject, error: error});
                        audit('ERROR', action, subject, detail);
                        if (isFileToolsServiceError(error)) skipGraphic('fileTools', subject);
                    }

                    var mtServiceUnavailable = false,
                        mtServiceRetryUsed = false;

                    /**
                     * Проверяет свежий двоичный снимок. Повторяет только чтение/inspect, один раз на запуск;
                     * копирование и перепривязку не повторяет. Сохраняет исходный контракт проверки байтов.
                     */
                    function inspectMathType(file) {
                        if (mtServiceUnavailable) {
                            var unavailable = new Error(tr('FileTools check unavailable for this run.',
                                'Проверка FileTools недоступна в этом запуске.'));
                            unavailable.mtftCode = 'DISCONNECTED';
                            throw unavailable;
                        }
                        var data = FSO.binary(file);
                        try {
                            try {
                                return mtFileTools().inspect(data, false, file.fsName);
                            } catch (error) {
                                if (!isFileToolsServiceError(error)) throw error;
                                if (mtServiceRetryUsed) {
                                    mtServiceUnavailable = true;
                                    throw error;
                                }
                                mtServiceRetryUsed = true;
                                MTJournal.error('MTFILETOOLS_RETRY', error);
                                audit('WARN', 'MTFILETOOLS_RETRY', file.fsName, MTLog.errorInfo(error));
                                try {
                                    return mtFileTools().inspect(data, false, file.fsName);
                                } catch (retryError) {
                                    if (isFileToolsServiceError(retryError)) mtServiceUnavailable = true;
                                    throw retryError;
                                }
                            }
                        } finally {
                            data = null;
                        }
                    }

                    var perfStarted = null, perfPhase = '', perfPhaseStarted = 0, perfPhases = [];

                    function renamePhase(name) {
                        if (perfStarted === null) return;
                        var now = new Date().getTime();
                        if (perfPhase) perfPhases.push(perfPhase + '_ms=' + Math.max(0, now - perfPhaseStarted));
                        perfPhase = name;
                        perfPhaseStarted = now;
                    }

                    function finishRenameTiming() {
                        if (perfStarted === null) return;
                        renamePhase('');
                        var elapsed = Math.max(0, perfPhaseStarted - perfStarted);
                        perfStarted = null;
                        var status = runOutcome === 'OK' && reportRows.length ? 'PARTIAL' : runOutcome;
                        MTJournal.write('PERF', 'PERF_RENAME_EQN', '', [
                            'status=' + status, 'total_ms=' + elapsed, 'checked=' + checked,
                            'formulas=' + found, 'relocated=' + done, 'skipped=' + skipped,
                            'updated_old_links=' + linksUpdated, 'errors=' + reportRows.length
                        ].concat(perfPhases).join('; '));
                    }

                    var checked = 0,
                        found = 0,
                        linksUpdated = 0,
                        expandedWidth = 0,
                        targetFolderText = '',
                        selectionScope = false;
                    var skipCounts = {
                        noLink: 0,
                        embedded: 0,
                        notFormula: 0,
                        already: 0,
                        fileTools: 0
                    };

                    /**
                     * Увеличивает общий и соответствующий причине счётчики пропусков и пишет SKIP. Различает отсутствие связи,
                     * встроенный объект, отсутствие распознанного MTEF и уже подходящее имя в папке назначения.
                     */
                    function skipGraphic(reason, subject) {
                        skipped++;
                        skipCounts[reason]++;
                        var reasons = {
                            noLink: 'Нет доступной связи',
                            embedded: 'Встроенный объект: исходный файл недоступен для проверки',
                            notFormula: 'В содержимом EPS/WMF/GIF не найден блок MTEF',
                            already: 'Уже в целевой папке с правильным именем',
                            fileTools: 'Проверка FileTools недоступна; объект пропущен'
                        };
                        audit('SKIP', 'CHECK', subject, reasons[reason]);
                    }

                    /**
                     * Возвращает русский или английский вариант по текущему флагу ru, установленному из настроек скрипта. Не
                     * вызывает системную локализацию и не изменяет переданные строки.
                     */
                    function tr(en, rus) {
                        var chosen = ru ? rus : en;
                        return Math.max(String(en).length, String(rus).length) >= 12 ? MTUI.record(chosen, en, rus) : chosen;
                    }

                    /**
                     * Собирает итог по накопленным результатам и показывает число успешных операций, пропусков и ошибок. Короткий
                     * отчёт выводит через alert, подробности — в прокручиваемом окне. Отчёт не повторяет обработку объектов и не
                     * записывает файлы.
                     */
                    function report() {
                        var text = '';

                        text = MTUI.text('Scope: ', 'Область: ') +
                            (selectionScope ? MTUI.text('Current selection', 'Текущее выделение') : MTUI.text('Entire document',
                                'Вся публикация')) +
                            MTUI.text('\nDestination: ', '\nЦелевая папка: ') + targetFolderText +
                            MTUI.text('\nGraphics checked: ', '\nПроверено графических объектов: ') + checked +
                            MTUI.text('\nMathType equations found: ', '\nНайдено формул MathType: ') + found +
                            MTUI.text('\nOut-of-date links updated: ', '\nОбновлено устаревших связей: ') + linksUpdated + '\n';

                        text += MTUI.text('Candidates: ', 'Кандидатов: ') + total +
                            MTUI.text('\nCompleted: ', '\nВыполнено: ') + done +
                            MTUI.text('\nSkipped: ', '\nПропущено: ') + skipped +
                            MTUI.text('\nErrors: ', '\nОшибок: ') + reportRows.length;

                        if (expandedWidth) text += MTUI.text('\nThe number mask has been expanded to ', '\nМаска номера расширена до ') +
                            expandedWidth + MTUI.text(' digits.', ' цифр.');
                        if (runOutcome === 'CANCELLED') text += MTUI.text(
                            '\nProcessing stopped. Changes already made were kept.',
                            '\nОбработка остановлена. Выполненные изменения сохранены.');

                        if (skipCounts.noLink) text += MTUI.text('\nNo available link: ', '\nНет доступной связи: ') + skipCounts.noLink;
                        if (skipCounts.embedded) text += MTUI.text('\nEmbedded objects: ', '\nВстроенные объекты: ') + skipCounts.embedded;
                        if (skipCounts.notFormula) text += MTUI.text('\nMathType signature/format not recognized: ',
                            '\nНе распознаны сигнатура/формат MathType: ') + skipCounts.notFormula;
                        if (skipCounts.already) text += MTUI.text('\nAlready in the destination with a matching name: ',
                            '\nУже в целевой папке с подходящим именем: ') + skipCounts.already;
                        if (skipCounts.fileTools) text += MTUI.text('\nSkipped because FileTools could not check the file: ',
                            '\nПропущено из-за недоступной проверки FileTools: ') + skipCounts.fileTools;
                        if (!checked && runOutcome !== 'CANCELLED') text += MTUI.text('\nNo graphics in allGraphics for this scope.',
                            '\nВ allGraphics выбранной области нет графических объектов.');

                        MTUI.notify(text, reportRows.length || skipCounts.fileTools ? (done ? 'warning' : 'error') :
                            (expandedWidth ? 'warning' : (runOutcome === 'CANCELLED' || !done ? 'info' : 'success')));
                        if (!reportRows.length) {
                            MTUI.alert(text, 'MT-Script', false, 'none');
                            return;
                        }
                        var w = new Window('dialog', 'MT-Script');
                        w.add('statictext', undefined, text, {
                            multiline: true
                        });
                        var visibleRows = [], uiIndex;
                        for (uiIndex = 0; uiIndex < uiReportRows.length; uiIndex++)
                            visibleRows.push(uiReportRows[uiIndex].subject + ': ' + MTUI.errorText(uiReportRows[uiIndex].error));
                        var box = w.add('edittext', undefined, visibleRows.join('\n\n'), {
                            multiline: true,
                            scrolling: true,
                            readonly: true
                        });
                        box.preferredSize = [720, 350];
                        w.add('button', undefined, 'OK', {
                            name: 'ok'
                        });
                        w.show();
                    }

                    function checkCancelled() {
                        if (!cancelRequested) return;
                        var error = Error(MTUI.text('Operation cancelled by the user.', 'Операция отменена пользователем.'));
                        error.mtCancelled = true;
                        throw error;
                    }

                    /**
                     * Обновляет индикатор между обработанными объектами. Проверку отмены выполняет вызывающая процедура.
                     */
                    function tick(n) {
                        if (progress) {
                            progress.bar.value = n;
                            progress.update();
                        }
                    }

                    /**
                     * Создаёт один немодальный индикатор, если включён settings.myCP, и переключает его этап/диапазон.
                     * Верхняя граница не меньше 1; закрытие выполняет управляющая процедура.
                     */
                    function showProgress(n, phase) {
                        if (!settings.myCP) return;
                        if (!progress) {
                            progress = new Window('palette', 'MT-Script', undefined, {closeButton: false});
                            progress.phase = progress.add('statictext', undefined, phase);
                            progress.phase.preferredSize = [400, 20];
                            progress.bar = progress.add('progressbar');
                            progress.bar.maxvalue = Math.max(1, n);
                            progress.bar.value = 0;
                            progress.bar.preferredSize = [400, 18];
                            var cancel = progress.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                            cancel.alignment = 'right';
                            cancel.onClick = function() { cancelRequested = true; cancel.enabled = false; };
                            progress.show();
                        } else {
                            progress.phase.text = phase;
                            progress.bar.maxvalue = Math.max(1, n);
                            progress.bar.value = 0;
                        }
                        progress.update();
                        checkCancelled();
                    }

                    /**
                     * Читает параметры имён из собственной секции локального mtscript.ini. Возвращает {first, width, folder};
                     * неверные номер и ширину заменяет значениями 1 и 4.
                     */
                    function readOwn() {
                        var c = MTSettings.context(),
                            parsed = MTSettings.read(c.documentFile),
                            first = parsed ? MTSettings.get(parsed, 'RenameEqn', 'FirstNumber') : undefined,
                            mask = parsed ? MTSettings.get(parsed, 'RenameEqn', 'Mask') : undefined,
                            folder = parsed ? MTSettings.get(parsed, 'RenameEqn', 'Folder') : undefined,
                            p = {
                                first: first === undefined ? '1' : first,
                                width: (mask === undefined ? '####' : mask).length,
                                folder: folder === undefined ? doc.filePath.fullName + '/Equations' : folder
                            };
                        if (!p.folder.replace(/^\s+|\s+$/g, '')) p.folder = doc.filePath.fullName + '/Equations';
                        if (!/^\d+$/.test(p.first) || FSO.cmp(p.first, '1') < 0) p.first = '1';
                        if (p.width < 4 || p.width > 100) p.width = 4;
                        return p;
                    }

                    /**
                     * Показывает папку назначения, маску номера, область обработки и номер первой формулы. Читает исходные
                     * значения через readOwn; относительную папку связывает с сохранённой публикацией. Возвращает проверенный
                     * объект параметров или null при отмене; до подтверждения не создаёт папок и не меняет связей.
                     */
                    function dialog() {
                        var p = readOwn(),
                            folder;
                        if (/^(?:[A-Za-z]:[\\\/]|\/|\\\\|~)/.test(p.folder)) folder = new Folder(p.folder);
                        else if (doc.saved) folder = new Folder(doc.filePath.fullName + '/' + p.folder);
                        else folder = new Folder(settings.myPath);
                        var w = new Window('dialog', 'MT-Script');
                        w.orientation = 'column';
                        w.alignChildren = 'fill';
                        w.add('statictext', undefined, MTUI.text('Destination folder', 'Папка назначения'));
                        var row = w.add('group'),
                            fe = row.add('edittext', undefined, folder.fsName);
                        fe.preferredSize.width = 540;
                        var browse = row.add('button', undefined, '…');
                        browse.onClick =
                            /**
                             * Открывает выбор папки назначения с текущим значением поля fe. При подтверждении подставляет выбранный
                             * fsName, при отмене ничего не меняет; папку не создаёт и настройки не сохраняет.
                             */
                            function() {
                                var f = Folder.selectDialog(MTUI.text('Choose a destination folder', 'Выберите папку назначения'),
                                    new Folder(fe.text));
                                if (f) fe.text = f.fsName;
                            };
                        w.add('statictext', undefined, MTUI.text('Number mask (at least four # characters)',
                            'Маска номера (не менее четырёх знаков #)'));
                        var mask = w.add('edittext', undefined, new Array(p.width + 1).join('#'));
                        w.add('statictext', undefined, MTUI.text('Number of the first equation', 'Номер первой формулы'));
                        var start = w.add('edittext', undefined, p.first);
                        w.add('statictext', undefined, MTUI.text(
                            'Used if the folder has no Eqn files; otherwise numbering continues after the maximum.',
                            'Если файлов Eqn нет — с этого номера; иначе — после максимального номера в папке.'), {
                            multiline: true
                        });
                        var scope = w.add('dropdownlist', undefined, [MTUI.text('Entire document', 'Вся публикация'), MTUI.text(
                            'Current selection', 'Текущее выделение')]);
                        scope.selection = app.selection.length && FSO.kind(app.selection[0]) !== 'InsertionPoint' ? 1 : 0;
                        var buttons = w.add('group'),
                            ok = buttons.add('button', undefined, 'OK'),
                            cancel = buttons.add('button', undefined, MTUI.text('Cancel', 'Отмена'), {
                                name: 'cancel'
                            }),
                            result = null;
                        ok.onClick =
                            /**
                             * Проверяет маску из 4–100 знаков #, положительный строковый первый номер до 100 цифр и допустимость области
                             * Selection. При успехе формирует result с Folder, шириной, номером и флагом области и закрывает диалог с
                             * кодом 1; ошибки оставляют окно открытым.
                             */
                            function() {
                                var m = mask.text.replace(/^\s+|\s+$/g, ''),
                                    first = start ? start.text.replace(/^\s+|\s+$/g, '') : '1';
                                if (!/^#{4,100}$/.test(m)) {
                                    MTUI.alert(MTUI.text('Use 4 to 100 # characters.', 'Введите от 4 до 100 знаков #.'), 'MT-Script', false, 'warning');
                                    return;
                                }
                                if (!/^\d+$/.test(first) || FSO.cmp(first, '1') < 0 || first.length > 100) {
                                    MTUI.alert(MTUI.text('Enter a positive integer (up to 100 digits).',
                                        'Введите целое положительное число (до 100 цифр).'), 'MT-Script', false, 'warning');
                                    return;
                                }
                                if (scope.selection.index === 1 && (!app.selection.length || FSO.kind(app.selection[0]) ===
                                        'InsertionPoint')) {
                                    MTUI.alert(MTUI.text('Select text or objects first.', 'Сначала выделите текст или объекты.'), 'MT-Script', false, 'warning');
                                    return;
                                }
                                var entered = fe.text.replace(/^\s+|\s+$/g, '');
                                if (!entered) entered = doc.filePath.fullName + '/Equations';
                                if (!/^(?:[A-Za-z]:[\\\/]|\/|\\\\|~)/.test(entered)) entered = doc.filePath.fullName + '/' + entered;
                                result = {
                                    folder: new Folder(entered),
                                    width: m.length,
                                    first: FSO.norm(first),
                                    selection: scope.selection.index === 1
                                };
                                w.close(1);
                            };
                        return w.show() === 1 ? result : null;
                    }

                    /**
                     * Берёт allGraphics документа или непосредственно выделенных объектов, как исходный скрипт. Поддерживает также
                     * выделение самой графики. Повторные вхождения одного размещения исключает; обход текста, родительских историй
                     * и вложенных контейнеров не выполняет.
                     */
                    function getGraphics(selectionOnly) {
                        var phase = MTUI.text('Collecting graphics', 'Сбор графических объектов');
                        if (!selectionOnly) return FSO.list(doc.allGraphics, phase);

                        var result = [],
                            seen = {},
                            selection = app.selection,
                            i, j, items, g, key;
                        showProgress(selection.length, phase);
                        for (i = 0; i < selection.length; i++) {
                            if (i > 0 && i % 64 === 0) {
                                tick(i);
                                checkCancelled();
                            }
                            // У непосредственно выделенной графики нет вложенной allGraphics.
                            if (getGraphicLinkSafe(selection[i]) !== null) items = [selection[i]];
                            else items = selection[i].allGraphics;
                            if (!items) continue;
                            for (j = 0; j < items.length; j++) {
                                if (j > 0 && j % 64 === 0) {
                                    tick(i);
                                    checkCancelled();
                                }
                                g = items[j];
                                key = '$' + g.id;
                                if (seen[key]) continue;
                                seen[key] = true;
                                result.push(g);
                            }
                        }
                        return result;
                    }

                    // Even in selection mode, never assign an output name still used by a missing link.
                    function missingLinkPaths() {
                        var paths = {}, links = doc.links.length ? doc.links.everyItem().getElements() : [], rawPath, i;
                        showProgress(links.length, MTUI.text('Checking missing links', 'Проверка потерянных связей'));
                        for (i = 0; i < links.length; i++) {
                            if (i % 64 === 0) {
                                tick(i);
                                checkCancelled();
                            }
                            try {
                                if (links[i].status === LinkStatus.LINK_MISSING) {
                                    rawPath = links[i].filePath;
                                    if (rawPath) paths['$' + FSO.path(new File(rawPath))] = true;
                                }
                            } catch (ignoredLink) {}
                        }
                        tick(links.length);
                        checkCancelled();
                        return paths;
                    }

                    /**
                     * Проверяет связанные файлы на MTEF, обновляет только прошедшие проверку устаревшие связи и собирает объекты,
                     * которым нужны новые имена. Создаёт для каждого отдельную проверенную копию Eqn с последовательным номером и
                     * реальным форматом, перепривязывает связь, сохраняя исходный файл и ошибки отдельных объектов.
                     */
                    function rename(p, graphics) {
                        var records = [],
                            i, g, l, f, ext, m, info, disk;
                        showProgress(1, MTUI.text('Scanning destination folder', 'Проверка папки назначения'));
                        renamePhase('scan_destination');
                        disk = FSO.scan(p.folder);
                        var state = {
                            folder: p.folder,
                            width: p.width,
                            max: disk.max,
                            next: disk.count ? FSO.inc(disk.max) : FSO.norm(p.first)
                        };
                        var last = state.next;
                        
                        audit('INFO', 'PLAN', p.folder.fsName, 'scope=' + (p.selection ? 'selection' : 'document') + '; graphics=' +
                            graphics.length + '; maximum=' + disk.max + '; first=' + state.next + '; width=' + p.width);
                        var subject = '',
                            stage = 'CHECK';
                        renamePhase('inspect_formulas');
                        showProgress(graphics.length, MTUI.text('Checking equations', 'Проверка формул'));

                        for (i = 0; i < graphics.length; i++) {
                            checkCancelled();
                            f = null;
                            subject = 'Graphic ' + i;
                            stage = 'CHECK';
                            try {
                                g = graphics[i];

                                subject = 'Graphic ID=' + g.id;
                                l = getGraphicLinkSafe(g);
                                if (l === null) {
                                    skipGraphic('noLink', subject);
                                    continue;
                                }

                                if (l.status === LinkStatus.LINK_EMBEDDED) {
                                    skipGraphic('embedded', subject);
                                    continue;
                                }
                                if (l.status !== LinkStatus.NORMAL && l.status !== LinkStatus.LINK_OUT_OF_DATE) {
                                    skipGraphic('noLink', subject + '; ' + String(l.name) + '; ' + String(l.status));
                                    continue;
                                }

                                f = new File(String(l.filePath));

                                subject += '; ' + f.fsName;
                                if (!f.exists) throw Error(tr('File missing', 'Файл отсутствует'));
                                if (mtServiceUnavailable) {
                                    skipGraphic('fileTools', subject);
                                    continue;
                                }
                                stage = 'MATHTYPE_CHECK';
                                info = FSO.formula(f);
                                ext = info.extension;
                                if (!ext) {
                                    skipGraphic('notFormula', subject);
                                    continue;
                                }
                                audit('OK', 'MATHTYPE_CHECK', subject, 'format=' + ext + '; ' + info.reason);
                                // Update only after the linked file has passed the MTEF check.
                                if (l.status === LinkStatus.LINK_OUT_OF_DATE) {
                                    stage = 'UPDATE_LINK';
                                    audit('INFO', stage, subject, 'Обновление устаревшей связи');
                                    l.update();
                                    audit('OK', stage, subject, 'Связь обновлена');
                                    stage = 'CHECK';
                                    linksUpdated++;
                                    l = getGraphicLinkSafe(g);
                                    if (l === null) throw Error(tr('Link became unavailable after update.',
                                        'Связь недоступна после обновления.'));
                                }
                                found++;

                                m = FSO.eq(f);
                                if (m && FSO.path(f.parent) === FSO.path(p.folder) && m[1].length === p.width &&
                                    FSO.cmp(m[1], '0') > 0 && m[2].toLowerCase() === ext) {
                                    skipGraphic('already', subject);
                                    continue;
                                }
                                records.push({
                                    graphic: g,
                                    file: f,
                                    ext: ext,
                                    subject: subject
                                });
                                total = records.length;
                                if (total > 1) last = FSO.inc(last);
                            } catch (e) {
                                operationError(stage, subject, e);
                            } finally {
                                graphics[i] = null;
                                info = g = l = f = null;
                                checked = i + 1;
                                tick(checked);
                            }
                        }

                        checkCancelled();
                        if (total && last.length > p.width) {
                            p.width = state.width = expandedWidth = last.length;
                            audit('WARNING', 'NUMBER_MASK', p.folder.fsName, 'width=' + p.width);
                        }
                        if (!total) return;
                        renamePhase('reserve_link_paths');
                        state.missingPaths = missingLinkPaths();
                        renamePhase('copy_and_relink');
                        showProgress(total, MTUI.text('Copying and relinking equations', 'Копирование и перепривязка формул'));
                        for (i = 0; i < records.length; i++) {
                            // Each step keeps its existing copy, relink and recovery sequence.
                            checkCancelled();
                            f = null;
                            subject = records[i].subject;
                            stage = 'MATHTYPE_CHECK';

                            try {
                                l = getGraphicLinkSafe(records[i].graphic);
                                if (l === null) throw Error(tr('Link is no longer available.', 'Связь больше недоступна.'));
                                // Re-read for each placement, including repeated references to one physical file.
                                if (FSO.path(new File(l.filePath)) !== FSO.path(records[i].file))
                                    throw Error(tr('The source link changed after scanning.',
                                        'Исходная связь изменилась после проверки.'));
                                if (mtServiceUnavailable) {
                                    skipGraphic('fileTools', subject);
                                    continue;
                                }
                                info = FSO.formula(records[i].file);
                                if (!info.extension || info.extension !== records[i].ext)
                                    throw Error(tr('The source no longer passes the MTEF check: ',
                                        'Источник больше не проходит проверку MTEF: ') + info.reason);
                                audit('OK', 'MATHTYPE_CHECK', subject, 'beforeCopy; format=' + info.extension + '; ' + info.reason);
                                stage = 'COPY';
                                f = FSO.allocate(state, records[i].ext);
                                
                                audit('INFO', 'COPY_BEGIN', subject, 'destination=' + f.fsName);
                                FSO.copy(records[i].file, f, records[i].ext);
                                audit('OK', 'COPY', subject, 'destination=' + f.fsName +
                                    '; MTEF проверен; копия проверена побайтно');
                                stage = 'RELINK';
                                FSO.relink(l, f);
                                done++;
                                audit('OK', 'RELINK', subject, 'destination=' + f.fsName + '; связь обновлена и проверена');
                            } catch (e) {
                                operationError(stage, subject + (f ? ' -> ' + f.fsName : ''), e);
                            } finally {
                                records[i] = null;
                                info = l = f = null;
                                tick(i + 1);
                            }
                        }
                    }

                    /**
                     * Находит панель Links либо Связи и скрывает её, если она действительна и видима. Панель после окончания
                     * скрипта автоматически не открывает.
                     */
                    function hideLinksPanel() {
                        var panel = app.panels.itemByName('Links');

                        if (!panel.isValid)
                            panel = app.panels.itemByName('Связи');

                        if (panel.isValid && panel.visible)
                            panel.visible = false;
                    }

                    /**
                     * Проверяет наличие публикации, открывает журнал и загружает настройки; показывает диалог назначения и
                     * собирает allGraphics выбранной области. Создаёт папку при необходимости, сохраняет только локальный
                     * RenameEqn/Folder, выполняет rename и показывает итог.
                     */
                    function run() {
                        if (!app.documents.length) {
                            MTJournal.write('CANCEL', 'DOCUMENT_CHECK', '', 'No open document');
                            MTUI.alert(MTUI.text('Open a document first.', 'Сначала откройте публикацию.'), 'MT-Script', false, 'warning');
                            return;
                        }
                        doc = app.activeDocument;
                        if (mtIsCS4) {
                            // CS4 адресует активную публикацию по имени. Проверяем
                            // однозначность выбора до копирования файлов и изменения связей.
                            var documentName = String(doc.name), sameNameCount = 0;
                            var windows = File.fs === 'Windows', openName, index;
                            if (windows) documentName = documentName.toLowerCase();
                            for (index = 0; index < app.documents.length; index++) {
                                openName = String(app.documents.item(index).name);
                                if (windows) openName = openName.toLowerCase();
                                if (openName === documentName) sameNameCount++;
                            }
                            if (sameNameCount !== 1) {
                                throw Error(MTUI.text(
                                    'Close the other open publication with the same name and retry.',
                                    'Закройте другую открытую публикацию с тем же именем и повторите операцию.'));
                            }
                        }
                        MTJournal.bind(doc);
                        if (MTJournal.allows('PERF')) perfStarted = new Date().getTime();
                        renamePhase('load_settings');
                        log = MTLog.open(doc, 'MT-RenameEqn.jsx', SCRIPT_PATH);
                        audit('INFO', 'SCRIPT_IDENTITY', SCRIPT_PATH, 'build=' + SCRIPT_BUILD + '; operation=RenameEqn');
                        scriptFolder = new File($.fileName).parent;
                        settings = MTSettings.load(scriptFolder).values;
                        
                        ru = settings.myLanguage === 'Russian';
                        audit('OK', 'SETTINGS', scriptFolder.fsName, 'Настройки загружены');

                        renamePhase('options_dialog');
                        var p = dialog(),
                            graphics;
                        if (!p) {
                            runOutcome = 'CANCELLED';
                            audit('CANCEL', 'DIALOG', doc.name, 'Диалог отменён');
                            finishRenameTiming();
                            MTUI.alert(MTUI.text('Cancelled. No files or links were changed.', 'Отменено. Файлы и связи не изменены.'), 'MT-Script');
                            return;
                        }
                        
                        targetFolderText = p.folder.fsName;
                        selectionScope = p.selection;
                        renamePhase('collect_graphics');
                        hideLinksPanel();
                        showProgress(1, MTUI.text('Collecting graphics', 'Сбор графических объектов'));
                        graphics = getGraphics(p.selection);
                        renamePhase('prepare_destination_and_settings');
                        showProgress(1, MTUI.text('Preparing destination and settings', 'Подготовка папки и настроек'));
                        
                        if (!p.folder.exists && !p.folder.create())
                            throw Error(tr('Cannot create folder: ', 'Не удалось создать папку: ') + p.folder.fsName);

                        MTSettings.saveLocal(MTSettings.context(), {
                            Folder: p.folder.fullName
                        });
                        tick(1);
                        try {
                            rename(p, graphics);
                        } finally {
                            graphics.length = 0;
                            graphics = null;
                            // Освобождает адаптер вместе с его кэшем до итогового диалога.
                            mtNativeAdapter = null;
                        }

                        if (progress) {
                            progress.close();
                            progress = null;
                        }
                        finishRenameTiming();
                        report();
                    }
                    var fatalError = null;
                    try {
                        run();
                    } catch (e) {
                        if (e && e.mtCancelled) {
                            runOutcome = 'CANCELLED';
                            MTJournal.write('CANCEL', 'RUN', title, MTLog.errorInfo(e));
                            if (progress) {
                                progress.close();
                                progress = null;
                            }
                            finishRenameTiming();
                            report();
                        } else {
                            MTJournal.error('RUN', e);
                            fatalError = e;
                            runOutcome = 'FAILED';
                            finishRenameTiming();
                            var detail = MTLog.errorInfo(e),
                                logProblem = log ? log.attempt('ERROR', 'RUN', title, detail) : '';
                            var message = MTUI.errorText(e);
                            if (done) message += MTUI.text('\nEquations already renamed: ', '\nУже переименовано формул: ') + done;
                            if (linksUpdated) message += MTUI.text('\nOut-of-date links updated: ', '\nОбновлено устаревших связей: ') + linksUpdated;
                            MTUI.alert(message + (logProblem && !e.mtLogFailure ? '\n' + MTUI.display(logProblem) : ''), 'MT-Script', true);
                        }
                    } finally {
                        if (progress) try {
                            progress.close();
                        } catch (closeError) {
                            MTJournal.error('CLOSE_PROGRESS', closeError);
                            if (log) log.attempt('WARN', 'CLOSE_PROGRESS', title, MTLog.errorInfo(closeError));
                        }
                        if (log) {
                            var finishProblem = log.attempt('END', 'RUN', title, 'result=' + (runOutcome === 'OK' && reportRows.length ? 'PARTIAL' : runOutcome) +
                                '; candidates=' + total + '; completed=' + done + '; skipped=' + skipped + '; errors=' + (
                                    reportRows.length + (fatalError ? 1 : 0)));
                            if (finishProblem && !fatalError) MTUI.alert(MTUI.display(finishProblem), 'MT-Script', true);
                        }
                    }

                })();
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTJournal.finish();
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

