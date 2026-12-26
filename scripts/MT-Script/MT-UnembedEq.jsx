/**
 * MT-UnembedEq.jsx — r28, 2026-11-17, извлечение без окон InDesign и отмена в окне прогресса.
 * Графика выбранной области либо документа временно извлекается и проверяется на MTEF.
 * Формулы получают свободные имена Eqn<номер> в выбранной папке и связанные размещения;
 * объекты без подтверждённой MTEF сохраняются без перекодирования под именами исходных связей.
 * Имена обычных изображений не попадают под маску Eqn<номер>; занятые имена не перезаписываются.
 * После завершения извлечения MT-Convert.jsx получает только успешно извлечённые формулы с MTEF
 * плоским массивом строк через app.doScript; промежуточный итоговый диалог не мешает продолжению.
 * Формат изображений определяется по содержимому; ошибочный суффикс связи EPS у WMF исправляется.
 * Передача Convert V2 разрешена одноразовым маркером запуска и очищается в finally.
 */
#target "InDesign"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"

(
    
    function(arguments) {
        // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
        var mtHostVersion = parseFloat(app.version);
        var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;

        // Модуль загружается рядом с выполняемым JSX только в тех версиях,
        // где этому скрипту нужен старый вариант операции.
        var MTCS4DocumentId, MTLegacyDoFileWithArguments;
        if (mtHostVersion >= 6 && mtHostVersion < 9) {
            var mtLegacyFile = new File(new File($.fileName).parent.fullName + '/MT-Legacy.jsx');
            if (!mtLegacyFile.exists) {
                throw Error('Не найден модуль совместимости / Missing compatibility module: ' + mtLegacyFile.fsName);
            }
            var createLegacyTools = $.evalFile(mtLegacyFile);
            var mtLegacy = createLegacyTools(mtLegacyFile);
            MTCS4DocumentId = mtLegacy.documentId;
            MTLegacyDoFileWithArguments = mtLegacy.doFileWithArguments;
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

var MTUI = MTCreateUI((function() { try { return new File($.fileName).parent; } catch (ignoredScriptFolder) { return null; } })());
function MTAnnotateUIError(error) {
    var choices = [
        ["The temporary folder contains files from the previous operation. They have been retained for recovery: ", "Служебная папка содержит файлы предыдущей операции. Они сохранены для восстановления: "],
        ["The source file was not found in the extraction folder; automatic embedding is unsafe", "Не найден исходный файл в папке извлечения; автоматическое встраивание небезопасно"],
        ["The extracted file was not found in the temporary folder: ", "Извлечённый файл не найден в служебной папке: "],
        ["The link to the original extracted file was not restored", "Не восстановлена связь с исходным извлечённым файлом"],
        ["The object no longer has an available link; graphic.id=", "Объект потерял доступную связь; graphic.id="],
        ["The object was not embedded after unlink", "После unlink объект не вернулся во встроенное состояние"],
        ["Cannot identify the graphic unambiguously; frame.id=", "Не удалось однозначно получить изображение; frame.id="],
        ["The link state changed after collecting the objects", "Состояние связи изменилось после сбора объектов"],
        ["MTFileTools client does not support inspectFile", "Клиент MTFileTools не поддерживает inspectFile"],
        ["The copy differs from the exported file: ", "Копия не совпадает с экспортированным файлом: "],
        ["The destination file name is already in use: ", "Имя назначения уже занято: "],
        ["The temporary folder must not be an alias: ", "Служебная папка не должна быть ярлыком: "],
        ["Final link and file verification failed: ", "Не прошла итоговая проверка связи и файла: "],
        ["The graphic is unavailable; frame.id=", "Изображение недоступно; frame.id="],
        ["Cannot delete temporary folder: ", "Не удалось удалить временную папку: "],
        ["Cannot delete temporary file: ", "Не удалось удалить временный файл: "],
        ["unembed did not extract the object", "unembed не извлёк объект"],
        ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
        ["The graphic frame is unavailable", "Фрейм изображения недоступен"],
        ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
        ["Cannot read: ", "Не удалось прочитать файл: "],
        ["Cannot create: ", "Не удалось создать папку: "],
        ["Cannot create folder: ", "Не удалось создать папку: "],
        ["Unexpected subfolder: ", "Неожиданный подкаталог: "],
        ["File copy failed: ", "Ошибка копирования: "]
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
            var scriptName = 'MT-UnembedEq.jsx';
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
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
            return api;
        })();
        try {
            (
                /**
                 * Изолирует состояние и функции извлечения встроенных формул. Выполняет run и обработку
                 * ошибок/финализацию, затем при успешном извлечении вызывает MT-Convert.jsx с подготовленным массивом строк.
                 */
                function() {
                    /* MTLog 1.1: одинаковый автономный журнал для скриптов MT-Script. */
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
                                    path: MTJournal.path()
                                };
                            }

                            return {open: open, errorInfo: errorInfo};
                        })();
                    /* End MTLog. */

                    /* Проверка MathType и извлечение MTEF делегированы постоянному MTFileTools.
                       Путь JSX сохраняется до evalFile, в том числе при запуске через doScript/COM. */
                    var mtNativeAdapter = null,
                        mtNativeScriptFile = String($.fileName);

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

                    /* MT-Script settings. ExtendScript / ECMAScript 3.
                       Standalone settings helpers; runtime entry points embed their own copy.
                       Общие параметры задаёт Dialog; этот модуль читает настройки и обслуживает локальный INI публикации.
                       Original setting names and defaults follow the source package 111.zip. */

                    var MTSettings = (
                        /**
                         * Создаёт модуль MTSettings с OWNER=UnembedEq для чтения параметров и сохранения собственных локальных
                         * Folder/FirstNumber/Mask. Общие настройки, схема типов и текущий context остаются внутри замыкания.
                         */
                        function() {
                            var OWNER = "UnembedEq";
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
                             * Кодирует строку как последовательность байтов UTF-16LE с начальным BOM FF FE. Возвращает двоичную строку для
                             * проверенной записи INI.
                             */
                            function utf16LEBytes(source) {
                                var blocks = ["\xFF\xFE"], chars = [],
                                    i, code;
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

                            /**
                             * Определяет кодировку по BOM либо расположению нулевых байтов: UTF-16LE, UTF-16BE или UTF-8; без этих
                             * признаков использует CP1251. Проверяет целостность UTF-16, читает текст и убирает начальный BOM.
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
                                        chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) <<
                                            8) :
                                            (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
                                        if (chars.length === 4096) {
                                            blocks.push(chars.join(""));
                                            chars = [];
                                        }
                                    }
                                    if (chars.length) blocks.push(chars.join(""));
                                    return blocks.join("").replace(/^\uFEFF/, "");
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
                            var current = null;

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
                             * Возвращает начальные локальные ключи UnembedEq: Folder/FirstNumber/Mask. Общие параметры schema в этот
                             * объект не добавляет.
                             */
                            function ownDefaults(target) {
                                var equations = documentFolder(target).fullName + '/Equations';
                                return {
                                    Folder: equations,
                                    FirstNumber: '1',
                                    Mask: '####'
                                };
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
                             * Читает обязательный глобальный INI и локальный INI сохранённой публикации, накладывая локальные значения
                             * поверх глобальных и defaults. Создаёт или дополняет локальный файл собственными ключами UnembedEq при
                             * необходимости и возвращает запомненный context.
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
                                lines = localDoc ? (localDoc.isIni ? null : parse(format(values, localDoc)).lines) :
                                    parse(format(values, globalDoc)).lines;
                                globalDoc = null;
                                extras = ownDefaults(target);
                                for (k in extras)
                                    if (extras.hasOwnProperty(k)) {
                                        v = localDoc && localDoc.isIni ? get(localDoc, OWNER, k) : undefined;
                                        if (v === undefined || (k === 'Folder' && !trim(v))) {
                                            if (!lines) lines = localDoc.lines.slice(0);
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
                                localNotice('OK', 'LOAD_SETTINGS', localFile);
                                return context;
                            }

                            /**
                             * Сохраняет только разрешённые ключи UnembedEq в локальный INI текущей публикации. Проверяет путь,
                             * однострочность значений и необходимость изменения, затем записывает файл через внутренний writeBatch.
                             */
                            function saveLocal(context, changes) {
                                if (!context) context = current;
                                if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
                                var expected = iniIn(documentFolder(context.document)),
                                    allowed = ownDefaults(context.document),
                                    k, value, changed = false;
                                if (!sameFile(expected, context.documentFile) || sameFile(expected, context.globalFile))
                                    fail('Invalid local settings destination', 'Неверный путь локальных настроек');
                                var previous = read(expected);
                                if (!previous) {
                                    context = load(context.folder, context.document);
                                    previous = read(expected);
                                }
                                var lines = previous.isIni ? null : parse(format(context.values, previous)).lines;
                                for (k in changes)
                                    if (changes.hasOwnProperty(k)) {
                                        if (!allowed.hasOwnProperty(k))
                                            fail('The script cannot change this setting',
                                                'Скрипту запрещено менять этот параметр', OWNER + '/' + k);
                                        value = String(changes[k]);
                                        if (/[\r\n\x00]/.test(value)) fail('Invalid setting value',
                                            'Значение настройки содержит перевод строки или NUL', OWNER + '/' + k);
                                        if (get(previous, OWNER, k) !== value) {
                                            if (!lines) lines = previous.lines.slice(0);
                                            set(lines, OWNER, k, value);
                                            changed = true;
                                        }
                                    }
                                if (!changed) return;
                                var output = finish(lines);
                                previous = null;
                                lines = null;
                                if (output !== readText(expected)) writeBatch([{
                                    file: expected,
                                    text: output
                                }]);
                                localNotice('OK', 'LOCAL_SETTINGS_SAVE', expected);
                            }

                            return {
                                load: load,
                                saveLocal: saveLocal,
                                context:
                                    /**
                                     * Возвращает сохранённый модулем current — контекст последнего load с путями INI, документом и рассчитанными
                                     * значениями. Не перечитывает и не изменяет файлы.
                                     */
                                    function() {
                                        return current;
                                    },
                                defaults: defaults,
                                number: number,
                                parse: parse,
                                get: get,
                                merge: merge,
                                read: read,
                                readText: readText,
                                readBytes: readBytes,
                                utf16LEBytes: utf16LEBytes
                            };

                        })();

                    var FSO = (
                        /**
                         * Создаёт модуль FSO для определения имён и номеров Eqn, побайтного сравнения и
                         * создания служебных папок. Возвращает набор методов с локальным счётчиком временных папок.
                         */
                        function() {
                            var copySequence = 0;
                            var unembedRunName = null;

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
                             * Делает снимок коллекции c в обычный массив в текущем порядке. Поддерживает коллекции InDesign с item(i) и
                             * массивоподобные объекты; пустой аргумент даёт []. Изменение полученного массива не изменяет состав исходной
                             * коллекции.
                             */
                            function list(c) {
                                var a = [],
                                    i;
                                if (c)
                                    for (i = 0; i < c.length; i++) a.push(c[i]);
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
                                if (File.fs !== 'Windows') return s;
                                // Windows folds case in both ASCII names and encoded Cyrillic path components.
                                return s.toLowerCase().replace(/%d0%(?:81|[9a][0-9a-f])/g, function(letter) {
                                    return File.encode(File.decode(letter).toLowerCase()).toLowerCase();
                                });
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
                             * Сканирует файлы с именами Eqn и расширениями EPS/WMF/GIF без обхода подкаталогов.
                             * Возвращает {max} с максимальным строковым номером либо null при отмене.
                             */
                            function scan(folder) {
                                var files = folder.exists ? folder.getFiles() : [],
                                    r = {max: '0'},
                                    i, m;
                                showProgress(files.length);
                                if (cancelRequested) return null;
                                for (i = 0; i < files.length; i++) {
                                    if (files[i] instanceof File && (m = eq(files[i]))) {
                                        if (cmp(m[1], r.max) > 0) r.max = norm(m[1]);
                                    }
                                    if ((i + 1) % 64 === 0 || i + 1 === files.length) {
                                        tick(i + 1);
                                        if (cancelRequested) return null;
                                    }
                                }
                                return r;
                            }

                            /**
                             * Проверяет существование и одинаковую длину файлов, затем сравнивает их строго по блокам до 65536 байт.
                             * Требует полного чтения каждого блока, отсутствия ошибок и конца обоих файлов; дескрипторы закрывает в
                             * finally.
                             */
                            function sameBytes(a, b) {
                                a = new File(a.fullName);
                                b = new File(b.fullName);
                                if (!a.exists || !b.exists || a.length !== b.length) return false;
                                var remaining = a.length,
                                    count, x, y;
                                if (!a.open('r')) throw MTAnnotateUIError(Error('Cannot read: ' + a.fsName + ' ' + a.error));
                                try {
                                    a.encoding = 'BINARY';
                                    if (!a.seek(0, 0)) throw Error(a.error);
                                    if (!b.open('r')) throw MTAnnotateUIError(Error('Cannot read: ' + b.fsName + ' ' + b.error));
                                    try {
                                        b.encoding = 'BINARY';
                                        if (!b.seek(0, 0)) throw Error(b.error);
                                        while (remaining > 0) {
                                            count = Math.min(65536, remaining);
                                            x = a.read(count);
                                            y = b.read(count);
                                            if (a.error || b.error || x.length !== count || y.length !== count) throw Error(
                                                'Incomplete binary read: ' + a.fsName + ' / ' + b.fsName + ' ' + a.error + ' ' + b.error);
                                            if (x !== y) return false;
                                            remaining -= count;
                                        }
                                        return a.eof && b.eof;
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
                            /**
                             * Выделяет собственную подпапку запуска под .mt-stage выбранной папки.
                             * Файлы прежнего восстановления и параллельных операций остаются на месте.
                             * После успешного элемента cleanupStage удаляет его файлы и подпапку.
                             * Для очередного элемента этого запуска используем то же имя.
                             */
                            function tempFolder(parent) {
                                var root = new Folder(parent.fullName + '/.mt-stage');
                                var stage, prefix, suffix;
                                try {
                                    if (!root.exists && !root.create() && !root.exists) {
                                        throw MTAnnotateUIError(Error('Cannot create: ' + root.fsName + '\n' + root.error));
                                    }
                                    if (root.alias) {
                                        throw MTAnnotateUIError(Error('Служебная папка не должна быть ярлыком: ' + root.fsName));
                                    }

                                    if (unembedRunName === null) {
                                        // В разных версиях InDesign время запуска может совпасть.
                                        // Исключаем из кандидатов также занятые файлы и пустые папки.
                                        prefix = 'Unembed-ID' + mtHostVersion + '-' + new Date().getTime() +
                                            '-' + Math.floor(Math.random() * 2147483647) + '-';
                                        suffix = 0;
                                        while (true) {
                                            stage = new Folder(root.fullName + '/' + prefix + (++suffix));
                                            if (stage.exists || new File(stage.fullName).exists || stage.alias) continue;
                                            if (stage.create()) break;
                                            // Если кандидат занят между проверкой и созданием,
                                            // берём следующее имя. Ошибку доступа возвращаем вызывающему коду.
                                            if (!stage.exists && !new File(stage.fullName).exists) {
                                                throw MTAnnotateUIError(Error('Cannot create: ' + stage.fsName + '\n' + stage.error));
                                            }
                                        }
                                    } else {
                                        stage = new Folder(root.fullName + '/' + unembedRunName);
                                        if (stage.alias) {
                                            throw MTAnnotateUIError(Error('Служебная папка не должна быть ярлыком: ' + stage.fsName));
                                        }
                                        if (stage.exists && stage.getFiles().length) {
                                            throw MTAnnotateUIError(Error(
                                                'Служебная папка содержит файлы предыдущей операции. Они сохранены для восстановления: ' +
                                                stage.fsName));
                                        }
                                        if (!stage.exists && !stage.create()) {
                                            throw MTAnnotateUIError(Error('Cannot create: ' + stage.fsName + '\n' + stage.error));
                                        }
                                    }
                                    unembedRunName = stage.name;
                                    return stage;
                                } catch (e) {
                                    e.mtStageBlocked = true;
                                    throw e;
                                }
                            }


                            function installCopy(source, destination) {
                                if (!source.exists || source.length <= 0) throw Error(tr('Source is missing or empty: ',
                                    'Исходный файл отсутствует или пуст: ') + source.fsName);
                                if (destination.exists || new Folder(destination.fullName).exists) throw Error(tr('Destination already exists: ',
                                    'Имя назначения уже занято: ') + destination.fsName);
                                var temporary, temporaryPath;
                                do {
                                    temporary = new File(destination.parent.fullName + '/.mt-unembed-copy-' +
                                        unembedRunName + '-' + (++copySequence) + '.tmp');
                                } while (temporary.exists || new Folder(temporary.fullName).exists);
                                temporaryPath = temporary.fullName;
                                try {
                                    if (!source.copy(temporaryPath) || !sameBytes(source, temporary)) throw Error(tr('Copy verification failed: ',
                                        'Не прошла проверка копирования: ') + source.fsName + '; ' + source.error);
                                    if (new File(destination.fullName).exists || new Folder(destination.fullName).exists ||
                                            !temporary.rename(File.decode(destination.name))) throw Error(tr('Cannot install file without overwriting: ',
                                        'Не удалось установить файл без перезаписи существующего: ') + destination.fsName + '; ' + temporary.error);
                                    if (!sameBytes(source, destination)) throw Error(tr('Installed copy verification failed; file retained: ',
                                        'Итоговая проверка копии не пройдена; файл сохранён: ') + destination.fsName);
                                } finally {
                                    var remaining = new File(temporaryPath);
                                    if (remaining.exists && !remaining.remove()) audit('WARN', 'CLEANUP_COPY', remaining.fsName, remaining.error);
                                }
                                return destination;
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
                                sameBytes: sameBytes,
                                installCopy: installCopy,
                                tempFolder: tempFolder
                            };
                        })();
                    var cs4DocumentId;
                    var title = 'MT-UnembedEq';
                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0,
                        doc, settings, scriptFolder;
                    var reportRows = [],
                        uiReportRows = [],
                        unembedNotes = [],
                        extracted = [],
                        handoff = null,
                        done = 0,
                        imagesDone = 0,
                        unknownImagesDone = 0,
                        skipped = 0,
                        total = 0,
                        processed = 0,
                        progress = null,
                        cancelRequested = false,
                        log = null,
                        runOutcome = 'OK';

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

                    /**
                     * Передаёт событие в открытый журнал Unembed; при отсутствии log ничего не записывает. Не меняет счётчики и
                     * список извлечённых объектов.
                     */
                    function audit(level, action, object, detail) {
                        if (log) log.write(level, action, object, detail);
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
                        var text = cancelRequested ? MTUI.text('Extraction cancelled.\n', 'Извлечение отменено.\n') : '';
                        if (cancelRequested && done + imagesDone)
                            text += MTUI.text('Already extracted files and links were retained.\n',
                                'Уже извлечённые файлы и связи сохранены.\n');
                        text += MTUI.text('Candidates: ', 'Кандидатов: ') + total +
                            MTUI.text('\nEquations with MTEF: ', '\nФормул с MTEF: ') + done +
                            MTUI.text('\nImages saved without conversion: ', '\nИзображений сохранено без перекодирования: ') + imagesDone +
                            MTUI.text('\nSkipped: ', '\nПропущено: ') + skipped +
                            MTUI.text('\nErrors: ', '\nОшибок: ') + reportRows.length;
                        if (cancelRequested && total > processed)
                            text += MTUI.text('\nNot processed: ', '\nНе обработано: ') + (total - processed);
                        if (skipped) text += MTUI.text('\nSkipped objects do not have an embedded link.',
                            '\nПропущенные объекты не имеют встроенной связи.');
                        if (!cancelRequested && !total && !reportRows.length) text += MTUI.text('\nNo objects require this operation.',
                            '\nОбъектов, требующих этой операции, нет.');
                        if (unembedNotes.length) text += '\n' + unembedNotes.join('\n');
                        var notificationType = reportRows.length ? (done + imagesDone ? 'warning' : 'error') :
                            unembedNotes.length ? 'warning' : cancelRequested ? 'info' : done + imagesDone ? 'success' : 'info';
                        MTUI.notify(MTUI.display(text), notificationType);
                        if (!reportRows.length) {
                            MTUI.alert(MTUI.display(text), 'MT-Script', false, 'none');
                            return;
                        }
                        var w = new Window('dialog', 'MT-Script');
                        w.add('statictext', undefined, MTUI.display(text), {
                            multiline: true
                        });
                        var box = w.add('edittext', undefined, uiReportRows.join('\n\n'), {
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

                    /**
                     * Устанавливает значение progress.bar в n и обновляет окно, если индикатор создан. Если progress отсутствует,
                     * ничего не делает; счётчики результатов операции не изменяет.
                     */
                    function tick(n) {
                        if (progress) try {
                            if (!progress.visible) return;
                            progress.bar.value = n;
                            progress.update();
                        } catch (uiError) {
                            MTJournal.error('PROGRESS_UPDATE', uiError);
                            closeProgress();
                        }
                    }

                    /** Закрывает индикатор, не прерывая обработку при ошибке окна. */
                    function closeProgress() {
                        var window = progress;
                        progress = null;
                        if (window) try {
                            window.close();
                        } catch (uiError) {
                            MTJournal.error('CLOSE_PROGRESS', uiError);
                        }
                    }

                    function requestCancel() {
                        if (!progress || cancelRequested) return;
                        cancelRequested = true;
                        try {
                            progress.cancelButton.enabled = false;
                            progress.status.text = MTUI.text('Stopping after the current operation…',
                                'Остановка после текущей операции…');
                        } catch (uiError) {
                            MTJournal.error('PROGRESS_CANCEL', uiError);
                            closeProgress();
                        }
                    }

                    function finishCancellation() {
                        if (!cancelRequested) return false;
                        runOutcome = 'CANCELLED';
                        audit('CANCEL', 'PROGRESS', doc.name, 'Отмена пользователем');
                        closeProgress();
                        perfPhase('result_dialog');
                        report();
                        return true;
                    }

                    /**
                     * Создаёт немодальное окно индикатора для n объектов, если включён settings.myCP. Верхняя граница не меньше 1;
                     * сохраняет окно в progress. Закрытие выполняет управляющая процедура.
                     */
                    function showProgress(n) {
                        if (!settings.myCP) return;
                        try {
                            if (!progress) {
                                var palette = new Window('palette', 'MT-Script');
                                progress = palette;
                                progress.status = progress.add('statictext', undefined, '');
                                progress.status.preferredSize = [540, 22];
                                progress.bar = progress.add('progressbar', undefined, 0, Math.max(1, n));
                                progress.bar.preferredSize = [540, 18];
                                progress.bar.maxvalue = Math.max(1, n);
                                progress.bar.value = 0;
                                progress.cancelButton = progress.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                                progress.cancelButton.onClick = function() {
                                    if (progress === palette) requestCancel();
                                };
                                progress.onClose = function() {
                                    if (progress !== palette) return true;
                                    requestCancel();
                                    return false;
                                };
                                progress.show();
                            } else {
                                progress.bar.maxvalue = Math.max(1, n);
                                progress.bar.value = 0;
                                if (progress.visible) progress.update();
                            }
                        } catch (uiError) {
                            MTJournal.error('OPEN_PROGRESS', uiError);
                            closeProgress();
                        }
                    }

                    /** Показывает текущую операцию без изменения счётчиков обработки. */
                    function phase(name, item) {
                        if (progress) try {
                            if (!progress.visible) return;
                            if (!cancelRequested) progress.status.text = name + (item ? ': ' + item : '');
                            progress.update();
                        } catch (uiError) {
                            MTJournal.error('PROGRESS_PHASE', uiError);
                            closeProgress();
                        }
                    }

                    /**
                     * Один раз читает локальные UnembedEq/Folder, FirstNumber, Mask и общую Equations/Format для полей диалога. Исправляет
                     * пустую папку и неподходящие номер/ширину на значения по умолчанию; неверный общий формат вызывает ошибку.
                     */
                    function readOwn() {
                        var c = MTSettings.context(),
                            parsed = MTSettings.read(c.documentFile),
                            p = {
                                first: ownValue('UnembedEq', 'FirstNumber', '1'),
                                width: ownValue('UnembedEq', 'Mask', '####').length,
                                folder: ownValue('UnembedEq', 'Folder', doc.filePath.fullName + '/Equations'),
                                format: ownValue('Equations', 'Format', settings.myEPS_WMF).toLowerCase()
                            };
                        if (!/^\.(eps|wmf|gif)$/.test(p.format)) throw Error(tr('Invalid Convert format: ',
                            'Неверный формат Convert: ') + p.format);
                        if (!p.folder.replace(/^\s+|\s+$/g, '')) p.folder = doc.filePath.fullName + '/Equations';
                        if (!/^\d+$/.test(p.first) || FSO.cmp(p.first, '1') < 0) p.first = '1';
                        if (p.width < 4 || p.width > 100) p.width = 4;
                        return p;

                        function ownValue(section, key, fallback) {
                            var value = parsed ? MTSettings.get(parsed, section, key) : undefined;
                            return value === undefined ? fallback : value;
                        }
                    }

                    /**
                     * Показывает папку назначения, маску, первый номер, область и конечный формат для Convert. Читает исходные
                     * значения через readOwn; относительную папку связывает с сохранённой публикацией. Возвращает проверенный
                     * объект параметров или null при отмене; до подтверждения не создаёт папок и не меняет связей.
                     */
                    function dialog() {
                        var p = readOwn(),
                            folder;
                        if (/^(?:[A-Za-z]:[\\\/]|\/|~)/.test(p.folder)) folder = new Folder(p.folder);
                        else folder = new Folder(doc.filePath.fullName + '/' + p.folder);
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
                        w.add('statictext', undefined, MTUI.text('First number (existing numbers will not be reused)',
                            'Первый номер (существующие номера не используются)'));
                        var start = w.add('edittext', undefined, p.first);
                        w.add('statictext', undefined, MTUI.text('Final equation format', 'Конечный формат формул'));
                        var format = w.add('dropdownlist', undefined, ['EPS', 'WMF', 'GIF']);
                        format.selection = p.format === '.wmf' ? 1 : p.format === '.gif' ? 2 : 0;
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
                             * Проверяет маску из 4–100 знаков #, положительный первый номер до 100 цифр и наличие допустимого выделения
                             * для Selection. Приводит папку к пути относительно публикации, формирует {folder, width, first, selection,
                             * format} и закрывает окно с кодом 1.
                             */
                            function() {
                                var m = mask.text.replace(/^\s+|\s+$/g, ''),
                                    first = start.text.replace(/^\s+|\s+$/g, '');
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
                                if (!/^(?:[A-Za-z]:[\\\/]|\/|~)/.test(entered)) entered = doc.filePath.fullName + '/' + entered;
                                result = {
                                    folder: new Folder(entered),
                                    width: m.length,
                                    first: FSO.norm(first),
                                    selection: scope.selection.index === 1,
                                    format: '.' + format.selection.text.toLowerCase()
                                };
                                w.close(1);
                            };
                        return w.show() === 1 ? result : null;
                    }

                    /**
                     * Безопасно читает itemLink графического объекта, проверяя действительность графики и связи. Неподдерживаемое
                     * свойство, недоступный объект или исключение дают null.
                     */
                    function getGraphicLinkSafe(g) {
                        try {
                            var l = g.itemLink;
                            if (g.isValid && l && l.isValid) return l;
                        } catch (_) {}
                        return null;
                    }

                    /**
                     * Для всей публикации возвращает снимок doc.allGraphics; для выделения берёт сам выбранный Graphic или
                     * allGraphics каждого выбранного контейнера. Пропускает неподдерживаемые объекты и исключает повторные Graphic
                     * по id без обхода текстовых интервалов.
                     */
                    function getGraphics(selectionOnly) {
                        if (!selectionOnly) return FSO.list(doc.allGraphics);
                        var result = [],
                            seen = {},
                            selection = app.selection,
                            i, j, items, g, key, scanned = 0;
                        for (i = 0; i < selection.length && !cancelRequested; i++) {
                            if (getGraphicLinkSafe(selection[i])) items = [selection[i]];
                            else {
                                try {
                                    items = selection[i].allGraphics;
                                } catch (_) {
                                    items = null;
                                }
                            }
                            if (!items) continue;
                            for (j = 0; j < items.length && !cancelRequested; j++) {
                                if (++scanned % 64 === 0)
                                    phase(MTUI.text('Collecting graphics', 'Сбор изображений'));
                                if (cancelRequested) break;
                                g = items[j];
                                key = '$' + g.id;
                                if (!seen[key]) {
                                    seen[key] = true;
                                    result.push(g);
                                }
                            }
                        }
                        return result;
                    }

                    /** Сохраняет конкретный фрейм до операций, способных заменить Graphic. */
                    function graphicTarget(g) {
                        var frame = g.parent;
                        if (frame.getElements) frame = frame.getElements()[0];
                        if (!frame || frame.isValid === false) throw MTAnnotateUIError(Error('Фрейм изображения недоступен'));
                        return {
                            frame: frame,
                            frameId: frame.id,
                            graphicId: g.id,
                            graphicCount: frame.graphics.length
                        };
                    }

                    /**
                     * Получает текущую графику через сохранённый фрейм, затем её связь. Если прежний ID исчез, допускает
                     * замену только единственного изображения. В неоднозначном фрейме не выбирает соседнюю графику.
                     */
                    function currentLink(target) {
                        var frame = target.frame, g, l;
                        if (!doc || doc.isValid === false || !frame || frame.isValid === false || frame.id !== target.frameId)
                            throw MTAnnotateUIError(Error('Фрейм изображения недоступен; frame.id=' + target.frameId));
                        if (mtIsCS4) {
                            // При повторном открытии INDD старый спецификатор может снова
                            // найти фрейм с тем же ID. Не меняем связи такой публикации.
                            var owner = frame, depth = 0;
                            while (owner && owner.isValid && FSO.kind(owner) !== 'Document' && depth++ < 100) {
                                owner = owner.parent;
                            }
                            if (FSO.kind(owner) !== 'Document' || MTCS4DocumentId(owner, true) !== cs4DocumentId) {
                                throw MTAnnotateUIError(Error(tr('The original document was closed or replaced.',
                                    'Исходная публикация закрыта или заменена.')));
                            }
                        }
                        g = frame.graphics.itemByID(target.graphicId);
                        if (!g || g.isValid === false) {
                            if (target.graphicCount !== 1 || frame.graphics.length !== 1) throw MTAnnotateUIError(Error(
                                'Не удалось однозначно получить изображение; frame.id=' + target.frameId + '; graphic.id=' + target.graphicId));
                            g = frame.graphics.item(0);
                        }
                        if (g && g.getElements) g = g.getElements()[0];
                        if (!g || g.isValid === false || g.parent.id !== target.frameId)
                            throw MTAnnotateUIError(Error('Изображение недоступно; frame.id=' + target.frameId + '; graphic.id=' + target.graphicId));
                        l = getGraphicLinkSafe(g);
                        if (!l) throw MTAnnotateUIError(Error('Объект потерял доступную связь; graphic.id=' + target.graphicId));
                        target.graphicId = g.id;
                        return l;
                    }

                    function subject(g) {
                        var name = 'Graphic',
                            id = '?';
                        try {
                            id = g.id;
                        } catch (_) {}
                        try {
                            name = String(g.itemLink.name);
                        } catch (_) {}
                        return name + '; graphic.id=' + id;
                    }
                    // Возвращает встроенное состояние даже если unembed изменил DOM и затем выбросил ошибку.

                    /**
                     * Возвращает незафиксированный временно извлечённый объект во встроенное состояние: при необходимости
                     * восстанавливает связь с source, требует файл внутри stage и вызывает unlink. Перечитывает Link после
                     * relink/update/unlink и подтверждает LINK_EMBEDDED после встраивания; небезопасное восстановление вызывает
                     * ошибку.
                     */
                    function restoreEmbedded(target, stage, source) {
                        var l = currentLink(target),
                            f;
                        if (l.status === LinkStatus.LINK_EMBEDDED) return;
                        if (source && source.exists) {
                            if (FSO.path(new File(l.filePath)) !== FSO.path(source)) {
                                l.relink(source);
                                l = currentLink(target);
                                l.update();
                                l = currentLink(target);
                            }
                            f = new File(l.filePath);
                            if (FSO.path(f) !== FSO.path(source)) throw MTAnnotateUIError(Error(
                                'Не восстановлена связь с исходным извлечённым файлом'));
                        } else f = new File(l.filePath);
                        if (!stage || !f.exists || FSO.path(f.parent) !== FSO.path(stage))
                            throw MTAnnotateUIError(Error('Не найден исходный файл в папке извлечения; автоматическое встраивание небезопасно'));
                        l.unlink();
                        l = currentLink(target);
                        if (l.status !== LinkStatus.LINK_EMBEDDED) throw MTAnnotateUIError(Error(
                            'После unlink объект не вернулся во встроенное состояние'));
                    }

                    /**
                     * Удаляет файлы и саму принадлежащую операции временную папку stage. Не удаляет вложенные каталоги рекурсивно:
                     * неожиданная подпапка или отказ remove сообщаются как ошибка очистки.
                     */
                    function cleanupStage(stage) {
                        if (!stage || !stage.exists) return;
                        if (stage.alias || stage.parent.alias) {
                            throw MTAnnotateUIError(Error('Служебная папка не должна быть ярлыком: ' + stage.fsName));
                        }
                        var files = stage.getFiles(),
                            i;
                        for (i = 0; i < files.length; i++) {
                            if (!(files[i] instanceof File)) throw MTAnnotateUIError(Error('Неожиданный подкаталог: ' + files[i].fsName));
                            if (!files[i].remove()) throw MTAnnotateUIError(Error('Не удалось удалить временный файл: ' + files[i].fsName + '\n' +
                                files[i].error));
                        }
                        if (!stage.remove()) throw MTAnnotateUIError(Error('Не удалось удалить временную папку: ' + stage.fsName + '\n' + stage.error));
                    }


                    /**
                     * Определяет формат по сигнатуре извлечённых байтов, а не по суффиксу связи.
                     * Для неизвестной сигнатуры возвращает пустую строку: оригинал всё равно сохраняется.
                     */
                    function detectedImageExtension(file, strictPDF) {
                        var data, offset, type, version, size, text;
                        file = new File(file.fullName);
                        file.encoding = 'BINARY';
                        if (!file.open('r')) throw Error(tr('Cannot read image: ', 'Не удалось прочитать изображение: ') + file.fsName + '; ' + file.error);
                        try {
                            file.encoding = 'BINARY';
                            if (!file.seek(0, 0)) throw Error(file.error);
                            data = file.read(4096);
                            if (file.error) throw Error(file.error);
                        } finally {
                            file.close();
                        }
                        function readByte(at) { return data.charCodeAt(at) & 255; }
                        function word(at) { return readByte(at) + readByte(at + 1) * 256; }
                        function dword(at) { return word(at) + word(at + 2) * 65536; }
                        offset = data.length >= 4 && dword(0) === 0x9AC6CDD7 ? 22 : 0;
                        if (data.length >= offset + 18) {
                            type = word(offset);
                            version = word(offset + 4);
                            size = dword(offset + 6) * 2;
                            if ((type === 1 || type === 2) && word(offset + 2) === 9 &&
                                    (version === 0x0100 || version === 0x0300) && size >= 24 &&
                                    size + offset <= file.length && word(offset + 16) === 0) return 'wmf';
                        }
                        if (data.length >= 88 && dword(0) === 1 && dword(4) >= 88 && dword(4) <= file.length &&
                                data.substring(40, 44) === ' EMF' && dword(48) >= dword(4) && dword(48) <= file.length) return 'emf';
                        if (data.substring(0, 8) === '\x89PNG\r\n\x1A\n') return 'png';
                        if (/^GIF8[79]a/.test(data)) return 'gif';
                        if (data.length >= 3 && readByte(0) === 255 && readByte(1) === 216 && readByte(2) === 255) return 'jpg';
                        if (data.substring(0, 4) === 'II*\x00' || data.substring(0, 4) === 'MM\x00*' ||
                                data.substring(0, 8) === 'II+\x00\x08\x00\x00\x00' || data.substring(0, 8) === 'MM\x00+\x00\x08\x00\x00') return 'tif';
                        if (data.length >= 26 && data.substring(0, 2) === 'BM' && dword(2) >= 26 && dword(2) <= file.length) return 'bmp';
                        if (data.length >= 6 && data.substring(0, 4) === '8BPS' && readByte(4) === 0 && (readByte(5) === 1 || readByte(5) === 2))
                            return readByte(5) === 1 ? 'psd' : 'psb';
                        if (data.length >= 30 && dword(0) === 0xC6D3D0C5 && dword(4) >= 30 && dword(8) > 0 &&
                                dword(4) + dword(8) <= file.length) return 'eps';
                        if (/^%!PS/.test(data)) return /^%!PS[^\r\n]*\bEPSF-/.test(data) ? 'eps' : 'ps';
                        if (strictPDF ? /^%PDF-\d\.\d/.test(data) : /%PDF-\d\.\d/.test(data.substring(0, 1024))) return 'pdf';
                        if (data.length >= 12 && data.substring(0, 4) === 'RIFF' && data.substring(8, 12) === 'WEBP') return 'webp';
                        if (data.substring(0, 12) === '\x00\x00\x00\x0CjP  \r\n\x87\n') return 'jp2';
                        if (data.length >= 4 && readByte(0) === 255 && readByte(1) === 79 && readByte(2) === 255 && readByte(3) === 81) return 'j2k';
                        text = data;
                        if ((readByte(0) === 255 && readByte(1) === 254) || (readByte(0) === 254 && readByte(1) === 255))
                            text = data.substring(2).replace(/\x00/g, '');
                        else if (data.substring(0, 3) === '\xEF\xBB\xBF') text = data.substring(3);
                        if (/^\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE\s+svg[\s\S]*?>\s*)?<svg[\s>]/i.test(text)) return 'svg';
                        return '';
                    }

                    /**
                     * Выбирает имя изображения по имени связи до извлечения и фактическому формату байтов.
                     * Неизвестный формат сохраняет с исходным суффиксом. Сохраняет кириллицу и пробелы,
                     * заменяет недопустимые символы, обходит занятые имена и исключает маску формул Eqn<номер>.
                     */
                    function imageDestination(folder, linkName, graphicId, detectedExtension, sourceName, missingPaths) {
                        var original = String(linkName || sourceName || ''), match = /\.([A-Za-z][A-Za-z0-9]{0,15})$/.exec(original);
                        var declared = match ? match[1].toLowerCase() : '', extension = detectedExtension || declared;
                        // Эквивалентные суффиксы JPEG/TIFF сохраняются. AI может содержать PDF или PostScript.
                        if ((detectedExtension === 'jpg' && /^(jpg|jpeg|jpe)$/.test(declared)) ||
                                (detectedExtension === 'tif' && /^(tif|tiff)$/.test(declared)) ||
                                (declared === 'ai' && /^(pdf|eps|ps)$/.test(detectedExtension))) extension = declared;
                        var stem = match ? original.substring(0, original.length - match[0].length) : original;
                        extension = extension.replace(/[\\\/:*?"<>|\x00-\x1F]/g, '_').replace(/[.\s]+$/g, '');
                        stem = stem.replace(/[\\\/:*?"<>|\x00-\x1F]/g, '_').replace(/^\s+|[.\s]+$/g, '');
                        if (!stem) stem = tr('Image ', 'Изображение ') + graphicId;
                        if (/^Eqn\d+$/i.test(stem)) stem = tr('Image ', 'Изображение ') + stem;
                        if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(stem)) stem = '_' + stem;
                        // Оставляем запас для суффикса и расширения в имени файла Windows.
                        if (stem.length > 160) stem = stem.substring(0, 160).replace(/[.\s]+$/g, '');
                        var suffix = 1, dest;
                        do {
                            dest = new File(folder.fullName + '/' + File.encode(stem + (suffix === 1 ? '' : ' (' + suffix + ')') + (extension ? '.' + extension : '')));
                            suffix++;
                        } while (missingPaths['$' + FSO.path(dest)] || dest.exists || new Folder(dest.fullName).exists);
                        return dest;
                    }

                    /**
                     * Только ok=true с поддерживаемым контейнером и непустым convertText подтверждает формулу.
                     * ok=false или пустое extension сохраняют причину проверки, но не допускают объект в список Convert.
                     */
                    function inspectExtracted(adapter, source) {
                        // Пакетный API возвращает ошибку элемента как данные; inspectFile выбрасывает её как исключение.
                        var reports = adapter.inspectFiles([source]);
                        if (!reports || reports.length !== 1) throw Error(tr('Invalid MTFileTools result count: ',
                            'Некорректное количество результатов MTFileTools: ') + source.fsName);
                        var info = reports[0];
                        if (!info || typeof info.ok !== 'boolean') throw Error(tr('Invalid MTFileTools inspect result: ',
                            'Некорректный результат проверки MTFileTools: ') + source.fsName);
                        var reason = String(info.reason || (info.error && info.error.message) ||
                            tr('MTEF was not confirmed.', 'MTEF не подтверждена.'));
                        var extension = String(info.extension || '').toLowerCase();
                        if (!info.ok) {
                            var detail = info.error;
                            if (!detail || typeof detail.code !== 'string' || typeof detail.message !== 'string')
                                throw Error(tr('Invalid MTFileTools item error: ', 'Некорректное описание ошибки MTFileTools: ') + source.fsName);
                            reason = 'MTFileTools [' + detail.code + ']: ' + detail.message;
                            // Инспектор применяет лимит до разбора. После такого ответа подходит только
                            // известная сигнатура, исключающая нативные контейнеры MTEF (EPS, WMF, GIF).
                            if (detail.code === 'FILE_TOO_LARGE') {
                                var imageExtension = detectedImageExtension(source, true);
                                if (/^(jpg|png|tif|bmp|psd|psb|pdf|emf|webp|jp2|j2k|svg)$/.test(imageExtension))
                                    return {equation: false, extension: '', imageExtension: imageExtension,
                                        reason: tr('Image format outside the MathType inspector: ',
                                            'Формат изображения не входит в форматы инспектора MathType: ') + imageExtension};
                            }
                            // Ошибку доступа, неподтверждённый формат выше лимита или сбой службы сохраняем.
                            if (detail.code !== 'MTEF_NOT_FOUND' && detail.code !== 'MTEF_PARSE') {
                                var failed = Error(reason + '; ' + source.fsName);
                                failed.mtftCode = detail.code;
                                throw failed;
                            }
                            return {equation: false, extension: '', reason: reason,
                                warning: detail.code === 'MTEF_PARSE' ? reason : ''};
                        }
                        if (!extension) return {equation: false, extension: '', reason: reason, warning: ''};
                        if (!/^(eps|wmf|gif)$/.test(extension) || typeof info.mtefData !== 'string' || !info.mtefData.length ||
                                typeof info.convertText !== 'string' || !/\S/.test(info.convertText))
                            throw Error(tr('Incomplete MTFileTools equation result: ', 'Неполный результат проверки формулы MTFileTools: ') + source.fsName);
                        return {equation: true, extension: extension, reason: reason};
                    }

                    function extractLink(link, folder) {
                        var preferences = app.scriptPreferences,
                            interaction = preferences.userInteractionLevel,
                            failed = false,
                            extractionError;
                        try {
                            preferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
                            link.unembed(folder);
                        } catch (nativeError) {
                            failed = true;
                            extractionError = nativeError;
                        }
                        try {
                            preferences.userInteractionLevel = interaction;
                        } catch (restoreError) {
                            MTJournal.error('RESTORE_INTERACTION', restoreError);
                            // Do not use a changed preference as the baseline for the next extraction.
                            try {
                                preferences.userInteractionLevel = interaction;
                            } catch (retryError) {
                                var detail = tr('Unable to restore the InDesign interaction level: ',
                                    'Не удалось восстановить режим взаимодействия InDesign: ') + MTLog.errorInfo(retryError);
                                if (failed) detail += '\n' + MTLog.errorInfo(extractionError);
                                var fatal = new Error(detail);
                                fatal.mtInteractionFailure = true;
                                throw fatal;
                            }
                        }
                        if (failed) throw extractionError;
                    }

                    // A missing destination can still belong to a link elsewhere in the document.
                    function missingLinkPaths() {
                        var paths = {}, links = doc.links.length ? doc.links.everyItem().getElements() : [], rawPath, i;
                        showProgress(links.length);
                        phase(MTUI.text('Checking missing links', 'Проверка потерянных связей'));
                        for (i = 0; i < links.length && !cancelRequested; i++) {
                            if (i % 64 === 0) {
                                tick(i);
                                if (cancelRequested) break;
                            }
                            try {
                                if (links[i].status === LinkStatus.LINK_MISSING) {
                                    rawPath = links[i].filePath;
                                    if (rawPath) paths['$' + FSO.path(new File(rawPath))] = true;
                                }
                            } catch (ignoredLink) {}
                        }
                        if (!cancelRequested) tick(links.length);
                        return paths;
                    }

                    function unembed(p, graphics) {
                        var uiDetail = "";
                        var records = graphics,
                            i, k = 0, g, l, target, label, originalLinkName, stage, src, dest, checked, checkedExtension, checkedReason, inspectionWarning, imageExtension, isEquation, adapter, attempted, committed, safe, stopError, detail;
                        perfPhase('scan_destination');
                        phase(MTUI.text('Scanning destination folder', 'Сканирование папки назначения'), p.folder.fsName);
                        if (cancelRequested) return;
                        var disk = FSO.scan(p.folder);
                        if (disk === null) return;
                        var n = FSO.cmp(FSO.inc(disk.max), p.first) < 0 ? p.first : FSO.inc(disk.max);
                        audit('OK', 'SCAN_DESTINATION', p.folder.fsName, 'max=' + disk.max + '; first=' + p.first + '; next=' + n);

                        showProgress(graphics.length);
                        perfPhase('filter_graphics');
                        phase(MTUI.text('Selecting embedded graphics', 'Отбор встроенных изображений'));
                        for (i = 0; i < graphics.length && !cancelRequested; i++) {
                            g = graphics[i];

                            l = getGraphicLinkSafe(g);
                            if (l && l.status === LinkStatus.LINK_EMBEDDED) records[k++] = g;
                            else {
                                skipped++;
                                audit('SKIP', 'FILTER', subject(g), 'Объект не имеет встроенной связи');
                            }
                            if ((i + 1) % 64 === 0 || i + 1 === graphics.length) tick(i + 1);
                        }
                        records.length = k;
                        total = records.length;
                        if (cancelRequested || !total) return;
                        perfPhase('reserve_link_paths');
                        var missingPaths = missingLinkPaths();
                        if (cancelRequested) return;
                        showProgress(total);
                        perfPhase('filetools_init');
                        phase(MTUI.text('Loading formula checker client', 'Загрузка клиента проверки формул'));
                        if (cancelRequested) return;
                        adapter = mtFileTools();
                        if (!adapter || typeof adapter.inspectFiles !== 'function')
                            throw Error(tr('MTFileTools client does not support inspectFiles', 'Клиент MTFileTools не поддерживает inspectFiles'));
                        for (i = 0; i < records.length && !cancelRequested; i++) {
                            perfPhase('check_link');
                            g = records[i];

                            label = subject(g);
                            stage = null;
                            src = null;
                            dest = null;
                            attempted = false;
                            committed = false;
                            safe = false;
                            stopError = null;
                            target = null;
                            originalLinkName = '';
                            imageExtension = '';
                            inspectionWarning = '';
                            isEquation = false;
                            try {
                                target = graphicTarget(g);
                                l = currentLink(target);
                                if (l.status !== LinkStatus.LINK_EMBEDDED) throw MTAnnotateUIError(Error(
                                    'Состояние связи изменилось после сбора объектов'));
                                originalLinkName = String(l.name);
                                
                                audit('BEGIN', 'CHECK_EMBEDDED', label, 'Временное извлечение для проверки MTEF');
                                perfPhase('stage_create');
                                phase(MTUI.text('Preparing temporary extraction', 'Подготовка временного извлечения'), label);
                                if (cancelRequested) break;
                                stage = FSO.tempFolder(p.folder);

                                audit('BEGIN', 'TEMP_UNEMBED', label, stage.fsName);
                                perfPhase('unembed');
                                phase(MTUI.text('Extracting embedded graphic', 'Извлечение встроенного изображения'), label);
                                if (cancelRequested) break;
                                if (mtIsCS4) {
                                    // После обновления окна прогресса проверяем фрейм и связь
                                    // повторно, прежде чем переводить изображение во внешний файл.
                                    l = currentLink(target);
                                    if (l.status !== LinkStatus.LINK_EMBEDDED) throw MTAnnotateUIError(Error(
                                        'Состояние связи изменилось после сбора объектов'));
                                }
                                attempted = true;
                                // После начала извлечения доводим текущий объект до сохранения или отката.
                                extractLink(l, stage);
                                l = currentLink(target);
                                if (l.status === LinkStatus.LINK_EMBEDDED) throw MTAnnotateUIError(Error('unembed не извлёк объект'));
                                src = new File(l.filePath);
                                
                                if (!src.exists || FSO.path(src.parent) !== FSO.path(stage)) throw MTAnnotateUIError(Error(
                                    'Извлечённый файл не найден в служебной папке: ' + stage.fsName));
                                if (src.length <= 0) throw Error(tr('Extracted file is empty: ', 'Извлечённый файл пуст: ') + src.fsName);
                                audit('OK', 'TEMP_UNEMBED', label, src.fsName);
                                
                                perfPhase('inspect_mtef');
                                phase(MTUI.text('Checking formula format', 'Проверка формата формулы'), label);
                                checked = inspectExtracted(adapter, src);
                                isEquation = checked.equation;
                                checkedExtension = checked.extension;
                                checkedReason = checked.reason;
                                inspectionWarning = checked.warning || '';
                                imageExtension = checked.imageExtension || '';
                                checked = null;

                                perfPhase('name_output');
                                if (!isEquation) {
                                    audit('INFO', 'IMAGE_WITHOUT_MTEF', label, checkedReason);
                                    phase(MTUI.text('Detecting actual image format', 'Определение фактического формата изображения'), label);
                                    if (!imageExtension) imageExtension = detectedImageExtension(src);
                                    dest = imageDestination(p.folder, originalLinkName, target.graphicId, imageExtension, FSO.name(src), missingPaths);
                                    if (!imageExtension) audit('WARN', 'UNKNOWN_IMAGE_FORMAT', label,
                                        'Сигнатура не распознана; файл сохранится с исходным расширением: ' + dest.fsName);
                                    audit('OK', 'IMAGE_DESTINATION', label, dest.fsName);
                                } else {
                                    audit('OK', 'CHECK_MTEF', label, checkedReason + '; format=' + checkedExtension);
                                    phase(MTUI.text('Selecting destination name', 'Выбор имени назначения'), label);
                                    while (true) {
                                        dest = new File(p.folder.fullName + '/Eqn' + FSO.padded(n, p.width) + '.' + checkedExtension);
                                        if (!missingPaths['$' + FSO.path(dest)] && !dest.exists && !new Folder(dest.fullName).exists) break;
                                        n = FSO.inc(n);
                                    }
                                    if (n.length > p.width) {
                                        p.width = n.length;
                                        audit('OK', 'NUMBER_MASK', label, 'width=' + p.width);
                                        unembedNotes.push(MTUI.record(tr('The number mask has been expanded to ',
                                            'Маска номера расширена до ') + p.width + tr(' digits.', ' цифр.'),
                                            'The number mask has been expanded to ' + p.width + ' digits.',
                                            'Маска номера расширена до ' + p.width + ' цифр.'));
                                    }

                                    // Номер расходуется только на подтверждённую формулу.
                                    n = FSO.inc(n);
                                }

                                perfPhase('copy_verify');
                                phase(MTUI.text('Copying exported file', 'Копирование экспортированного файла'), label);
                                audit('BEGIN', 'COPY', src.fsName, dest.fsName);
                                // Исходный экспорт сохраняется до проверки копии и окончательной связи.
                                if (dest.exists) throw MTAnnotateUIError(Error('Имя назначения уже занято: ' + dest.fsName));
                                FSO.installCopy(src, dest);
                                phase(MTUI.text('Verifying copied file', 'Проверка скопированного файла'), label);
                                if (!FSO.sameBytes(src, dest)) throw MTAnnotateUIError(Error('Копия не совпадает с экспортированным файлом: ' +
                                    dest.fsName));
                                audit('OK', 'COPY', src.fsName, dest.fsName + '; побайтная проверка пройдена');
                                
                                perfPhase('relink_verify');
                                phase(MTUI.text('Setting exported file link', 'Установка ссылки на экспортированный файл'), label);
                                audit('BEGIN', 'RELINK', label, dest.fsName);
                                l = currentLink(target);
                                l.relink(dest);
                                l = currentLink(target);
                                phase(MTUI.text('Updating exported file link', 'Обновление ссылки на экспортированный файл'), label);
                                if (mtIsCS4) l = currentLink(target);
                                l.update();
                                l = currentLink(target);
                                phase(MTUI.text('Verifying link and file', 'Итоговая проверка ссылки и файла'), label);
                                if (l.status !== LinkStatus.NORMAL || FSO.path(new File(l.filePath)) !== FSO.path(dest) || !FSO.sameBytes(src, dest))
                                    throw MTAnnotateUIError(Error('Не прошла итоговая проверка связи и файла: ' + dest.fsName));
                                
                                // В Convert передаются только подтверждённые формулы после проверки копии и связи.
                                if (isEquation) {
                                    if (!FSO.eq(dest)) throw Error(tr('Invalid equation destination name: ', 'Некорректное имя файла формулы: ') + dest.fsName);
                                    extracted.push({
                                        frameId: String(target.frameId),
                                        graphicId: String(target.graphicId),
                                        path: dest.fsName
                                    });
                                    done++;
                                } else {
                                    if (FSO.eq(dest)) throw Error(tr('An image cannot use an equation name: ', 'Изображение не может иметь имя формулы: ') + dest.fsName);
                                    imagesDone++;
                                    if (!imageExtension) unknownImagesDone++;
                                }
                                committed = true;
                                if (inspectionWarning) unembedNotes.push(label + ': ' + inspectionWarning +
                                    tr('; saved as an image: ', '; сохранено как изображение: ') + dest.fsName);
                                audit('OK', isEquation ? 'UNEMBED' : 'UNEMBED_IMAGE', label, dest.fsName + '; ' + checkedReason);
                            } catch (e) {

                                perfPhase('recover_item');
                                MTJournal.error('UNEMBED_BEFORE_ROLLBACK', e);
                                MTRememberUIError(e);
                                detail = MTLog.errorInfo(e);
                                uiDetail = MTUI.errorText(e);
                                if (attempted && !committed && !safe) {
                                    try {
                                        perfPhase('rollback');
                                        phase(MTUI.text('Restoring embedded graphic after error', 'Восстановление встроенного изображения после ошибки'), label);
                                        restoreEmbedded(target, stage, src);
                                        safe = true;
                                        if (log) log.attempt('OK', 'RESTORE_EMBEDDED', label,
                                            'Встраивание восстановлено после ошибки');
                                        detail += MTUI.record('\nВстраивание восстановлено.', '\nThe embedded state was restored.', '\nВстраивание восстановлено.');
                                        uiDetail += MTUI.text('\nThe embedded state was restored.', '\nВстраивание восстановлено.');
                                    } catch (rollback) {
                                        MTJournal.error('RESTORE_EMBEDDED', rollback);
                                        MTRememberUIError(rollback);
                                        detail += MTRecordUIString('\nОШИБКА ВОССТАНОВЛЕНИЯ: ' + MTLog.errorInfo(rollback) +
                                            '\nПапка для восстановления: ' + (stage ? stage.fsName : 'не создана'), '\nRECOVERY ERROR: ', '\nОШИБКА ВОССТАНОВЛЕНИЯ: ');
                                        uiDetail += MTUI.text('\nRECOVERY ERROR: ', '\nОШИБКА ВОССТАНОВЛЕНИЯ: ') + MTUI.errorText(rollback) +
                                            MTUI.text('\nRecovery folder: ', '\nПапка для восстановления: ') + (stage ? stage.fsName : MTUI.text('not created', 'не создана'));
                                        stopError = new Error(detail);
                                        stopError.mtRecoveryFailure = true;
                                    }
                                }
                                if (dest && dest.exists) {
                                    detail += MTRecordUIString('\nСохранён файл назначения: ' + dest.fsName, '\nDestination file retained: ', '\nСохранён файл назначения: ');
                                    uiDetail += MTUI.text('\nDestination file retained: ', '\nСохранён файл назначения: ') + dest.fsName;
                                }
                                reportRows.push(label + ': ' + detail);
                                uiReportRows.push(label + ': ' + uiDetail);
                                if (log) log.attempt('ERROR', 'UNEMBED', label, detail);
                                if (e.mtLogFailure || e.mtStageBlocked || e.mtInteractionFailure) stopError = new Error(detail);
                            } finally {
                                checked = null;
                                checkedExtension = null;
                                checkedReason = null;
                                if (stage && (committed || safe || !attempted)) {
                                    try {
                                        perfPhase('cleanup');
                                        phase(MTUI.text('Cleaning temporary extraction', 'Очистка временного извлечения'), label);
                                        cleanupStage(stage);
                                        if (log) log.attempt('OK', 'CLEANUP', label, stage.fsName);
                                    } catch (cleanupError) {
                                        
                                        MTJournal.error('CLEANUP', cleanupError);
                                        detail = MTLog.errorInfo(cleanupError);
                                        reportRows.push(label + ': ' + detail);
                                        uiReportRows.push(label + ': ' + MTUI.errorText(cleanupError));
                                        if (log) log.attempt('WARN', 'CLEANUP', label, detail);
                                    }
                                }
                                records[i] = null;
                                target = null;
                                g = null;
                                l = null;
                            }
                            if (stopError) throw stopError;
                            perfPhase('progress');
                            processed++;
                            tick(processed);
                        }
                    }

                    /**
                     * Сериализует результат Unembed в плоский массив строк MT.Unembed.Convert.V2: одноразовый маркер, документ/путь, конечный формат,
                     * ширина, счётчики, списки ошибок и заметок и тройки frameId/graphicId/path. Не передаёт между движками
                     * нативные DOM-ссылки.
                     */
                    function convertArguments(p) {
                        var launchToken = String(new Date().getTime()) + '-' + String(Math.floor(Math.random() * 2147483647));
                        // Convert сверит этот идентификатор с тем же открытым документом.
                        // У CS4 нет Document.id, поэтому обе стороны используют общий ключ сеанса.
                        var args = ['MT.Unembed.Convert.V2', launchToken, String(mtIsCS4 ? cs4DocumentId : doc.id),
                                doc.fullName.fsName, p.format, String(p.width),
                                String(total), String(done), String(skipped), String(reportRows.length)
                            ],
                            i;
                        for (i = 0; i < reportRows.length; i++) args.push(String(reportRows[i]));
                        args.push(String(unembedNotes.length));
                        for (i = 0; i < unembedNotes.length; i++) args.push(String(unembedNotes[i]));
                        args.push(String(extracted.length));
                        for (i = 0; i < extracted.length; i++) args.push(extracted[i].frameId, extracted[i].graphicId, extracted[i].path);
                        return args;
                    }

                    /**
                     * Открывает журнал и настройки публикации, показывает диалог и получает allGraphics области, создаёт папку и
                     * сохраняет собственные локальные параметры. После unembed закрывает progress; если есть extracted, готовит
                     * handoff без промежуточного итогового окна, иначе показывает report.
                     */
                    function run() {
                        // Convert будет вызван из этой же папки после извлечения формул.
                        MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
                        if (!app.documents.length) {
                            MTJournal.write('CANCEL', 'DOCUMENT_CHECK', '', 'No open document');
                            MTUI.alert(MTUI.text('Open a document first.', 'Сначала откройте публикацию.'), 'MT-Script', false, 'warning');
                            return;
                        }
                        doc = app.activeDocument;
                        if (mtIsCS4) {
                            // Запоминаем открытие публикации до извлечения и смены связей.
                            // Тот же ключ передадим Convert вместе со списком извлечённых формул.
                            cs4DocumentId = MTCS4DocumentId(doc);
                        }
                        log = MTLog.open(doc, title + '.jsx', String($.fileName));
                        perfStart();
                        scriptFolder = new File($.fileName).parent;
                        settings = MTSettings.load(scriptFolder).values;
                        
                        ru = settings.myLanguage === 'Russian';
                        audit('OK', 'SETTINGS', scriptFolder.fsName, 'Настройки загружены');
                        perfPhase('options_dialog');
                        var p = dialog(),
                            graphics;
                        if (!p) {
                            runOutcome = 'CANCELLED';
                            audit('CANCEL', 'DIALOG', doc.name, 'Отмена пользователем');
                            return;
                        }
                        
                        perfPhase('collect_graphics');
                        showProgress(0);
                        phase(MTUI.text('Collecting graphics', 'Сбор изображений'));
                        if (finishCancellation()) return;
                        graphics = getGraphics(p.selection);
                        
                        audit('OK', 'COLLECT', doc.name, 'scope=' + (p.selection ? 'selection' : 'document') + '; graphics=' +
                            graphics.length);
                        perfPhase('prepare_destination');
                        phase(MTUI.text('Preparing destination folder', 'Подготовка папки назначения'), p.folder.fsName);
                        if (finishCancellation()) return;
                        if (!p.folder.exists && !p.folder.create()) throw MTAnnotateUIError(Error('Не удалось создать папку: ' + p.folder.fsName +
                            '\n' + p.folder.error));
                        perfPhase('save_settings');
                        phase(MTUI.text('Saving settings', 'Сохранение настроек'));
                        if (finishCancellation()) return;
                        MTSettings.saveLocal(MTSettings.context(), {
                            Folder: p.folder.fullName,
                            FirstNumber: p.first,
                            Mask: new Array(p.width + 1).join('#')
                        });
                        unembed(p, graphics);
                        perfPhase('prepare_summary');
                        if (imagesDone) unembedNotes.push(tr('Images without confirmed MTEF saved without conversion: ',
                            'Изображений без подтверждённой MTEF сохранено без перекодирования: ') + imagesDone +
                            tr('. These images were not passed to Convert.', '. Эти изображения не переданы в Convert.'));
                        if (unknownImagesDone) unembedNotes.push(tr('Images with unrecognized signatures saved with their original extensions: ',
                            'Изображений с неопределённой сигнатурой сохранено с исходным расширением: ') + unknownImagesDone);
                        if (finishCancellation()) return;
                        closeProgress();
                        if (extracted.length) {
                            perfPhase('prepare_handoff');
                            handoff = convertArguments(p);

                            audit('BEGIN', 'CONVERT', doc.name, 'extracted=' + extracted.length + '; format=' + p.format);
                            extracted.length = 0;
                        } else {
                            perfPhase('result_dialog');
                            report();
                        }
                    }
                    var fatalError = null;
                    try {
                        run();
                    } catch (e) {
                        closeProgress();
                        MTJournal.error('RUN', e);
                        fatalError = e;
                        runOutcome = 'FAILED';
                        MTRememberUIError(e);
                        var detail = MTLog.errorInfo(e);
                        if (log) log.attempt('ERROR', 'RUN', title, detail);
                        perfPhase('result_dialog');
                        MTUI.alert(MTUI.errorText(e), 'MT-Script', true);
                    } finally {
                        perfPhase('record_results');
                        closeProgress();
                        if (log) {
                            log.attempt('END', 'RUN', title, 'result=' + (runOutcome === 'OK' && reportRows.length ? 'PARTIAL' : runOutcome) +
                                '; candidates=' + total + '; equations=' + done + '; images=' + imagesDone + '; completed=' + (done + imagesDone) + '; skipped=' + skipped + '; errors=' + (
                                    reportRows.length + (fatalError ? 1 : 0)));
                        }
                        if (perfRun) perfReport('PERF_UNEMBED_EQ', doc.name,
                            'result=' + (runOutcome === 'OK' && reportRows.length ? 'PARTIAL' : runOutcome) +
                            '; candidates=' + total + '; processed=' + processed + '; equations=' + done +
                            '; images=' + imagesDone + '; skipped=' + skipped +
                            '; errors=' + (reportRows.length + (fatalError ? 1 : 0)));
                    }
                    // Отпускаем клиент вместе с его отчётами до запуска преобразования.
                    mtNativeAdapter = null;
                    // Вызов выполняется после закрытия индикатора, очистки stage и итоговой записи Unembed.
                    if (handoff && !fatalError) {
                        try {
                            var convert = new File(scriptFolder.fullName + '/MT-Convert.jsx');
                            if (!convert.exists) throw Error(tr('MT-Convert.jsx not found: ', 'MT-Convert.jsx не найден: ') +
                                convert.fsName);
                            var launchKey = 'MT.Unembed.Convert.ActiveLaunch', launchToken = String(handoff[1]);
                            // Разрешение живёт только во время этого вызова. Старые arguments в движке не дают автозапуск.
                            app.insertLabel(launchKey, launchToken);
                            try {
                                // Для CS4–CS6 доставляем весь массив передачи между скриптами,
                                // включая сведения о документе и извлечённых файлах.
                                if (mtHostVersion >= 6 && mtHostVersion < 9) {
                                    MTLegacyDoFileWithArguments(convert, handoff);
                                } else {
                                    app.doScript(convert, ScriptLanguage.JAVASCRIPT, handoff);
                                }
                            } finally {
                                if (app.extractLabel(launchKey) === launchToken) app.insertLabel(launchKey, '');
                                handoff = null;
                            }
                        } catch (convertError) {
                            MTJournal.error('CONVERT', convertError);
                            var convertDetail = tr(
                                'Extraction is complete; conversion could not be started. Extracted files and links were retained.\n',
                                'Извлечение выполнено; преобразование не удалось запустить. Извлечённые файлы и связи сохранены.\n'
                                ) + MTLog.errorInfo(convertError);
                            reportRows.push(convertDetail);
                            uiReportRows.push(MTUI.text(
                                'Extraction is complete; conversion could not be started. Extracted files and links were retained.\n',
                                'Извлечение выполнено; преобразование не удалось запустить. Извлечённые файлы и связи сохранены.\n'
                                ) + MTUI.errorText(convertError));
                            if (log) log.attempt('ERROR', 'CONVERT', doc.name, convertDetail);
                            report();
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

