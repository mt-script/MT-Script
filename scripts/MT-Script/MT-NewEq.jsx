/**
 * MT-NewEq — подготовка новой формулы для MTGateCC, протокол 1.
 * Резервирует место в сохранённой публикации, выбирает свободный путь Eqn,
 * сохраняет запрос MTGateCC/MTGate.ini и запускает MTGateCC.exe через File.execute.
 * Исходный текст на этом этапе сохраняется. Обработчик MT-NewEqProcess.jsx
 * принимает результат в том же движке MTEditEqAsync и размещает готовый файл.
 * Подробный порядок действий и структура обмена описаны в конце файла.
 */
#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
#include "MT-EquationDestination.jsxinc"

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
        var MTUI = MTCreateUI(new File($.fileName).parent);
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
            var scriptName = 'MT-NewEq.jsx';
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
                 * Изолирует переменные и вспомогательные модули MT-NewEq в отдельной области видимости и запускает main.
                 * Состояние, которое должно пережить завершение этого вызова, сохраняется отдельно в глобальной памяти движка
                 * MTEditEqAsync.
                 */
                function(callbackArgs) {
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

                    var ENGINE = 'MTEditEqAsync',
                        STATE_KEY = MTGateSessionKey($.fileName);
                    var title = 'MT-NewEq';
                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                    var scriptFolder = new File($.fileName).parent;
                    var gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
                    var iniFile = new File(gateFolder.fullName + '/MTGate.ini');
                    var requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
                    var cs4DocumentId;
                    var doc, settings, restored = [],
                        notes = [];
                    var log = null;

                    /**
                     * Передаёт запись этапа операции в открытый журнал. До создания журнала ничего не делает.
                     */
                    function audit(level, action, subject, detail) {
                        if (log) log.write(level, action, subject, detail);
                    }

                    /**
                     * Выбирает русский или английский текст по текущему флагу ru. Флаг первоначально определяется локалью, а после
                     * чтения настроек — параметром языка комплекта.
                     */
                    function tr(en, russian) {
                        var original = ru ? russian : en;
                        return en.length < 8 || russian.length < 8 ? original : MTUI.record(original, en, russian);
                    }

                    // User cancellation is informational; retain the original exception flow.
                    function cancelled(detail) {
                        var e = new Error(detail);
                        e.mtCancelled = true;
                        throw e;
                    }

                    /**
                     * Показывает отчёт пользователю. Текст короче 1400 символов
                     * выводит через alert, более длинный — в прокручиваемом поле только для чтения.
                     */
                    function message(s, bad, type) {
                        var lastReport = String(s),
                            reportError = !!bad;
                        MTUI.notify(MTUIMessage(lastReport), type || (bad ? 'error' : 'info'));
                        if (lastReport.length < 1400) {
                            MTUI.alert(MTUIMessage(lastReport), 'MT-Script', reportError, 'none');
                            return;
                        }
                        var w = new Window('dialog', 'MT-Script'),
                            e = w.add('edittext', undefined, MTUIMessage(lastReport), {
                                multiline: true,
                                scrolling: true,
                                readonly: true
                            });
                        e.preferredSize = [760, 400];
                        w.add('button', undefined, MTUI.text('OK', 'ОК'), {
                            name: 'ok'
                        });
                        w.show();
                    }

                    /**
                     * Формирует текущее время UTC в формате YYYY-MM-DDTHH:MM:SSZ. Значение используется в полях протокола, но сама
                     * функция файл не записывает.
                     */
                    function utcNow() {
                        var d = new Date();

                        /**
                         * Дополняет числовую часть UTC-даты нулём слева, если она меньше десяти. Используется только внутри utcNow.
                         */
                        function pad(n) {
                            return n < 10 ? '0' + n : String(n);
                        }
                        return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + 'Z';
                    }

                    /**
                     * Создаёт идентификатор из текущего времени и двух случайных чисел в системе счисления 36. Такие строки
                     * различают запросы и сессии движка, но не являются криптографическими идентификаторами.
                     */
                    function token() {
                        return new Date().getTime().toString(36) + '-' + Math.floor(Math.random() * 2147483647).toString(36) + '-' +
                            Math.floor(Math.random() * 2147483647).toString(36);
                    }

                    /**
                     * Получает объект сессии текущего комплекта. Если create истинно и объекта ещё нет, создаёт поля
                     * id, pending, completed и order; pending предназначен для одной активной операции.
                     */
                    function session(create) {
                        var state = $.global[STATE_KEY];
                        if (!state && create) {
                            state = {
                                id: token(),
                                pending: null,
                                completed: {},
                                order: []
                            };
                            $.global[STATE_KEY] = state;
                        }
                        return state;
                    }

                    function rememberCompleted(state, id, receipt) {

                        state.completed['$' + id] = receipt;
                        state.order.push(id);
                        while (state.order.length > 20) delete state.completed['$' + state.order.shift()];
                        if (state.pending && state.pending.id === id) state.pending = null;
                    }
                    // Load Dialog settings for an explicit document, never implicitly for activeDocument.

                    /**
                     * Загружает через MTSettings настройки для явно переданного документа и возвращает объект values. Не подменяет
                     * исходный документ текущим activeDocument.
                     */
                    function loadSettings(target) {
                        return MTSettings.load(scriptFolder, target).values;
                    }

                    /**
                     * Проверяет значение для INI и возвращает его строковое представление. null и undefined заменяет пустой
                     * строкой; CR, LF и NUL запрещает, чтобы одно значение не создало постороннюю секцию или ключ.
                     */
                    function scalar(value) {
                        var s = String(value === undefined || value === null ? '' : value);
                        if (/[\r\n\x00]/.test(s)) throw Error(tr('An INI value contains a line break or NUL.',
                            'Значение INI содержит перевод строки или NUL.'));
                        return s;
                    }

                    function oneLine(value) {
                        return String(value === undefined ? '' : value).replace(/[\r\n\x00]+/g, ' | ');
                    }

                    /**
                     * Собирает текст запроса из секций Command, Context, Result и Processing с окончаниями строк CRLF. Проверяет
                     * каждое значение через scalar; BOM добавляется позднее функцией записи.
                     */
                    function encodeIni(data) {
                        var sections = ['Command', 'Context', 'Result', 'Processing'],
                            text = '; MTGate protocol 1; UTF-16LE BOM; CRLF\r\n',
                            i, k, section;
                        for (i = 0; i < sections.length; i++) {
                            section = sections[i];
                            text += '\r\n[' + section + ']\r\n';
                            for (k in data[section])
                                if (data[section].hasOwnProperty(k)) text += k + '=' + scalar(data[section][k]) + '\r\n';
                        }
                        return text;
                    }
                    // Every new command starts with an empty MTGate.ini. No old sections, keys or
                    // result records are merged into a request. Call only after input/EXE checks.

                    function writeRequest(data) {
                        
                        MTSettings.writeBatch([{
                            file: iniFile,
                            text: encodeIni(data)
                        }], data.Command.RequestId);
                    }

                    function readProtocol() {
                        
                        if (!iniFile.exists) throw Error(tr('Request file not found: ', 'Не найден файл запроса: ') + iniFile.fsName);
                        var parsed = MTSettings.parse(MTSettings.readText(iniFile));
                        
                        if (!parsed.isIni) throw Error(tr('MTGate.ini is not an INI file.', 'MTGate.ini не имеет формата INI.'));
                        // Ambiguous duplicate keys are rejected instead of guessing which value Delphi used.
                        var seen = {},
                            sections = {}, sectionCount = 0,
                            section = '',
                            lines = parsed.lines,
                            m, key, i, line, pos;
                        for (i = 0; i < lines.length; i++) {
                            line = String(lines[i]).replace(/^\s+|\s+$/g, '');
                            if (!line || /^[;#]/.test(line)) continue;
                            m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(line);
                            if (m) {
                                section = m[1].replace(/^\s+|\s+$/g, '').toLowerCase();
                                if (sections['$' + section]) throw Error(tr('Duplicate INI section: ',
                                    'Повторяющийся раздел INI: ') + section);
                                sections['$' + section] = true;
                                sectionCount++;
                                continue;
                            }
                            pos = line.indexOf('=');
                            if (pos < 0) continue;
                            key = '$' + section + '/' + line.substr(0, pos).replace(/^\s+|\s+$/g, '').toLowerCase();
                            if (seen[key]) throw Error(tr('Duplicate INI key: ', 'Повторяющийся ключ INI: ') + key.substr(1));
                            seen[key] = true;
                        }
                        parsed.sectionCount = sectionCount;
                        return parsed;
                    }

                    /**
                     * Читает строковое значение указанного ключа разобранного протокола. Для required требует непустое значение,
                     * иначе отсутствующий необязательный ключ заменяет пустой строкой.
                     */
                    function get(p, s, k, required) {
                        var v = MTSettings.get(p, s, k);
                        if (required && (v === undefined || v === '')) throw Error(tr('Missing INI value: ',
                            'Не задано значение INI: ') + s + '/' + k);
                        return v === undefined ? '' : String(v);
                    }

                    /**
                     * Проверяет ProtocolVersion=1 и команду NewEquation либо её числовое обозначение 5. Возвращает обязательный
                     * RequestId для последующего сопоставления запроса и результата.
                     */
                    function protocolId(p) {
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1') throw Error(tr('Unsupported MTGate protocol.',
                            'Не поддерживается версия протокола MTGate.'));
                        if (get(p, 'Command', 'Type', true) !== 'NewEquation' && get(p, 'Command', 'Type', true) !== '5')
                        throw Error(tr('The INI contains a different command.', 'INI содержит другую команду.'));
                        return get(p, 'Command', 'RequestId', true);
                    }

                    /**
                     * Определяет окончательный статус Processing: Succeeded, Warning, Failed, Cancelled или LaunchFailed без учёта
                     * регистра. Pending и Running окончательными не считаются.
                     */
                    function terminal(value) {
                        return /^(Succeeded|Warning|Failed|Cancelled|LaunchFailed)$/i.test(value);
                    }
                    // Change only the section owned by JSX. Retain every EXE result and extension key.

                    function processingWrite(id, values) {
                        
                        var p = readProtocol();
                        if (protocolId(p) !== id) throw Error(tr('The request changed; its result was not overwritten.',
                            'Запрос изменился; его результат не перезаписан.'));
                        var input = p.lines,
                            output = [],
                            inside = false,
                            inserted = false, headers = 0,
                            markable = terminal(values.Status) && get(p, 'Processing', 'RequestId', false) === id,
                            writtenKeys = {'$requestid': true},
                            i, m, section;

                        /**
                         * Добавляет в выходной массив новую секцию Processing с RequestId и проверенными значениями результата
                         * InDesign. Помечает секцию вставленной, чтобы она появилась только один раз.
                         */
                        function append() {
                            output.push('[Processing]');
                            output.push('RequestId=' + id);
                            for (var k in values) {
                                if (!values.hasOwnProperty(k)) continue;
                                if (markable) {
                                    var key = '$' + k.toLowerCase();
                                    if (writtenKeys[key] || !/^[A-Za-z][A-Za-z0-9]*$/.test(k)) markable = false;
                                    else writtenKeys[key] = true;
                                }
                                output.push(k + '=' + scalar(values[k]));
                            }
                            output.push('');
                            inserted = true;
                        }
                        for (i = 0; i < input.length; i++) {
                            m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(input[i]);
                            if (m) {
                                headers++;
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
                        markable = markable && inserted && headers === p.sectionCount;
                        if (!inserted) append();
                        MTSettings.writeBatch([{
                            file: iniFile,
                            text: output.join('\r\n').replace(/(?:\r\n)*$/, '\r\n')
                        }], id);
                        if (markable) requestState.markComplete(iniFile, id, values.Status,
                            get(p, 'Result', 'RequestId', false), get(p, 'Result', 'Status', false),
                            get(p, 'Result', 'ErrorCode', false), undefined, MTJournal);
                    }

                    /**
                     * Поднимается по parent от объекта к Document, ограничивая поиск ста уровнями. Возвращает документ самого
                     * объекта, а при недоступности документа вызывает ошибку.
                     */
                    function documentOf(item) {
                        var o = item,
                            i = 0;
                        while (valid(o) && i++ < 100) {
                            if (kind(o) === 'Document') return o;
                            o = optional(o, 'parent');
                        }
                        throw Error(tr('Unable to determine the equation document.', 'Не удалось определить публикацию формулы.'));
                    }

                    /**
                     * Строго сравнивает строковые представления двух значений. Позволяет сопоставлять числовые DOM-ID и строковые
                     * идентификаторы из INI без арифметического приведения.
                     */
                    function sameText(a, b) {
                        return String(a) === String(b);
                    }



                    var MTSettings = (
                        /**
                         * Создаёт модуль MTSettings со схемой параметров, чтением старого и нового формата настроек, локальными
                         * переопределениями и проверенной записью. Для этой операции OWNER равен NewEq; публичная writeBatch разрешает
                         * записывать только протокол MTGate.ini.
                         */
                        function() {
                            var OWNER = "NewEq";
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
                             * Выбирает язык внутренних сообщений MTSettings непосредственно по $.locale. Не использует флаг языка основной
                             * операции.
                             */
                            function text(en, ru) {
                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                            }

                            /**
                             * Приводит значение к строке и удаляет пробельные символы по краям. Используется при разборе и проверке
                             * настроек.
                             */
                            function trim(value) {
                                return String(value).replace(/^\s+|\s+$/g, "");
                            }

                            /**
                             * Выбрасывает локализованную ошибку настройки, дополняя её подробностями при наличии. Прерывает чтение или
                             * запись некорректных данных.
                             */
                            function fail(en, ru, detail) {
                                throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")),
                                en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : ""));
                            }

                            /**
                             * Создаёт новый объект значений по умолчанию из schema. Затем определяет платформу по File.fs и первоначальный
                             * язык по локали ExtendScript.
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
                             * Проверяет десятичное число, допуская запятую вместо точки и экспоненциальную запись. Возвращает конечный
                             * Number либо null для неверного значения.
                             */
                            function number(value) {
                                var s = trim(value).replace(",", ".");
                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                var n = Number(s);
                                return isFinite(n) ? n : null;
                            }

                            /**
                             * Преобразует строку настройки к типу, указанному в schema: числу, положительному масштабу, булеву значению
                             * или допустимой платформе, языку и расширению. Для неизвестного значения выбрасывает ошибку с секцией и
                             * именем ключа.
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
                                } catch (LogReadError) {
                                    MTJournal.error('SETTINGS_READ', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    f.close();
                                }
                                return result;
                            }

                            /**
                             * Кодирует строку в последовательность байтов UTF-16LE с BOM FF FE. Возвращает двоичную строку для записи без
                             * зависимости от текстовой кодировки File. Рабочий массив ограничен 4096 кодовыми элементами.
                             */
                            function utf16LEBytes(source) {
                                var blocks = ["\xFF\xFE"],
                                    bytes = [],
                                    i, code;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    bytes.push(String.fromCharCode(code & 255, code >>> 8));
                                    if (bytes.length === 4096) {
                                        blocks.push(bytes.join(""));
                                        bytes.length = 0;
                                    }
                                }
                                if (bytes.length) blocks.push(bytes.join(""));
                                bytes = null;
                                return blocks.join("");
                            }

                            /**
                             * Определяет кодировку по BOM или нулевым байтам и возвращает текст без начального BOM. UTF-16 разбирает
                             * вручную, UTF-8 либо CP1251 читает через File; нечётную длину UTF-16 и ошибки чтения отвергает.
                             * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
                             */
                            function readText(file, raw) {
                                if (raw === undefined) raw = readBytes(file);
                                var f, result, encoding = "CP1251",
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
                                            chars.length = 0;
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
                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
                                try {
                                    f.encoding = encoding;
                                    if (!f.seek(skip, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName);
                                    result = f.read();
                                    error = f.error;
                                    if (error || typeof result !== "string") fail("Unable to read file",
                                        "Не удалось прочитать файл", f.fsName + (error ? "\n" + error : ""));
                                } catch (LogReadError) {
                                    MTJournal.error('SETTINGS_TEXT_READ', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    f.close();
                                }
                                return result.replace(/^\uFEFF/, "");
                            }

                            /**
                             * Разбирает текст настроек в {lines, values, isIni}, сохраняя исходные строки. Имена секций и ключей
                             * нормализует к нижнему регистру, игнорирует пустые строки и комментарии, удаляет парные кавычки вокруг
                             * значения.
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
                             * Получает значение из словаря разобранного INI по составному ключу из секции и имени параметра. Сопоставление
                             * не учитывает регистр.
                             */
                            function get(doc, section, key) {
                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                            }

                            /**
                             * Читает и разбирает существующий файл настроек. Для отсутствующего файла или пустого аргумента возвращает
                             * null.
                             */
                            function read(file) {
                                return file && file.exists ? parse(readText(file)) : null;
                            }

                            /**
                             * Накладывает известные настройки на переданный объект значений, проверяя каждый параметр через convert.
                             * Поддерживает секционный INI и распознаваемый старый построчный формат; ошибка дополнительно указывает файл.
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
                             * Устанавливает один ключ в массиве строк INI, сохраняя прочие строки и комментарии. Обновляет первое
                             * совпадение, удаляет повторные совпадения этого ключа либо добавляет отсутствующий ключ или секцию.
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
                             * Удаляет пустые строки в конце массива и собирает INI с CRLF и одним конечным переводом строки. Используется
                             * перед записью настроек.
                             */
                            function finish(lines) {
                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                return lines.join("\r\n") + "\r\n";
                            }

                            /**
                             * Записывает значения всей известной схемы в копию исходных строк INI либо в новую структуру секций.
                             * Нормализует типы, кодирует булевы настройки как 0/1 и запрещает переводы строк и NUL внутри значений.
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
                             * Сравнивает полные пути двух файлов; в Windows предварительно переводит их в нижний регистр. Не сравнивает
                             * содержимое файлов.
                             */
                            function sameFile(a, b) {
                                return File.fs === "Windows" ? MTGatePathKey(a) === MTGatePathKey(b) :
                                    a.fullName === b.fullName;
                            }

                            /**
                             * Возвращает путь к mtscript.ini в указанной папке. Сам файл не создаёт.
                             */
                            function iniIn(folder) {
                                return new File(folder.fullName + "/mtscript.ini");
                            }

                            /**
                             * Подготавливает и проверяет все записи {file, text} во временных UTF-16LE-файлах, создавая резервную копию
                             * прежнего содержимого. Затем устанавливает файлы переименованием; при ошибке пытается восстановить прежние
                             * файлы в обратном порядке и убрать временные данные.
                             */
                            function requireSettingsSnapshot(file, expected) {
                                if (expected === undefined) return;
                                if (file.alias || (file.exists ? readBytes(file) : null) !== expected)
                                    throw Error(tr('Settings changed during saving.', 'Настройки изменились во время сохранения.') +
                                        '\n' + file.fsName);
                            }

                            function writeBatch(items) {
                                
                                var staged = [],
                                    stamp = String(new Date().getTime()) + "-" + (++serial),
                                    i, j, item, f, temp, state, err, bytes;
                                try {
                                    for (i = 0; i < items.length; i++) {
                                        item = items[i];
                                        f = new File(item.file.fullName);
                                        requireSettingsSnapshot(f, item.snapshot);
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
                                            snapshot: item.snapshot,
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
                                        f = new File(state.file.fullName);
                                        requireSettingsSnapshot(f, state.snapshot);
                                        if (state.existed) {
                                            if (!f.rename(state.rollback.name)) fail("Unable to replace settings file",
                                                "Не удалось заменить файл настроек", state.file.fsName + "\n" + f.error);
                                            state.moved = true;
                                            requireSettingsSnapshot(new File(state.rollback.fullName), state.snapshot);
                                        }
                                        if (state.snapshot !== undefined) requireSettingsSnapshot(new File(state.file.fullName), null);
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
                                        if (state.moved) {
                                            f = new File(state.file.fullName);
                                            if ((state.snapshot !== undefined && (f.exists || f.alias)) ||
                                                    !new File(state.rollback.fullName).rename(state.file.name))
                                                err += "\n" + text("Restore from backup: ", "Восстановите из резервной копии: ") +
                                                    state.rollback.fsName;
                                        }
                                        if (state.temp.exists) state.temp.remove();
                                    }
                                    throw new Error(err);
                                }
                                // Installation is complete. Cleanup failure only retains an extra backup.
                                for (i = 0; i < staged.length; i++)
                                    if (staged[i].moved) {
                                        try {
                                            new File(staged[i].rollback.fullName).remove();
                                        } catch (_) {}
                                    }
                            }
                            /* Глобальный INI обязателен. Переопределения сохраняются в локальном INI публикации. */
                            var current = null,
                                kitFolder = new File($.fileName).parent;

                            /**
                             * Проверяет, что документ доступен, сохранён и его папка существует. Возвращает Folder публикации либо
                             * завершает чтение настроек ошибкой.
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

                            function localIniIn(folder, globalFolder, globalFile) {
                                var file = iniIn(folder),
                                    local = folder.alias ? folder.resolve() : folder,
                                    global = globalFolder.alias ? globalFolder.resolve() : globalFolder,
                                    globalTarget = globalFile.alias ? globalFile.resolve() : globalFile;
                                if (!local || !global || !globalTarget || sameFile(local, global) || file.alias ||
                                        sameFile(globalTarget, file) || (folder.alias && sameFile(globalTarget, iniIn(local))))
                                    fail('A separate local settings file is required.',
                                        'Требуется отдельный локальный файл настроек.', file.fsName);
                                return file;
                            }

                            /**
                             * Сообщает о чтении или сохранении локальных настроек в уже существующий журнал операции. Если
                             * подходящего объекта журнала нет, ничего не записывает.
                             */
                            function localNotice(level, action, file) {
                                // Используем уже открытый журнал операции, если он предусмотрен скриптом.
                                if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName,
                                    'mtscript.ini');
                                else if (typeof operationLog !== 'undefined' && operationLog && operationLog.write) operationLog.write(level, action, file.fsName);
                            }

                            function load(folder, target) {
                                folder = new Folder(folder);
                                kitFolder = folder;
                                if (!target) target = app.documents.length ? app.activeDocument : null;
                                var localFolder = documentFolder(target),
                                    globalFile = iniIn(folder),
                                    localFile = localIniIn(localFolder, folder, globalFile);
                                if (!globalFile.exists) fail(
                                    'Global settings are missing. Run MT-Dialog first.',
                                    'Глобальный mtscript.ini отсутствует. Установите параметры через MT-Dialog и повторите запуск.',
                                    globalFile.fsName);
                                var globalDoc = read(globalFile),
                                    localDoc = read(localFile),
                                    values = defaults(),
                                    folderSetting;
                                merge(globalDoc, values, globalFile);
                                if (!localDoc) {
                                    var migrateLocal = $.evalFile(new File(folder.fullName + '/MT-SettingsMigration.jsxinc'));
                                    localFile = migrateLocal(localFolder, folder, values.myLanguage === 'Russian');
                                    localDoc = read(localFile);
                                }
                                merge(localDoc, values, localFile);
                                if (localDoc) {
                                    values.myDestinationFolder = get(localDoc, OWNER, 'Folder');
                                    folderSetting = values.myDestinationFolder;
                                    if (folderSetting === undefined || !trim(folderSetting))
                                        folderSetting = get(localDoc, 'Latex2MathType', 'Folder');
                                    values.myNumberMask = get(localDoc, OWNER, 'Mask');
                                    values.myFirstNumber = get(localDoc, OWNER, 'FirstNumber');
                                }
                                values.myPath = folderSetting === undefined || !trim(folderSetting) ?
                                    localFolder.fullName + '/Equations' : folderSetting;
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
                             * Сохраняет папку и параметры нумерации в локальном INI.
                             * Формат применяется к формулам публикации через существующий общий ключ.
                             */
                            function saveLocal(context, changes) {
                                if (!context) context = current;
                                if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
                                var expected = localIniIn(documentFolder(context.document),
                                        new Folder(context.folder), new File(context.globalFile.fullName)),
                                    sections = {Folder: OWNER, Mask: OWNER, FirstNumber: OWNER, Format: 'Equations'},
                                    k, section, value, changed = false;
                                if (!sameFile(expected, context.documentFile))
                                    fail('Invalid local settings destination', 'Неверный путь локальных настроек');
                                var snapshot = expected.exists ? readBytes(expected) : null,
                                    previous = snapshot === null ? null : parse(readText(expected, snapshot)),
                                    lines = !previous ? [] : previous.isIni ? previous.lines.slice(0) :
                                        parse(format(context.values, previous)).lines;
                                for (k in changes)
                                    if (changes.hasOwnProperty(k)) {
                                        if (!sections.hasOwnProperty(k))
                                            fail('The script cannot change this setting',
                                                'Скрипту запрещено менять этот параметр', OWNER + '/' + k);
                                        section = sections[k];
                                        value = String(changes[k]);
                                        if (/[\r\n\x00]/.test(value)) fail('Invalid setting value',
                                            'Значение настройки содержит перевод строки или NUL', section + '/' + k);
                                        if (!previous || get(previous, section, k) !== value) {
                                            set(lines, section, k, value);
                                            changed = true;
                                        }
                                    }
                                if (!changed) return;
                                writeBatch([{
                                    file: expected,
                                    snapshot: snapshot,
                                    text: finish(lines)
                                }]);
                                localNotice('OK', 'LOCAL_SETTINGS_SAVE', expected);
                            }

                            // Удаляет из глобального файла только известные параметры отдельных публикаций.

                            /**
                             * Проверяет, что каждый публичный запрос записи направлен именно в MTGateCC/MTGate.ini текущего комплекта.
                             * После проверки передаёт пакет внутренней writeBatch; этим отделяет запись протокола от записи настроек.
                             */
                            function writeProtocol(items, writeId) {
                                var gate = new File(kitFolder.fullName + '/MTGateCC/MTGate.ini'),
                                    i;
                                for (i = 0; i < items.length; i++)
                                    if (!sameFile(items[i].file, gate))
                                        fail('Only MTGate protocol can be written here',
                                            'Здесь разрешена запись только протокола MTGate', items[i].file.fsName);
                                if (items.length) requestState.invalidate(gate, writeId);
                                writeBatch(items);
                            }
                            return {
                                load: load,
                                saveLocal: saveLocal,
                                context:
                                    /**
                                     * Возвращает последний контекст, созданный MTSettings.load. Он содержит файлы настроек, документ и действующие
                                     * значения для последующей локальной записи.
                                     */
                                    function() {
                                        return current;
                                    },
                                parse: parse,
                                get: get,
                                readText: readText,
                                utf16LEBytes: utf16LEBytes,
                                writeBatch: writeProtocol
                            };

                        })();

                    var FSO = (
                        /**
                         * Создаёт модуль FSO для имён и путей формул, анализа Eqn-номеров и выбора свободного файла. Возвращает
                         * операции сканирования папки, выбора варианта и распределения следующего номера.
                         */
                        function() {

                            /**
                             * Снимает коллекцию с item(i) либо массивоподобный объект в обычный массив в исходном порядке. Не изменяет
                             * исходную коллекцию.
                             */
                            function list(c) {
                                var a = [],
                                    i;
                                if (c)
                                    for (i = 0; i < c.length; i++) a.push(c.item ? c.item(i) : c[i]);
                                return a;
                            }

                            /**
                             * Декодирует File.name через File.decode и возвращает читаемое имя без каталога. Используется для
                             * распознавания Eqn и сообщений.
                             */
                            function name(f) {
                                return File.decode(f.name);
                            }

                            /**
                             * Получает полный путь файла или папки, по возможности разрешая alias. В Windows игнорирует регистр для
                             * последующих сравнений путей.
                             */
                            function path(f) {
                                try {
                                    if (f.alias) f = f.resolve() || f;
                                } catch (ignoredAlias) {}
                                return File.fs === "Windows" ? MTGatePathKey(f) : f.fullName;
                            }

                            /**
                             * Проверяет декодированное имя по маске Eqn<одна или более цифр>.eps/.wmf/.gif без учёта регистра. Возвращает
                             * совпадение с номером и расширением либо null.
                             */
                            function eq(f) {
                                return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(name(f));
                            }

                            /**
                             * Удаляет ведущие нули из десятичного номера, оставляя хотя бы одну цифру. Возвращает строку, не теряя
                             * точность длинных номеров.
                             */
                            function norm(n) {
                                return String(n).replace(/^0+(?=\d)/, '');
                            }

                            /**
                             * Сравнивает неотрицательные десятичные номера как нормализованные строки: по длине, затем лексикографически.
                             * Возвращает -1, 0 или 1 без преобразования всего номера в Number.
                             */
                            function cmp(a, b) {
                                a = norm(a);
                                b = norm(b);
                                return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 :
                                1));
                            }

                            /**
                             * Дополняет нормализованный номер нулями слева до заданной ширины. Если номер длиннее маски, сохраняет все его
                             * цифры.
                             */
                            function padded(n, w) {
                                n = norm(n);
                                while (n.length < w) n = '0' + n;
                                return n;
                            }

                            /**
                             * Сканирует непосредственные файлы папки с именами Eqn и расширениями EPS/WMF/GIF. Возвращает максимальный
                             * номер и частоты длины цифровой части без обхода подпапок.
                             */
                            function scan(folder) {
                                var files = folder.exists ? folder.getFiles() : [],
                                    r = {
                                        max: '0',
                                        widths: {}
                                    },
                                    i, m;
                                if (!files) throw Error(tr('The chosen folder is unavailable: ',
                                    'Выбранная папка недоступна: ') + folder.fsName);
                                for (i = 0; i < files.length; i++)
                                    if (files[i] instanceof File && (m = eq(files[i]))) {
                                        if (cmp(m[1], r.max) > 0) r.max = norm(m[1]);
                                        r.widths['$' + m[1].length] = (r.widths['$' + m[1].length] || 0) + 1;
                                    } return r;
                            }

                            /**
                             * Выбирает значение из массива вариантов {label, value}. Единственный вариант принимает без окна; несколько
                             * предлагает в диалоге, при отмене возвращает null.
                             */
                            function choose(items, title) {
                                if (items.length === 1) return items[0].value;
                                var w = new Window('dialog', 'MT-Script'),
                                    d = w.add('dropdownlist', undefined, []),
                                    i;
                                for (i = 0; i < items.length; i++) d.add('item', items[i].label);
                                d.selection = 0;
                                d.preferredSize.width = 620;
                                var b = w.add('group');
                                b.add('button', undefined, MTUI.text('OK', 'ОК'), {
                                    name: 'ok'
                                });
                                b.add('button', undefined, MTUI.text('Cancel', 'Отмена'), {
                                    name: 'cancel'
                                });
                                return w.show() === 1 ? items[d.selection.index].value : null;
                            }

                            /**
                             * По связанным Eqn в документе выбирает папку с наибольшим числом размещений, исключая встроенные связи. Затем
                             * по файлам папки выбирает наиболее частую ширину номера. Отсутствующие файлы не влияют на выбор,
                             * но уже присвоенные им номера остаются занятыми в соответствующей папке.
                             */
                            function majority(doc, tr, linkedMaximum, preferred) {
                                var links = list(doc.links),
                                    folders = {},
                                    i, l, f, m, k, best = 0,
                                    choices = [],
                                    r, linkedMax;
                                for (i = 0; i < links.length; i++) {
                                    l = links[i];
                                    try {
                                        if (l.status === LinkStatus.LINK_EMBEDDED) continue;
                                        f = new File(l.filePath.replace(/%/g, '%25'));
                                        m = eq(f);
                                        if (!m) continue;
                                        k = '$' + path(f.parent);
                                        if (cmp(m[1], linkedMaximum[k] || '0') > 0)
                                            linkedMaximum[k] = norm(m[1]);
                                        if (!f.exists) continue;
                                        if (!folders[k]) folders[k] = {
                                            folder: f.parent,
                                            count: 0
                                        };
                                        folders[k].count++;
                                    } catch (_) {}
                                }
                                for (k in folders)
                                    if (folders.hasOwnProperty(k)) best = Math.max(best, folders[k].count);
                                for (k in folders)
                                    if (folders.hasOwnProperty(k) && folders[k].count === best) choices.push({
                                        value: folders[k].folder,
                                        label: folders[k].folder.fsName + ' (' + best + ')'
                                    });
                                if (!choices.length) return null;
                                choices.sort(
                                    /**
                                     * Сортирует равноправные варианты папок по тексту label для устойчивого порядка в диалоге. Данные вариантов не
                                     * изменяет.
                                     */
                                    function(a, b) {
                                        return a.label < b.label ? -1 : 1;
                                    });
                                f = choose(choices, tr('Choose the destination folder (equal counts)',
                                    'Выберите папку назначения (одинаковое число размещений)'));
                                if (!f) cancelled(tr('Cancelled while choosing the destination folder.',
                                    'Отменено при выборе папки назначения.'));
                                if (!f.exists) throw Error(tr('The chosen folder is unavailable: ',
                                    'Выбранная папка недоступна: ') + f.fsName);
                                r = scan(f);
                                linkedMax = linkedMaximum['$' + path(f)] || '0';
                                if (cmp(linkedMax, r.max) > 0) r.max = linkedMax;
                                if (preferred && path(preferred.folder) === path(f))
                                    return {folder: f, width: preferred.width, max: r.max, first: preferred.first};
                                best = 0;
                                choices = [];
                                for (k in r.widths)
                                    if (r.widths.hasOwnProperty(k)) best = Math.max(best, r.widths[k]);
                                for (k in r.widths)
                                    if (r.widths.hasOwnProperty(k) && r.widths[k] === best) choices.push({
                                        value: Number(k.substr(1)),
                                        label: 'Eqn' + padded('1', Number(k.substr(1))) + ' (' + best + ')'
                                    });
                                if (!choices.length) { // The files detected through links may have disappeared.
                                    throw Error(tr('No Eqn files are available in the chosen folder.',
                                        'В выбранной папке нет доступных файлов Eqn.'));
                                }
                                choices.sort(
                                    /**
                                     * Сортирует варианты ширины номера по числовому value от меньшей ширины к большей. Используется только при
                                     * выборе маски номера.
                                     */
                                    function(a, b) {
                                        return a.value - b.value;
                                    });
                                var width = choose(choices, tr('Choose the number format (equal counts)',
                                    'Выберите длину номера (одинаковое число файлов)'));
                                if (width === null) cancelled(tr('Cancelled while choosing the number format.',
                                    'Отменено при выборе длины номера.'));
                                return {folder: f, width: width, max: r.max, first: '1'};
                            }

                            return {
                                name: name,
                                path: path,
                                eq: eq,
                                majority: majority
                            };
                        })();

                    /**
                     * Безопасно получает constructor.name объекта, возвращая пустую строку при отказе. Используется для выбора
                     * ветвей работы с DOM-типами.
                     */
                    function kind(o) {
                        try {
                            return o.constructor.name;
                        } catch (_) {
                            return '';
                        }
                    }

                    /**
                     * Проверяет наличие значения и отсутствие isValid===false. Это предварительная проверка доступности объекта, а
                     * не проверка его содержимого или типа.
                     */
                    function valid(o) {
                        return o !== null && o !== undefined && o.isValid !== false;
                    }

                    /**
                     * Разрешает DOM-спецификатор через getElements()[0], если такой метод есть. Для остальных значений возвращает
                     * исходный объект.
                     */
                    function concrete(o) {
                        return o.getElements ? o.getElements()[0] : o;
                    }

                    /**
                     * Получает ключ объекта из имени типа и id, а без id — из toSpecifier(). Недоступный объект вызывает ошибку;
                     * ключ нужен для сравнения и устранения повторного обхода.
                     */
                    function key(o) {
                        if (!valid(o)) throw new Error(tr('The object is no longer available.', 'Объект больше недоступен.'));
                        // ID ячейки уникален только внутри таблицы. Для CS4–CS6
                        // добавляем ID её таблицы, в том числе для вложенных таблиц.
                        if (mtHostVersion >= 6 && mtHostVersion < 9 && kind(o) === 'Cell') {
                            return 'Table:' + String(o.parentRow.parent.id) + ':Cell:' + String(o.id);
                        }
                        var id = optional(o, 'id');
                        if (id !== null && id !== undefined) return kind(o) + ':' + id;
                        return o.toSpecifier();
                    }

                    /**
                     * Копирует коллекцию в обычный массив и разрешает каждый элемент через concrete. Полученный снимок не меняется
                     * вслед за составом исходной коллекции.
                     */
                    function list(c) {
                        if (!c) return [];
                        var a = [],
                            i;
                        for (i = 0; i < c.length; i++) a.push(concrete(c.item ? c.item(i) : c[i]));
                        return a;
                    }

                    /**
                     * Безопасно читает необязательное свойство DOM-объекта. Если InDesign выбрасывает исключение, возвращает null.
                     */
                    function optional(o, name) {
                        try {
                            return o[name];
                        } catch (_) {
                            return null;
                        }
                    }

                    /**
                     * Поднимается от точки или символа к самостоятельному текстовому контейнеру Story, XmlStory, Cell, Footnote
                     * либо Endnote. Для текстового фрейма и контура берёт parentStory; поиск ограничен ста уровнями.
                     */
                    function ownerOf(point) {
                        var o = concrete(point),
                            n, limit = 0;
                        while (valid(o) && limit++ < 100) {
                            n = kind(o);
                            // У текста примечания собственные индексы, отличные от индексов Story или Cell.
                            if (mtHostVersion >= 6 && mtHostVersion < 9 && n === 'Note') return o;
                            if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(n)) return o;
                            if (/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(n)) return o.parentStory;
                            o = o.parent;
                        }
                        throw new Error(tr('Unable to determine the text container.', 'Не удалось определить контейнер текста.'));
                    }

                    /**
                     * Вычисляет смещение точки относительно первой insertionPoint заданного текстового контейнера. Принадлежность
                     * точки контейнеру проверяет вызывающий код.
                     */
                    function offset(point, owner) {
                        return Number(point.index) - Number(owner.insertionPoints.item(0).index);
                    }

                    /**
                     * Описывает текстовый диапазон как {owner, ownerKey, start, end}, где end не включён. Проверяет общий
                     * контейнер начала и конца, конечность чисел и порядок границ.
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
                     * Получает единый Text по диапазону символов от r.start до r.end-1. Использование texts.item(0) позволяет
                     * работать с содержимым и удалять весь диапазон вместо многозначного Characters-спецификатора.
                     */
                    function rangeText(r) {
                        // A Characters range is a multi-object specifier. Resolve its single Text span
                        // before calling findGrep(), reading contents or removing the whole tag.
                        return r.owner.characters.itemByRange(r.start, r.end - 1).texts.item(0);
                    }

                    /**
                     * Определяет, принадлежит ли точка контейнеру диапазона и лежит ли внутри [start, end). Этим ограничивает
                     * вложенные объекты точными границами выделенного текста.
                     */
                    function contains(r, point) {
                        var owner = ownerOf(point),
                            p = offset(point, owner);
                        return key(owner) === r.ownerKey && p >= r.start && p < r.end;
                    }

                    /**
                     * Ищет текстовую привязку объекта или родительской группы к Character. Возвращает {root, character}, а для
                     * обычного объекта страницы — null; поиск ограничен ста уровнями.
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

                    /**
                     * Требует доступный пустой Rectangle, Oval или Polygon без текстового типа, графики, вложенных объектов и
                     * TextPath. Эта проверка разрешает использование или удаление только действительно пустого графического
                     * фрейма.
                     */
                    function requireEmptyGraphicFrame(frame) {
                        if (!valid(frame)) {
                            throw Error(tr('The frame is no longer available.', 'Фрейм больше недоступен.'));
                        }
                        if (!/^(Rectangle|Oval|Polygon)$/.test(kind(frame)) ||
                            frame.contentType === ContentType.TEXT_TYPE) {
                            throw Error(tr('The frame type has changed; it was retained.',
                                'Тип фрейма изменён; фрейм сохранён.'));
                        }
                        if (frame.graphics.length || frame.allGraphics.length ||
                            frame.allPageItems.length || frame.textPaths.length) {
                            throw Error(tr('The frame contains user content; it was retained.',
                                'Во фрейме есть пользовательское содержимое; фрейм сохранён.'));
                        }
                    }

                    /**
                     * Возвращает короткое описание исключения через MTLog.errorInfo. Не показывает сообщение и не записывает
                     * журнал самостоятельно.
                     */
                    function errorText(e) {
                        return MTLog.errorInfo(e);
                    }

                    /**
                     * Сохраняет прежнее свойство объекта в массив restored и устанавливает временное значение. Применяется к
                     * единицам измерения, перерисовке и настройкам документа.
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
                                MTJournal.error('RESTORE_SETTING', e);
                                notes.push(tr('Unable to restore ', 'Не удалось восстановить ') + restored[i].name + ': ' +
                                    errorText(e));
                            }
                        }
                    }

                    var LABEL = 'MT.NewEq.Request',
                        ROLE = 'MT.NewEq.Role';
                    // Capture concrete page items, not a text index that can drift during external editing.

                    /**
                     * Определяет цель новой формулы по текущему выделению: пустой фрейм, курсор, конец текстового контейнера,
                     * заменяемый текст либо активная страница без выделения. Проверяет тип и принадлежность документа, не изменяя
                     * публикацию.
                     */
                    function targetSelection() {
                        var a = list(app.selection),
                            o, n, r, ip, page, reason;
                        
                        if (a.length > 1) throw Error(tr('Select one insertion point, text range, cell or empty frame.',
                            'Выделите одну точку вставки, фрагмент текста, ячейку или пустой фрейм.'));
                        if (!a.length) {
                            if (!doc.layoutWindows.length) throw Error(tr(
                                'No active page is available. Select a text insertion point.',
                                'Нет активной страницы. Укажите точку вставки в тексте.'));
                            page = concrete(doc.layoutWindows.item ? doc.layoutWindows.item(0).activePage : doc.layoutWindows[0].activePage);
                            
                            return {
                                mode: 'Page',
                                page: page,
                                owner: null
                            };
                        }
                        o = a[0];
                        
                        n = kind(o);
                        if (/^(Rectangle|Oval|Polygon)$/.test(n)) {
                            requireEmptyGraphicFrame(o);

                            // Для фрейма из CS4 проверяем принадлежность конкретному открытию документа.
                            if (mtIsCS4 ? !sameText(MTCS4DocumentId(documentOf(o), true), cs4DocumentId) :
                                    !sameText(documentOf(o).id, doc.id)) throw Error(tr('The frame belongs to another document.',
                                'Фрейм относится к другой публикации.'));
                            var anchor = anchorOf(o);
                            
                            // Для новой формулы принимаем фрейм вне редакторского примечания.
                            if (mtHostVersion >= 6 && mtHostVersion < 9 && anchor && kind(ownerOf(anchor.character)) === 'Note') {
                                throw Error(tr('Select a frame outside the editorial note.',
                                    'Выберите фрейм вне редакторского примечания.'));
                            }
                            if (anchor && anchor.root.allGraphics.length) throw Error(tr(
                                'The anchored group contains other graphics. Select a text insertion point.',
                                'В привязанной группе есть другие изображения. Укажите точку вставки в тексте.'));
                            return {
                                mode: 'Frame',
                                frame: o,
                                owner: null
                            };
                        }
                        if (n === 'InsertionPoint') ip = o;
                        else if (/^(Cell|TextFrame|TextPath|EndnoteTextFrame|Footnote|Endnote)$/.test(n)) ip = concrete(o.texts.item(0).insertionPoints.item(-1));
                        else if (/^(Text|TextStyleRange|Word|Paragraph|Line|Character|TextColumn)$/.test(n)) {
                            r = descriptor(o);
                            
                            ip = concrete(r.owner.insertionPoints.item(r.end));
                            if (r.end === r.start) r = null;
                        } else throw Error(tr(
                            'Select text, an empty frame or a text insertion point. Existing equations are edited with MT-EditEq.',
                            'Выделите текст, пустой фрейм или точку вставки в тексте. Готовые формулы редактируются через MT-EditEq.'
                            ));
                        
                        var owner = ownerOf(ip);

                        // Точка и диапазон примечания имеют локальные смещения. Формулу
                        // не резервируем, чтобы не использовать эти индексы для основного текста.
                        if (mtHostVersion >= 6 && mtHostVersion < 9 && kind(owner) === 'Note') {
                            throw Error(tr('Select text or an insertion point outside the editorial note.',
                                'Выделите текст или укажите точку вставки вне редакторского примечания.'));
                        }

                        // Для текста из CS4 проверяем принадлежность конкретному открытию документа.
                        if (mtIsCS4 ? !sameText(MTCS4DocumentId(documentOf(owner), true), cs4DocumentId) :
                                !sameText(documentOf(owner).id, doc.id)) throw Error(tr('The text belongs to another document.',
                            'Текст относится к другой публикации.'));
                        return {
                            mode: r ? 'ReplaceText' : 'Inline',
                            owner: owner,
                            range: r,
                            ip: ip
                        };
                    }

                    /**
                     * Использует параметры связанных формул, а для новой публикации открывает окно назначения.
                     */
                    function folderState() {
                        var linkedMaximum = {}, preferred = null, state, choice,
                            context = MTSettings.context(),
                            publicationFolder = new Folder(doc.filePath.fullName);
                        if (settings.myDestinationFolder && /^#{4,100}$/.test(settings.myNumberMask)) {
                            var first = settings.myFirstNumber;
                            preferred = {
                                folder: new Folder(settings.myDestinationFolder),
                                width: settings.myNumberMask.length,
                                first: /^\d{1,100}$/.test(first) && MTEquationDestination.normalize(first) !== '0' ?
                                    MTEquationDestination.normalize(first) : '1'
                            };
                        }
                        state = FSO.majority(doc, tr, linkedMaximum, preferred);
                        if (state) {
                            state.format = settings.myEPS_WMF;
                            if (!preferred) MTSettings.saveLocal(context, {Folder: state.folder.fullName});
                            return state;
                        }
                        choice = MTEquationDestination.show(publicationFolder, {
                            folder: settings.myPath,
                            mask: settings.myNumberMask,
                            first: settings.myFirstNumber,
                            format: settings.myEPS_WMF
                        }, tr, null);
                        if (!choice) return null;
                        state = MTEquationDestination.prepare(choice, linkedMaximum['$' + FSO.path(choice.folder)] || '0', tr);
                        MTSettings.saveLocal(context, {
                            Folder: state.folder.fullName,
                            Mask: choice.mask,
                            FirstNumber: choice.first,
                            Format: state.format
                        });
                        return state;
                    }
                    // Exact text plus IDs/content of nested objects. Detect changes inside the selected
                    // fragment; changes BEFORE the two anchors do not invalidate it.

                    /**
                     * Создаёт контрольную строку выбранного текста и вложенных структур, включая типы и ID объектов, таблицы,
                     * сноски, графические пути и TextPath. Ограничивает глубину и число узлов; используется для запрета удаления
                     * изменившегося текста, а не для сравнения всего форматирования.
                     */
                    function signature(text) {
                        var out = [],
                            seen = {},
                            nodes = 0;

                        /**
                         * Добавляет элемент контрольной строки как длину и значение, разделённые двоеточием. Длина сохраняет границы
                         * данных даже при наличии разделителей в тексте.
                         */
                        function add(s) {
                            s = String(s);
                            out.push(s.length + ':' + s);
                        }

                        /**
                         * Рекурсивно дополняет контрольную строку содержимым Text и его вложенных структур, ограничивая объекты
                         * границами диапазона и исключая повторные ключи. При глубине свыше 64 или более 20000 узлов прекращает
                         * подготовку ошибкой.
                         */
                        function visit(o, depth) {
                            if (depth > 64 || ++nodes > 20000) throw Error(tr(
                                'The selected structure is too large to track safely.',
                                'Выделенная структура слишком велика для надёжного отслеживания.'));
                            add(kind(o));
                            add(o.contents);
                            var names = ['allPageItems', 'tables', 'footnotes', 'endnotes'],
                                i, j, items, x, k, parts, span = descriptor(o),
                                rawItems, point, a;
                            for (i = 0; i < names.length; i++) {
                                // Концевые сноски принадлежат текстовому контейнеру, а не Text.
                                // Ниже contains() отбирает ссылки по границам текущего диапазона.
                                var collectionOwner = names[i] === 'endnotes' ? span.owner : o;
                                rawItems = list(optional(collectionOwner, names[i]));
                                items = [];
                                // Some InDesign text collections expose items outside the exact range.
                                // Filter anchors explicitly, so our two boundary markers are excluded.
                                for (j = 0; j < rawItems.length; j++) {
                                    x = rawItems[j];
                                    point = null;
                                    if (names[i] === 'allPageItems') {
                                        a = anchorOf(x);
                                        if (a) point = a.character;
                                        else continue;
                                    } else point = optional(x, 'storyOffset');
                                    if (valid(point) && !contains(span, point)) continue;
                                    items.push(x);
                                }
                                rawItems = null;
                                add(names[i]);
                                add(items.length);
                                for (j = 0; j < items.length; j++) {
                                    x = items[j];
                                    k = key(x);
                                    add(k);
                                    if (seen['$' + k]) continue;
                                    seen['$' + k] = true;
                                    if (names[i] === 'tables') {
                                        parts = list(x.cells);
                                        add(parts.length);
                                        for (var c = 0; c < parts.length; c++) visit(parts[c].texts.item(0), depth + 1);
                                    } else if (names[i] === 'footnotes' || names[i] === 'endnotes') visit(x.texts.item(0), depth +
                                        1);
                                    else {
                                        parts = list(optional(x, 'allGraphics'));
                                        for (var g = 0; g < parts.length; g++) {
                                            add(key(parts[g]));
                                            var l = optional(parts[g], 'itemLink');
                                            if (valid(l)) add(l.filePath);
                                        }
                                        if (kind(x) === 'TextFrame') visit(x.texts.item(0), depth + 1);
                                        // TextPath хранит текст отдельно от TextFrame и импортированной графики.
                                        if (/^(SplineItem|Polygon|GraphicLine|Rectangle|Oval|TextFrame|EndnoteTextFrame|EPSText)$/
                                            .test(kind(x))) {
                                            var pathItems = list(x.textPaths);
                                            add('textPaths');
                                            add(pathItems.length);
                                            for (var pathIndex = 0; pathIndex < pathItems.length; pathIndex++) {
                                                var pathItem = pathItems[pathIndex],
                                                    pathKey = key(pathItem);
                                                add(pathKey);
                                                if (seen['$' + pathKey]) continue;
                                                seen['$' + pathKey] = true;
                                                visit(pathItem.texts.item(0), depth + 1);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        visit(text, 0);
                        return out.join('|');
                    }

                    /**
                     * Помечает новый служебный фрейм идентификатором запроса и ролью, делает его непечатаемым размером 1×1 пункт
                     * без заливки, обводки и обтекания. Для текстового размещения задаёт строчную привязку.
                     */
                    function setupPlaceholder(frame, id, role, inline) {
                        frame.insertLabel(LABEL, id);
                        frame.insertLabel(ROLE, role);
                        frame.strokeWeight = 0;
                        frame.fillColor = doc.swatches.item(0);
                        // В CS4 нет автоподгонки при изменении размеров фрейма. Отключать
                        // её не требуется; явные операции с размерами остаются в обычном порядке.
                        if (!mtIsCS4) {
                            frame.frameFittingOptions.autoFit = false;
                        }
                        frame.nonprinting = true;
                        frame.textWrapPreferences.textWrapMode = TextWrapModes.NONE;
                        frame.geometricBounds = [0, 0, 1, 1];
                        if (inline) frame.anchoredObjectSettings.anchoredPosition = AnchorPosition.INLINE_POSITION;
                    }

                    function prepareTarget(spec, pending) {

                        pending.mode = spec.mode;
                        pending.owner = spec.owner;
                        pending.owned = spec.mode !== 'Frame';
                        pending.marker = null;
                        
                        if (spec.range) pending.fingerprint = signature(rangeText(spec.range));

                        if (spec.mode === 'Frame') {
                            pending.frame = spec.frame;
                        } else {
                            // Install the end anchor first: adding a start marker must not shift the
                            // still-uncreated end boundary. All newly created objects are tracked immediately.
                            pending.frame = spec.ip ? spec.ip.rectangles.add() : spec.page.rectangles.add();
                            setupPlaceholder(pending.frame, pending.id, 'Target', !!spec.ip);
                            if (spec.range) {
                                pending.marker = spec.owner.insertionPoints.item(spec.range.start).rectangles.add();
                                setupPlaceholder(pending.marker, pending.id, 'Start', true);
                            }
                        }
                        pending.frameId = pending.frame.id;
                        pending.markerId = pending.marker ? pending.marker.id : '';
                        pending.ownerKey = spec.owner ? key(spec.owner) : '';
                        var anchor = anchorOf(pending.frame);
                        pending.anchorOwnerKey = anchor ? key(ownerOf(anchor.character)) : '';
                    }

                    /**
                     * Проверяет доступность фрейма и совпадение его меток MT.NewEq.Request и MT.NewEq.Role с запросом и ожидаемой
                     * ролью. Используется перед очисткой принадлежащих операции объектов.
                     */
                    function isOwned(frame, pending, role) {
                        return valid(frame) && frame.extractLabel(LABEL) === pending.id && frame.extractLabel(ROLE) === role;
                    }

                    function cleanupTarget(pending) {
                        
                        var errors = [],
                            frame = pending.frame,
                            marker = pending.marker;
                        // Only this request's objects may be removed. If someone has filled an empty
                        // placeholder while MathType was open, retain it and report its ID.

                        /**
                         * Проверяет метки и пустоту одного служебного фрейма перед удалением. Во время незавершённой подготовки
                         * допускает ещё не установленные метки; неудачу добавляет в errors и продолжает очистку другого объекта.
                         * Дополнительно сохраняет исходную ошибку удаления с объектом и его ожидаемой ролью.
                         */
                        function removeOwned(f, role) {
                            if (!mtIsCS4 && !valid(f)) return;
                            try {
                                // В CS4 даже проверка ссылки может выбросить исключение.
                                // Записываем отказ и продолжаем очистку второго объекта.
                                if (mtIsCS4) {
                                    if (!f) return;
                                    if (!valid(f)) {
                                        // После закрытия файл может сохранить служебный фрейм
                                        // на диске. Недействительный DOM не подтверждает удаление.
                                        if (sameText(MTCS4DocumentId(pending.document, true), pending.documentId)) return;
                                        throw Error(tr('The original document is unavailable; placeholder removal could not be verified.',
                                            'Исходная публикация недоступна. Удаление служебного фрейма не подтверждено.'));
                                    }
                                }
                                // В CS4 старый спецификатор может указывать на сохранённый
                                // и повторно открытый фрейм. Его метки на диске совпадают,
                                // поэтому дополнительно сверяем документ до удаления.
                                if (mtIsCS4 && !sameText(MTCS4DocumentId(documentOf(f), true), pending.documentId)) {
                                    throw Error(tr('The original document was closed or replaced.',
                                        'Исходная публикация закрыта или заменена.'));
                                }
                                if (!pending.preparing && !isOwned(f, pending, role)) throw Error(tr(
                                    'The placeholder label was changed.', 'Метка служебного фрейма изменена.'));
                                requireEmptyGraphicFrame(f);
                                f.remove();
                            } catch (e) {
                                MTJournal.error('REMOVE_PLACEHOLDER', e);
                                // ID из запроса относится к исходному документу. Не читаем
                                // его повторно из уже отвергнутого спецификатора CS4.
                                errors.push((mtIsCS4 ?
                                    tr('Placeholder removal not verified, ID ', 'Удаление служебного фрейма не подтверждено, ID ') :
                                    tr('Placeholder retained, ID ', 'Служебный фрейм сохранён, ID ')) +
                                    (mtIsCS4 ? ((role === 'Start' ? pending.markerId : pending.frameId) || '?') : f.id) + ': ' +
                                    errorText(e));
                            }
                        }
                        if (pending.owned) removeOwned(frame, 'Target');
                        removeOwned(marker, 'Start');
                        pending.cleanupErrors = errors;
                        return errors;
                    }

                    /**
                     * Занимает MTGate.lock переименованием собственной папки-кандидата и записывает RequestId в Owner.txt. При уже
                     * существующей блокировке прекращает запуск, а при неудаче записи владельца убирает свою неполную блокировку.
                     * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
                     */
                    function acquireRequestLock(id) {
                        var candidate = new Folder(gateFolder.fullName + '/MTGate.claim-' + id);
                        var targetLock = new Folder(gateFolder.fullName + '/MTGate.lock');
                        if (targetLock.exists) throw Error(tr('MTGate is busy. Finish the previous request.',
                            'MTGate занят. Завершите предыдущий запрос; после аварии проверьте MTGate.lock.'));
                        if (!candidate.create()) throw MTUI.prefix(Error('Cannot create request lock: ' + candidate.error), 'Cannot create request lock: ', 'Не удалось создать блокировку запроса: ');
                        if (!candidate.rename('MTGate.lock')) {
                            candidate.remove();
                            throw Error(tr('Another request owns MTGate.lock.', 'MTGate.lock занят другим запросом.'));
                        }
                        var owner = new File(targetLock.fullName + '/Owner.txt');
                        try {
                            owner.encoding = 'UTF-8';
                            if (!owner.open('w')) throw MTUI.prefix(Error('Cannot open lock owner: ' + owner.error), 'Cannot open lock owner: ', 'Не удалось открыть файл владельца блокировки: ');
                            var problem = '';
                            try {
                                if (!owner.write(id)) problem = owner.error || 'Cannot write lock owner';
                            } catch (LogWriteError) {
                                MTJournal.error('REQUEST_LOCK_WRITE', LogWriteError);
                                throw LogWriteError;
                            } finally {
                                if (!owner.close()) problem += ' Cannot close lock owner: ' + owner.error;
                            }
                            if (problem) throw MTUI.prefix(MTUI.prefix(Error(problem), 'Cannot write lock owner', 'Не удалось записать владельца блокировки'), ' Cannot close lock owner: ', ' Не удалось закрыть файл владельца блокировки: ');
                        } catch (e) {

                            MTJournal.error('ACQUIRE_REQUEST_LOCK', e);
                            if (owner.exists) owner.remove();
                            targetLock.remove();
                            throw e;
                        }
                    }

                    /**
                     * Освобождает MTGate.lock только при совпадении содержимого Owner.txt с переданным RequestId. Удаляет файл
                     * владельца и папку; чужую блокировку сохраняет и сообщает ошибку.
                     */
                    function releaseRequestLock(id) {
                        var folder = new Folder(gateFolder.fullName + '/MTGate.lock'),
                            owner = new File(folder.fullName + '/Owner.txt');
                        if (!owner.exists || MTSettings.readText(owner).replace(/^\s+|\s+$/g, '') !== id)
                            throw MTUI.prefix(Error('Request lock owner mismatch; lock retained'), 'Request lock owner mismatch; lock retained', 'Владелец блокировки запроса не совпадает; блокировка сохранена');
                        if (!owner.remove() || !folder.remove()) throw MTUI.prefix(Error('Cannot release MTGate.lock'), 'Cannot release MTGate.lock', 'Не удалось снять блокировку MTGate.lock');
                    }

                    // Finish a proven pre-start cancellation locally: COM may be unavailable.

                    /**
                     * Доставляет прежний результат CancelledBeforeStart либо ранее сохранённую квитанцию через соответствующий
                     * Process в исходном сеансе. Проверяет идентичность запроса, сессии и пути обработчика, временно передаёт
                     * RequestId через app.scriptArgs и app.doScript и требует окончательного Processing.
                     */
                    function recoverPrevious(state, includeEdit, p) {
                        if (!p) return null;
                        var type = get(p, 'Command', 'Type', true),
                            id = get(p, 'Command', 'RequestId', true);
                        var isNew = /^(NewEquation|5)$/i.test(type),
                            isEdit = /^(EditEquation|0)$/i.test(type);
                        var isConvert = /^(ConvertEquations|3)$/i.test(type);
                        if (!isNew && !isConvert && !(includeEdit && isEdit)) return p;
                        var receipt = state.completed['$' + id],
                            processing = get(p, 'Processing', 'Status', true);
                        var cancelled = get(p, 'Result', 'Status', false) === 'Cancelled' &&
                            get(p, 'Result', 'ErrorCode', false) === 'CancelledBeforeStart' && get(p, 'Result', 'Changed',
                            false) === '0' &&
                            (!isNew || get(p, 'Result', 'Created', false) === '0') && /^(Waiting|Cancelled)$/.test(processing);
                        if (!cancelled && !(receipt && receipt.values && !terminal(processing))) return p;
                        // A recorded cancellation with no pending work needs no handler in the original session.
                        var settledCancellation = cancelled && processing === 'Cancelled' && !state.pending;
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1' || get(p, 'Result', 'RequestId', true) !== id ||
                            get(p, 'Processing', 'RequestId', true) !== id ||
                            (get(p, 'Context', 'SessionId', true) !== state.id && !settledCancellation))
                            throw MTUI.prefix(Error('Previous request identity/session mismatch'), 'Previous request identity/session mismatch', 'Идентификатор или сеанс предыдущего запроса не совпадает');
                        if (state.pending && (state.pending.id !== id || state.pending.iniPath !== iniFile.fsName))
                            throw MTUI.prefix(Error('Previous pending request mismatch'), 'Previous pending request mismatch', 'Предыдущий ожидающий запрос не совпадает');
                        if (receipt && receipt.iniPath !== iniFile.fsName) throw MTUI.prefix(Error('Receipt INI path mismatch'), 'Receipt INI path mismatch', 'Путь INI в квитанции не совпадает');
                        if (terminal(processing) && !state.pending) return p;
                        var callback = new File(scriptFolder.fullName + '/' + (isNew ? 'MT-NewEqProcess.jsx' : isConvert ?
                            'MT-ConvertProcess.jsx' : 'MT-EditEqProcess.jsx'));
                        // Find/Change uses ConvertEquations with its own result handler.
                        var findCallback = new File(scriptFolder.fullName + '/MT-FindChangeProcess.jsx');
                        var recordedCallback = new File(String(get(p, 'Context', 'CallbackScript', true)).replace(/%/g, '%25'));
                        if (isConvert && FSO.path(findCallback) === FSO.path(recordedCallback))
                            callback = findCallback;
                        if (!callback.exists || FSO.path(callback) !== FSO.path(recordedCallback))
                            throw MTUI.prefix(Error('Previous callback path mismatch or missing handler'), 'Previous callback path mismatch or missing handler', 'Путь предыдущего обработчика не совпадает или обработчик отсутствует');
                        app.scriptArgs.save();
                        try {
                            app.scriptArgs.setValue('MTGateCC.RequestId', id);
                            // В CS4–CS6 позиционные параметры вложенного doScript могут теряться.
                            if (mtHostVersion >= 6 && mtHostVersion < 9) {
                                MTLegacyDoFileWithArguments(callback, [id]);
                            } else {
                                app.doScript(callback, ScriptLanguage.JAVASCRIPT, [id]);
                            }
                        } finally {
                            app.scriptArgs.restore();
                        }
                        var after = readProtocol();
                        if (state.pending || get(after, 'Command', 'RequestId', true) !== id || !terminal(get(after, 'Processing',
                                'Status', true)))
                            throw Error(tr('The previous request could not be completed. See the handler report.',
                                'Не удалось завершить предыдущий запрос. См. отчёт обработчика.'));
                        audit('OK', 'RECOVER_PREVIOUS', iniFile.fsName, 'RequestId=' + id + '; type=' + type);
                        return after;
                    }

                    /**
                     * Сначала пытается завершить допускаемое recoverPrevious прежнее задание, затем требует отсутствия
                     * state.pending. Для существующего INI проверяет версию, RequestId и окончательный Processing либо завершённый
                     * результат без обязательного callback.
                     */
                    function ensureIdle(state) {
                        if (!state.pending && requestState.isComplete(iniFile)) return;
                        var p = recoverPrevious(state, true, iniFile.exists ? readProtocol() : null);
                        if (state.pending) throw Error(tr('Finish the previous request first.',
                            'Сначала завершите предыдущий запрос.'));
                        if (!p) return;
                        var id = get(p, 'Command', 'RequestId', true),
                            status = get(p, 'Processing', 'Status', true);
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1') throw MTUI.prefix(Error('Unsupported protocol'), 'Unsupported protocol', 'Неподдерживаемый протокол');
                        var noCallback = status === 'NotRequired' && get(p, 'Context', 'CallbackScript', false) === '' &&
                            /^(Succeeded|Failed|Cancelled)$/i.test(get(p, 'Result', 'Status', true)) && get(p, 'Result',
                                'RequestId', true) === id;
                        if (get(p, 'Processing', 'RequestId', true) !== id || (!terminal(status) && !noCallback))
                            throw Error(tr('MTGate.ini contains an unfinished request: ',
                                'MTGate.ini содержит незавершённый запрос: ') + id);
                    }

                    function main() {

                        var state, pending = null,
                            written = false,
                            launched = false,
                            ownsLock = false,
                            id = '',
                            detail = '',
                            operation = 'START',
                            output = null;
                        try {
                            operation = 'PROFILE_CHECK';
                            MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
                            operation = 'START';
                            if (!app.documents.length) throw Error(tr('Open and save a document first.',
                                'Сначала откройте и сохраните публикацию.'));
                            doc = app.activeDocument;
                            if (mtIsCS4) {
                                // Выдаём маркер только исходной публикации. При проверке
                                // выделения и при откате разрешено только чтение этого маркера.
                                cs4DocumentId = MTCS4DocumentId(doc);
                            }
                            MTJournal.bind(doc);
                            log = MTLog.open(doc, 'MT-NewEq.jsx', String($.fileName));
                            settings = loadSettings(doc);
                            ru = settings.myLanguage === 'Russian';
                            var exe = new File(gateFolder.fullName + '/MTGateCC.exe'),
                                callback = new File(scriptFolder.fullName + '/MT-NewEqProcess.jsx');
                            if (!exe.exists) throw Error(tr('MTGateCC.exe not found: ', 'MTGateCC.exe не найден: ') + exe.fsName);
                            if (!callback.exists) throw Error(tr('Result handler not found: ',
                                'Не найден обработчик результата: ') + callback.fsName);
                            operation = 'CHECK_PENDING';
                            state = session(true);
                            // Закрытие окна старого Convert должно завершить его отмену
                            // до того, как новая формула попытается занять блокировку MTGate.
                            if (mtIsCS4 && typeof state.checkCS4ConvertCancellation === 'function') {
                                state.checkCS4ConvertCancellation();
                            }
                            
                            id = token();
                            acquireRequestLock(id);
                            ownsLock = true;
                            ensureIdle(state);
                            audit('OK', operation, iniFile.fsName, 'RequestId=' + id);
                            operation = 'PREPARE_TARGET';
                            var spec = targetSelection(),
                                allocation = folderState();
                            if (!allocation) {
                                audit('CANCEL', operation, doc.name, tr('Output settings cancelled.',
                                    'Выбор параметров назначения отменён.'));
                                return;
                            }
                            var extension = allocation.format.replace(/^\./, ''),
                                pref = settings.mySetPrefFile;
                            if (!/^(eps|wmf|gif)$/.test(extension)) throw MTUI.prefix(Error('Unsupported equation format: ' + extension), 'Unsupported equation format: ', 'Неподдерживаемый формат формулы: ');
                            if (pref) {
                                var prefFile = MTEquationDestination.preferencesFile(pref);
                                if (!prefFile.exists) throw Error(tr('MathType preferences file not found: ',
                                    'Не найден файл настроек MathType: ') + prefFile.fsName);
                                pref = prefFile.fsName;
                            }

                            output = MTEquationDestination.allocate(allocation, extension);
                            if (FSO.eq(output)[1].length > allocation.width) notes.push(tr('The numbering width was expanded: ',
                                'Ширина номера увеличена: ') + FSO.name(output));
                            pending = {
                                id: id,
                                type: 'NewEquation',
                                iniPath: iniFile.fsName,
                                document: doc,
                                // В CS4 фиксируем идентификатор до изменения документа.
                                // Callback сравнит его с текущим открытием даже при том же имени файла.
                                documentId: mtIsCS4 ? cs4DocumentId : doc.id,
                                outputPath: output.fsName,
                                format: extension,
                                stage: 'waiting',
                                frame: null,
                                marker: null,
                                preparing: true
                            };
                            try {
                                // После диалогов папки и маски сверяем исходное открытие,
                                // прежде чем менять линейки и создавать служебные фреймы.
                                if (mtIsCS4 && MTCS4DocumentId(doc, true) !== cs4DocumentId) {
                                    throw Error(tr('The original document was closed or replaced.',
                                        'Исходная публикация закрыта или заменена.'));
                                }
                                remember(app.scriptPreferences, 'enableRedraw', false);
                                // В CS4 единицы скрипта берутся из настроек документа. Обе его линейки
                                // переключаются в пункты ниже и восстанавливаются имеющимся механизмом.
                                if (!mtIsCS4) {
                                    remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
                                }
                                remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
                                remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
                                prepareTarget(spec, pending);
                                
                                pending.preparing = false;
                            } finally {
                                restoreAll();
                                restored = [];
                            }
                            if (output.exists || output.alias || new Folder(output.fullName).exists)
                                throw Error(tr('The output path was taken during preparation: ',
                                    'Во время подготовки путь назначения оказался занят: ') + output.fsName);
                            audit('OK', operation, output.fsName, 'RequestId=' + id + '; mode=' + pending.mode + '; frame=' +
                                pending.frameId);
                            var request = {
                                Command: {
                                    ProtocolVersion: '1',
                                    RequestId: id,
                                    Type: 'NewEquation',
                                    CreatedUTC: utcNow()
                                },
                                Context: {
                                    EquationPath: output.fsName,
                                    Format: extension,
                                    PreferencesFile: pref,
                                    DocumentId: mtIsCS4 ? pending.documentId : doc.id,
                                    DocumentName: doc.name,
                                    DocumentPath: doc.fullName.fsName,
                                    PlacementMode: pending.mode,
                                    FrameId: pending.frameId,
                                    StartMarkerId: pending.markerId,
                                    TextOwner: pending.ownerKey,
                                    OwnsFrame: pending.owned ? '1' : '0',
                                    SessionId: state.id,
                                    InDesignVersion: app.version,
                                    BridgeTalkTarget: typeof BridgeTalk !== 'undefined' ? BridgeTalk.appSpecifier : '',
                                    CallbackScript: callback.fsName,
                                    CallbackEngine: ENGINE,
                                    ScriptsFolder: scriptFolder.fsName,
                                    Language: settings.myLanguage
                                },
                                Result: {
                                    RequestId: id,
                                    Status: 'Pending',
                                    Created: '0',
                                    EquationPath: '',
                                    Changed: '0',
                                    ErrorCode: '',
                                    Message: '',
                                    DetailCount: '0',
                                    CompletedUTC: ''
                                },
                                Processing: {
                                    RequestId: id,
                                    Status: 'Waiting',
                                    Placed: '0',
                                    LayoutApplied: '0',
                                    TextReplaced: '0',
                                    CleanupRequired: '0',
                                    Message: '',
                                    CompletedUTC: ''
                                }
                            };
                            
                            operation = 'WRITE_REQUEST';
                            
                            writeRequest(request);
                            written = true;
                            state.pending = pending;
                            
                            audit('OK', operation, iniFile.fsName, 'RequestId=' + id);
                            operation = 'LAUNCH';
                            if (!exe.execute()) throw Error(tr('The operating system could not start MTGateCC.exe. ',
                                'Операционная система не смогла запустить MTGateCC.exe. ') + exe.error);
                            launched = true;
                            audit('OK', operation, output.fsName, 'RequestId=' + id + '; awaiting creation and editing; ' + notes.join(' | '));
                        } catch (e) {
                            var wasCancelled = !!(e && e.mtCancelled);
                            if (wasCancelled) MTJournal.write('CANCEL', operation, '', MTJournal.errorInfo(e));
                            else MTJournal.error(operation, e);
                            detail = errorText(e);
                            var cleanup = [];
                            if (pending && !launched) {
                                cleanup = cleanupTarget(pending);
                                if (cleanup.length) detail += '\n' + cleanup.join('\n');
                            }
                            if (written && !launched) {
                                var receipt = {
                                    report: detail,
                                    iniPath: iniFile.fsName,
                                    values: {
                                        Status: 'LaunchFailed',
                                        Placed: '0',
                                        LayoutApplied: '0',
                                        TextReplaced: '0',
                                        CleanupRequired: cleanup.length ? '1' : '0',
                                        Message: oneLine(detail),
                                        CompletedUTC: utcNow()
                                    }
                                };
                                rememberCompleted(state, id, receipt);
                                try {
                                    processingWrite(id, receipt.values);
                                } catch (writeError) {
                                    MTJournal.error('WRITE_PROCESSING', writeError);
                                    detail += '\n' + errorText(writeError) + '\n' + tr(
                                        'Retry MT-NewEqProcess in this InDesign session to record LaunchFailed.',
                                        'Повторите MT-NewEqProcess в этом сеансе InDesign для записи LaunchFailed.');
                                }
                            }
                            if (log) {
                                var error = log.attempt(wasCancelled ? 'CANCEL' : 'ERROR', operation, output ? output.fsName : doc.name,
                                    'RequestId=' + id + '; ' + detail);
                                if (error && !e.mtLogFailure) detail += '\n' + error;
                            }
                            var cancelledNormally = wasCancelled && !error && !cleanup.length;
                            message((launched ? tr('MTGateCC is already running; its request remains pending.\n',
                                    'MTGateCC уже запущен; запрос остаётся активным.\n') :
                                tr('Creation was not started.\n', 'Создание не запущено.\n')) + detail, !cancelledNormally, cancelledNormally ? 'info' : 'error');
                        } finally {
                            if (ownsLock && !launched) {
                                try {
                                    releaseRequestLock(id);
                                } catch (lockError) {
                                    MTJournal.error('RELEASE_REQUEST_LOCK', lockError);
                                    message(errorText(lockError), true);
                                }
                            }
                            if (log) {
                                var logError = log.attempt('END', 'RUN', doc.name, 'RequestId=' + id + '; launched=' + (launched ?
                                    '1' : '0'));
                                if (logError && !detail) message(logError, true);
                            }
                        }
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

