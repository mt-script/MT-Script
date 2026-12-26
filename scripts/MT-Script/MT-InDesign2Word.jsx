/**
 * MT-InDesign2Word.jsx — автономный экспорт текста InDesign в RTF.
 * Работает во временной копии публикации: одиночные формулы заменяет MTEF-текстом,
 * изображения и группы встраивает в RTF как PNG/JPEG; Word и MTGate не запускает.
 * Общие параметры читает из глобального и локального mtscript.ini. При загрузке
 * может инициализировать локальный INI, а подтверждённые параметры WordExport
 * сохраняет только в локальном INI; общие настройки меняет MT-Dialog.
 * В конце файла подробно описаны последовательность экспорта, ветви обработки,
 * структуры данных, RTF-маркеры, сохранение результата, журнал и очистка.
 */
#target "InDesign"
#targetengine "MTWordExportCleanup"
#include "MT-PublicationLog.jsxinc"

(
    
    function(arguments) {
        // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
        var mtHostVersion = parseFloat(app.version);
        var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;
        // У каждого вызова свой признак завершения; слушатель IdleTask сохраняет этот контекст.
        var wordCleanupReady = false;

        // Модуль загружается рядом с выполняемым JSX только в тех версиях,
        // где этому скрипту нужен старый вариант операции.
        var MTCS4ParentPage, MTCS4DocumentId;
        if (mtIsCS4) {
            var mtLegacyFile = new File(new File($.fileName).parent.fullName + '/MT-Legacy.jsx');
            if (!mtLegacyFile.exists) {
                throw Error('Не найден модуль совместимости / Missing compatibility module: ' + mtLegacyFile.fsName);
            }
            var createLegacyTools = $.evalFile(mtLegacyFile);
            var mtLegacy = createLegacyTools(mtLegacyFile);
            MTCS4ParentPage = mtLegacy.parentPage;
            MTCS4DocumentId = mtLegacy.documentId;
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
    try { if (app.documents.length) notificationDocument = app.activeDocument; } catch (ignoredDocument) {}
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
        ["Invalid RTF hex fallback", "Некорректная шестнадцатеричная последовательность замены символа Unicode в RTF"],
        ["Resolved text range does not match the requested boundaries", "Границы восстановленного диапазона текста не совпадают с заданными"],
        ["Invalid RTF Unicode fallback", "Некорректная длина последовательности замены символа Unicode в RTF"],
        ["Invalid text range during marker audit", "Некорректный диапазон текста при проверке маркеров изображений"],
        ["MTFileTools [FILE_LIMIT]: Equation snapshot exceeds 16 MiB: ", "MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: "],
        ["Cannot seek image: ", "Не удалось изменить позицию чтения в файле изображения: "],
        ["RTF restore byte verification failed", "Не прошла побайтовая проверка восстановленного RTF"],
        ["Invalid RTF hex character", "Некорректный шестнадцатеричный код символа в RTF"],
        ["Inconsistent rendered text boundaries: ", "Несогласованные границы отображаемого текста: "],
        ["Cannot seek: ", "Не удалось изменить позицию чтения в файле: "],
        ["Invalid RTF Unicode character", "Некорректное значение символа Unicode в RTF"],
        ["Invalid RTF binary length", "Некорректная длина двоичных данных в RTF"],
        ["Incomplete file comparison: ", "Не удалось завершить сравнение файлов: "],
        ["Cannot read image: ", "Не удалось прочитать файл изображения: "],
        ["Copy verification failed: ", "Не прошла проверка копирования файла: "],
        ["Invalid text range boundaries", "Некорректные границы диапазона текста"],
        ["Empty image file", "Файл изображения отсутствует или пуст"],
        ["Cannot close image: ", "Не удалось закрыть файл изображения: "],
        ["Unbalanced RTF group", "Нарушен баланс скобок группы в RTF"],
        ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
        ["RTF byte verification failed", "Не прошла побайтовая проверка RTF"],
        ["Destination appeared: ", "Файл назначения уже существует: "],
        ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
        ["Cannot create RTF: ", "Не удалось создать файл RTF: "],
        ["Cannot close RTF: ", "Не удалось закрыть файл RTF: "],
        ["Incomplete read: ", "Файл прочитан не полностью: "],
        ["Cannot read: ", "Не удалось прочитать файл: "],
        ["Text container is invalid", "Контейнер текста недоступен"],
        ["Cannot create: ", "Не удалось создать папку: "],
        ["Invalid JPEG marker: ", "Некорректный маркер JPEG: "],
        ["Invalid RTF header", "Некорректный заголовок RTF"],
        ["Cannot close: ", "Не удалось закрыть файл: "],
        ["Source missing: ", "Исходный файл не найден: "],
        ["Invalid JPEG: ", "Некорректный файл JPEG: "],
        ["Invalid PNG: ", "Некорректный файл PNG: "],
        ["File already exists: ", "Файл уже существует: "],
        ["Incomplete JPEG: ", "Неполный файл JPEG: "],
        ["Incomplete PNG: ", "Неполный файл PNG: "]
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

        function MTCreateWordProgress() {
            var window = null, failed = false, closing = false, lastPaint = 0,
                cancellable = true, cancelRequested = false;
            function requestCancel() {
                if (!window || !cancellable || cancelRequested) return;
                cancelRequested = true;
                try {
                    window.cancelButton.enabled = false;
                    window.count.text = MTUI.text('Stopping...', 'Остановка...');
                } catch (progressError) {
                    try { MTJournal.write('WARN', 'PROGRESS_UI', '', String(progressError)); }
                    catch (ignoredProgressLog) {}
                }
            }
            function disableCancellation() {
                cancellable = false;
                if (window) try { window.cancelButton.enabled = false; } catch (ignoredButtonError) {}
            }
            function cancelled() {
                return cancellable && cancelRequested;
            }
            function close() {
                var current = window;
                window = null;
                closing = true;
                if (current) try { current.close(); } catch (ignoredClose) {}
            }
            function hide() {
                if (window) try { window.hide(); } catch (ignoredHide) {}
                lastPaint = 0;
            }
            function update(phase, completed, total, detail, force) {
                if (failed) return;
                var now = new Date().getTime();
                if (window && !force && now >= lastPaint && now - lastPaint < 250) return;
                try {
                    if (!window) {
                        closing = false;
                        window = new Window('palette', 'MT-Script', undefined, {closeButton: false});
                        window.orientation = 'column';
                        window.alignChildren = ['fill', 'top'];
                        window.onClose = function() { return closing; };
                        window.phase = window.add('statictext', undefined, '');
                        window.phase.preferredSize = [570, 24];
                        window.detail = window.add('statictext', undefined, '');
                        window.detail.preferredSize = [570, 22];
                        window.bar = window.add('progressbar', undefined, 0, 0, 1);
                        window.bar.preferredSize = [570, 18];
                        window.count = window.add('statictext', undefined, '');
                        window.count.preferredSize = [570, 22];
                        window.cancelButton = window.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                        window.cancelButton.alignment = 'center';
                        window.cancelButton.enabled = cancellable;
                        window.cancelButton.onClick = requestCancel;
                    }
                    total = Math.max(0, Number(total) || 0);
                    completed = Math.max(0, Math.min(total, Number(completed) || 0));
                    window.phase.text = phase;
                    window.detail.text = detail ? String(detail).substring(0, 180) : '';
                    window.bar.value = 0;
                    window.bar.maxvalue = Math.max(1, total);
                    window.bar.value = completed;
                    window.count.text = total ? completed + ' / ' + total : 'Пожалуйста, подождите / Please wait';
                    if (!window.visible) window.show();
                    window.update();
                    lastPaint = new Date().getTime();
                } catch (progressError) {
                    failed = true;
                    close();
                    try { if (MTJournal) MTJournal.write('WARN', 'PROGRESS_UI', '', String(progressError)); }
                    catch (ignoredProgressLog) {}
                }
            }
            return {update: update, hide: hide, close: close, cancelled: cancelled,
                disableCancellation: disableCancellation};
        }
        var MTWordProgress = MTCreateWordProgress();
        var MTJournal = (function() {
            var scriptName = 'MT-InDesign2Word.jsx';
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
            try {
                api.bind((function() { var doc = null; try { if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
            } catch (ignoredInitialDocument) {}
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope);
            return api;
        })();
        try {
            (
                /**
                 * Создаёт локальные модули экспорта, запускает runWord() и обрабатывает итоговые ошибки. В finally закрывает
                 * рабочую копию без сохранения, возвращает окно оригинала и прежние параметры InDesign.
                 * При разрешённой очистке планирует удаление служебного каталога в IdleTask (CS4 — синхронно).
                 */
                function() {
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
                            mtNativeAdapter = factory.createAdapter(mtNativeScriptFile, original);
                        }
                        return mtNativeAdapter;
                    }
                    /* MT-Script settings. ExtendScript / ECMAScript 3.
                       Standalone settings helpers; runtime entry points embed their own copy.
                       Общие параметры задаёт Dialog; этот модуль читает настройки и обслуживает локальный INI публикации.
                       Original setting names and defaults follow the source package 111.zip. */

                    var MTSettings = (
                        /**
                         * Создаёт автономный модуль общих и локальных INI-настроек с владельцем WordExport. Возвращает методы чтения,
                         * проверки и допустимой записи; текущий контекст и счётчик временных файлов остаются внутри замыкания.
                         */
                        function() {
                            var OWNER = "WordExport";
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
                             * Выбирает русский либо английский текст по текущей локали ExtendScript. Используется в сообщениях модуля
                             * настроек до загрузки пользовательского языка.
                             */
                            function text(en, ru) {
                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                            }

                            /**
                             * Удаляет начальные и конечные пробельные символы из строкового представления значения. Используется для
                             * ключей, секций и проверяемых числовых значений INI.
                             */
                            function trim(value) {
                                return String(value).replace(/^\s+|\s+$/g, "");
                            }

                            /**
                             * Выбрасывает Error с локализованным сообщением и необязательной подробностью. Прерывает чтение или запись
                             * настроек при нарушении требований.
                             */
                            function fail(en, ru, detail) {
                                throw MTUI.prefix(new Error(text(en, ru) + (detail ? "\n" + detail : "")), en, ru);
                            }

                            /**
                             * Копирует из source только параметры, перечисленные в schema, в новый объект. Не переносит неизвестные
                             * свойства и не изменяет исходный объект.
                             */
                            function copy(source) {
                                var result = {},
                                    i;
                                for (i = 0; i < schema.length; i++) result[schema[i][2]] = source[schema[i][2]];
                                return result;
                            }

                            /**
                             * Создаёт объект стандартных настроек из schema. Платформу и начальный язык уточняет по файловой системе и
                             * локали ExtendScript.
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
                             * Разбирает конечное десятичное число, разрешая запятую вместо точки и экспоненциальную запись. При
                             * недопустимом синтаксисе или бесконечном значении возвращает null.
                             */
                            function number(value) {
                                var s = trim(value).replace(",", ".");
                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                var n = Number(s);
                                return isFinite(n) ? n : null;
                            }

                            /**
                             * Преобразует значение настройки к типу, указанному в записи schema: строке, числу, положительному масштабу,
                             * флагу, платформе, языку или формату. Недопустимое значение вызывает локализованную ошибку с секцией и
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

                            /**
                             * Читает весь файл настроек в режиме BINARY и проверяет, что прочитано ровно его число байтов. Закрывает
                             * дескриптор в finally и передаёт ошибки открытия, позиционирования и чтения выше.
                             */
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
                             * Кодирует строку JavaScript в последовательность байтов UTF-16LE с BOM. Полученная двоичная строка
                             * используется для проверенной записи INI.
                             */
                            function utf16LEBytes(source) {
                                var blocks = ["\xFF\xFE"],
                                    chars = [], i, code;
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
                             * Читает текст настроек, определяя UTF-16LE/BE и UTF-8 по BOM, UTF-16 также по нулевому байту, а иначе
                             * применяя CP1251. Проверяет целостность UTF-16 и доступность текстовой кодировки, удаляет начальный BOM.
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
                             * Разбирает текст INI в исходные lines, словарь values и флаг isIni. Секции и ключи приводит к нижнему
                             * регистру, пропускает комментарии и снимает парные кавычки со значений; исходные строки сохраняет для
                             * последующей записи.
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
                             * Получает значение ключа из values разобранного INI по секции и имени без учёта регистра. Отсутствующее
                             * значение возвращает как undefined.
                             */
                            function get(doc, section, key) {
                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                            }

                            /**
                             * Возвращает разобранный INI для существующего файла через readText() и parse(). Для отсутствующего файла либо
                             * пустого аргумента возвращает null.
                             */
                            function read(file) {
                                return file && file.exists ? parse(readText(file)) : null;
                            }

                            /**
                             * Накладывает известные значения из INI или прежнего построчного формата на объект settings. Проверяет
                             * структуру старого формата и каждое значение через convert(); при ошибке добавляет имя файла настроек.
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
                             * Устанавливает один ключ в массиве исходных строк INI, удаляя его повторы в нужной секции. Если ключ либо
                             * секция отсутствуют, добавляет их, сохраняя остальные строки.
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
                             * Удаляет пустые строки в конце массива и собирает INI с окончаниями CRLF и одним завершающим CRLF.
                             */
                            function finish(lines) {
                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                return lines.join("\r\n") + "\r\n";
                            }

                            /**
                             * Формирует текст общих настроек из проверенных значений schema поверх прежних INI-строк. Сохраняет
                             * неизвестные ключи и комментарии, кодирует флаги как 0/1 и запрещает переводы строк/NUL в значениях.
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
                             * Сравнивает полные пути двух File, игнорируя регистр в Windows. Используется для проверки назначения настроек
                             * и повторной записи одного файла.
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
                             * Возвращает папку существующей сохранённой публикации. Несохранённый или недоступный документ и отсутствующий
                             * каталог запрещают загрузку локальных настроек.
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
                             * Возвращает дополнительные локальные ключи текущей операции OWNER. Для WordExport это MergeTextFrames,
                             * IncludeFigureText, PlaceImagesInText и MinimumCharacters со стандартными значениями 0, 0, 0 и 10.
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
                             * Сообщает о чтении либо записи настроек через доступный журнал операции. Использует log, если он объявлен,
                             * иначе operationLog; самостоятельно файл журнала не открывает.
                             */
                            function localNotice(level, action, file) {
                                // Используем уже открытый журнал операции, если он предусмотрен скриптом.
                                if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName,
                                    'mtscript.ini');
                                else if (typeof operationLog !== 'undefined' && operationLog && operationLog.write) operationLog.write(level, action, file.fsName);
                            }

                            /**
                             * Загружает обязательный глобальный INI из папки скрипта и переопределения из папки указанного документа. При
                             * необходимости создаёт/обновляет локальный INI с недостающими ключами операции, сохраняет контекст и
                             * возвращает итоговые values.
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
                             * Повторно читает локальный INI контекста и получает значение секции/ключа. Возвращает fallback только при
                             * отсутствии ключа, сохраняя явно пустую строку.
                             */
                            function localValue(context, section, key, fallback) {
                                var parsed = read(context.documentFile),
                                    value = parsed ? get(parsed, section, key) : undefined;
                                return value === undefined ? fallback : value;
                            }

                            /**
                             * Сохраняет только разрешённые дополнительные ключи OWNER в локальном INI исходного документа. Проверяет
                             * назначение и однострочность значений, сохраняет прочие строки и не выполняет запись, если изменения
                             * отсутствуют.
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
                             * Удаляет из глобальных INI-строк секции отдельных операций и локальный Equations/Folder. Возвращает
                             * разобранный очищенный текст для записи общих настроек модулем MT-Dialog.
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
                             * Записывает общие настройки одновременно в глобальный и локальный INI только при OWNER=Dialog. В этом скрипте
                             * OWNER=WordExport, поэтому попытка вызвать этот метод завершится ошибкой до записи.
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
                             * Разрешает публичную пакетную запись лишь для файла MTGate/MTGate.ini относительно папки комплекта. Любое
                             * другое назначение отвергает; основной RTF-экспорт этот метод не вызывает.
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
                                     * Возвращает последний контекст, установленный load(): папки, файлы INI, документ и объект значений.
                                     * Самостоятельно настроек не загружает и не записывает.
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
                         * Создаёт локальный модуль файловых операций FSO для двоичного чтения, распознавания формул
                         * и проверенного копирования. Возвращает его методы, сохраняя счётчик служебных папок внутри замыкания.
                         */
                        function() {

                            /**
                             * Возвращает constructor.name объекта для выбора ветви обработки. При недоступном конструкторе возвращает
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
                             * Создаёт обычный массив из коллекции InDesign либо массивоподобного объекта в текущем порядке. Пустой
                             * аргумент даёт пустой массив; исходную коллекцию не меняет.
                             */
                            function list(c) {
                                var a = [],
                                    i;
                                if (c)
                                    for (i = 0; i < c.length; i++) a.push(c.item ? c.item(i) : c[i]);
                                return a;
                            }

                            /**
                             * Декодирует имя File через File.decode() и возвращает имя без каталога. Используется при распознавании файлов
                             * и подборе безопасных названий.
                             */
                            function name(f) {
                                return File.decode(f.name);
                            }

                            /**
                             * Распознаёт имя Eqn с одной или несколькими цифрами и расширением EPS/WMF/GIF без учёта регистра. Возвращает
                             * совпадение с номером и расширением либо null, не проверяя содержимое.
                             */
                            function eq(f) {
                                return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(name(f));
                            }

                            /**
                             * Читает файл полностью как двоичную строку BINARY, проверяя позиционирование, File.error и число прочитанных
                             * байтов. Закрывает дескриптор в finally.
                             */
                            function binary(f, maximumBytes) {
                                var expectedLength, readFailure = null;
                                
                                f = new File(f.fullName);
                                f.encoding = 'BINARY';
                                if (!f.open('r')) throw MTAnnotateUIError(Error('Cannot read: ' + f.fsName + ' ' + f.error));
                                try {
                                    f.encoding = 'BINARY';
                                    if (maximumBytes !== undefined) {
                                        expectedLength = f.length;
                                        if (expectedLength > maximumBytes) {
                                            var sizeError = MTAnnotateUIError(new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName));
                                            sizeError.mtftCode = 'FILE_LIMIT';
                                            throw sizeError;
                                        }
                                    }
                                    if (!f.seek(0, 0)) throw MTAnnotateUIError(Error('Cannot read: ' + f.fsName + ' ' + f.error));
                                    var s = maximumBytes === undefined ? f.read() : (expectedLength > 0 ? f.read(expectedLength) : '');
                                    try {
                                        if (f.error || s.length !== f.length || (maximumBytes !== undefined && s.length !== expectedLength)) throw MTAnnotateUIError(Error('Incomplete read: ' + f.fsName + ' ' + f.error));
                                        return s;
                                    } finally {
                                        
                                    }
                                } catch (LogReadFailure) {
                                    readFailure = LogReadFailure;
                                    // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                    try {
                                        MTJournal.error('BINARY_READ', LogReadFailure);
                                    } catch (ignoredLogFailure) {}
                                    throw LogReadFailure;
                                } finally {
                                    if (maximumBytes === undefined) f.close();
                                    else {
                                        try {
                                            if (!f.close() && !readFailure)
                                                throw MTAnnotateUIError(new Error('Cannot close: ' + f.fsName + '; ' + f.error));
                                        } catch (closeFailure) {
                                            if (!readFailure) throw closeFailure;
                                        }
                                    }
                                }
                            }

                            /**
                             * Возвращает фактический EPS/WMF/GIF только при наличии проверенного MTEF в содержимом файла. Имя и расширение
                             * не заменяют распознавание байтов.
                             */
                            function formula(f) {
                                return mtFileTools().inspect(binary(f, 16 * 1024 * 1024), false, f.fsName).extension;
                            }

                            /**
                             * Сравнивает два файла побайтно блоками по 65536 байт после проверки существования и длины. Закрывает оба
                             * дескриптора при любом исходе и выбрасывает ошибки чтения.
                             */
                            function sameBytes(a, b) {
                                a = new File(a.fullName);
                                b = new File(b.fullName);
                                if (!a.exists || !b.exists || a.length !== b.length) return false;
                                var length = a.length,
                                    offset = 0, count, left, right;
                                a.encoding = b.encoding = 'BINARY';
                                if (!a.open('r')) throw Error(a.error);
                                try {
                                    if (!b.open('r')) throw Error(b.error);
                                    try {
                                        a.encoding = b.encoding = 'BINARY';
                                        if (!a.seek(0, 0)) throw MTAnnotateUIError(Error(a.error || 'Cannot seek: ' + a.fsName));
                                        if (!b.seek(0, 0)) throw MTAnnotateUIError(Error(b.error || 'Cannot seek: ' + b.fsName));
                                        while (offset < length) {
                                            count = Math.min(65536, length - offset);
                                            left = a.read(count);
                                            right = b.read(count);
                                            if (a.error || b.error) throw Error(a.error || b.error);
                                            if (typeof left !== 'string' || typeof right !== 'string' ||
                                                left.length !== count || right.length !== count)
                                                throw MTAnnotateUIError(Error('Incomplete file comparison: ' + a.fsName + '; ' + b.fsName));
                                            if (left !== right) return false;
                                            offset += count;
                                        }
                                        return a.length === length && b.length === length && a.eof && b.eof;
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
                             * Создаёт уникальную служебную папку .mt-stage-<время>-<счётчик> внутри parent. Возвращает Folder, оставляя
                             * последующую очистку вызывающему коду.
                             */
                            function tempFolder(parent) {
                                var d;
                                do {
                                    d = new Folder(parent.fullName + '/.mt-stage-' + new Date().getTime() + '-' + (++serial));
                                } while (d.exists);
                                if (!d.create()) throw MTAnnotateUIError(Error('Cannot create: ' + d.fsName));
                                return d;
                            }

                            function copy(source, dest) {
                                if (!source.exists) throw MTAnnotateUIError(Error('Source missing: ' + source.fsName));
                                if (dest.exists) throw MTAnnotateUIError(Error('File already exists: ' + dest.fsName));
                                var dir = tempFolder(dest.parent),
                                    stage = new File(dir.fullName + '/' + dest.name),
                                    ok = false;
                                try {
                                    if (!source.copy(stage.fullName) || !sameBytes(source, stage)) throw MTAnnotateUIError(Error(
                                        'Copy verification failed: ' + source.fsName));
                                    // Copy to a never-used destination only. Verify both before relinking.
                                    if (new File(dest.fullName).exists) throw MTAnnotateUIError(Error('Destination appeared: ' + dest.fsName));
                                    if (!stage.copy(dest.fullName) || !sameBytes(stage, dest)) throw MTAnnotateUIError(Error(
                                        'Copy verification failed: ' + dest.fsName));
                                    ok = true;
                                } catch (LogCopyError) {
                                    try {

                                        MTJournal.error('WORD_FILE_COPY', LogCopyError);
                                    } catch (ignoredLogError) {}
                                    throw LogCopyError;
                                } finally {
                                    if (!ok && dest.exists) {
                                        /* Retain uncertain files; never remove a concurrently created file. */ }
                                    if (stage.exists) stage.remove();
                                    dir.remove();
                                }
                                return dest;
                            }

                            /**
                             * Подбирает свободное безопасное имя файла в указанной папке, заменяя запрещённые символы и добавляя числовой
                             * суффикс при совпадении. Возвращает File, сохраняя исходное расширение и не создавая назначение.
                             */
                            function uniqueFile(folder, original) {
                                original = File.decode(original).replace(/[\\\/:*?"<>|\x00-\x1f]/g, '_');
                                if (!original || original === '.' || original === '..') original = 'graphic';
                                var f = new File(folder.fullName + '/' + original),
                                    n = 1,
                                    p = original.lastIndexOf('.'),
                                    base = p > 0 ? original.substring(0, p) : original,
                                    ext = p > 0 ? original.substr(p) : '';
                                while (f.exists) {
                                    f = new File(folder.fullName + '/' + base + '-' + n + ext);
                                    n++;
                                }
                                return f;
                            }
                            return {
                                kind: kind,
                                list: list,
                                name: name,
                                eq: eq,
                                binary: binary,
                                formula: formula,
                                sameBytes: sameBytes,
                                tempFolder: tempFolder,
                                copy: copy,
                                uniqueFile: uniqueFile
                            };
                        })();

                    /**
                     * Возвращает имя конструктора DOM-объекта для выбора ветви обработки. При недоступном объекте/конструкторе
                     * возвращает пустую строку.
                     */
                    function kind(o) {
                        try {
                            return o.constructor.name;
                        } catch (_) {
                            return '';
                        }
                    }

                    /**
                     * Отсекает null, undefined и DOM-объекты с isValid=false. Остальные значения считает доступными для дальнейшей
                     * проверки.
                     */
                    function valid(o) {
                        return o !== null && o !== undefined && o.isValid !== false;
                    }

                    /**
                     * Разрешает DOM-спецификатор в первый конкретный объект через getElements(), если метод доступен. Ошибки
                     * разрешения передаёт вызывающему коду.
                     */
                    function concrete(o) {
                        return o.getElements ? o.getElements()[0] : o;
                    }

                    /**
                     * Формирует ключ объекта из типа и ID либо его toSpecifier(). Проверяет доступность объекта и используется для
                     * исключения повторного обхода.
                     */
                    function key(o) {
                        if (!valid(o)) throw new Error(tr('The object is no longer available.', 'Объект больше недоступен.'));
                        var id = optional(o, 'id');
                        if (mtHostVersion >= 6 && mtHostVersion < 9 &&
                                id !== null && id !== undefined && kind(o) === 'Cell') {
                            // ID ячейки относится к её таблице. При сравнении диапазонов
                            // внутри публикации добавляем ID таблицы, в том числе вложенной.
                            return 'Table:' + String(o.parentRow.parent.id) + ':Cell:' + String(id);
                        }
                        if (id !== null && id !== undefined) return kind(o) + ':' + id;
                        return o.toSpecifier();
                    }

                    /**
                     * Создаёт снимок коллекции в обычном массиве и разрешает каждый элемент через concrete(). Изменение массива не
                     * меняет исходную коллекцию.
                     */
                    function list(c) {
                        if (!c) return [];
                        var a = [],
                            i;
                        for (i = 0; i < c.length; i++) a.push(concrete(c.item ? c.item(i) : c[i]));
                        return a;
                    }

                    /**
                     * Читает необязательное свойство объекта, возвращая null, если чтение вызывает исключение. Позволяет
                     * исследовать разные DOM-классы без немедленного сбоя.
                     */
                    function optional(o, name) {
                        try {
                            return o[name];
                        } catch (_) {
                            return null;
                        }
                    }

                    /**
                     * Находит самостоятельный текстовый контейнер точки или символа: Story, XmlStory, Cell, Footnote или Endnote.
                     * Для текстовых фреймов и контуров возвращает parentStory, ограничивая подъём 100 шагами.
                     */
                    function ownerOf(point) {
                        var o = concrete(point),
                            n, limit = 0;
                        while (valid(o) && limit++ < 100) {
                            n = kind(o);
                            if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(n)) return o;
                            if (/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(n)) return o.parentStory;
                            o = o.parent;
                        }
                        throw new Error(tr('Unable to determine the text container.', 'Не удалось определить контейнер текста.'));
                    }

                    /**
                     * Вычисляет относительное смещение точки от первой insertionPoint указанного текстового контейнера. Возвращает
                     * числовой индекс для дескрипторов диапазонов.
                     */
                    function offset(point, owner) {
                        return Number(point.index) - Number(owner.insertionPoints.item(0).index);
                    }

                    /**
                     * Описывает текст как {owner, ownerKey, start, end}, где end не включён. Проверяет общий контейнер концов
                     * диапазона, конечность индексов и правильный порядок границ.
                     */
                    function descriptor(text) {
                        var first = concrete(text.insertionPoints.item(0));
                        var last = concrete(text.insertionPoints.item(-1));
                        var owner = ownerOf(first),
                            start = offset(first, owner),
                            end = offset(last, owner);
                        if (key(owner) !== key(ownerOf(last)) || !isFinite(start) || !isFinite(end) || end < start)
                            throw new Error(tr('Invalid text selection boundaries.', 'Некорректные границы выделенного текста.'));
                        return {
                            owner: owner,
                            ownerKey: key(owner),
                            start: start,
                            end: end
                        };
                    }

                    /**
                     * Восстанавливает один конкретный Text и проверяет точное совпадение границ. Полный контейнер получает
                     * напрямую; частичный диапазон строит через Texts с конкретными Character-концами, без массива символов.
                     */
                    function rangeText(r) {
                        var whole, bounds, text, actual, detail = 'start=' + r.start + '; end=' + r.end;
                        try {
                            if (!valid(r.owner)) throw MTAnnotateUIError(Error('Text container is invalid'));
                            detail = 'owner=' + key(r.owner) + '; ' + detail;
                            whole = concrete(r.owner.texts.item(0));
                            bounds = descriptor(whole);
                            detail += '; currentStart=' + bounds.start + '; currentEnd=' + bounds.end;
                            if (!isFinite(r.start) || !isFinite(r.end) || Math.floor(r.start) !== r.start ||
                                Math.floor(r.end) !== r.end || r.start < bounds.start || r.end > bounds.end || r.end <= r.start)
                                throw MTAnnotateUIError(Error('Invalid text range boundaries'));
                            if (r.start === bounds.start && r.end === bounds.end) return whole;
                            // Texts with Character endpoints produces one Text span, without a plural Characters projection.
                            text = concrete(r.owner.texts.itemByRange(r.owner.characters.item(r.start),
                                r.owner.characters.item(r.end - 1)));
                            actual = descriptor(text);
                            if (actual.ownerKey !== bounds.ownerKey || actual.start !== r.start || actual.end !== r.end)
                                throw MTAnnotateUIError(Error('Resolved text range does not match the requested boundaries'));
                            return text;
                        } catch (e) {
                            throw Error(tr('Cannot restore the text range: ', 'Не удалось восстановить диапазон текста: ') +
                                detail + '; ' + errorDetails(e));
                        }
                    }

                    /**
                     * Проверяет, что точка принадлежит контейнеру диапазона и попадает в полуинтервал [start, end). Ограничивает
                     * обход таблиц, сносок и привязок фактическими границами текста.
                     */
                    function contains(r, point) {
                        var owner = ownerOf(point),
                            p = offset(point, owner);
                        return key(owner) === r.ownerKey && p >= r.start && p < r.end;
                    }

                    /**
                     * Находит Character, к которому привязан объект или внешняя группа, поднимаясь по родителям не более 100
                     * уровней. Возвращает {root, character} либо null для свободного объекта страницы.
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

                    var wordSeen = {},
                        title = 'MT-InDesign2Word',
                        ru = String($.locale).toLowerCase().indexOf('ru') === 0,
                        original = null,
                        work = null,
                        temp = null,
                        tempDir = null,
                        cs4IdmlCopy = false,
                        cs4WorkOpeningStarted = false,
                        cs4WorkInstance = null,
                        cs4SourceInstance = null,
                        settings, problems = [], uiProblems = [],
                        eqCount = 0,
                        progress = null,
                        wordCancellation = {},
                        resultMessage = '', failureMessage = '', cancelMessage = '';
                    var visualCache = {},
                        renderedText = {},
                        equationRoots = {},
                        rtfImages = [],
                        imageSerial = 0,
                        groupCount = 0,
                        mergedTextCount = 0,
                        mergedGraphicCount = 0,
                        keepTemp = false,
                        rtfWritten = 0;
                    var imagePrefix = 'MTWIMAGE' + new Date().getTime() + 'X' + Math.floor(Math.random() * 1000000000) + 'X';

                    /**
                     * Запоминает первые фактически прочитанные байты каждого файла настроек. Текущие байты также
                     * передаёт MTJournal; служебная запись не меняет файл и не может прервать основную операцию.
                     */

                    var operationStage = 'Start',
                        operationOutcome = 'NOT_STARTED',
                        operationStarted = new Date().getTime();
                    var operationLog = createOperationLog();
                    var perfEnabled = MTJournal.allows('PERF'), perfPhase = 'start', perfSince = operationStarted;
                    var perfFields = [], perfTotalMs = 0;

                    /**
                     * Сохраняет исходную область и выбранные опции один раз до преобразований. После
                     * успешного сохранения держит ссылку на пакет и точные границы вместо повторного
                     * включения полного текста в каждую ошибку; при отказе сохраняет исходный контекст.
                     */

                    function logWordError(stage, error, context) {

                        MTJournal.error(stage, error);
                    }

                    function errorDetails(error) {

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

                    /** Короткая пометка для RTF; полный контекст ошибки остаётся в журнале и отчёте. */
                    function objectErrorText(action, error) {
                        function cut(value, limit) {
                            var s = String(value).substring(0, limit), last = s.charCodeAt(s.length - 1);
                            if (last >= 0xD800 && last <= 0xDBFF) s = s.substring(0, s.length - 1);
                            return s;
                        }
                        var reason = optional(error, 'message');
                        if (!reason) reason = String(error);
                        reason = cut(reason, 500);
                        var name = optional(error, 'name'), number = optional(error, 'number');
                        if (name) reason += '; ' + cut(name, 80);
                        if (number !== null && number !== undefined) reason += ' #' + cut(number, 30);
                        var body = (tr('error: ', 'ошибка: ') + action + '; ' + tr('reason: ', 'причина: ') + reason)
                            .replace(/[\x00-\x1F\x7F<>]/g, ' ');
                        return '<<' + cut(body, 600) + '>>';
                    }

                    /** Подменяет только всё ещё существующий исходный якорь с теми же границами. */
                    function markAnchorError(root, expected, value) {
                        var fresh, actual;
                        try {
                            if (!expected || !valid(root)) return false;
                            fresh = anchorOf(root);
                            if (!fresh) return false;
                            actual = descriptor(fresh.character);
                            if (actual.ownerKey !== expected.ownerKey || actual.start !== expected.start || actual.end !== expected.end)
                                return false;
                        } catch (unavailableAnchor) {
                            return false;
                        }
                        fresh.character.contents = value;
                        operationLog.write('WARN', 'Вставлена пометка ошибки / Error placeholder inserted',
                            'owner=' + expected.ownerKey + '; offset=' + expected.start + '; ' + value);
                        return true;
                    }

                    /**
                     * Формирует описание объекта из доступного типа, ID и имени для журнала. Необязательные свойства читает
                     * отдельно, не прерывая экспорт из-за отсутствия поля.
                     */
                    function objectInfo(object) {
                        var result = kind(object),
                            value;
                        try {
                            value = object.id;
                            if (value !== undefined) result += ' ID ' + value;
                        } catch (_) {}
                        try {
                            value = object.name;
                            if (value) result += '; name=' + String(value);
                        } catch (_) {}
                        return result;
                    }

                    function createOperationLog() {
                        /** Уточняет исходную публикацию, сохраняя журнал до создания рабочей копии. */
                        function open(doc) {
                            MTJournal.bind(doc);
                            
                            MTJournal.write('START', 'WORD_EXPORT', '', 'Export started');
                        }

                        /** Передаёт событие и исходную ошибку; запись и снимок не влияют на экспорт. */
                        function write(status, action, detail, error) {
                            if (error) MTJournal.error(action, error);
                            else MTJournal.write(status, action, '', detail);
                        }

                        /** Возвращает доступный общий журнал либо журнал текущего запуска. */
                        function getPath() {
                            return MTJournal.path();
                        }

                        return {open: open, write: write, getPath: getPath};
                    }

                    /**
                     * Запоминает название текущего этапа до действия и пишет BEGIN в журнал. Внешний обработчик ошибок использует
                     * этот этап в сообщении о сбое.
                     */
                    /** UI failures never alter export; ordinary updates repaint at most four times per second. */
                    function stepWordProgress(phase, done, total, detail, force) {
                        if (!progress) return;
                        progress.update(phase, done, total, detail, force);
                        if (progress.cancelled()) throw wordCancellation;
                    }

                    function hideWordProgress() {
                        if (progress) progress.hide();
                    }

                    function wordAlert(message, caption, errorIcon, type) {
                        hideWordProgress();
                        try { return MTUI.alert(MTUI.display(message), 'MT-Script', !!errorIcon, type); }
                        catch (uiError) { operationLog.write('WARN', 'ALERT_UI', '', uiError); }
                    }

                    function wordConfirm(message) {
                        hideWordProgress();
                        return confirm(message, false, 'MT-Script');
                    }

                    function perfStep(nextPhase) {
                        if (!perfEnabled) return;
                        var now = new Date().getTime();
                        if (perfPhase) {
                            var elapsed = Math.max(0, now - perfSince);
                            perfFields.push(perfPhase + '_ms=' + elapsed);
                            perfTotalMs += elapsed;
                        }
                        perfSince = now;
                        perfPhase = nextPhase;
                    }

                    function beginStage(name, detail, perfName) {
                        perfStep(perfName);
                        operationStage = name;
                        stepWordProgress(name, 0, 0, detail, true);
                        operationLog.write('BEGIN', name, detail);
                    }

                    /**
                     * Добавляет проблему в итоговый список problems и сразу пишет WARN либо ERROR в журнал. Если действие не
                     * задано, использует текущий этап.
                     */
                    function reportProblem(message, error, action, uiData) {
                        MTRememberUIError(error);
                        problems.push(message);
                        // Keep the raw report/log message and remember the known user-data span for the UI.
                        uiProblems.push([message, uiData, error]);
                        operationLog.write(error ? 'ERROR' : 'WARN', action || operationStage, message, error);
                    }

                    function renderProblemsUI() {
                        var rows = [], i, message, data, end;
                        for (i = 0; i < uiProblems.length; i++) {
                            message = uiProblems[i][0];
                            data = uiProblems[i][1];
                            if (!data) rows.push(MTUI.display(message));
                            else {
                                end = data.start + data.length;
                                rows.push(MTUI.display(message.substring(0, data.start)) +
                                    message.substring(data.start, end) + (data.errorSeparator === undefined ?
                                        MTUI.display(message.substring(end)) : data.errorSeparator + MTUI.errorText(uiProblems[i][2])));
                            }
                        }
                        return rows.join('\n\n');
                    }

                    /**
                     * Возвращает русский или английский текст по флагу ru. После загрузки настроек флаг соответствует выбранному
                     * myLanguage.
                     */
                    function tr(en, rus) {
                        var chosen = ru ? rus : en;
                        return Math.max(String(en).length, String(rus).length) >= 12 ? MTUI.record(chosen, en, rus) : chosen;
                    }

                    /**
                     * Возвращает папку текущего скрипта по $.fileName. Используется для поиска глобального mtscript.ini этой
                     * установки.
                     */
                    function myGetScriptPath() {
                        return new File($.fileName).parent;
                    }

                    /**
                     * Определяет один исходный текстовый диапазон либо связанную story из текущего выделения. При отсутствии
                     * определённой цепочки выбирает наиболее длинную story документа; несколько выделений, неподдерживаемый тип
                     * или отсутствие текста вызывают ошибку.
                     */
                    function selectSource(doc) {
                        var s = FSO.list(app.selection),
                            o = s.length === 1 ? s[0] : null,
                            n = FSO.kind(o),
                            story = null,
                            text = null;
                        
                        if (s.length > 1) throw Error(tr('Select one continuous text range or one text frame.',
                            'Выделите один непрерывный фрагмент текста или один текстовый фрейм.'));
                        if (o) {
                            if (mtHostVersion >= 6 && mtHostVersion < 9) {
                                // Note имеет собственные позиции текста. Подъём из Note в
                                // Story подменил бы область выделения основным текстом.
                                // Примечания в обычном выделенном тексте не препятствуют экспорту.
                                var selectedOwner = o, ownerType, depth = 0;
                                while (valid(selectedOwner) && depth++ < 100) {
                                    ownerType = kind(selectedOwner);
                                    if (ownerType === 'Note') {
                                        throw Error(tr('Select publication text outside the editorial note (Note) before exporting.',
                                            'Перед экспортом выделите текст публикации вне редакторского примечания (Note).'));
                                    }
                                    if (/^(Story|XmlStory|Document)$/.test(ownerType)) break;
                                    selectedOwner = optional(selectedOwner, 'parent');
                                }
                            }
                            if (/^(Text|TextStyleRange|TextColumn|Paragraph|Line|Word|Character)$/.test(n)) text = o;
                            else if (/^(TextFrame|Cell|Footnote|Endnote)$/.test(n)) text = o.texts.item(0);
                            else if (n === 'Table') {
                                try {
                                    text = o.storyOffset;
                                } catch (_) {}
                            } else if (n !== 'InsertionPoint') throw Error(tr('Select text or a text frame.',
                                'Выделите текст или текстовый фрейм.'));
                            try {
                                story = o.parentStory;
                            } catch (_) {}
                            if (!story && text) try {
                                story = text.parentStory;
                            } catch (_) {}
                            if (n === 'Table' && text) text = text.characters.item(0).texts.item(0);
                        }
                        if (!story) {
                            var stories = FSO.list(doc.stories),
                                best = -1;
                            for (var i = 0; i < stories.length; i++)
                                if (stories[i].characters.length > best) {
                                    best = stories[i].characters.length;
                                    story = stories[i];
                                }
                        }
                        if (!story) throw Error(tr('The document has no text.', 'В публикации нет текста.'));
                        
                        return {
                            text: text,
                            story: story
                        };
                    }

                    /**
                     * Читает локальные WordExport-параметры и показывает диалог области экспорта, дополнительных текстовых
                     * фреймов, текста рисунков, изображений и минимальной длины. При подтверждении сохраняет четыре локальных
                     * настройки через saveLocal() и возвращает флаги с ссылкой на INI, при отмене возвращает null.
                     */
                    function options(source) {
                        var ini = MTSettings.context().documentFile,
                            merge = false,
                            figures = false,
                            images = false,
                            min = 10,
                            parsed, v;
                        if (ini.exists) {
                            parsed = MTSettings.parse(MTSettings.readText(ini));
                            if (parsed.isIni) {
                                merge = MTSettings.get(parsed, 'WordExport', 'MergeTextFrames') === '1';
                                figures = MTSettings.get(parsed, 'WordExport', 'IncludeFigureText') === '1';
                                images = MTSettings.get(parsed, 'WordExport', 'PlaceImagesInText') === '1';
                                v = MTSettings.get(parsed, 'WordExport', 'MinimumCharacters');
                                if (v !== undefined) min = Number(v);
                            } else {
                                merge = parsed.lines[0] === '1';
                                figures = parsed.lines[1] === '1';
                                min = Number(parsed.lines[3]);
                            }
                        }
                        if (!isFinite(min) || min < 0) min = 10;
                        var w = new Window('dialog', 'MT-Script');
                        w.alignChildren = 'left';
                        var scope = w.add('dropdownlist', undefined, [MTUI.text('Selected text only', 'Только выделенный текст'), MTUI.text(
                            'Entire text story', 'Вся текстовая цепочка')]);
                        scope.selection = source.text ? 0 : 1;
                        if (!source.text) scope.items[0].enabled = false;
                        var m = w.add('checkbox', undefined, MTUI.text('Merge additional text frames on the same pages',
                            'Объединять дополнительные текстовые фреймы на тех же страницах'));
                        m.value = merge;
                        var f = w.add('checkbox', undefined, MTUI.text('Include text frames inside figures',
                            'Включать текстовые фреймы внутри рисунков'));
                        f.value = figures;
                        f.helpTip = MTUI.text(
                            'When merging text frames, also include separate text inside a graphic frame or a group with graphics. The minimum length applies to the entire linked text story, including spaces and paragraph marks.',
                            'При объединении фреймов включать также отдельный текст внутри графического фрейма или группы с графикой. Минимальная длина относится ко всей связанной текстовой цепочке, включая пробелы и знаки абзацев.'
                            );
                        var im = w.add('checkbox', undefined, MTUI.text('Place images in text', 'Размещать изображения по тексту'));
                        im.value = images;
                        im.helpTip = MTUI.text(
                            'Add standalone graphic frames and groups from the same pages. Anchored images in the exported text are included even when this option is off.',
                            'Добавлять отдельно стоящие графические фреймы и группы с тех же страниц. Привязанная графика в экспортируемом тексте включается и при отключённом флажке.'
                            );
                        w.add('statictext', undefined, MTUI.text('Minimum characters in an additional frame',
                            'Минимальное число символов в дополнительном фрейме'));
                        var limit = w.add('edittext', undefined, String(min));
                        limit.characters = 10;
                        limit.helpTip = MTUI.text(
                            'At least this many characters; spaces and paragraph marks count. Does not limit images or groups.',
                            'Не менее указанного числа символов; пробелы и знаки абзацев учитываются. К изображениям и группам порог не применяется.'
                            );
                        w.add('statictext', undefined, MTUI.text(
                            'Groups are exported as single images. Additional blocks have four blank lines above and below.',
                            'Группы экспортируются единым изображением. Вокруг дополнительных блоков — по четыре пустые строки.'
                            ), {
                            multiline: true
                        });
                        w.add('statictext', undefined, MTUI.text('Equations are exported as MTEF text for subsequent conversion in Word.',
                            'Формулы экспортируются как текст MTEF для последующего преобразования в Word.'));
                        var buttons = w.add('group'),
                            ok = buttons.add('button', undefined, MTUI.text('Export…', 'Экспорт…')),
                            cancel = buttons.add('button', undefined, MTUI.text('Cancel', 'Отмена'), {
                                name: 'cancel'
                            }),
                            result = null;
                        ok.onClick =
                            /**
                             * Проверяет неотрицательное целое MinimumCharacters и требует всю цепочку при объединении текста или
                             * добавлении свободных изображений. При успехе формирует {selection, merge, figures, images, min} и закрывает
                             * диалог; ошибки оставляют его открытым.
                             */
                            function() {
                                var count = Number(limit.text);
                                if (!/^\d+$/.test(limit.text) || !isFinite(count)) {
                                    wordAlert(MTUI.text('Enter a nonnegative integer.', 'Введите целое неотрицательное число.'));
                                    return;
                                }
                                if ((m.value || im.value) && scope.selection.index === 0) {
                                    wordAlert(MTUI.text('Adding standalone frames requires the entire story. Choose the entire story or turn off text merging and image placement.',
                                        'Для добавления отдельных фреймов выберите всю текстовую цепочку или отключите объединение текста и размещение изображений.'
                                        ));
                                    return;
                                }
                                result = {
                                    selection: scope.selection.index === 0,
                                    merge: m.value,
                                    figures: f.value,
                                    images: im.value,
                                    min: count
                                };
                                w.close(1);
                            };
                        hideWordProgress();
                        if (w.show() !== 1) return null;
                        stepWordProgress('Сохранение параметров экспорта / Save export options', 0, 0, '', true);
                        MTSettings.saveLocal(MTSettings.context(), {
                            MergeTextFrames: result.merge ? '1' : '0',
                            IncludeFigureText: result.figures ? '1' : '0',
                            PlaceImagesInText: result.images ? '1' : '0',
                            MinimumCharacters: String(result.min)
                        });
                        result.ini = ini;
                        return result;
                    }

                    /**
                     * Разрешённый спецификатор Document в CS4 содержит имя файла. Два одноимённых
                     * документа из разных папок нельзя различить по такому адресу. Проверяем список
                     * по индексам до чтения настроек и открытия копии.
                     */
                    function cs4OpenNameCount(name) {
                        var windows = File.fs === 'Windows';
                        var expected = windows ? String(name).toLowerCase() : String(name);
                        var count = 0, i, current;
                        for (i = 0; i < app.documents.length; i++) {
                            current = String(app.documents.item(i).name);
                            if ((windows ? current.toLowerCase() : current) === expected) count++;
                        }
                        return count;
                    }


                    /**
                     * В CS4 нет Document.saveACopy. Для неизменённого INDD используем его проверенную
                     * двоичную копию: при таком копировании внутренние ID объектов сохраняются.
                     * Если в публикации есть правки, в IDML экспортируем состояние открытого документа.
                     * Метод save(to) здесь закрыл бы оригинал и переключил бы окно на новый файл.
                     */
                    function cs4SaveWorkingCopy() {
                        if (original.saved && !original.modified) {
                            // CS4 адресует открытые документы по имени. Выбираем имя,
                            // которого ещё нет среди окон, даже когда исходник — work.indd.
                            var suffix = 0;
                            while (cs4OpenNameCount(temp.name)) {
                                temp = new File(tempDir.fullName + '/work-' + (++suffix) + '.indd');
                            }
                            FSO.copy(new File(original.fullName), temp);
                            return;
                        }

                        temp = new File(tempDir.fullName + '/work.idml');
                        original.exportFile(ExportFormat.INDESIGN_MARKUP, temp, false);
                        if (!temp.exists || !temp.length) {
                            throw Error(tr('InDesign did not create the temporary IDML.',
                                'InDesign не создал временную копию IDML.'));
                        }
                        cs4IdmlCopy = true;
                    }


                    /**
                     * У CS4 спецификатор публикации разрешается по имени. Обработчик события
                     * открытия или экспорта может закрыть копию и открыть другую с тем же
                     * именем. Проверяем сохранённый номер экземпляра, не назначая новой метки.
                     */
                    function cs4RequireWorkingCopy() {
                        if (cs4WorkInstance === null || !valid(work) ||
                                MTCS4DocumentId(work, true) !== cs4WorkInstance) {
                            throw Error(tr('The temporary document is closed, changed, or ambiguous.',
                                'Временная публикация закрыта, заменена или её имя неоднозначно.'));
                        }
                    }


                    /** Проверяет исходный документ после событий экспорта IDML и открытия копии. */
                    function cs4RequireSourceDocument() {
                        if (cs4SourceInstance === null || !valid(original) ||
                                MTCS4DocumentId(original, true) !== cs4SourceInstance) {
                            throw Error(tr('The source document is closed, changed, or ambiguous.',
                                'Исходная публикация закрыта, заменена или её имя неоднозначно.'));
                        }
                    }


                    /**
                     * Link.filePath может быть File или нативной строкой. fsName уже
                     * декодирован. Не разбираем его как URI: буквальный %20 отличается
                     * от пробела. Путь Mac в старой записи с двоеточиями приводим к fsName.
                     */
                    function cs4LinkPathKey(path) {
                        var name = typeof path === 'string' ? path : String(path.fsName);
                        if (File.fs === 'Windows') return '$' + name.replace(/\//g, '\\').toLowerCase();
                        if (File.fs === 'Macintosh' && typeof path === 'string' && /^[^\/:]+:/.test(name)) {
                            name = String(new File(name.replace(/%/g, '%25')).fsName);
                        }
                        return '$' + name;
                    }


                    /**
                     * Запоминаем исходные пути внешних ссылок и количество каждого пути.
                     * Один файл может использоваться несколько раз даже внутри одного фрейма.
                     */
                    function cs4SourceLinkCounts(doc) {
                        var links = doc.links, counts = {}, i, link, path, key;
                        for (i = 0; i < links.length; i++) {
                            link = links.item(i);
                            if (link.status === LinkStatus.LINK_EMBEDDED) continue;
                            path = link.filePath;
                            if (!path) continue;
                            key = cs4LinkPathKey(path);
                            counts[key] = (counts[key] || 0) + 1;
                        }
                        return counts;
                    }


                    /**
                     * На этапе открытия InDesign может автоматически перенаправить
                     * отсутствующую связь. Это относится и к IDML, и к двоичной копии INDD.
                     * Сверяем доступные внешние пути до формирования RTF, включая подстановку
                     * файла, уже используемого в публикации. При перенаправлении останавливаем
                     * экспорт. Отсутствующие и внедрённые связи обрабатываются штатным кодом.
                     */
                    function cs4ConfirmWorkingLinks(doc, expectedCounts) {
                        var links = doc.links, i, link, status, path, key;
                        for (i = 0; i < links.length; i++) {
                            link = links.item(i);
                            status = link.status;
                            if (status === LinkStatus.LINK_EMBEDDED || status === LinkStatus.LINK_MISSING) continue;
                            path = link.filePath;
                            if (!path) continue;
                            key = cs4LinkPathKey(path);
                            if (!expectedCounts[key]) {
                                throw Error(tr('A linked file was redirected in the temporary copy. Restore the link in the original document and repeat the export. ',
                                    'Во временной копии изменился путь к внешней связи. Восстановите связь в исходной публикации и повторите экспорт. ') + path);
                            }
                            expectedCounts[key]--;
                        }
                    }


                    /**
                     * У фрейма на монтажном столе в CS4 может не быть страницы, но в его
                     * цепочке родителей есть разворот. Для привязанного фрейма поднимаемся
                     * через текстовый контейнер символа привязки, когда он скомпонован.
                     */
                    function cs4SpreadOf(item, page) {
                        if (page) return page.parent;

                        var current = item,
                            type, containers, depth = 0;
                        while (valid(current) && depth++ < 100) {
                            type = kind(current);
                            if (type === 'Spread' || type === 'MasterSpread') return current;
                            if (type === 'Document' || type === 'Application') break;
                            if (type === 'Character') {
                                containers = current.parentTextFrames;
                                if (!containers.length) break;
                                current = containers[0];
                            } else {
                                current = current.parent;
                            }
                        }
                        return null;
                    }


                    /**
                     * IDML при чтении заново назначает ID. Опознаём контейнеры цепочки по типу,
                     * странице, слою и точкам на развороте. resolve(..., false) возвращает точки
                     * в координатах разворота независимо от масштаба окна и единиц линеек.
                     * Для текста на контуре геометрию и слой предоставляет его графический фрейм.
                     */
                    function cs4SameContainer(left, right) {
                        if (kind(left) !== kind(right)) return false;
                        if (kind(left) === 'TextPath') {
                            left = left.parent;
                            right = right.parent;
                        }
                        var leftPage = MTCS4ParentPage(left);
                        var rightPage = MTCS4ParentPage(right);
                        if (Boolean(leftPage) !== Boolean(rightPage)) return false;
                        if (leftPage && leftPage.index !== rightPage.index) return false;

                        var leftSpread = cs4SpreadOf(left, leftPage);
                        var rightSpread = cs4SpreadOf(right, rightPage);
                        if (Boolean(leftSpread) !== Boolean(rightSpread)) return false;
                        if (leftSpread && (kind(leftSpread) !== kind(rightSpread) ||
                                leftSpread.index !== rightSpread.index)) return false;
                        if (left.itemLayer.name !== right.itemLayer.name) return false;

                        var anchors = [AnchorPoint.TOP_LEFT_ANCHOR, AnchorPoint.BOTTOM_RIGHT_ANCHOR];
                        var i, a, b;
                        for (i = 0; i < anchors.length; i++) {
                            a = left.resolve(anchors[i], CoordinateSpaces.SPREAD_COORDINATES, false)[0];
                            b = right.resolve(anchors[i], CoordinateSpaces.SPREAD_COORDINATES, false)[0];
                            if (!isFinite(Number(a[0])) || !isFinite(Number(a[1])) ||
                                    !isFinite(Number(b[0])) || !isFinite(Number(b[1])) ||
                                    Math.abs(a[0] - b[0]) > 0.01 || Math.abs(a[1] - b[1]) > 0.01) return false;
                        }
                        return true;
                    }


                    /** При неоднозначности останавливаем экспорт до установки выходного RTF. */
                    function cs4ScopeError() {
                        return Error(tr('Cannot identify the selected text in the temporary IDML. Save the original INDD and repeat the export.',
                            'Не удалось однозначно найти выбранный текст во временном IDML. Сохраните исходный INDD и повторите экспорт.'));
                    }


                    /**
                     * В CS4 сопоставляем публикации по тексту и геометрии. Читаем в координатах
                     * InDesign, поскольку один Character может занимать две позиции UTF-16.
                     * Для коротких и пустых диапазонов сохраняем исходное обращение к contents.
                     */
                    function cs4TextBlocks(text) {
                        var size = 4096, length = text.characters.length;
                        var span = length > size ? descriptor(text) : null;
                        if (span && span.end - span.start !== length) throw cs4ScopeError();
                        return {
                            length: length,
                            count: Math.max(1, Math.ceil(length / size)),
                            block: function(index) {
                                if (!span) return String(text.contents);
                                var start = span.start + index * size;
                                return String(rangeText({owner: span.owner, start: start,
                                    end: Math.min(span.end, start + size)}).contents);
                            }
                        };
                    }

                    // До открытия копии запоминаем только область экспорта. Одинаковые изменения
                    // в оригинале и копии не должны пройти проверку. Блоки не склеиваем.
                    function cs4RememberScope(text) {
                        var source = cs4TextBlocks(text), blocks = [], i;
                        for (i = 0; i < source.count; i++) {
                            if (i) stepWordProgress(operationStage, i, source.count);
                            blocks.push(source.block(i));
                        }
                        return {length: source.length, count: blocks.length, block: function(index) { return blocks[index]; }};
                    }

                    function cs4SameText(left, right) {
                        if (left.length !== right.length) return false;
                        for (var i = 0; i < left.count; i++) {
                            if (i) stepWordProgress(operationStage, i, left.count);
                            if (left.block(i) !== right.block(i)) return false;
                        }
                        return true;
                    }


                    /**
                     * Сопоставляем саму цепочку, включая все её текстовые фреймы в порядке связывания.
                     * Одинаковый текст может встречаться на разных страницах и в наложенных фреймах.
                     * Поэтому используем содержимое и расположение, принимая единственное совпадение.
                     */
                    function cs4MapStory(source) {
                        // Текст XML, ещё не размещённый в макете, принадлежит отдельной
                        // коллекции xmlStories. В CS4 у XmlStory также есть textContainers.
                        var stories = kind(source) === 'XmlStory' ? work.xmlStories : work.stories;
                        var frames = source.textContainers;
                        var sourceText = cs4TextBlocks(source);
                        var match = null, candidate, otherFrames, i, j;
                        for (i = 0; i < stories.length; i++) {
                            candidate = concrete(stories.item(i));
                            if (kind(candidate) !== kind(source) || candidate.characters.length !== sourceText.length) continue;
                            try {
                                otherFrames = candidate.textContainers;
                                if (otherFrames.length !== frames.length) continue;
                                for (j = 0; j < frames.length; j++) {
                                    if (!cs4SameContainer(frames[j], otherFrames[j])) break;
                                }
                            } catch (geometryError) {
                                // Раньше к геометрии цепочек с другим текстом не обращались.
                                if (!cs4SameText(sourceText, cs4TextBlocks(candidate))) continue;
                                throw geometryError;
                            }
                            if (j !== frames.length || !cs4SameText(sourceText, cs4TextBlocks(candidate))) continue;
                            if (match) throw cs4ScopeError();
                            match = candidate;
                        }
                        if (!match) throw cs4ScopeError();
                        return match;
                    }


                    /**
                     * Вложенную таблицу и сноску ищем по позиции маркера внутри конкретного
                     * родительского текста. Проходим от внутренней ячейки к её story рекурсивно,
                     * затем воспроизводим те же шаги в копии. ID сравниваются только внутри оригинала.
                     */
                    function cs4MapOwner(source) {
                        var type = kind(source);
                        if (type === 'Story' || type === 'XmlStory') return cs4MapStory(source);
                        if (type !== 'Cell' && type !== 'Footnote') throw cs4ScopeError();

                        var sourceObject = source, cellIndex = -1, i, cells;
                        if (type === 'Cell') {
                            // parent ячейки зависит от её спецификатора. У parentRow
                            // родителем всегда является таблица, в том числе у вложенной ячейки.
                            sourceObject = concrete(source.parentRow.parent);
                            if (kind(sourceObject) !== 'Table') throw cs4ScopeError();
                            cells = sourceObject.cells;
                            for (i = 0; i < cells.length; i++) {
                                if (cells.item(i).id === source.id) {
                                    cellIndex = i;
                                    break;
                                }
                            }
                            if (cellIndex < 0) throw cs4ScopeError();
                        }

                        var marker = concrete(sourceObject.storyOffset);
                        var outer = ownerOf(marker);
                        var markerIndex = offset(marker, outer);
                        var other = cs4MapOwner(outer);
                        var items = type === 'Cell' ? other.texts.item(0).tables : other.texts.item(0).footnotes;
                        var candidate, otherMarker, selected = null;
                        for (i = 0; i < items.length; i++) {
                            candidate = concrete(items.item(i));
                            otherMarker = concrete(candidate.storyOffset);
                            if (key(ownerOf(otherMarker)) !== key(other) || offset(otherMarker, other) !== markerIndex) continue;
                            if (selected) throw cs4ScopeError();
                            if (type === 'Cell') {
                                if (candidate.cells.length !== cells.length) throw cs4ScopeError();
                                candidate = concrete(candidate.cells.item(cellIndex));
                            }
                            selected = candidate;
                        }
                        if (!selected || selected.characters.length !== source.characters.length ||
                                !cs4SameText(cs4TextBlocks(selected.texts.item(0)), cs4TextBlocks(source.texts.item(0))))
                            throw cs4ScopeError();
                        return selected;
                    }


                    /**
                     * Находит соответствующий диапазон или контейнер оригинала в рабочей копии. Для текста сохраняет относительные
                     * границы, для контейнеров заменяет адрес документа в спецификаторе и разрешает его; невозможность точного
                     * сопоставления вызывает ошибку.
                     */
                    function mapped(obj) {
                        obj = concrete(obj);
                        var range, owner, prefix, spec, target, resolved;
                        if (/^(Text|TextStyleRange|TextColumn|Paragraph|Line|Word|Character)$/.test(kind(obj))) {
                            range = descriptor(obj);
                            if (range.end === range.start)
                                throw Error(tr('The selected range contains no text.', 'В выделенном диапазоне нет текста.'));
                            owner = mapped(range.owner);
                            if (range.start < 0 || range.end > owner.characters.length)
                                throw Error(tr('The selected text boundaries are outside the copied container.',
                                    'Границы выделенного текста выходят за пределы контейнера во временной копии.'));
                            range.owner = owner;
                            return rangeText(range);
                        }
                        // При двоичной копии сохранены ID; при чтении IDML они назначены заново.
                        if (mtIsCS4 && cs4IdmlCopy) return cs4MapOwner(obj);

                        prefix = original.toSpecifier();
                        spec = obj.toSpecifier();
                        if (spec.indexOf(prefix) !== 0)
                            throw Error(tr('Cannot map the text container to the temporary copy.',
                                'Не удалось сопоставить контейнер текста с временной копией.'));
                        target = work.toSpecifier() + spec.substr(prefix.length);
                        if (typeof resolve === 'function') resolved = resolve(target);
                        else if (typeof app.resolve === 'function') resolved = app.resolve(target);
                        else throw Error(tr('The host cannot resolve the text container.',
                            'Среда не позволяет сопоставить контейнер текста.'));
                        if (resolved && resolved.isValid) return concrete(resolved);
                        if (!resolved || resolved.length !== 1 || !resolved[0].isValid)
                            throw Error(tr('The text container was not found in the copy.',
                                'Контейнер текста не найден во временной копии.'));
                        return concrete(resolved[0]);
                    }

                    /**
                     * Переносит текст одиночных привязанных текстовых фреймов на место их якорей в экспортном тексте рабочей копии
                     * и удаляет эти фреймы. Рекурсивно обходит таблицы и сноски; фреймы с несколькими связанными контейнерами
                     * сохраняет как объекты с пояснением.
                     */
                    function flatten(text) {
                        var items = FSO.list(text.allPageItems),
                            i, item, anchor, n;
                        for (i = items.length - 1; i >= 0; i--) {
                            stepWordProgress('Перенос привязанных текстовых фреймов / Flatten anchored text', items.length - i - 1, items.length);
                            item = items[i];
                            if (!item.isValid) continue;
                            n = FSO.kind(item);
                            if (n !== 'TextFrame') continue;
                            anchor = anchorOf(item);
                            if (!anchor || anchor.root.id !== item.id) continue;
                            if (item.parentStory.textContainers.length !== 1) {
                                var uiProblemPrefix = tr('A threaded anchored text frame was retained as an object.',
                                    'Связанный привязанный текстовый фрейм сохранён как объект.') + ' ';
                                var uiProblemSubject = objectInfo(item);
                                reportProblem(uiProblemPrefix + uiProblemSubject, undefined, undefined,
                                    {start: uiProblemPrefix.length, length: uiProblemSubject.length});
                                continue;
                            }
                            var content = item.texts.item(0);
                            flatten(content);
                            var ip = anchor.character.insertionPoints.item(0);
                            if (content.characters.length) content.duplicate(LocationOptions.BEFORE, ip);
                            var frameInfo = objectInfo(item);
                            item.remove();
                            operationLog.write('OK', 'Перенос привязанного текста / Anchored text merged', frameInfo);
                        }
                        var tables = FSO.list(text.tables),
                            cells, j;
                        for (i = 0; i < tables.length; i++) {
                            cells = FSO.list(tables[i].cells);
                            for (j = 0; j < cells.length; j++) flatten(cells[j].texts.item(0));
                        }
                        var footnotes = FSO.list(text.footnotes);
                        for (i = 0; i < footnotes.length; i++) flatten(footnotes[i].texts.item(0));
                    }

                    function extractLinkQuietly(link, folder) {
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
                            try {
                                preferences.userInteractionLevel = interaction;
                            } catch (retryError) {
                                var detail = tr('Unable to restore the InDesign interaction level: ',
                                    'Не удалось восстановить режим взаимодействия InDesign: ') + errorDetails(retryError);
                                if (failed) detail = errorDetails(extractionError) + '\n' + detail;
                                var fatal = Error(detail);
                                fatal.mtInteractionFailure = true;
                                throw fatal;
                            }
                        }
                        if (failed) throw extractionError;
                    }

                    /**
                     * Обрабатывает MathType в диапазоне text: проверяет графику, извлекает MTEF и заменяет её текстовый якорь
                     * подготовленным MTEF-текстом с заданным символьным стилем. Ошибки чтения заменяет короткой пометкой по
                     * проверенному исходному якорю. При ошибке стиля сохраняет уже полностью вставленный MTEF-текст.
                     */
                    function processText(text, style) {
                        
                        var tables = FSO.list(text.tables),
                            notes = FSO.list(text.footnotes),
                            i, j, cells;
                        for (i = 0; i < tables.length; i++) {
                            cells = FSO.list(tables[i].cells);
                            for (j = 0; j < cells.length; j++) processText(cells[j].texts.item(0), style);
                            cells = null;
                        }
                        tables = null;
                        for (i = 0; i < notes.length; i++) processText(notes[i].texts.item(0), style);
                        notes = null;
                        var graphics = FSO.list(text.allGraphics),
                            g, l, file, info, anchor, anchorRange, payload, writeStarted, replaced, seen = {};
                        // Concrete graphic references survive replacement of higher-index anchors.
                        for (i = graphics.length - 1; i >= 0; i--) {
                            stepWordProgress('Проверка и преобразование формул / Check and convert equations', graphics.length - i - 1, graphics.length);
                            g = graphics[i];
                            graphics[i] = null;
                            
                            if (!g.isValid || wordSeen['$' + g.id]) continue;
                            wordSeen['$' + g.id] = true;
                            anchor = null;
                            anchorRange = null;
                            writeStarted = false;
                            replaced = false;
                            l = null;
                            try {
                                anchor = anchorOf(g.parent);
                                if (!anchor) continue;
                                anchorRange = descriptor(anchor.character);
                                l = g.itemLink;
                                if (!l || !l.isValid) continue;
                                if (seen['$' + anchor.root.id]) continue;
                                seen['$' + anchor.root.id] = true;
                                if (anchor.root.allGraphics.length !== 1) {
                                    var uiProblemPrefix = tr('A group containing several graphics was retained.',
                                        'Группа с несколькими изображениями сохранена.') + ' ';
                                    var uiProblemSubject = objectInfo(anchor.root);
                                    reportProblem(uiProblemPrefix + uiProblemSubject, undefined, undefined,
                                        {start: uiProblemPrefix.length, length: uiProblemSubject.length});
                                    continue;
                                }
                                if (l.status === LinkStatus.LINK_EMBEDDED) {
                                    var dir = FSO.tempFolder(tempDir);
                                    extractLinkQuietly(l, dir);
                                    l = g.itemLink;
                                    if (!l || !l.isValid) throw Error(tr('The equation link is no longer available.',
                                        'Ссылка на формулу больше недоступна.'));
                                }
                                file = new File(l.filePath);
                                if (!file.exists) {
                                    if (FSO.eq(file)) throw Error(tr('Equation file missing: ', 'Нет файла формулы: ') + file.fsName);
                                    continue;
                                }
                                info = mtFileTools().inspect(FSO.binary(file, 16 * 1024 * 1024), true, file.fsName);
                                if (!info.extension) { info = null; continue; }
                                payload = info.wordText;
                                info = null;

                                var ip = anchor.character.insertionPoints.item(0),
                                    start = ip.index,
                                    owner = ownerOf(ip),
                                    relative = offset(ip, owner);
                                // A setter failure may have changed the text; do not retry through the old Character.
                                writeStarted = true;
                                anchor.character.contents = payload;
                                replaced = true;
                                eqCount++;
                                owner.characters.itemByRange(relative, relative + payload.length - 1).appliedCharacterStyle = style;
                                operationLog.write('OK', 'Формула преобразована в MTEF / Equation converted', file.fsName);
                            } catch (e) {
                                if (e && e.mtInteractionFailure) throw e;
                                // Unknown partial DOM writes remain fatal; continuing could export a truncated MTEF.
                                if (writeStarted && !replaced) throw e;
                                var uiProblemSubject = String(optional(l, 'name') || objectInfo(g));
                                reportProblem(uiProblemSubject + ': ' + errorDetails(e), e,
                                    'Преобразование формулы / MTEF conversion', {start: 0, length: uiProblemSubject.length, errorSeparator: ': '});
                                if (!replaced && anchor && !markAnchorError(anchor.root, anchorRange,
                                    objectErrorText(tr('equation conversion', 'преобразование формулы'), e))) {
                                    var uiProblemPrefix = tr('The original anchor could not be located; the object was retained. ',
                                        'Исходный якорь не удалось найти; объект сохранён. ');
                                    var uiRetainedSubject = objectInfo(g);
                                    reportProblem(uiProblemPrefix + uiRetainedSubject, undefined, undefined,
                                        {start: uiProblemPrefix.length, length: uiRetainedSubject.length});
                                }
                                // A style error after a successful replacement leaves the complete MTEF text intact.
                            } finally {
                                info = payload = anchor = anchorRange = l = g = file = null;
                            }
                        }
                        stepWordProgress('Проверка и преобразование формул / Check and convert equations', graphics.length, graphics.length);
                        graphics = seen = null;
                        var paras = FSO.list(text.paragraphs);
                        for (i = 0; i < paras.length; i++) {
                            stepWordProgress('Преобразование списков / Convert lists', i, paras.length);
                            var p = paras[i];
                            paras[i] = null;
                            
                            if (p.bulletsAndNumberingListType !== ListType.NO_LIST) {
                                try {
                                    p.convertBulletsAndNumberingToText();
                                    operationLog.write('OK', 'Нумерация преобразована в текст / List converted', objectInfo(p));
                                } catch (e) {
                                    var uiProblemPrefix = tr('List numbering retained: ', 'Нумерация списка сохранена: ');
                                    reportProblem(uiProblemPrefix + errorDetails(e), e, 'Преобразование нумерации / List conversion',
                                        {start: uiProblemPrefix.length, length: 0, errorSeparator: ''});
                                }
                            }
                        }
                        stepWordProgress('Преобразование списков / Convert lists', paras.length, paras.length);
                        paras = p = null;
                    }

                    /**
                     * Возвращает текст ячейки, предварительно переводя поддерживаемую графическую ячейку в текстовую с сохранением
                     * PageItem как inline-объекта. Изменяет только рабочую копию; ошибка преобразования запрещает продолжать
                     * экспорт.
                     */
                    function cellText(cell) {
                        
                        cell = concrete(cell);
                        if (typeof CellTypeEnum !== 'undefined' && optional(cell, 'cellType') === CellTypeEnum.GRAPHIC_TYPE_CELL) {
                            try {
                                cell.convertCellType(CellTypeEnum.TEXT_TYPE_CELL, true);
                                operationLog.write('OK', 'Графическая ячейка сохранена как inline-объект / Graphic cell preserved',
                                    objectInfo(cell));
                            } catch (e) {
                                logWordError('GRAPHIC_CELL_CONVERSION', e);
                                throw Error(tr('Cannot preserve the graphic cell during export: ',
                                        'Не удалось сохранить графическую ячейку при экспорте: ') + cell.toSpecifier() + '\n' +
                                    String(e));
                            }
                        }
                        return concrete(cell.texts.item(0));
                    }

                    /**
                     * Проверяет, стоит ли объект свободно на Page/Spread, допуская внешние группы. Привязанные объекты и
                     * содержимое других контейнеров не считает самостоятельными блоками для добавления в текст.
                     */
                    function floatingItem(item) {
                        var parent, n, depth = 0;
                        while (valid(item) && depth++ < 100) {
                            parent = optional(item, 'parent');
                            n = kind(parent);
                            if (n === 'Page' || n === 'Spread') return true;
                            if (n !== 'Group') return false;
                            item = parent;
                        }
                        return false;
                    }

                    /**
                     * Запоминает отображённые диапазоны текста, уже вошедшие в растровое изображение объекта/группы, отдельно по
                     * текстовым контейнерам. Учитывает фреймы и допустимые textPaths, не исключает переполненный текст и фиксирует
                     * диапазоны только после полного успешного обхода.
                     */
                    function recordRenderedText(item) {
                        item = concrete(item);
                        var nodes = list(optional(item, 'allPageItems')),
                            seen = {},
                            pending = [],
                            i, j, node, type, paths, lines, first, last, owner, start, end, id;
                        nodes.unshift(item);
                        for (i = 0; i < nodes.length; i++) {
                            stepWordProgress('Учёт текста в изображении / Check rendered text', i, nodes.length);
                            node = concrete(nodes[i]);
                            if (!valid(node)) continue;
                            id = '$' + key(node);
                            if (seen[id]) continue;
                            seen[id] = true;
                            type = kind(node);
                            // Group and TextPath have no textPaths. InDesign can defer that error until .length.
                            if (/^(SplineItem|Rectangle|Oval|Polygon|GraphicLine|TextFrame|EndnoteTextFrame|EPSText)$/.test(type)) {
                                paths = list(node.textPaths);
                                for (j = 0; j < paths.length; j++) nodes.push(paths[j]);
                            }
                            if (!/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(type)) continue;
                            lines = list(node.lines);
                            if (!lines.length) continue;
                            first = concrete(lines[0].insertionPoints.item(0));
                            last = concrete(lines[lines.length - 1].insertionPoints.item(-1));
                            owner = ownerOf(first);
                            if (key(owner) !== key(ownerOf(last))) throw MTAnnotateUIError(Error('Inconsistent rendered text boundaries: ' +
                                objectInfo(node)));
                            start = offset(first, owner);
                            end = offset(last, owner);
                            if (end <= start) continue;
                            pending.push({
                                id: '$' + key(owner),
                                start: start,
                                end: end
                            });
                        }
                        // Commit only after the complete traversal; a failed attempt cannot leave partial ranges.
                        for (i = 0; i < pending.length; i++) {
                            id = pending[i].id;
                            if (!renderedText[id]) renderedText[id] = [];
                            renderedText[id].push({
                                start: pending[i].start,
                                end: pending[i].end
                            });
                        }
                        operationLog.write('OK', 'Учёт текста в изображении / Rendered text ranges', objectInfo(item) +
                            '; ranges=' + pending.length);
                    }

                    /**
                     * Удаляет из дополнительной story участки, уже представленные готовыми изображениями. Объединяет пересечения и
                     * удаляет от конца; при разрезе внутри абзаца оставляет разделитель, чтобы не склеить соседний текст.
                     */
                    function stripRenderedText(story) {
                        var spans = renderedText['$' + key(story)],
                            merged = [],
                            i, r, previous, count = story.characters.length,
                            left, right;
                        if (!spans || !spans.length || !count) return;
                        /** Меньший start первым; это позволяет объединить пересекающиеся части одного текста. */
                        spans.sort(
                            /**
                             * Сортирует диапазоны отображённого текста сначала по start, затем по end. Такой порядок позволяет объединить
                             * пересекающиеся участки перед удалением.
                             */
                            function(a, b) {
                                return a.start - b.start || a.end - b.end;
                            });
                        for (i = 0; i < spans.length; i++) {
                            r = {
                                start: Math.max(0, spans[i].start),
                                end: Math.min(count, spans[i].end)
                            };
                            if (r.end <= r.start) continue;
                            previous = merged.length ? merged[merged.length - 1] : null;
                            if (previous && r.start <= previous.end) previous.end = Math.max(previous.end, r.end);
                            else merged.push(r);
                        }
                        for (i = merged.length - 1; i >= 0; i--) {
                            r = merged[i];
                            left = r.start > 0 ? String(story.characters.item(r.start - 1).contents) : '';
                            right = r.end < story.characters.length ? String(story.characters.item(r.end).contents) : '';
                            var text = rangeText({
                                owner: story,
                                start: r.start,
                                end: r.end
                            });
                            if (left && right && left !== '\r' && right !== '\r') text.contents = '\r';
                            else text.remove();
                        }
                    }

                    function isOrdinaryRaster(file) {
                        try {
                            var probe = new File(file.fullName), header;
                            probe.encoding = 'BINARY';
                            if (!probe.open('r')) return false;
                            try {
                                probe.encoding = 'BINARY';
                                if (!probe.seek(0, 0)) return false;
                                header = probe.read(8);
                                if (probe.error || header.length !== 8) return false;
                            } finally {
                                if (!probe.close()) header = '';
                            }
                            // These signatures cannot be EPS, WMF or GIF, the MTEF containers.
                            return header.substr(0, 3) === '\xFF\xD8\xFF' ||
                                header === '\x89PNG\r\n\x1A\n' ||
                                /^(?:II\x2A\x00|MM\x00\x2A)/.test(header);
                        } catch (readError) {
                            return false;
                        }
                    }

                    /**
                     * Распознаёт одиночную формулу в графическом фрейме, допуская лишь группы-обёртки с одним дочерним объектом.
                     * Проверяет MTEF и при необходимости извлекает встроенный файл в служебную папку. Обычная картинка даёт
                     * false. При превышении лимита снимка известные растровые форматы идут в растровый экспорт.
                     */
                    function bareEquation(item) {
                        
                        var node = item,
                            children, g, link, file, info, depth = 0;
                        while (kind(node) === 'Group' && depth++ < 100) {
                            children = FSO.list(node.pageItems);
                            if (children.length !== 1) return false;
                            node = children[0];
                        }
                        if (!/^(Rectangle|Oval|Polygon)$/.test(kind(node)) || node.graphics.length !== 1) return false;
                        g = concrete(node.graphics.item(0));
                        link = optional(g, 'itemLink');
                        if (!link || !link.isValid) return false;
                        try {
                            if (link.status === LinkStatus.LINK_EMBEDDED) {
                                extractLinkQuietly(link, FSO.tempFolder(tempDir));
                                link = g.itemLink;
                                if (!link || !link.isValid) throw Error(tr('The equation link is no longer available.',
                                    'Ссылка на формулу больше недоступна.'));
                            }
                            file = new File(link.filePath);
                            if (!file.exists) {
                                if (FSO.eq(file)) throw Error(tr('Equation file missing: ', 'Нет файла формулы: ') + file.fsName);
                                return false;
                            }
                            info = mtFileTools().inspect(FSO.binary(file, 16 * 1024 * 1024), true, file.fsName);
                            var isEquation = !!info.extension;
                            info = null;
                            if (!isEquation) return false;
                            return true;
                        } catch (e) {
                            if (e && e.mtInteractionFailure) throw e;
                            var rasterFallback = file && e && e.mtftCode === 'FILE_LIMIT' && isOrdinaryRaster(file);
                            if (!rasterFallback) {
                                visualCache['$' + item.id] = {
                                    errorText: objectErrorText(tr('equation check', 'проверка формулы'), e)
                                };
                            }
                            var uiProblemSubject = String(optional(link, 'name') || objectInfo(item));
                            reportProblem(uiProblemSubject + ': ' + errorDetails(e), e,
                                rasterFallback ? 'Лимит проверки MTEF, пробуем растровый экспорт / MTEF limit, trying raster export' :
                                    'Проверка формулы / MTEF preflight',
                                {start: 0, length: uiProblemSubject.length, errorSeparator: ': '});
                            return false;
                        }
                    }

                    /**
                     * Собирает корневые привязанные визуальные объекты внутри точных границ text, исключая повторы и отдельный
                     * обход детей групп. Одиночные привязанные текстовые фреймы обходит как текст, а таблицы/сноски посещает по их
                     * маркерам и нормализует графические ячейки.
                     */
                    function visualRows(text, rows, seen) {
                        text = concrete(text);
                        if (!text.characters.length) return;
                        var span = descriptor(text),
                            items = FSO.list(text.allPageItems),
                            i, a, root, id, children, j;
                        for (i = 0; i < items.length; i++) {
                            stepWordProgress('Поиск привязанных объектов / Find anchored objects', i, items.length);
                            if (!valid(items[i])) continue;
                            a = anchorOf(items[i]);
                            if (!a || !contains(span, a.character.insertionPoints.item(0))) continue;
                            root = concrete(a.root);
                            id = '$' + root.id;
                            if (seen[id]) continue;
                            seen[id] = true;
                            if (kind(root) === 'TextFrame' && root.parentStory.textContainers.length === 1) {
                                visualRows(root.texts.item(0), rows, seen);
                                continue;
                            }
                            rows.push({
                                item: root
                            });
                        }
                        items = FSO.list(text.tables);
                        for (i = 0; i < items.length; i++)
                            if (contains(span, items[i].storyOffset)) {
                                children = FSO.list(items[i].cells);
                                for (j = 0; j < children.length; j++) visualRows(cellText(children[j]), rows, seen);
                            }
                        items = FSO.list(text.footnotes);
                        for (i = 0; i < items.length; i++)
                            if (contains(span, items[i].storyOffset)) visualRows(items[i].texts.item(0), rows, seen);
                    }

                    /**
                     * Проверяет PNG/JPEG и извлекает размеры изображения в пикселях из IHDR/SOF. Для PNG требует данные и
                     * корректный IEND, для JPEG — сигнатуру, конец файла и размеры; повреждение вызывает ошибку.
                     */
                    function rasterInfo(file, format) {
                        var s = FSO.binary(file),
                            w = 0,
                            h = 0,
                            p = 2,
                            marker, length, hasData = false,
                            ended = false,
                            chunk;
                        if (format === 'png') {
                            if (s.length < 33 || s.substr(0, 8) !== '\x89PNG\r\n\x1a\n' || s.substr(12, 4) !== 'IHDR') throw MTAnnotateUIError(Error(
                                'Invalid PNG: ' + file.fsName));
                            w = ((s.charCodeAt(16) * 256 + s.charCodeAt(17)) * 256 + s.charCodeAt(18)) * 256 + s.charCodeAt(19);
                            h = ((s.charCodeAt(20) * 256 + s.charCodeAt(21)) * 256 + s.charCodeAt(22)) * 256 + s.charCodeAt(23);
                            p = 8;
                            while (p + 12 <= s.length) {
                                length = ((s.charCodeAt(p) * 256 + s.charCodeAt(p + 1)) * 256 + s.charCodeAt(p + 2)) * 256 + s.charCodeAt(p + 3);
                                if (length > s.length - p - 12) break;
                                chunk = s.substr(p + 4, 4);
                                p += length + 12;
                                if (chunk === 'IDAT' && length > 0) hasData = true;
                                if (chunk === 'IEND') {
                                    ended = length === 0 && p === s.length;
                                    break;
                                }
                            }
                            if (!hasData || !ended) throw MTAnnotateUIError(Error('Incomplete PNG: ' + file.fsName));
                        } else {
                            if (s.substr(0, 2) !== '\xff\xd8') throw MTAnnotateUIError(Error('Invalid JPEG: ' + file.fsName));
                            if (s.substr(s.length - 2) !== '\xff\xd9') throw MTAnnotateUIError(Error('Incomplete JPEG: ' + file.fsName));
                            while (p < s.length) {
                                if (s.charCodeAt(p++) !== 255) throw MTAnnotateUIError(Error('Invalid JPEG marker: ' + file.fsName));
                                while (p < s.length && s.charCodeAt(p) === 255) p++;
                                marker = s.charCodeAt(p++);
                                if (marker === 217 || marker === 218) break;
                                if (marker === 1 || marker >= 208 && marker <= 215) continue;
                                if (p + 2 > s.length) break;
                                length = s.charCodeAt(p) * 256 + s.charCodeAt(p + 1);
                                if (length < 2 || p + length > s.length) break;
                                if (marker >= 192 && marker <= 207 && marker !== 196 && marker !== 200 && marker !== 204) {
                                    if (length < 8) break;
                                    h = s.charCodeAt(p + 3) * 256 + s.charCodeAt(p + 4);
                                    w = s.charCodeAt(p + 5) * 256 + s.charCodeAt(p + 6);
                                    break;
                                }
                                p += length;
                            }
                        }
                        if (!(w > 0 && h > 0)) throw Error(tr('Cannot read image dimensions: ',
                            'Не удалось прочитать размеры изображения: ') + file.fsName);
                        return {
                            width: w,
                            height: h
                        };
                    }

                    /**
                     * Экспортирует объект или группу в RGB PNG/JPEG с 300 dpi и максимальным качеством. Сохраняет изменяемые
                     * экспортные параметры InDesign и восстанавливает их в finally, добавляя проблемы восстановления в отчёт.
                     */
                    function rasterExport(item, file, format) {
                        var prefs = format === 'png' ? app.pngExportPreferences : app.jpegExportPreferences,
                            saved = [],
                            i;

                        /**
                         * Запоминает текущее значение одного экспортного параметра и устанавливает новое. Массив saved позволяет
                         * rasterExport() затем восстановить параметры в обратном порядке.
                         */
                        function setPref(name, value) {
                            saved.push({
                                name: name,
                                value: prefs[name]
                            });
                            prefs[name] = value;
                        }
                        try {
                            if (mtIsCS4) {
                                // В JPEGExportPreference CS4 разрешение — целое поле resolution.
                                // Параметры antiAlias и jpegColorSpace в этом DOM отсутствуют.
                                setPref('resolution', 300);
                            } else {
                                setPref('exportResolution', 300);
                                setPref('antiAlias', true);
                            }
                            if (format === 'png') {
                                setPref('pngColorSpace', PNGColorSpaceEnum.RGB);
                                setPref('transparentBackground', true);
                                setPref('pngQuality', PNGQualityEnum.MAXIMUM);
                                item.exportFile(ExportFormat.PNG_FORMAT, file, false);
                            } else {
                                if (!mtIsCS4) setPref('jpegColorSpace', JpegColorSpaceEnum.RGB);
                                setPref('jpegQuality', JPEGOptionsQuality.MAXIMUM);
                                setPref('jpegRenderingStyle', JPEGOptionsFormat.BASELINE_ENCODING);
                                item.exportFile(ExportFormat.JPG, file, false);
                            }
                            if (mtIsCS4) cs4RequireWorkingCopy();
                        } finally {
                            for (i = saved.length - 1; i >= 0; i--) try {
                                prefs[saved[i].name] = saved[i].value;
                            } catch (e) {
                                var uiProblemPrefix = tr('Could not restore image export preference: ',
                                    'Не удалось восстановить настройку экспорта изображений: ');
                                var uiProblemSubject = saved[i].name;
                                reportProblem(uiProblemPrefix + uiProblemSubject + '; ' + errorDetails(e), e, undefined,
                                    {start: uiProblemPrefix.length, length: String(uiProblemSubject).length, errorSeparator: '; '});
                            }
                        }
                    }

                    /**
                     * Создаёт и кэширует растровое изображение объекта по его ID: пробует PNG, JPEG, затем те же форматы для копии
                     * на первой странице. После успеха проверяет содержащийся в снимке текст, строит маркер и физические размеры
                     * для RTF. imageFor() кэширует успешный результат либо короткую пометку ошибки, не повторяя неудачные попытки.
                     */
                    function imageFor(item) {
                        item = concrete(item);
                        var id = '$' + item.id, entry = visualCache[id];
                        if (entry) return entry;
                        try {
                            entry = createImage(item);
                        } catch (e) {
                            if (e === wordCancellation) throw e;
                            if (mtIsCS4) cs4RequireWorkingCopy();
                            entry = {errorText: objectErrorText(tr('image preparation', 'подготовка изображения'), e)};
                            var uiProblemSubject = objectInfo(item);
                            reportProblem(uiProblemSubject + ': ' + errorDetails(e), e,
                                'Подготовка изображения / Image preparation', {start: 0, length: uiProblemSubject.length, errorSeparator: ': '});
                        }
                        visualCache[id] = entry;
                        return entry;
                    }

                    function createImage(item) {
                        var entry = null,
                            n, file, info, fmt, attempt, copy = null,
                            target = item,
                            errors = [],
                            description = objectInfo(item);
                        n = String(++imageSerial);
                        while (n.length < 8) n = '0' + n;
                        try {
                            for (attempt = 0; attempt < 4; attempt++) {
                                if (attempt === 2) {
                                    try {
                                        stepWordProgress('Резервная копия для изображения / Raster fallback copy',
                                            0, 0, description, true);
                                        if (mtIsCS4) cs4RequireWorkingCopy();
                                        copy = concrete(item.duplicate(work.pages.item(0)));
                                        target = copy;
                                        operationLog.write('OK', 'Резервная копия для растрового экспорта / Raster fallback copy',
                                            description);
                                    } catch (e) {
                                        if (e === wordCancellation) throw e;
                                        logWordError('RASTER_FALLBACK_COPY', e);
                                        errors.push(errorDetails(e));
                                        operationLog.write('ERROR',
                                            'Не создана копия для растрового экспорта / Raster fallback copy failed',
                                            description, e);
                                        break;
                                    }
                                }
                                fmt = attempt % 2 === 0 ? 'png' : 'jpeg';
                                // До CS6 нет настроек PNG с заданным разрешением. Остаются обе
                                // штатные попытки JPEG: сам объект, затем его копия на странице.
                                if (mtHostVersion >= 6 && mtHostVersion < 8 && fmt === 'png') continue;
                                file = new File(tempDir.fullName + '/image-' + n + '-' + attempt + (fmt === 'png' ? '.png' :
                                    '.jpg'));
                                operationLog.write('BEGIN', 'Создание изображения / Raster export', description + '; attempt=' + (
                                    attempt + 1) + '; format=' + fmt + '; file=' + file.fsName);
                                try {
                                    stepWordProgress('Создание изображения / Raster export', 0, 0,
                                        description + '; attempt=' + (attempt + 1) + '; format=' + fmt, true);
                                    rasterExport(target, file, fmt);
                                    if (!file.exists || !file.length) throw MTAnnotateUIError(Error('Empty image file'));
                                    stepWordProgress('Проверка изображения / Validate raster image', 0, 0,
                                        description + '; format=' + fmt, true);
                                    info = rasterInfo(file, fmt);
                                    entry = {
                                        token: imagePrefix + n + 'Z',
                                        file: file,
                                        format: fmt,
                                        width: info.width,
                                        height: info.height,
                                        goalWidth: Math.max(1, Math.round(info.width * 1440 / 300)),
                                        goalHeight: Math.max(1, Math.round(info.height * 1440 / 300)),
                                        group: kind(item) === 'Group',
                                        origin: description,
                                        used: false
                                    };
                                    operationLog.write('OK', 'Изображение создано и проверено / Raster validated', description +
                                        '; ' + info.width + 'x' + info.height + '; file=' + file.fsName);
                                    break;
                                } catch (e) {
                                    if (e === wordCancellation) throw e;
                                    // При смене документа не запускаем очередную попытку экспорта.
                                    if (mtIsCS4) cs4RequireWorkingCopy();
                                    logWordError('RASTER_EXPORT', e);
                                    errors.push(errorDetails(e));
                                    operationLog.write('ERROR', 'Не удалось создать изображение / Raster attempt failed',
                                        description + '; attempt=' + (attempt + 1) + '; format=' + fmt + '; file=' + file.fsName, e);
                                }
                            }
                        } finally {
                            if (copy && copy.isValid) try {
                                if (mtIsCS4) cs4RequireWorkingCopy();
                                copy.remove();
                                operationLog.write('OK', 'Удалена временная копия изображения / Raster copy removed',
                                    description);
                            }
                            catch (cleanupError) {
                                var uiProblemPrefix = tr('Temporary image copy could not be removed: ',
                                    'Не удалось удалить временную копию изображения: ');
                                reportProblem(uiProblemPrefix + description + '; ' + errorDetails(cleanupError), cleanupError,
                                    undefined, {start: uiProblemPrefix.length, length: description.length, errorSeparator: '; '});
                            }
                        }
                        if (!entry) throw Error(tr('Cannot export object as an image.',
                                'Не удалось экспортировать объект изображением.') + '\n' +
                            description + '\n' + errors.join('\n'));
                        // Raster retries end here. A text traversal error must not be misreported as export failure.
                        try {
                            stepWordProgress('Учёт текста в изображении / Check rendered text',
                                0, 0, description, true);
                            recordRenderedText(item);
                        } catch (textError) {
                            if (textError === wordCancellation) throw textError;
                            logWordError('RASTER_TEXT_TRAVERSAL', textError);
                            operationLog.write('ERROR', 'Учёт текста в изображении / Rendered text traversal', description,
                                textError);
                            throw Error(tr(
                                'The image was created, but its text could not be checked.',
                                'Изображение создано, но проверить содержащийся в нём текст не удалось.'
                                ) + '\n' + description + '\n' + errorDetails(textError));
                        }
                        return entry;
                    }

                    /**
                     * Добавляет изображение в rtfImages только при первом фактическом использовании его маркера. Для изображения
                     * группы одновременно увеличивает groupCount.
                     */
                    function useImage(entry) {
                        if (!entry.used) {
                            entry.used = true;
                            rtfImages.push(entry);
                            if (entry.group) groupCount++;
                        }
                    }

                    function cacheVisuals(text) {
                        var rows = [],
                            i, id;
                        stepWordProgress('Поиск привязанных объектов / Find anchored objects', 0, 0);
                        visualRows(text, rows, {});
                        for (i = 0; i < rows.length; i++) {
                            stepWordProgress('Проверка привязанных объектов / Check anchored objects', i, rows.length);
                            // Прогрев ограничен 16 точными снимками. Исходный binary ниже перечитывает файл:
                            // совпадение только по байтам; после изменения файла старый результат не используется.
                            if (i % 16 === 0) {
                                var nativeFiles = [], nativeEnd = Math.min(i + 16, rows.length);
                                for (var nativeIndex = i; nativeIndex < nativeEnd; nativeIndex++) {
                                    try {
                                        var nativeNode = rows[nativeIndex].item, nativeDepth = 0, nativeChildren;
                                        if (equationRoots['$' + nativeNode.id] !== undefined) continue;
                                        while (kind(nativeNode) === 'Group' && nativeDepth++ < 100) {
                                            nativeChildren = FSO.list(nativeNode.pageItems);
                                            if (nativeChildren.length !== 1) break;
                                            nativeNode = nativeChildren[0];
                                        }
                                        if (/^(Rectangle|Oval|Polygon)$/.test(kind(nativeNode)) && nativeNode.graphics.length === 1) {
                                            var nativeLink = optional(concrete(nativeNode.graphics.item(0)), 'itemLink');
                                            if (nativeLink && nativeLink.isValid && nativeLink.status !== LinkStatus.LINK_EMBEDDED)
                                                nativeFiles.push(new File(nativeLink.filePath));
                                        }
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
                            }
                            id = '$' + rows[i].item.id;
                            if (equationRoots[id] === undefined) equationRoots[id] = bareEquation(rows[i].item);
                            if (!equationRoots[id]) imageFor(rows[i].item);
                        }
                        stepWordProgress('Проверка привязанных объектов / Check anchored objects', rows.length, rows.length);
                    }

                    function prepareVisuals(text) {
                        text = concrete(text);
                        if (!text.characters.length) return text;
                        cacheVisuals(text);
                        var span = descriptor(text),
                            whole = descriptor(concrete(span.owner.texts.item(0))),
                            wholeOwner = span.start === whole.start && span.end === whole.end,
                            rows = [],
                            actions = [],
                            i, a, d, entry, id, value, originalLength = span.owner.characters.length;
                        stepWordProgress('Поиск привязанных объектов / Find anchored objects', 0, 0);
                        visualRows(text, rows, {});
                        for (i = 0; i < rows.length; i++) {
                            stepWordProgress('Проверка привязанных объектов / Check anchored objects', i, rows.length);
                            id = '$' + rows[i].item.id;
                            if (equationRoots[id]) continue;
                            a = anchorOf(rows[i].item);
                            d = descriptor(a.character);
                            entry = imageFor(rows[i].item);
                            actions.push({
                                anchor: a.character,
                                range: d,
                                image: entry
                            });
                        }
                        /** Последовательность контейнеров произвольна; внутри одного — строго от конца. */
                        actions.sort(
                            /**
                             * Упорядочивает замены маркеров по контейнерам, а внутри каждого — от большего start к меньшему. За счёт этого
                             * замена позднего якоря не сдвигает ещё не обработанные ранние позиции.
                             */
                            function(a, b) {
                                return a.range.ownerKey === b.range.ownerKey ? b.range.start - a.range.start : (a.range.ownerKey < b.range.ownerKey ? -1 : 1);
                            });
                        for (i = 0; i < actions.length; i++) {
                            stepWordProgress('Замена привязанных изображений / Replace anchored images', i, actions.length);
                            a = actions[i];
                            actions[i] = null;
                            value = a.image.errorText || a.image.token;
                            a.anchor.contents = value;
                            if (a.image.errorText) operationLog.write('WARN',
                                'Вставлена пометка ошибки / Error placeholder inserted',
                                'owner=' + a.range.ownerKey + '; offset=' + a.range.start + '; ' + value);
                            else {
                                useImage(a.image);
                                operationLog.write('OK', 'Привязанное изображение подготовлено / Anchored image prepared',
                                    'owner=' + a.range.ownerKey + '; offset=' + a.range.start + '; image=' + a.image.file.fsName);
                            }
                        }
                        stepWordProgress('Замена привязанных изображений / Replace anchored images', actions.length, actions.length);
                        actions = rows = a = entry = null;
                        if (wholeOwner) {
                            // Native anchor replacements invalidate the old span; reacquire the same complete container.
                            text = concrete(span.owner.texts.item(0));
                            d = descriptor(text);
                            if (d.ownerKey !== span.ownerKey || d.start !== whole.start)
                                throw Error(tr('The text container changed during preparation.',
                                    'Контейнер текста изменился во время подготовки.'));
                            return text;
                        }
                        // All admitted replacements lie inside this span. Measure the native change, including Unicode tags.
                        span.end += span.owner.characters.length - originalLength;
                        return rangeText(span);
                    }

                    /**
                     * Считает известные маркеры одним проходом. Префикс формируется только из ASCII-букв и цифр;
                     * точное совпадение с ключом исключает неизвестные и повреждённые номера.
                     */
                    function countImageMarkers(text, counts) {
                        var expression = new RegExp(imagePrefix + '[0-9]+Z', 'g'),
                            match, key;
                        while ((match = expression.exec(text)) !== null) {
                            key = '$' + match[0];
                            if (counts.hasOwnProperty(key)) counts[key]++;
                        }
                    }

                    /**
                     * Разбирает видимый текст RTF и сопоставляет каждый маркер изображения с диапазонами исходных байтов, требуя
                     * ровно одно вхождение. Учитывает группы, управляющие слова, Unicode/hex/bin и служебные назначения; в абзацах
                     * с картинками готовит замену точной высоты строки на минимальную.
                     */
                    function rtfSlots(source, images) {
                        var lookup = {},
                            counts = {},
                            rawCounts = {},
                            max = 0,
                            i, j, c, start, word, value, end, sign, hex, ch, state = {
                                skip: false,
                                uc: 1,
                                sl: 0,
                                slmult: 0,
                                paragraph: {
                                    image: false,
                                    regions: [],
                                    serial: -1
                                }
                            },
                            stack = [],
                            tail = '',
                            spans = [],
                            slots = [],
                            formatSerial = 0, progressNext = 0;
                        var ignored =
                            /^(fonttbl|colortbl|stylesheet|info|pict|object|shp|shppict|nonshppict|listtable|listoverridetable|revtbl|rsidtbl|filetbl|datastore|themedata|colorschememapping|xmlnstbl|generator|fldinst)$/;
                        for (i = 0; i < images.length; i++) {
                            lookup['$' + images[i].token] = images[i];
                            counts['$' + images[i].token] = 0;
                            rawCounts['$' + images[i].token] = 0;
                            max = Math.max(max, images[i].token.length);
                        }

                        /**
                         * Добавляет видимый символ в ограниченное окно поиска маркера и сохраняет соответствующий диапазон байтов RTF.
                         * При полном совпадении создаёт slots для удаления его символов, назначая изображение первому slot, и отмечает
                         * абзац с изображением.
                         */
                        function feed(character, from, to) {
                            if (state.skip) return;
                            if (state.sl < 0 && state.slmult !== 1 && state.paragraph.serial !== formatSerial) {
                                state.paragraph.regions.push({
                                    start: from,
                                    leading: Math.abs(state.sl)
                                });
                                state.paragraph.serial = formatSerial;
                            }
                            tail += character;
                            spans.push({
                                start: from,
                                end: to
                            });
                            if (tail.length > max) {
                                tail = tail.substr(tail.length - max);
                                spans.shift();
                            }
                            var found = lookup['$' + tail],
                                k, run;
                            if (found) {
                                state.paragraph.image = true;
                                counts['$' + tail]++;
                                for (k = 0; k < spans.length;) {
                                    run = {
                                        start: spans[k].start,
                                        end: spans[k].end,
                                        image: k === 0 ? found : null
                                    };
                                    k++;
                                    // Preserve RTF commands and group boundaries between marker characters.
                                    while (k < spans.length && spans[k].start === run.end) {
                                        run.end = spans[k].end;
                                        k++;
                                    }
                                    slots.push(run);
                                }
                                tail = '';
                                spans = [];
                            }
                        }

                        /**
                         * Проверяет, следует ли после звёздочки RTF управляющее слово cs с числовым ID, допускающее видимый текст
                         * символьного стиля. Другие необязательные группы остаются пропускаемыми; унаследованный skip не сбрасывает.
                         */
                        function starredCharacterStyle(pos) {
                            while (pos < source.length && (source.charAt(pos) === '\r' || source.charAt(pos) === '\n')) pos++;
                            return source.substr(pos, 3) === '\\cs' && /[0-9]/.test(source.charAt(pos + 3));
                        }

                        /**
                         * Пропускает указанное число fallback-символов после Unicode-команды RTF, учитывая hex-последовательности и
                         * экранированные команды. Возвращает новую позицию исходной строки, не переходя через границу группы.
                         */
                        function skipFallback(pos, count) {
                            var k = 0,
                                q;
                            while (k < count && pos < source.length) {
                                c = source.charAt(pos);
                                if (c === '\r' || c === '\n') {
                                    pos++;
                                    continue;
                                }
                                if (c === '{' || c === '}') break;
                                if (c === '\\') {
                                    if (source.charAt(pos + 1) === "'") {
                                        if (!/^[0-9a-f]{2}$/i.test(source.substr(pos + 2, 2))) throw MTAnnotateUIError(Error(
                                            'Invalid RTF hex fallback'));
                                        pos += 4;
                                    } else if (/[a-z]/i.test(source.charAt(pos + 1))) {
                                        q = pos + 1;
                                        while (/[a-z]/i.test(source.charAt(q)) && q < source.length) q++;
                                        if (source.charAt(q) === '-') q++;
                                        while (/[0-9]/.test(source.charAt(q)) && q < source.length) q++;
                                        if (source.charAt(q) === ' ') q++;
                                        pos = q;
                                    } else pos += 2;
                                } else pos++;
                                k++;
                            }
                            return pos;
                        }

                        /**
                         * Завершает учёт абзаца RTF и при наличии изображения готовит вставки минимального интерлиньяжа вместо
                         * точного. При необходимости возвращает прежние параметры после разделителя и сбрасывает состояние абзаца.
                         */
                        function finishParagraph(from, to, restore) {
                            var n, r;
                            if (state.paragraph.image)
                                for (n = 0; n < state.paragraph.regions.length; n++) {
                                    r = state.paragraph.regions[n];
                                    slots.push({
                                        start: r.start,
                                        end: r.start,
                                        text: '\\sl' + r.leading + '\\slmult0 '
                                    });
                                }
                            if (state.paragraph.image && state.sl < 0 && state.slmult !== 1) {
                                slots.push({
                                    start: from,
                                    end: from,
                                    text: '\\sl' + Math.abs(state.sl) + '\\slmult0 '
                                });
                                if (restore) slots.push({
                                    start: to,
                                    end: to,
                                    text: '\\sl' + state.sl + '\\slmult' + state.slmult + ' '
                                });
                            }
                            state.paragraph.image = false;
                            state.paragraph.regions = [];
                            state.paragraph.serial = -1;
                        }
                        for (i = 0; i < source.length;) {
                            if (i >= progressNext) {
                                stepWordProgress('Разбор RTF / Parse RTF', i, source.length);
                                progressNext = i + 16384;
                            }
                            start = i;
                            c = source.charAt(i++);
                            if (c === '{') {
                                formatSerial++;
                                stack.push(state);
                                state = {
                                    skip: state.skip,
                                    uc: state.uc,
                                    sl: state.sl,
                                    slmult: state.slmult,
                                    paragraph: state.paragraph
                                };
                                continue;
                            }
                            if (c === '}') {
                                formatSerial++;
                                if (!stack.length) throw MTAnnotateUIError(Error('Unbalanced RTF group'));
                                if (!state.skip && (stack.length === 1 || state.paragraph !== stack[stack.length - 1].paragraph))
                                    finishParagraph(start, start, false);
                                state = stack.pop();
                                continue;
                            }
                            if (c === '\r' || c === '\n') continue;
                            if (c !== '\\') {
                                feed(c, start, i);
                                continue;
                            }
                            c = source.charAt(i++);
                            if (c === '*') {
                                if (!starredCharacterStyle(i)) {
                                    state.skip = true;
                                    tail = '';
                                    spans = [];
                                }
                                continue;
                            }
                            if (c === "'") {
                                hex = source.substr(i, 2);
                                if (!/^[0-9a-f]{2}$/i.test(hex)) throw MTAnnotateUIError(Error('Invalid RTF hex character'));
                                i += 2;
                                feed(String.fromCharCode(parseInt(hex, 16)), start, i);
                                continue;
                            }
                            if (!/[a-z]/i.test(c)) {
                                if (c === '\\' || c === '{' || c === '}') feed(c, start, i);
                                else if (c === '~' || c === '_' || c === '-') feed(' ', start, i);
                                continue;
                            }
                            word = c;
                            while (i < source.length && /[a-z]/i.test(source.charAt(i))) word += source.charAt(i++);
                            sign = 1;
                            if (source.charAt(i) === '-') {
                                sign = -1;
                                i++;
                            }
                            value = '';
                            while (i < source.length && /[0-9]/.test(source.charAt(i))) value += source.charAt(i++);
                            if (source.charAt(i) === ' ') i++;
                            value = value === '' ? null : sign * Number(value);
                            if (word === 'bin') {
                                if (value === null || value < 0 || i + value > source.length) throw MTAnnotateUIError(Error(
                                    'Invalid RTF binary length'));
                                i += value;
                                tail = '';
                                spans = [];
                                continue;
                            }
                            if (ignored.test(word)) {
                                state.skip = true;
                                tail = '';
                                spans = [];
                                continue;
                            }
                            if (word === 'uc') {
                                if (value === null || value < 0) throw MTAnnotateUIError(Error('Invalid RTF Unicode fallback'));
                                state.uc = value;
                                continue;
                            }
                            if (word === 'u') {
                                if (value === null) throw MTAnnotateUIError(Error('Invalid RTF Unicode character'));
                                end = skipFallback(i, state.uc);
                                feed(String.fromCharCode(value < 0 ? value + 65536 : value), start, end);
                                i = end;
                                continue;
                            }
                            if (state.skip) continue;
                            if (/^(footnote|endnote|header|headerl|headerr|headerf|footer|footerl|footerr|footerf)$/.test(word)) {
                                state.paragraph = {
                                    image: false,
                                    regions: [],
                                    serial: -1
                                };
                                tail = '';
                                spans = [];
                                continue;
                            }
                            if (word === 'pard') {
                                state.sl = 0;
                                state.slmult = 0;
                                formatSerial++;
                            } else if (word === 'sl' && value !== null) {
                                state.sl = value;
                                formatSerial++;
                            } else if (word === 'slmult' && value !== null) {
                                state.slmult = value;
                                formatSerial++;
                            }
                            if (/^(par|cell|nestcell|row|nestrow|sect)$/.test(word)) finishParagraph(start, i, true);
                            if (/^(par|line|tab|cell|nestcell|row|nestrow|page|sect)$/.test(word)) {
                                tail = '';
                                spans = [];
                            }
                        }
                        if (stack.length) throw MTAnnotateUIError(Error('Unbalanced RTF group'));
                        stepWordProgress('Разбор RTF / Parse RTF', source.length, source.length, '', true);
                        countImageMarkers(source, rawCounts);
                        var firstMarkerError = '', markerErrorCount = 0;
                        for (j = 0; j < images.length; j++) {
                            var actualCount = counts['$' + images[j].token],
                                rawCount = rawCounts['$' + images[j].token];
                            operationLog.write(actualCount === 1 ? 'OK' : 'ERROR', 'Контроль маркера в RTF / RTF marker audit',
                                (images[j].origin || '') + '; marker=' + images[j].token + '; parsedCount=' + actualCount +
                                '; rawCount=' + rawCount);
                            if (actualCount !== 1) {
                                if (!markerErrorCount) firstMarkerError = (images[j].origin || '') + '; ' + images[j].token +
                                    '; parsed=' + actualCount + '; raw=' + rawCount;
                                markerErrorCount++;
                            }
                        }
                        if (markerErrorCount) throw Error(tr('Image marker must occur once in the RTF: ',
                            'Маркер изображения должен встретиться в RTF ровно один раз: ') + '\n' + firstMarkerError + (
                            markerErrorCount > 1 ? '\n' + tr('Affected image markers: ',
                                'Проблемных маркеров изображений: ') + markerErrorCount : ''));
                        /** Нулевые вставки перед заменой символа в той же позиции; исходные байты не пересекаются. */
                        slots.sort(
                            /**
                             * Сортирует операции RTF по start, затем по end. Нулевые вставки в одной позиции оказываются перед
                             * удалением/заменой соответствующего символа.
                             */
                            function(a, b) {
                                return a.start - b.start || a.end - b.end;
                            });
                        return slots;
                    }

                    /**
                     * Записывает непустую часть выходного RTF, проверяя write() и File.error. Увеличивает rtfWritten для
                     * последующей проверки фактической длины файла.
                     */
                    function checkedWrite(file, value) {
                        if (!value.length) return;
                        if (!file.write(value) || file.error) throw Error(tr('Cannot write RTF: ', 'Не удалось записать RTF: ') +
                            file.fsName + '\n' + file.error);
                        rtfWritten += value.length;
                    }

                    /**
                     * Встраивает PNG/JPEG в стандартную pict-группу RTF с размерами в пикселях и twips. Читает изображение
                     * блоками, преобразует байты в hex и закрывает входной файл; внешняя ссылка на картинку в результате не
                     * требуется.
                     */
                    function writePicture(out, image) {
                        var input = new File(image.file.fullName),
                            bytes, parts, blocks, i, n, bytesDone = 0, hex = '0123456789abcdef';
                        checkedWrite(out, '{\\pict\\' + (image.format === 'png' ? 'pngblip' : 'jpegblip') + '\\picw' + image.width +
                            '\\pich' + image.height + '\\picwgoal' + image.goalWidth + '\\pichgoal' + image.goalHeight + '\r\n');
                        input.encoding = 'BINARY';
                        if (!input.open('r')) throw MTAnnotateUIError(Error('Cannot read image: ' + input.fsName));
                        try {
                            input.encoding = 'BINARY';
                            if (!input.seek(0, 0)) throw MTAnnotateUIError(Error('Cannot seek image: ' + input.fsName));
                            while (!input.eof) {
                                stepWordProgress('Запись изображения в RTF / Write image to RTF', bytesDone, input.length);
                                bytes = input.read(32768);
                                if (input.error || !bytes.length) throw MTAnnotateUIError(Error('Cannot read image: ' + input.fsName + ' ' + input.error));
                                parts = [];
                                blocks = [];
                                for (i = 0; i < bytes.length; i++) {
                                    n = bytes.charCodeAt(i) & 255;
                                    parts.push(hex.charAt(n >> 4) + hex.charAt(n & 15));
                                    if (parts.length === 4096) {
                                        blocks.push(parts.join(''));
                                        parts = [];
                                    }
                                }
                                if (parts.length) blocks.push(parts.join(''));
                                checkedWrite(out, blocks.join('') + '\r\n');
                                bytesDone += bytes.length;
                                bytes = parts = blocks = null;
                            }
                        } catch (LogReadFailure) {
                            if (LogReadFailure === wordCancellation) throw LogReadFailure;
                            // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                            try {
                                MTJournal.error('RTF_PICTURE_IO', LogReadFailure);
                            } catch (ignoredLogFailure) {}
                            throw LogReadFailure;
                        } finally {
                            if (!input.close()) throw MTAnnotateUIError(Error('Cannot close image: ' + input.fsName));
                        }
                        checkedWrite(out, '}');
                        operationLog.write('OK', 'Изображение встроено в RTF / Image embedded', image.file.fsName + '; ' + image.width + 'x' + image.height + '; group=' + image.group);
                    }

                    function embedPictures(staged) {

                        if (!rtfImages.length) return staged;
                        var source, slots, out = new File(tempDir.fullName + '/result-images.rtf'),
                            position = 0,
                            i;
                        try {
                            source = FSO.binary(staged);
                            if (!/^\{\\rtf/.test(source)) throw MTAnnotateUIError(Error('Invalid RTF header'));
                            slots = rtfSlots(source, rtfImages);
                            rtfWritten = 0;
                            out.encoding = 'BINARY';
                            if (!out.open('w')) throw MTAnnotateUIError(Error('Cannot create RTF: ' + out.fsName));
                            try {
                                out.encoding = 'BINARY';
                                for (i = 0; i < slots.length; i++) {
                                    stepWordProgress('Встраивание изображений в RTF / Embed RTF images', i, slots.length);
                                    checkedWrite(out, source.substring(position, slots[i].start));
                                    if (slots[i].text) checkedWrite(out, slots[i].text);
                                    else if (slots[i].image) writePicture(out, slots[i].image);
                                    position = slots[i].end;
                                }
                                checkedWrite(out, source.substring(position));
                            } catch (LogReadFailure) {
                                if (LogReadFailure === wordCancellation) throw LogReadFailure;
                                // Сохраняет первичную причину до исходного finally; порядок закрытия и исключений прежний.
                                try {
                                    MTJournal.error('RTF_IMAGE_WRITE', LogReadFailure);
                                } catch (ignoredLogFailure) {}
                                throw LogReadFailure;
                            } finally {
                                if (!out.close()) throw MTAnnotateUIError(Error('Cannot close RTF: ' + out.fsName));
                            }
                            if (!out.exists || !out.length || out.length !== rtfWritten) throw Error(tr(
                                'RTF size verification failed: ', 'Не прошла проверка размера RTF: ') + out.fsName);
                            return out;
                        } catch (e) {
                            if (e === wordCancellation) throw e;
                            logWordError('EMBED_RTF_IMAGES', e);
                            throw e;
                        }
                    }

                    /**
                     * Проверяет, содержит ли группа TextFrame основной story. Такая группа не должна целиком добавляться в
                     * собственную цепочку и дублировать основной текст.
                     */
                    function groupContainsStory(group, story) {
                        var items = FSO.list(group.allPageItems),
                            i;
                        for (i = 0; i < items.length; i++)
                            if (kind(items[i]) === 'TextFrame' && items[i].parentStory.id === story.id) return true;
                        return false;
                    }

                    /**
                     * Выбирает самый внешний групповой корень, не включающий основную story, либо сам объект. Возвращает null для
                     * группы, уже содержащей основную цепочку.
                     */
                    function mergeRoot(item, story) {
                        var root = item,
                            parent;
                        if (kind(root) === 'Group' && groupContainsStory(root, story)) return null;
                        while (kind(parent = optional(root, 'parent')) === 'Group') {
                            if (groupContainsStory(parent, story)) break;
                            root = parent;
                        }
                        return root;
                    }

                    /**
                     * Считает дополнительный текст частью рисунка при нахождении в группе с графикой или полном геометрическом
                     * включении в графический фрейм той же страницы. Пустую декоративную подложку рисунком не считает.
                     */
                    function insideFigure(frame, page) {
                        var p = optional(frame, 'parent'),
                            items, i, b, c = frame.geometricBounds;
                        while (kind(p) === 'Group') {
                            if (p.allGraphics.length) return true;
                            p = optional(p, 'parent');
                        }
                        // Для элемента монтажного стола в CS4 нет страницы; проверка
                        // родительской группы уже выполнена выше.
                        if (mtIsCS4 && !page) return false;
                        items = FSO.list(page.allPageItems);
                        for (i = 0; i < items.length; i++)
                            if (/^(Rectangle|Oval|Polygon)$/.test(kind(items[i])) && items[i].graphics.length) {
                                b = items[i].geometricBounds;
                                if (b[0] <= c[0] && b[1] <= c[1] && b[2] >= c[2] && b[3] >= c[3]) return true;
                            } return false;
                    }

                    /**
                     * Определяет место дополнительного блока по строкам основной story на той же странице. Сначала выбирает
                     * наименьший горизонтальный промежуток, затем расстояние до baseline и индекс; возвращает сохранённое смещение
                     * вставки либо null.
                     */
                    function mergePosition(item, frames) {
                        var b = item.geometricBounds,
                            y = kind(item) === 'TextFrame' ? Number(b[0]) : (Number(b[0]) + Number(b[2])) / 2;
                        var i, j, lines, fb, left, right, gap, dy, index, best = null,
                            bestGap = Infinity,
                            bestY = Infinity,
                            page = mtIsCS4 ? MTCS4ParentPage(item) : item.parentPage;
                        if (!page || !page.isValid) return null;
                        for (i = 0; i < frames.length; i++) {
                            if (mtIsCS4) {
                                var framePage = MTCS4ParentPage(frames[i]);
                                if (!framePage || framePage.id !== page.id) continue;
                            } else if (!frames[i].parentPage || frames[i].parentPage.id !== page.id) continue;
                            fb = frames[i].geometricBounds;
                            lines = FSO.list(frames[i].lines);
                            for (j = 0; j < lines.length; j++) {
                                left = Number(optional(lines[j], 'horizontalOffset'));
                                right = Number(optional(lines[j], 'endHorizontalOffset'));
                                if (!isFinite(left) || !isFinite(right) || right <= left) {
                                    left = Number(fb[1]);
                                    right = Number(fb[3]);
                                }
                                // ExtendScript в CS4 и CS5.0 поддерживает Math.max с двумя аргументами.
                                gap = mtHostVersion >= 6 && mtHostVersion < 7.5 ?
                                    Math.max(0, Math.max(left - Number(b[3]), Number(b[1]) - right)) :
                                    Math.max(0, left - Number(b[3]), Number(b[1]) - right);
                                dy = Math.abs(Number(lines[j].baseline) - y);
                                index = offset(lines[j].insertionPoints.item(0), frames[i].parentStory);
                                if (gap < bestGap || gap === bestGap && (dy < bestY || dy === bestY && (best === null || index <
                                        best))) {
                                    best = index;
                                    bestGap = gap;
                                    bestY = dy;
                                }
                            }
                        }
                        return best;
                    }

                    /**
                     * Убирает списковую нумерацию и интервалы до/после для четырёх новых пустых абзацев. Не меняет разделитель
                     * предыдущего основного абзаца.
                     */
                    function plainBlankLines(story, first) {
                        var text = rangeText({
                                owner: story,
                                start: first,
                                end: first + 4
                            }),
                            paras = FSO.list(text.paragraphs),
                            i;
                        for (i = 0; i < paras.length; i++) {
                            paras[i].bulletsAndNumberingListType = ListType.NO_LIST;
                            paras[i].spaceBefore = 0;
                            paras[i].spaceAfter = 0;
                        }
                    }

                    /**
                     * У внедрённой формулы внешний путь необязателен. Для связанной формулы
                     * проверяем полный путь и состояние доступности: в разных папках публикации
                     * могут быть разные файлы Eqn с одним именем. Для сравнения переводим оба пути в представление файловой системы.
                     */
                    function csSameEquationLink(oldLink, newLink) {
                        if (!oldLink.isValid || !newLink.isValid) return false;
                        var oldStatus = oldLink.status, newStatus = newLink.status;
                        if (oldStatus === LinkStatus.LINK_EMBEDDED || newStatus === LinkStatus.LINK_EMBEDDED) {
                            return oldStatus === newStatus && oldLink.name === newLink.name;
                        }
                        // Доступный внешний файл при размещении может перейти из OUT_OF_DATE в NORMAL.
                        // Для прочих состояний (включая LINK_MISSING) требуем полного совпадения.
                        if (oldStatus !== newStatus &&
                                !((oldStatus === LinkStatus.NORMAL || oldStatus === LinkStatus.LINK_OUT_OF_DATE) &&
                                  (newStatus === LinkStatus.NORMAL || newStatus === LinkStatus.LINK_OUT_OF_DATE))) return false;

                        var oldPath = oldLink.filePath, newPath = newLink.filePath;
                        if (!oldPath || !newPath) return false;
                        return cs4LinkPathKey(oldPath) === cs4LinkPathKey(newPath);
                    }


                    /**
                     * В CS4 и CS5.0 у AnchoredObjectSetting ещё нет insertAnchoredObject.
                     * Библиотека InDesign хранит фрейм целиком, включая вложенную формулу:
                     * создание нового прямоугольника по пути к файлу потеряло бы оформление
                     * и не подходило бы для внедрённой графики. placeAsset ставит объект
                     * непосредственно в точку текста, сохраняя системный буфер обмена.
                     */
                    function csPlaceInlineEquation(equation, story, at) {
                        var libraryFile = FSO.uniqueFile(tempDir, 'inline-equation-' + tempDir.name + '.indl');
                        var library = app.libraries.add(libraryFile);
                        var placementError = null;
                        try {
                            var asset = library.store([equation]);
                            var length = story.characters.length;
                            asset.placeAsset(story.insertionPoints.item(at));
                            // Экспорт выполняется в копии публикации. При частичной вставке
                            // прерываем его до установки RTF и закрываем копию без сохранения.
                            var marker = story.characters.item(at);
                            if (story.characters.length !== length + 1 || marker.pageItems.length !== 1) throw Error(
                                tr('The library did not place a single anchored equation.', 'Из библиотеки не вставилась одна привязанная формула.'));
                            var placed = concrete(marker.pageItems.item(0));
                            placed.anchoredObjectSettings.anchoredPosition = AnchorPosition.INLINE_POSITION;
                            // Штатное распознавание допускает группы-обёртки. В таком
                            // случае ссылка находится во вложенном фрейме группы.
                            var originalGraphics = equation.allGraphics;
                            var placedGraphics = placed.allGraphics;
                            if (kind(placed) !== kind(equation) || originalGraphics.length !== 1 ||
                                    placedGraphics.length !== 1 || !csSameEquationLink(
                                        concrete(originalGraphics[0]).itemLink, concrete(placedGraphics[0]).itemLink)) {
                                throw Error(tr('The anchored copy does not match the source equation.',
                                    'Привязанная копия отличается от исходной формулы.'));
                            }
                        } catch (error) {
                            placementError = error;
                            throw error;
                        } finally {
                            // Если close сообщил об ошибке, проверяем сам объект. Вторую попытку
                            // делаем только для открытой библиотеки. При повторном отказе сохраняем
                            // каталог и обе причины — удалять INDL из-под InDesign нельзя.
                            try {
                                library.close();
                            } catch (closeError) {
                                logWordError('WORD_LIBRARY_CLOSE', closeError);
                                if (library.isValid) {
                                    try {
                                        library.close();
                                    } catch (retryError) {
                                        if (library.isValid) {
                                            keepTemp = true;
                                            throw Error((placementError ? errorDetails(placementError) + '\n' : '') +
                                                tr('Could not close the temporary library: ', 'Не удалось закрыть временную библиотеку: ') +
                                                libraryFile.fsName + '\n' + errorDetails(closeError) + '\n' + errorDetails(retryError));
                                        }
                                    }
                                }
                            }
                            if (libraryFile.exists) libraryFile.remove();
                        }
                    }


                    /**
                     * Добавляет в основную story дополнительный текст, маркер изображения или inline-копию одиночной формулы.
                     * Обрамляет блок четырьмя пустыми абзацами с обеих сторон, при необходимости отделяет его от текущего абзаца и
                     * обновляет счётчики.
                     */
                    function insertMergedBlock(story, candidate) {
                        var at = candidate.index,
                            beforeBoundary = at > 0 && String(story.characters.item(at - 1).contents) !== '\r' ? 1 : 0;
                        var before = (beforeBoundary ? '\r' : '') + '\r\r\r\r',
                            text = null,
                            entry = null,
                            tailCR = false,
                            payloadLength = 0,
                            inserted, copy;
                        if (candidate.source) {
                            text = prepareVisuals(candidate.source.texts.item(0));
                            tailCR = text.characters.length > 0 && String(text.characters.item(-1).contents) === '\r';
                        } else if (candidate.image) entry = imageFor(candidate.image);
                        var afterBoundary = tailCR ? 0 : 1,
                            after = (afterBoundary ? '\r' : '') + '\r\r\r\r';
                        story.insertionPoints.item(at).contents = before + after;
                        if (text) {
                            inserted = concrete(text.duplicate(LocationOptions.BEFORE, story.insertionPoints.item(at + before.length)));
                            payloadLength = inserted.characters.length;
                            mergedTextCount++;
                        } else if (entry) {
                            var value = entry.errorText || entry.token, beforeLength = story.characters.length;
                            story.insertionPoints.item(at + before.length).contents = value;
                            payloadLength = story.characters.length - beforeLength;
                            if (entry.errorText) operationLog.write('WARN',
                                'Вставлена пометка ошибки / Error placeholder inserted', 'ID=' + candidate.id + '; ' + value);
                            else {
                                useImage(entry);
                                mergedGraphicCount++;
                            }
                        } else {
                            if (mtHostVersion >= 6 && mtHostVersion < 7.5) {
                                csPlaceInlineEquation(candidate.equation, story, at + before.length);
                            } else {
                                copy = candidate.equation.duplicate();
                                copy.anchoredObjectSettings.insertAnchoredObject(story.insertionPoints.item(at + before.length),
                                    AnchorPosition.INLINE_POSITION);
                            }
                            payloadLength = 1;
                            mergedGraphicCount++;
                        }
                        plainBlankLines(story, at + beforeBoundary);
                        plainBlankLines(story, at + before.length + payloadLength + afterBoundary);
                        operationLog.write('OK', 'Добавлен отдельный блок / Standalone block added', 'ID=' + candidate.id +
                            '; type=' + (text ? 'text' : entry ? 'image' : 'equation') + '; offset=' + at +
                            '; four empty paragraphs above and below');
                    }

                    function mergeFrames(story, options) {
                        var frames = FSO.list(story.textContainers),
                            pages = [],
                            pageSeen = {},
                            seen = {},
                            storySeen = {},
                            groups = {},
                            items = [],
                            i, j, page, item, root, n, candidate, index, b, candidates = [];
                        storySeen['$' + story.id] = true;
                        for (i = 0; i < frames.length; i++) {
                            page = mtIsCS4 ? MTCS4ParentPage(frames[i]) : frames[i].parentPage;
                            if (page && page.isValid && !pageSeen['$' + page.id]) {
                                pageSeen['$' + page.id] = true;
                                pages.push(page);
                            }
                        }
                        for (i = 0; i < pages.length; i++) {
                            var pageItems = FSO.list(pages[i].allPageItems);
                            for (j = 0; j < pageItems.length; j++) items.push(pageItems[j]);
                        }
                        if (options.images)
                            for (i = 0; i < items.length; i++) {
                                item = items[i];
                                if (!valid(item) || !floatingItem(item)) continue;
                                root = mergeRoot(item, story);
                                if (root && kind(root) === 'Group') groups['$' + root.id] = root;
                            }
                        for (i = 0; i < items.length; i++) {
                            stepWordProgress('Проверка отдельных фреймов / Check standalone frames', i, items.length);
                            item = items[i];
                            
                            if (!valid(item) || !floatingItem(item)) continue;
                            root = options.images ? mergeRoot(item, story) : item;
                            if (!root) continue;
                            if (options.images && groups['$' + root.id]) item = root;
                            if (seen['$' + item.id]) continue;
                            seen['$' + item.id] = true;
                            n = kind(item);
                            candidate = null;
                            if (options.images && (n === 'Group' || /^(Rectangle|Oval|Polygon)$/.test(n) && (item.allGraphics.length || item.pageItems.length))) {
                                // A bare MathType equation keeps the established MTEF conversion path.
                                candidate = bareEquation(item) ? {
                                    equation: item
                                } : {
                                    image: item
                                };
                            } else if (options.merge && /^(Rectangle|Oval|Polygon)$/.test(n) && item.graphics.length === 1) {
                                // Preserve the former inclusion criterion even for a damaged/missing Eqn file.
                                var link = optional(item.graphics.item(0), 'itemLink'),
                                    file = null,
                                    isEq = false;
                                try {
                                    if (link && link.isValid) {
                                        file = new File(link.filePath);
                                        isEq = FSO.eq(file) || file.exists && FSO.formula(file);
                                    }
                                } catch (scanError) {
                                    logWordError('MERGE_EQUATION_READ', scanError);
                                }
                                if (isEq) candidate = bareEquation(item) ? {
                                    equation: item
                                } : {
                                    image: item
                                };
                            } else if (options.merge && n === 'TextFrame' && !storySeen['$' + item.parentStory.id]) {
                                var containers = FSO.list(item.parentStory.textContainers);
                                if (!containers.length || !item.parentStory.characters.length || item.parentStory.characters.length < options.min) {
                                    operationLog.write('SKIP', 'Дополнительный текст не добавлен / Additional text skipped',
                                        objectInfo(item) + '; characters=' + item.parentStory.characters.length + '; minimum=' +
                                        options.min);
                                    continue;
                                }
                                // The first frame can already be represented by an anchored or standalone picture.
                                var first = 0,
                                    firstRoot;
                                while (first < containers.length) {
                                    firstRoot = mergeRoot(containers[first], story);
                                    if (!firstRoot || (!visualCache['$' + firstRoot.id] && !groups['$' + firstRoot.id])) break;
                                    first++;
                                }
                                if (first === containers.length || containers[first].id !== item.id) continue;
                                if (!options.figures && insideFigure(item, mtIsCS4 ? MTCS4ParentPage(item) : item.parentPage)) {
                                    operationLog.write('SKIP', 'Текст внутри рисунка не добавлен / Figure text skipped', objectInfo(
                                        item) + '; IncludeFigureText=0');
                                    continue;
                                }
                                candidate = {
                                    source: item.parentStory
                                };
                            }
                            if (!candidate) continue;
                            index = mergePosition(item, frames);
                            if (index === null) continue;
                            if (candidate.source) storySeen['$' + candidate.source.id] = true;
                            b = item.geometricBounds;
                            candidate.index = index;
                            candidate.y = Number(b[0]);
                            candidate.x = Number(b[1]);
                            candidate.id = Number(item.id);
                            candidates.push(candidate);
                        }
                        /** Reverse insertion at the same index gives final top-to-bottom, left-to-right order. */
                        candidates.sort(
                            /**
                             * Сортирует дополнительные блоки в обратном порядке индекса, вертикальной/горизонтальной позиции и ID. Вставка
                             * в таком порядке даёт итоговую последовательность сверху вниз и слева направо при одинаковом месте.
                             */
                            function(a, b) {
                                return b.index - a.index || b.y - a.y || b.x - a.x || b.id - a.id;
                            });
                        // Candidate positions are final; page scans and selection maps are no longer needed.
                        frames = pages = pageSeen = seen = storySeen = groups = items = pageItems = containers = null;
                        item = root = page = link = file = firstRoot = candidate = b = null;
                        // All snapshots precede text changes, including captions in shared text stories.
                        for (i = 0; i < candidates.length; i++)
                            if (candidates[i].image) imageFor(candidates[i].image);
                        for (i = 0; i < candidates.length; i++)
                            if (candidates[i].source) cacheVisuals(candidates[i].source.texts.item(0));
                        for (i = 0; i < candidates.length; i++)
                            if (candidates[i].source) stripRenderedText(candidates[i].source);
                        for (i = 0; i < candidates.length; i++) {
                            stepWordProgress('Добавление отдельных блоков / Add standalone blocks', i, candidates.length);
                            if (candidates[i].source && !candidates[i].source.characters.length) {
                                operationLog.write('SKIP', 'Текст уже включён в изображение / Text already included in image',
                                    'ID=' + candidates[i].id);
                                candidates[i] = null;
                                continue;
                            }
                            insertMergedBlock(story, candidates[i]);
                            candidates[i] = null;
                        }
                        stepWordProgress('Добавление отдельных блоков / Add standalone blocks', candidates.length, candidates.length, '', true);
                    }

                    /**
                     * Удаляет временный каталог и его содержимое. После закрытия публикации
                     * InDesign может ещё некоторое время удерживать INDD и файл блокировки IDLK.
                     * Повторные проходы имеют общий лимит ожидания, а уже исчезнувшие файлы
                     * считаются удалёнными. При окончательной неудаче сохраняет сведения об ошибке.
                     */
                    function requireWordStageFolder(dir) {
                        if (!/^\.mt-stage-\d+-\d+$/.test(dir.name) ||
                                cs4LinkPathKey(dir.parent) !== cs4LinkPathKey(Folder.temp))
                            throw Error('Unexpected temporary folder: ' + dir.fsName);
                    }

                    function cleanupDir(dir, retrySynchronously) {
                        if (!dir || !dir.exists) return;
                        requireWordStageFolder(dir);

                        function removeEntry(entry) {
                            if (!entry.exists || entry.remove()) return;
                            var reason = entry.error;
                            if (entry.exists) throw Error(entry.fsName + '; ' + reason);
                        }

                        function cleanupOnce(folder) {
                            if (!folder.exists) return;
                            var a = folder.getFiles(),
                                errors = [],
                                i;
                            if (!a) {
                                if (!folder.exists) return;
                                throw Error(folder.fsName + '; ' + folder.error);
                            }
                            for (i = 0; i < a.length; i++) try {
                                if (retrySynchronously)
                                    stepWordProgress('Очистка временных файлов / Clean temporary files', i, a.length);
                                if (a[i] instanceof Folder) cleanupOnce(a[i]);
                                else removeEntry(a[i]);
                            } catch (e) {
                                errors.push(errorDetails(e));
                            }
                            if (!errors.length) removeEntry(folder);
                            else throw Error(errors.join('\n'));
                        }

                        // IdleTask выполняет ровно один проход, без ожидания внутри ExtendScript.
                        if (!retrySynchronously) {
                            cleanupOnce(dir);
                            return;
                        }

                        var deadline = new Date().getTime() + 5000,
                            attempt, remaining;
                        for (attempt = 0; ; attempt++) {
                            try {
                                cleanupOnce(dir);
                                return;
                            } catch (e) {
                                if (!dir.exists) return;
                                remaining = deadline - new Date().getTime();
                                if (attempt >= 20 || remaining <= 0) throw e;
                                $.sleep(Math.min(250, remaining));
                            }
                        }
                    }

                    /**
                     * Удаляет только служебный каталог данного экспорта после возврата управления InDesign.
                     * Каждый onIdle выполняет одну попытку; при по-прежнему занятом файле следующая
                     * попытка выполняется отдельным событием, без блокирующего $.sleep().
                     */
                    function scheduleWordCleanup(dir) {
                        if (!dir.exists) return false;
                        requireWordStageFolder(dir);

                        var path = dir.fullName,
                            pathKey = cs4LinkPathKey(dir) + (File.fs === 'Windows' ? '\\' : '/'),
                            task = null,
                            listener = null,
                            attempts = 0,
                            stopped = false,
                            busy = false;

                        function stopCleanup() {
                            stopped = true;
                            try {
                                if (listener && listener.isValid) listener.remove();
                            } catch (e) {
                                MTJournal.error('WORD_IDLE_LISTENER_REMOVE', e);
                            }
                            try {
                                if (task && task.isValid) task.remove();
                            } catch (e) {
                                MTJournal.error('WORD_IDLE_TASK_REMOVE', e);
                                try {
                                    if (task && task.isValid) task.sleep = 0;
                                } catch (stopError) {
                                    MTJournal.error('WORD_IDLE_TASK_STOP', stopError);
                                }
                            }
                            listener = task = null;
                        }

                        function onIdle() {
                            if (!wordCleanupReady || stopped || busy) return;
                            busy = true;
                            attempts++;
                            try {
                                var folder = new Folder(path), i, doc, docPath;
                                if (folder.exists) {
                                    // Не удалять файлы открытой рабочей копии, например если её
                                    // вновь открыл обработчик InDesign уже после work.close().
                                    for (i = 0; i < app.documents.length; i++) {
                                        doc = app.documents.item(i);
                                        if (!doc.isValid || !doc.saved) continue;
                                        docPath = cs4LinkPathKey(doc.fullName);
                                        if (docPath.indexOf(pathKey) === 0)
                                            throw Error('Temporary document is still open: ' + doc.fullName.fsName);
                                    }
                                    cleanupDir(folder, false);
                                }
                                stopCleanup();
                                MTJournal.write('OK', 'WORD_TEMPORARY_CLEANUP_DEFERRED', path,
                                    'Temporary files removed; attempts=' + attempts);
                            } catch (e) {
                                if (attempts >= 20) {
                                    stopCleanup();
                                    MTJournal.error('WORD_TEMPORARY_CLEANUP_DEFERRED', e);
                                    // Предупреждение появляется только после окончательного отказа.
                                    try {
                                        MTUI.alert(MTUI.text('Temporary files retained: ', 'Сохранены временные файлы: ') +
                                            new Folder(path).fsName + '\n' + MTUI.errorText(e),
                                            'MT-Script', false, 'warning');
                                    } catch (uiError) {
                                        MTJournal.error('WORD_IDLE_CLEANUP_ALERT', uiError);
                                    }
                                }
                            } finally {
                                busy = false;
                            }
                        }

                        try {
                            task = app.idleTasks.add({name: 'MT-InDesign2Word cleanup ' + dir.name, sleep: 500});
                            listener = task.addEventListener('onIdle', onIdle, false);
                            if (!listener || !listener.isValid)
                                throw Error('IdleTask listener was not installed.');
                        } catch (e) {
                            stopCleanup();
                            throw e;
                        }
                        return true;
                    }

                    /**
                     * Перед установкой готового RTF создаёт проверенную резервную копию существующего output. Копирует staged с
                     * побайтной проверкой; при сбое пытается восстановить прежний RTF и сохраняет подготовленный файл для ручного
                     * восстановления.
                     * Первичную ошибку резервирования фиксирует до обёртки; повреждённый output — до восстановления backup.
                     */
                    function installRTF(staged, output) {
                        var backup = null,
                            restored = false,
                            restoreError = null;
                        try {
                            if (output.exists) {
                                backup = new File(output.fullName + '.bak');
                                if (backup.exists) backup = FSO.uniqueFile(output.parent, FSO.name(output) + '.bak');
                                FSO.copy(output, backup);
                                operationLog.write('OK', 'Резервная копия RTF проверена / RTF backup verified', backup.fsName);
                            }
                        } catch (e) {
                            try {

                                logWordError('WORD_RTF_BACKUP', e);
                            } catch (ignoredLogError) {}
                            keepTemp = true;
                            throw Error(tr('Could not back up the existing RTF. It has not been replaced.',
                                    'Не удалось создать резервную копию существующего RTF. Он не заменён.') + '\n' + String(e) +
                                '\n' + tr('Prepared RTF: ', 'Подготовленный RTF: ') + staged.fsName);
                        }
                        try {
                            if (!staged.copy(output.fullName) || !FSO.sameBytes(staged, output)) throw MTAnnotateUIError(Error(output.error ||
                                'RTF byte verification failed'));
                        } catch (e) {
                            try {

                                logWordError('WORD_RTF_INSTALL', e);
                            } catch (ignoredLogError) {}
                            keepTemp = true;
                            if (backup) try {
                                restored = backup.copy(output.fullName) && FSO.sameBytes(backup, output);
                                if (!restored) restoreError = MTAnnotateUIError(Error(backup.error || 'RTF restore byte verification failed'));
                            } catch (restoreFailure) {
                                restoreError = restoreFailure;
                            }
                            operationLog.write('ERROR', 'Сохранение RTF не удалось / RTF install failed', output.fsName +
                                '; prepared=' + staged.fsName, e);
                            if (backup) operationLog.write(restored ? 'OK' : 'ERROR',
                                'Восстановление прежнего RTF / Previous RTF restoration', 'backup=' + backup.fsName +
                                '; output=' + output.fsName, restoreError);
                            throw Error(tr('Failed to save RTF: ', 'Не удалось сохранить RTF: ') + output.fsName + '\n' + String(
                                e) + '\n' +
                                (backup ? (restored ? tr('The previous RTF was restored.', 'Предыдущий RTF восстановлен.') : tr(
                                        'Automatic restoration failed. Backup: ',
                                        'Автоматическое восстановление не удалось. Резервная копия: ') + backup.fsName) + '\n' :
                                    '') +
                                tr('Prepared RTF retained: ', 'Подготовленный RTF сохранён: ') + staged.fsName);
                        }
                    }

                    /**
                     * Организует экспорт выбранного текста либо story в RTF через отдельную сохранённую копию публикации.
                     * Добавляет выбранные блоки, готовит MTEF-текст и встроенные картинки, проверяет установку результата и
                     * показывает отчёт; Word и MTGate не запускает, очистку выполняет внешнее finally.
                     */
                    function runWord() {
                        if (!app.documents.length) {
                            MTJournal.write('CANCEL', 'DOCUMENT_CHECK', '', 'No open document');
                            operationOutcome = 'SKIPPED';
                            wordAlert(MTUI.text('Open a document first.', 'Сначала откройте публикацию.'), title);
                            return;
                        }
                        beginStage('Проверка публикации / Check document', '', 'check_document');
                        if (mtIsCS4 && cs4OpenNameCount(app.activeDocument.name) !== 1) {
                            throw Error(tr('Two open documents share the same name. Close the other document before exporting from CS4.',
                                'Открыты одноимённые документы. Перед экспортом в CS4 закройте другой документ с этим именем.'));
                        }
                        original = app.activeDocument;
                        if (mtIsCS4) cs4SourceInstance = MTCS4DocumentId(original);
                        MTJournal.bind(original);
                        
                        operationLog.open(original);
                        operationOutcome = 'RUNNING';
                        beginStage('Чтение настроек / Read settings', '', 'settings');
                        settings = MTSettings.load(myGetScriptPath()).values;

                        ru = settings.myLanguage === 'Russian';
                        progress = settings.myCP ? MTWordProgress : null;
                        operationLog.write('OK', operationStage, 'language=' + settings.myLanguage);
                        beginStage('Выбор области и параметров / Select export scope', '', 'select_export_scope');
                        var source = selectSource(original),
                            opts = options(source);
                        
                        if (!opts) {
                            operationOutcome = 'CANCELLED';
                            operationLog.write('CANCEL', operationStage, 'Options dialog cancelled; no export');
                            wordAlert(MTUI.text('Cancelled. No export was created.', 'Отменено. Экспорт не создан.'), title);
                            return;
                        }
                        operationLog.write('OK', operationStage, 'selection=' + opts.selection + '; MergeTextFrames=' + opts.merge +
                            '; IncludeFigureText=' + opts.figures + '; PlaceImagesInText=' + opts.images +
                            '; MinimumCharacters=' + opts.min);
                        var suggestion = new File((original.saved ? original.filePath.fullName : Folder.myDocuments.fullName) +
                            '/' + original.name.replace(/\.indd$/i, '') + '.rtf');
                        beginStage('Выбор выходного RTF / Choose output RTF', '', 'choose_output_rtf');
                        hideWordProgress();
                        var output = suggestion.saveDlg(MTUI.text('Export to RTF', 'Экспорт в RTF'), '*.rtf');
                        if (!output) {
                            operationOutcome = 'CANCELLED';
                            operationLog.write('CANCEL', operationStage, 'No output file selected');
                            wordAlert(MTUI.text('Cancelled. No output file was selected.', 'Отменено. Выходной файл не выбран.'), title);
                            return;
                        }
                        if (!/\.rtf$/i.test(output.name)) output = new File(output.fullName + '.rtf');
                        if (output.exists && !wordConfirm(MTUI.text('Replace this RTF file?\n', 'Заменить этот RTF-файл?\n') + output.fsName)) {
                            operationOutcome = 'CANCELLED';
                            operationLog.write('CANCEL', operationStage, 'Existing RTF preserved: ' + output.fsName);
                            wordAlert(MTUI.text('Cancelled. The existing RTF was preserved.', 'Отменено. Существующий RTF сохранён.'), title);
                            return;
                        }
                        
                        operationLog.write('OK', operationStage, output.fsName);
                        beginStage('Создание временной публикации / Create working copy', '', 'save_working_copy');
                        if (mtIsCS4) {
                            cs4RequireSourceDocument();
                            // ID сохраняется в двоичной копии, даже если afterOpen меняет текст.
                            // Для IDML запоминаем те же границы до экспорта, поскольку его
                            // обработчик может изменить исходный текст до сопоставления.
                            var cs4SelectedScope = opts.selection ? source.text : source.story.texts.item(0);
                            var cs4SelectedText = cs4RememberScope(cs4SelectedScope);
                        }
                        tempDir = FSO.tempFolder(Folder.temp);
                        temp = new File(tempDir.fullName + '/work.indd');
                        if (mtIsCS4) {
                            // Сверяем ссылки с состоянием до создания копии. afterExport
                            // может изменить связи исходной публикации после записи IDML.
                            var sourceLinkCounts = cs4SourceLinkCounts(original);
                            cs4SaveWorkingCopy();
                            cs4RequireSourceDocument();
                        } else {
                            original.saveACopy(temp);
                        }

                        operationLog.write('OK', 'Копия публикации сохранена / Copy saved', temp.fsName);
                        perfStep('open_working_copy');
                        stepWordProgress('Открытие временной публикации / Open working copy', 0, 0, temp.fsName, true);
                        if (mtIsCS4) {
                            cs4WorkOpeningStarted = true;
                            work = app.open(temp, true);
                            // INDD должен остаться копией по заданному пути. Открытие IDML
                            // создаёт новый, ещё не сохранённый документ InDesign.
                            if (!valid(work) || (cs4IdmlCopy ? work.saved :
                                    !work.saved || cs4LinkPathKey(work.fullName) !== cs4LinkPathKey(temp))) {
                                throw Error(tr('InDesign did not return the expected temporary document.',
                                    'InDesign не вернул ожидаемую временную публикацию.'));
                            }
                            cs4WorkInstance = MTCS4DocumentId(work);
                            cs4RequireSourceDocument();
                            cs4ConfirmWorkingLinks(work, sourceLinkCounts);
                        } else {
                            work = app.open(temp, true);
                        }
                        work.viewPreferences.horizontalMeasurementUnits = work.viewPreferences.verticalMeasurementUnits =
                            MeasurementUnits.POINTS;
                        operationLog.write('OK', operationStage, temp.fsName);
                        beginStage('Сопоставление области текста / Map text range', '', 'map_text_range');
                        var text = opts.selection ? mapped(source.text) : mapped(source.story).texts.item(0);
                        if (mtIsCS4) {
                            // Сверяем выбранный диапазон, а не весь документ. Это также
                            // предотвращает совпадение двух областей, изменённых одинаково.
                            if (!cs4SameText(cs4TextBlocks(text), cs4SelectedText) ||
                                    !cs4SameText(cs4TextBlocks(cs4SelectedScope), cs4SelectedText)) {
                                throw Error(tr('The selected text changed while opening the temporary document. Please repeat the export.',
                                    'Выбранный текст изменился при открытии временной публикации. Повторите экспорт.'));
                            }
                            cs4SelectedText = null;
                        }
                        operationLog.write('OK', operationStage, 'characters=' + text.characters.length + '; source=' + objectInfo(
                            source.story));
                        beginStage('Подготовка привязанных изображений / Prepare anchored images', '', 'prepare_anchored_images');
                        cacheVisuals(text);
                        operationLog.write('OK', operationStage, 'Raster preflight complete');
                        if (opts.merge || opts.images) {
                            beginStage('Добавление отдельных фреймов / Merge standalone frames', '', 'merge_standalone_frames');
                            mergeFrames(text.parentStory, opts);
                            text = text.parentStory.texts.item(0);
                            operationLog.write('OK', operationStage, 'textBlocks=' + mergedTextCount + '; graphicBlocks=' +
                                mergedGraphicCount);
                        } else operationLog.write('SKIP', 'Добавление отдельных фреймов / Merge standalone frames',
                            'MergeTextFrames=0; PlaceImagesInText=0');
                        beginStage('Подготовка текста для RTF / Prepare RTF text', '', 'prepare_rtf_text');
                        text = prepareVisuals(text);
                        visualCache = renderedText = equationRoots = null;
                        if (rtfImages.length) stepWordProgress(operationStage, 0, 0, '', true);
                        var frame = work.pages.item(0).textFrames.add({
                            geometricBounds: [0, 0, 200, 200]
                        });
                        perfStep('copy_text');
                        stepWordProgress('Копирование текста / Copy export text', 0, 0, '', true);
                        text.duplicate(LocationOptions.BEFORE, frame.insertionPoints.item(0));
                        text = frame.parentStory.texts.item(0);
                        perfStep('flatten_anchored_text');
                        stepWordProgress('Перенос привязанных текстовых фреймов / Flatten anchored text', 0, 0, '', true);
                        flatten(text);
                        if (rtfImages.length) stepWordProgress(operationStage, 0, 0, '', true);
                        var style = work.characterStyles.add({
                            name: 'MT-MTEF-' + new Date().getTime(),
                            pointSize: 6,
                            leading: 7
                        });
                        operationLog.write('OK', operationStage, 'characters=' + text.characters.length);
                        beginStage('Преобразование формул и списков / Convert equations and lists', '', 'convert_equations_and_lists');
                        processText(text, style);
                        wordSeen = mtNativeAdapter = null;
                        perfStep('recompose_and_verify');
                        stepWordProgress(operationStage, 0, 0, 'Перекомпоновка / Recompose', true);
                        work.recompose();
                        if (rtfImages.length) stepWordProgress(operationStage, 0, 0, '', true);
                        operationLog.write('OK', operationStage, 'MTEF=' + eqCount);
                        beginStage('Экспорт текста RTF / Export RTF text', '', 'export_rtf_text');
                        var staged = new File(tempDir.fullName + '/result.rtf');

                        if (mtIsCS4) cs4RequireWorkingCopy();
                        frame.parentStory.exportFile(ExportFormat.RTF, staged, false);
                        if (mtIsCS4) cs4RequireWorkingCopy();
                        if (!staged.exists || staged.length === 0) throw Error(tr('RTF export produced no data.',
                            'Экспорт RTF не создал данные.'));
                        operationLog.write('OK', operationStage, staged.fsName + '; bytes=' + staged.length);
                        beginStage('Встраивание изображений в RTF / Embed RTF images', '', 'embed_images');
                        staged = embedPictures(staged);
                        operationLog.write('OK', operationStage, 'images=' + rtfImages.length + '; groups=' + groupCount +
                            '; file=' + staged.fsName);
                        beginStage('Сохранение и проверка RTF / Install and verify RTF', '', 'install_rtf');
                        // Finish installation or rollback as one uninterrupted operation.
                        if (progress) progress.disableCancellation();
                        installRTF(staged, output);
                        
                        operationOutcome = 'SAVED';
                        operationLog.write('OK', operationStage, output.fsName + '; bytes=' + output.length);
                        operationOutcome = problems.length ? 'SUCCESS_WITH_WARNINGS' : 'SUCCESS';
                        var message = tr('RTF saved: ', 'RTF сохранён: ') + output.fsName + tr('\nEquations converted to MTEF: ',
                                '\nФормул преобразовано в MTEF: ') + eqCount +
                            tr('\nImages embedded in RTF: ', '\nИзображений встроено в RTF: ') + rtfImages.length + tr(
                                ' (including groups: ', ' (из них групп: ') + groupCount + ')' +
                            tr('\nAdditional text blocks: ', '\nДополнительных текстовых блоков: ') + mergedTextCount +
                            tr('\nAdditional graphic blocks: ', '\nДополнительных графических блоков: ') + mergedGraphicCount;
                        operationLog.write('RESULT', operationOutcome, message + '; warnings=' + problems.length);
                        resultMessage = message;
                    }

                    function showResult() {
                        if (!resultMessage) return;
                        hideWordProgress();
                        MTUI.notify(MTUI.display(resultMessage), problems.length ? 'warning' : 'success');
                        if (problems.length) {
                            var w = new Window('dialog', 'MT-Script');
                            w.add('statictext', undefined, MTUI.display(resultMessage), {
                                multiline: true
                            });
                            var box = w.add('edittext', undefined, renderProblemsUI(), {
                                multiline: true,
                                scrolling: true,
                                readonly: true
                            });
                            box.preferredSize = [700, 330];
                            w.add('button', undefined, 'OK', {
                                name: 'ok'
                            });
                            w.show();
                        } else wordAlert(resultMessage, title, false, 'none');
                    }
                    var oldRedraw = app.scriptPreferences.enableRedraw,
                        oldInteraction = app.scriptPreferences.userInteractionLevel;
                    try {
                        app.scriptPreferences.userInteractionLevel = UserInteractionLevels.INTERACT_WITH_ALL;
                        runWord();
                    } catch (e) {
                        if (e === wordCancellation) {
                            operationOutcome = 'CANCELLED';
                            operationLog.write('CANCEL', operationStage, 'Export cancelled from progress');
                            cancelMessage = MTUI.text('Export cancelled. The destination RTF was not changed.',
                                'Экспорт отменён. Выходной RTF не изменён.');
                        } else {
                            operationOutcome = operationOutcome === 'SAVED' ? 'SAVED_WITH_ERRORS' : 'FAILED';
                            operationLog.write('ERROR', operationStage, 'outcome=' + operationOutcome, e);
                            failureMessage = MTUI.text('Stage: ', 'Этап: ') + operationStage + '\n' + MTUI.errorText(e) + (operationLog.getPath() ? '\n' +
                                MTUI.text('Log: ', 'Журнал: ') + operationLog.getPath() : '');
                        }
                    } finally {
                        if (progress) progress.disableCancellation();

                        var closed = true,
                            cleanupFailed = false,
                            cleanupPending = false;
                        if (mtIsCS4 ? cs4WorkOpeningStarted : work && work.isValid) try {
                            beginStage('Закрытие временной публикации / Close working copy', temp.fsName, 'close_working_copy');
                            // Если app.open завершился ошибкой либо имя разрешилось в чужой
                            // документ, ничего не закрываем. Общий catch сохранит каталог.
                            if (mtIsCS4) cs4RequireWorkingCopy();
                            work.close(SaveOptions.NO);
                            // Проверяем результат. Событие закрытия могло оставить рабочий
                            // документ открытым или снова открыть файл с тем же именем.
                            if (mtIsCS4 && work.isValid) {
                                throw Error(tr('The temporary document still resolves after closing.',
                                    'После закрытия временная публикация всё ещё доступна по тому же имени.'));
                            }
                            operationLog.write('OK', 'Закрыта временная публикация / Working copy closed', temp.fsName);
                        }
                        catch (e) {
                            logWordError('WORD_CLOSE_WORKING_COPY', e);
                            closed = false;
                            cleanupFailed = true;
                            operationLog.write('ERROR', 'Закрытие временной публикации / Close working copy', temp.fsName, e);
                            wordAlert(MTUI.text('Temporary document could not be closed: ', 'Не удалось закрыть временный документ: ') + temp.fsName + '\n' + MTUI.errorText(e), title, false, 'warning');
                        }
                        if (mtIsCS4 && closed && !keepTemp && tempDir) try {
                            beginStage('Очистка временных файлов / Clean temporary files', tempDir.fsName, 'cleanup');
                            cleanupDir(tempDir, true);
                            operationLog.write('OK', 'Временные файлы удалены / Temporary files removed', tempDir.fsName);
                        }
                        catch (e) {
                            logWordError('WORD_TEMPORARY_CLEANUP', e);
                            cleanupFailed = true;
                            operationLog.write('ERROR', 'Очистка временных файлов / Clean temporary files', tempDir.fsName, e);
                            wordAlert(MTUI.text('Temporary files retained: ', 'Сохранены временные файлы: ') + tempDir.fsName + '\n' +
                                MTUI.errorText(e), title, false, 'warning');
                        }
                        if ((keepTemp || !closed) && tempDir) operationLog.write('WARN',
                            'Временные файлы сохранены / Temporary files retained', tempDir.fsName);
                        perfStep('restore_original_window');
                        stepWordProgress('Возврат к исходной публикации / Restore original window', 0, 0, '', true);
                        try {
                            if (mtIsCS4 && original) cs4RequireSourceDocument();
                            if (original && original.isValid && original.layoutWindows.length) {
                                app.activeWindow = original.layoutWindows[0];
                                operationLog.write('OK', 'Возвращено окно публикации / Original window restored', objectInfo(
                                    original));
                            }
                        } catch (e) {
                            logWordError('WORD_ACTIVATE_ORIGINAL', e);
                            cleanupFailed = true;
                            operationLog.write('ERROR', 'Активация исходной публикации / Activate original document', objectInfo(
                                original), e);
                        }
                        var finalImageCount = rtfImages.length, finalWarningCount = problems.length;
                        visualCache = renderedText = equationRoots = wordSeen = mtNativeAdapter = null;
                        rtfImages = [];
                        work = null;
                        perfStep('');
                        if (progress) progress.close();
                        progress = null;
                        try {
                            if (failureMessage) wordAlert(failureMessage, title, true);
                            else if (cancelMessage) wordAlert(cancelMessage, title, false, 'info');
                            else showResult();
                        } catch (reportError) {
                            cleanupFailed = true;
                            operationLog.write('ERROR', 'Итоговый отчёт / Final report', '', reportError);
                        }
                        resultMessage = failureMessage = cancelMessage = '';
                        problems = [];
                        uiProblems = [];
                        perfStep('restore_preferences');
                        try {
                            app.scriptPreferences.enableRedraw = oldRedraw;
                        } catch (e) {
                            logWordError('WORD_RESTORE_PREFERENCES', e);
                            cleanupFailed = true;
                            operationLog.write('ERROR', 'Восстановление настроек InDesign / Restore InDesign preferences', '', e);
                            wordAlert(MTUI.text('Could not restore InDesign preferences: ', 'Не удалось восстановить настройки InDesign: ') +
                                MTUI.errorText(e), title, false, 'warning');
                        }
                        try {
                            app.scriptPreferences.userInteractionLevel = oldInteraction;
                        } catch (interactionError) {
                            cleanupFailed = true;
                            operationLog.write('ERROR', 'Восстановление режима взаимодействия / Restore interaction level', '', interactionError);
                        }
                        if (!mtIsCS4 && closed && !keepTemp && tempDir) {
                            try {
                                perfStep('schedule_cleanup');
                                cleanupPending = scheduleWordCleanup(tempDir);
                                if (cleanupPending)
                                    operationLog.write('INFO', 'WORD_TEMPORARY_CLEANUP_PENDING', tempDir.fsName);
                            } catch (scheduleError) {
                                MTJournal.error('WORD_IDLE_CLEANUP_START', scheduleError);
                                // При недоступности IdleTask сохраняем прежнюю схему очистки.
                                try {
                                    perfStep('cleanup');
                                    cleanupDir(tempDir, true);
                                    operationLog.write('OK', 'Временные файлы удалены / Temporary files removed', tempDir.fsName);
                                } catch (e) {
                                    cleanupFailed = true;
                                    MTJournal.error('WORD_TEMPORARY_CLEANUP', e);
                                    wordAlert(MTUI.text('Temporary files retained: ', 'Сохранены временные файлы: ') +
                                        tempDir.fsName + '\n' + MTUI.errorText(e), title, false, 'warning');
                                }
                            }
                        }
                        if (cleanupFailed && operationOutcome === 'SUCCESS') operationOutcome = 'SUCCESS_WITH_WARNINGS';
                        operationLog.write('END', operationOutcome, 'elapsedMs=' + (new Date().getTime() - operationStarted) +
                            '; MTEF=' + eqCount + '; images=' + finalImageCount + '; groups=' + groupCount +
                            '; additionalText=' + mergedTextCount + '; additionalGraphics=' + mergedGraphicCount +
                            '; warnings=' + finalWarningCount + '; cleanupFailed=' + cleanupFailed +
                            '; cleanupPending=' + cleanupPending);
                        if (perfEnabled) {
                            perfStep('');
                            MTJournal.write('PERF', 'PERF_INDESIGN2WORD', '', 'status=' + operationOutcome +
                                '; total_ms=' + perfTotalMs + '; equations=' + eqCount + '; images=' + finalImageCount +
                                '; groups=' + groupCount + '; cleanupPending=' + cleanupPending + '; ' + perfFields.join('; '));
                        }
                        
                    }

                })();
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTWordProgress.close();
            MTJournal.finish();
            // Даже если onIdle вызван при обработке UI, работа разрешена только в конце скрипта.
            wordCleanupReady = true;
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

