/*
MT-Cleaner, 2026-10-06. Windows / InDesign / ExtendScript ES3.
Install MTCleaner.exe in MT-Script/MTGateCC next to MTGateCC.exe.
The cleaner deliberately interrupts MTGateCC and discards its request state.
*/
#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"

(
    
    function(arguments) {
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
        var MTUI = MTCreateUI(new File($.fileName).parent);

        var MTJournal = (function() {
            var scriptName = 'MT-Cleaner.jsx';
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
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
            return api;
        })();
        try {
            (
                
                function() {
                    var title = 'MT-Cleaner',
                        messages = [],
                        uiMessages = [],
                        failed = false;
                    var folder = new File($.fileName).parent;
                    var exe = new File(folder.fullName + '/MTGateCC/MTCleaner.exe');
                    var stamp = String(new Date().getTime()) + '-' + Math.floor(Math.random() * 2147483647);
                    var report = new File(Folder.temp.fullName + '/MTCleaner-' + stamp + '.txt');
                    var logFile = null,
                        result = '',
                        exitCode;

                    function errorText(error) {

                        /**
                         * Безопасно читает указанное свойство исключения. Если нативный объект не позволяет его прочитать, возвращает
                         * null, сохраняя возможность вывести остальные сведения об ошибке.
                         */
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

                    /**
                     * Помечает общий результат как ошибочный и добавляет сообщение с префиксом «ОШИБКА». Не выбрасывает исключение
                     * и позволяет перейти к следующим шагам очистки.
                     */
                    function problem(text, uiText) {
                        MTJournal.error('CLEANER_PROBLEM', text);
                        failed = true;
                        messages.push('ОШИБКА: ' + text);
                        uiMessages.push(MTUI.text('ERROR: ', 'ОШИБКА: ') +
                            (uiText === undefined ? MTUI.display(text) : uiText));
                    }

                    /**
                     * Формирует сведения об отказе File API из системного пути файла и f.error. Если причина не предоставлена,
                     * явно сообщает об этом.
                     */
                    function fileProblemText(f) {
                        return f.fsName + '; ' + (f.error || 'File API не сообщил причину ошибки');
                    }

                    /**
                     * Закрывает открытый файл и добавляет возможный отказ в общие сообщения. Исключение закрытия перехватывается,
                     * чтобы не скрыть результат основного действия.
                     */
                    function fileProblemUi(f) {
                        return f.fsName + '; ' + (f.error || MTUI.text('File API did not provide an error reason',
                            'File API не сообщил причину ошибки'));
                    }

                    function closeFileSafely(f, action, uiAction) {
                        try {
                            if (!f.close()) problem(action + ': ' + fileProblemText(f), uiAction + ': ' + fileProblemUi(f));
                        } catch (e) {
                            MTJournal.error('CLEANER_FILE_CLOSE', e);
                            problem(action + ': ' + f.fsName + '; ' + errorText(e), uiAction + ': ' + f.fsName + '; ' + MTUI.errorText(e));
                        }
                    }

                    /**
                     * Экранирует строковое значение для исходного текста VBScript: заключает в кавычки и удваивает внутренние
                     * кавычки.
                     */
                    function vbString(text) {
                        return '"' + String(text).replace(/"/g, '""') + '"';
                    }

                    /**
                     * Заключает путь аргумента командной строки в двойные кавычки, сохраняя пробелы внутри имени папки или файла.
                     */
                    function argument(path) {
                        return '"' + path + '"';
                    }

                    /**
                     * Дополняет число ведущими нулями до указанной ширины. Используется в локальной отметке времени записей
                     * Cleaner.
                     */
                    function pad(n, width) {
                        var s = String(n);
                        while (s.length < width) s = '0' + s;
                        return s;
                    }

                    function sameGatePath(a, b) {
                        return new File(a).fsName.replace(/\\/g, '/').toLowerCase() ===
                            new File(b).fsName.replace(/\\/g, '/').toLowerCase();
                    }

                    function clearOwnRequestState() {
                        var gateFolder = folder.fullName + '/MTGateCC';
                        var ini = new File(gateFolder + '/MTGate.ini');
                        var lockPath = gateFolder + '/MTGate.lock';
                        if (ini.exists || new Folder(lockPath).exists || new File(lockPath).exists) return;
                        var state = $.global[MTGateSessionKey($.fileName)];
                        if (!state) return;
                        var pending = state.pending;
                        if (pending && pending.iniPath && sameGatePath(pending.iniPath, ini.fsName)) {
                            state.pending = null;
                        }
                        if (!state.order || !state.completed) return;
                        for (var i = state.order.length - 1; i >= 0; i--) {
                            var key = '$' + state.order[i];
                            var receipt = state.completed[key];
                            if (receipt && receipt.iniPath && sameGatePath(receipt.iniPath, ini.fsName)) {
                                delete state.completed[key];
                                state.order.splice(i, 1);
                            }
                        }
                    }

                    // A document affects only the log location; it never gates cleanup.
                    try {
                        if (app.documents.length) {
                            var doc = app.activeDocument;
                            var logFolder = doc.saved ? doc.filePath : folder;
                            logFile = new File(logFolder.fullName + '/mt-script.log');
                        }
                    } catch (e) {
                        MTJournal.error('CLEANER_LOG_LOCATION', e);
                    }

                    function appendLog(stage, text) {
                        MTJournal.write(stage, 'CLEANER', '', text);
                    }

                    /**
                     * Формирует команду MTCleaner.exe с путём отчёта и необязательным путём журнала. Через app.doScript запускает
                     * VBScript с WScript.Shell.Run(..., 0, True), ожидает завершения EXE и возвращает код выхода, используя
                     * временную переменную среды для сохранения буквальных процентов в путях.
                     */
                    function runCleaner() {
                        var command = argument(exe.fsName) + ' ' + argument(report.fsName) + ' ' +
                            argument(logFile && MTJournal.allows('DEBUG') ? logFile.fsName : '');
                        // Run expands environment variables. One temporary variable protects literal % in paths.
                        var name = 'MTCLEANER_COMMAND_' + stamp.replace(/-/g, '_');
                        var vbs = [
                            'Dim mtShell, mtEnv, mtCode, mtError, mtDescription',
                            'Set mtShell = CreateObject("WScript.Shell")',
                            'Set mtEnv = mtShell.Environment("Process")',
                            'mtEnv(' + vbString(name) + ') = ' + vbString(command),
                            'On Error Resume Next',
                            'mtCode = mtShell.Run(' + vbString('%' + name + '%') + ', 0, True)',
                            'mtError = Err.Number',
                            'mtDescription = Err.Description',
                            'On Error GoTo 0',
                            'mtEnv.Remove ' + vbString(name),
                            'If mtError <> 0 Then Err.Raise mtError, "MT-Cleaner", mtDescription',
                            'returnValue = mtCode'
                        ].join('\r\n');
                        return app.doScript(vbs, ScriptLanguage.VISUAL_BASIC);
                    }

                    /**
                     * Читает временный отчёт MTCleaner.exe как байты, требует UTF-16LE BOM и чётную длину, затем декодирует текст.
                     * Проверяет полноту чтения и закрывает файл независимо от результата.
                     */
                    function readReport() {
                        var f = new File(report.fullName),
                            raw, text = [],
                            i;
                        f.encoding = 'BINARY';
                        if (!f.open('r')) throw MTUI.prefix(Error('Не удалось прочитать отчёт: ' + f.fsName + '; ' + f.error), 'Unable to read the report: ', 'Не удалось прочитать отчёт: ');
                        try {
                            f.encoding = 'BINARY';
                            if (!f.seek(0, 0)) throw MTUI.prefix(Error(f.error || 'Не удалось прочитать начало отчёта'), 'Unable to read the beginning of the report', 'Не удалось прочитать начало отчёта');
                            try {
                                raw = f.read();
                                if (f.error || raw.length !== f.length) throw MTUI.prefix(Error(f.error || 'Отчёт прочитан не полностью'), 'The report was not read completely', 'Отчёт прочитан не полностью');
                            } finally {
                                
                            }
                        } finally {
                            closeFileSafely(f, 'Не удалось закрыть временный отчёт', MTUI.text('Unable to close the temporary report', 'Не удалось закрыть временный отчёт'));
                        }
                        if (raw.substr(0, 2) !== '\xFF\xFE' || raw.length % 2)
                            throw MTUI.prefix(Error('Некорректный формат отчёта MTCleaner.exe'), 'Invalid MTCleaner.exe report format', 'Некорректный формат отчёта MTCleaner.exe');
                        for (i = 2; i < raw.length; i += 2)
                            text.push(String.fromCharCode(raw.charCodeAt(i) | (raw.charCodeAt(i + 1) << 8)));
                        return text.join('');
                    }

                    var profileCleaner = MTJournal.allows('PERF'), cleanerStarted = cleanerNow();
                    var nativeMs = 0, reportMs = 0;
                    function cleanerNow() { return profileCleaner ? new Date().getTime() : 0; }
                    function cleanerElapsed(started) { return Math.max(0, cleanerNow() - started); }

                    appendLog('START', 'Запуск очистки; ' + messages.join(' | '));
                    try {
                        MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
                        var nativeStarted = cleanerNow();
                        try { exitCode = runCleaner(); }
                        finally { nativeMs = cleanerElapsed(nativeStarted); }
                        if (exitCode !== 0 && exitCode !== '0') problem('MTCleaner.exe завершился с кодом ' + exitCode + '.',
                            MTUI.text('MTCleaner.exe exited with code ', 'MTCleaner.exe завершился с кодом ') + exitCode + '.');
                        var reportStarted = cleanerNow();
                        try { result = readReport(); }
                        finally { reportMs = cleanerElapsed(reportStarted); }
                        if (exitCode === 0 || exitCode === '0') clearOwnRequestState();
                        
                    } catch (e) {
                        MTJournal.error('CLEANER_RUN', e);
                        problem(errorText(e), MTUI.errorText(e));
                    } finally {
                        var cleanupStarted = cleanerNow();
                        try {
                            if (report.exists && !report.remove()) problem('Не удалось удалить временный отчёт: ' + fileProblemText(
                                report), MTUI.text('Unable to delete the temporary report: ', 'Не удалось удалить временный отчёт: ') + fileProblemUi(report));
                        } catch (e) {
                            MTJournal.error('CLEANER_REPORT_REMOVE', e);
                            problem('Удаление временного отчёта: ' + errorText(e),
                                MTUI.text('Temporary report deletion: ', 'Удаление временного отчёта: ') + MTUI.errorText(e));
                        }
                    }
                    if (profileCleaner) MTJournal.write('PERF', 'PERF_CLEANER', '',
                        'status=' + (failed ? 'failed' : 'succeeded') + '; total_ms=' + cleanerElapsed(cleanerStarted) +
                        '; native_ms=' + nativeMs + '; report_ms=' + reportMs + '; cleanup_ms=' + cleanerElapsed(cleanupStarted));
                    // The native utility writes its own details only in DEBUG.
                    appendLog('END', messages.join(' | ') + '; код MTCleaner.exe=' + exitCode);
                    var text = uiMessages.join('\n') + (result ? '\n\n' + result : '');
                    MTUI.notify(text, failed ? 'error' : 'success');
                    if (text.length < 1400) MTUI.alert(text, 'MT-Script', failed, 'none');
                    else {
                        var w = new Window('dialog', 'MT-Script');
                        var field = w.add('edittext', undefined, text, {
                            multiline: true,
                            scrolling: true,
                            readonly: true
                        });
                        field.preferredSize = [760, 430];
                        w.add('button', undefined, MTUI.text('OK', 'ОК'), {
                            name: 'ok'
                        });
                        w.show();
                    }
                })();
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTJournal.finish();
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

