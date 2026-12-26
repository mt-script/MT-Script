/**
 * MT-EditEq — запуск редактирования одной связанной формулы MathType.
 * InDesign / ExtendScript ES3 / постоянный движок MTEditEqAsync / протокол 1.
 * Рядом требуются MTGateCC/MTGateCC.exe и MT-EditEqProcess.jsx.
 * Скрипт проверяет сохранённую публикацию и выбранный файл Eqn<цифры>.eps/.wmf/.gif.
 * При включённом CheckDuplicates заранее подключает независимую копию повторной связи.
 * После подготовки MTGate.ini и session.pending запускает EXE асинхронно и возвращает
 * управление InDesign. Результат EXE и оформление получает отдельный Process.
 * Внутренний запуск MathType и ожидание его завершения принадлежат реализации EXE.
 * Подробное описание ветвей, данных и восстановления находится в конце этого файла.
 */

#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"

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
    // Выбор окна CS4 проверяется в main() перед привязкой уведомлений.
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


        function MTCreateEditProgress() {
            // MT-PROGRESS-THROTTLE-250: общий предел перерисовки для всех фаз.
            var w = null, failed = false, closing = false;
            var cancelRequested = false, canCancel = true;
            var lastPaint = 0;
            var paintedPhase = null, paintedPath = null, paintedTotal = -1, paintedCompleted = -1;
            var paintedCount = null;
            function warn(error) {
                try {
                    if (MTJournal) MTJournal.write('WARN', 'PROGRESS_UI', 'MT-EditEq', String(error));
                    else $.writeln('[' + 'MT-EditEq' + ' progress] ' + String(error));
                } catch (ignoredProgressLog) {}
            }
            function close() {
                var old = w;
                w = null;
                closing = true;
                if (old) try { old.close(); }
                catch (closeError) { w = old; failed = true; warn(closeError); }
                lastPaint = 0;
                paintedPhase = null;
                paintedPath = null;
                paintedTotal = -1;
                paintedCompleted = -1;
                paintedCount = null;
            }
            function update(phase, completed, total, file, force) {
                if (failed) return;
                try {
                    total = Math.max(0, Number(total) || 0);
                    completed = Math.max(0, Math.min(total, Number(completed) || 0));
                    var now = new Date().getTime();
                    var elapsed = now - lastPaint;
                    if (w && !force && elapsed >= 0 && elapsed < 250) return;
                    if (!w) {
                        closing = false;
                        w = new Window('palette', 'MT-Script', undefined, {closeButton: false});
                        w.orientation = 'column';
                        w.alignChildren = ['fill', 'top'];
                        w.onClose = function() { return closing; };
                        w.phaseText = w.add('statictext', undefined, '');
                        w.phaseText.preferredSize = [560, 24];
                        w.fileText = w.add('statictext', undefined, '');
                        w.fileText.preferredSize = [560, 22];
                        w.bar = w.add('progressbar', undefined);
                        w.bar.visible = true;
                        w.bar.preferredSize = [560, 18];
                        w.countText = w.add('statictext', undefined, '');
                        w.countText.preferredSize = [560, 22];
                        w.cancel = w.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                        w.cancel.alignment = 'right';
                        w.cancel.enabled = canCancel && !cancelRequested;
                        w.cancel.onClick = function() {
                            if (!canCancel) return;
                            cancelRequested = true;
                            disableCancelButton();
                        };
                    }
                    // Нативный File читается только тогда, когда UI действительно обновляется.
                    var path = file ? String(file.fsName || file.fullName || file) : '';
                    var pathText = path.length > 110 ? path.substr(0, 38) + '…' + path.substr(path.length - 71) : path;
                    var countText = total ? completed + ' / ' + total + ' (' + Math.floor(completed * 100 / total) + '%)' :
                        'Пожалуйста, подождите / Please wait';
                    var maxValue = Math.max(1, total);
                    if (phase !== paintedPhase) w.phaseText.text = phase;
                    if (pathText !== paintedPath) w.fileText.text = pathText;
                    if (maxValue !== Math.max(1, paintedTotal)) {
                        // Сначала уменьшаем значение, если новый максимум меньше старого значения.
                        if (paintedCompleted > maxValue) { w.bar.value = 0; paintedCompleted = 0; }
                        w.bar.maxvalue = maxValue;
                    } else if (paintedTotal < 0) w.bar.maxvalue = maxValue;
                    if (completed !== paintedCompleted) w.bar.value = completed;
                    if (countText !== paintedCount) w.countText.text = countText;
                    if (!w.visible) { w.show(); w.active = true; }
                    if (w.visible) w.update();
                    lastPaint = new Date().getTime();
                    paintedPhase = phase;
                    paintedPath = pathText;
                    paintedTotal = total;
                    paintedCompleted = completed;
                    paintedCount = countText;
                } catch (progressError) {
                    failed = true;
                    close();
                    warn(progressError);
                }
            }

            /** Ошибки чтения нативной коллекции относятся только к индикатору. */
            function collection(phase, completed, items, force) {
                if (failed) return;
                try { update(phase, completed, items ? items.length : 0, undefined, force); }
                catch (progressError) { failed = true; close(); warn(progressError); }
            }
            function step(phase, completed, total, file, force) {
                update(phase, completed, total, file, force);
                if (cancelRequested) {
                    var error = Error(MTUI.text('Operation cancelled by the user.', 'Операция отменена пользователем.'));
                    error.mtCancelled = true;
                    throw error;
                }
            }
            function disableCancelButton() {
                try { if (w) w.cancel.enabled = false; }
                catch (progressError) { failed = true; close(); warn(progressError); }
            }
            function finishPreparation() {
                canCancel = false;
                disableCancelButton();
            }
            return {update: update, step: step, collection: collection, close: close, finishPreparation: finishPreparation};
        }

        var MTEditProgress = MTCreateEditProgress();
        MTEditProgress.update('Подготовка: журнал и настройки / Logs and settings', 0, 0);
        var MTJournal = (function() {
            var scriptName = 'MT-EditEq.jsx';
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
            // CS4 разрешает ссылку по имени. Начальную запись ведём в запасной
            // журнал, пока main() не подтвердит исходную публикацию.
            if (!mtIsCS4) {
                try {
                    api.bind((function() { var doc = null; try { if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
                } catch (ignoredInitialDocument) {}
            }
            api.write('START', 'SCRIPT_ENTRY', scriptName,
                'scope=' + scope + '; HostVersion=' + string(app.version));
            return api;
        })();
        try {
            (
                /**
                 * Создаёт локальное окружение стартового MT-EditEq в постоянном движке MTEditEqAsync и вызывает main.
                 * Подготовка запроса выполняется здесь; дальнейший результат получает отдельный MT-EditEqProcess.
                 */
                function(callbackArgs) {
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
                        mtNativeScriptFile = String($.fileName);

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

                    var ENGINE = 'MTEditEqAsync',
                        STATE_KEY = MTGateSessionKey($.fileName);
                    var title = 'MT-EditEq';
                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                    var scriptFolder = new File($.fileName).parent;
                    var gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
                    var iniFile = new File(gateFolder.fullName + '/MTGate.ini');
                    var requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
                    var doc, settings;
                    var cs4DocumentId;
                    var lastReport = '',
                        reportError = false,
                        log = null;

                    /**
                     * Передаёт этап операции в открытый журнал. Если сеанс журнала ещё не создан, запись не выполняет.
                     */
                    function audit(level, action, subject, detail) {
                        if (log) log.write(level, action, subject, detail);
                    }

                    /**
                     * Создаёт и немедленно выбрасывает исключение с отметкой mtCancelled. Главный обработчик использует её, чтобы
                     * различать отмену пользователем и обычный отказ.
                     */
                    function cancelled(detail) {
                        var e = new Error(detail);
                        e.mtCancelled = true;
                        throw e;
                    }

                    /**
                     * Выбирает русский или английский вариант строки по текущему флагу ru. Этот флаг сначала зависит от локали,
                     * затем может быть переопределён настройками операции.
                     */
                    function tr(en, russian) {
                        var original = ru ? russian : en;
                        return en.length < 8 || russian.length < 8 ? original : MTUI.record(original, en, russian);
                    }

                    /**
                     * Сохраняет текст и признак ошибки для текущего отчёта. Короткое сообщение показывает через alert, а длинное —
                     * в прокручиваемом поле диалогового окна только для чтения.
                     */
                    function message(s, bad, type) {
                        lastReport = String(s);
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
                     * Формирует текущий момент UTC в формате YYYY-MM-DDTHH:MM:SSZ. Используется в полях времени запроса и
                     * итогового состояния протокола.
                     */
                    function utcNow() {
                        var d = new Date();

                        /**
                         * Дополняет числовую часть UTC-даты одним ведущим нулём для значений меньше десяти. Используется только при
                         * сборке utcNow.
                         */
                        function pad(n) {
                            return n < 10 ? '0' + n : String(n);
                        }
                        return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + 'Z';
                    }

                    /**
                     * Создаёт идентификатор из времени и двух случайных чисел в системе счисления 36. Он различает запросы и
                     * постоянные сеансы движка.
                     */
                    function token() {
                        return new Date().getTime().toString(36) + '-' + Math.floor(Math.random() * 2147483647).toString(36) + '-' +
                            Math.floor(Math.random() * 2147483647).toString(36);
                    }

                    /**
                     * Получает объект текущего комплекта из постоянного движка MTEditEqAsync. При необходимости создаёт поля
                     * id, pending, completed и order для одной текущей операции и истории завершённых квитанций.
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
                     * Загружает глобальные настройки и локальные переопределения для явно переданного сохранённого документа.
                     * Возвращает только объект values и не подменяет исходную публикацию текущим активным документом.
                     */
                    function loadSettings(target) {
                        return MTSettings.load(scriptFolder, target).values;
                    }

                    /**
                     * Приводит значение протокола к строке и запрещает CR, LF и NUL. Это защищает структуру INI от появления
                     * дополнительных строк в значении пути или другого поля.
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
                     * Собирает полный новый протокол из секций Command, Context, Result и Processing с переводами строк CRLF.
                     * Проверяет каждое значение через scalar; байтовую кодировку и BOM добавляет процедура записи.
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
                     * Получает строковое значение заданного поля протокола. Для обязательного отсутствующего или пустого поля
                     * выбрасывает ошибку; необязательное отсутствующее поле превращает в пустую строку.
                     */
                    function get(p, s, k, required) {
                        var v = MTSettings.get(p, s, k);
                        if (required && (v === undefined || v === '')) throw Error(tr('Missing INI value: ',
                            'Не задано значение INI: ') + s + '/' + k);
                        return v === undefined ? '' : String(v);
                    }

                    /**
                     * Проверяет версию протокола 1 и тип EditEquation либо его числовую запись 0. После проверки возвращает
                     * обязательный Command.RequestId.
                     */
                    function protocolId(p) {
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1') throw Error(tr('Unsupported MTGate protocol.',
                            'Не поддерживается версия протокола MTGate.'));
                        if (get(p, 'Command', 'Type', true) !== 'EditEquation' && get(p, 'Command', 'Type', true) !== '0')
                        throw Error(tr('The INI contains a different command.', 'INI содержит другую команду.'));
                        return get(p, 'Command', 'RequestId', true);
                    }

                    /**
                     * Определяет, является ли статус Processing окончательным: Succeeded, Warning, Failed, Cancelled или
                     * LaunchFailed. Проверка не зависит от регистра.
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
                         * Добавляет в подготовляемые строки единственную новую секцию Processing с RequestId и проверенными
                         * значениями. Отметка inserted не допускает повторной вставки секции.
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
                     * Разрешает ровно одну выделенную формулу из изображения, фрейма, группы или символа и проверяет однозначность
                     * графики. Отклоняет встроенную или отсутствующую связь и проверяет файл через checkedEquation, возвращая
                     * frame, graphic, link и file.
                     */
                    function findSelection() {
                        var selection = app.selection;
                        
                        if (!selection || selection.length !== 1) throw Error(tr('Select exactly one equation.',
                            'Выделите ровно одну формулу.'));
                        var o = concrete(selection[0]),
                            n = kind(o),
                            g, frame;
                        
                        if (/^(EPS|WMF|Image)$/.test(n)) {
                            g = o;
                            
                            frame = o.parent;
                        } else if (/^(Rectangle|Oval|Polygon|Group)$/.test(n)) {
                            var all = optional(o, 'allGraphics');
                            
                            if (!all || all.length !== 1) throw Error(tr('The selected object must contain one equation.',
                                'Выбранный объект должен содержать одну формулу.'));
                            g = concrete(all[0]);
                            
                            frame = concrete(g.parent);
                        } else if (n === 'Character') {
                            var gs = optional(o, 'allGraphics');
                            
                            if (!gs || gs.length !== 1) throw Error(tr('Select a character containing exactly one equation.',
                                'Выделите символ, содержащий ровно одну формулу.'));
                            g = concrete(gs[0]);
                            
                            frame = concrete(g.parent);
                        } else throw Error(tr('Select a formula frame or graphic, not a text range.',
                            'Выделите фрейм или изображение формулы, а не диапазон текста.'));
                        
                        if (frame.graphics.length !== 1) throw Error(tr('The frame contains several graphics.',
                            'Фрейм содержит несколько изображений.'));
                        var aRoot = anchorOf(frame);
                        
                        if (aRoot && aRoot.root.allGraphics.length !== 1) throw Error(tr(
                            'An anchored group with several graphics cannot be aligned as one equation.',
                            'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.'));
                        var link = g.itemLink;
                        
                        if (!valid(link)) throw Error(tr('The graphic has no file link.', 'У изображения нет файловой связи.'));
                        if (link.status === LinkStatus.LINK_EMBEDDED) throw Error(tr('Unembed the equation before editing.',
                            'Перед редактированием извлеките встроенную формулу.'));
                        var file = new File(link.filePath);
                        
                        if (!file.exists) throw Error(tr('Equation file not found: ', 'Не найден файл формулы: ') + file.fsName);
                        checkedEquation(file);
                        return {
                            frame: frame,
                            graphic: g,
                            link: link,
                            file: file
                        };
                    }

                    /**
                     * Поднимается по цепочке parent до исходного Document, не более ста уровней. Если публикация не найдена или
                     * объект недоступен, выдаёт ошибку.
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
                     * Сравнивает два значения после приведения к строкам. Позволяет строго сопоставлять DOM-ID и строковые
                     * идентификаторы из INI.
                     */
                    function sameText(a, b) {
                        return String(a) === String(b);
                    }

                    /**
                     * Ключ сравнения URI в Windows: ASCII и А–Я/Ё без учёта регистра.
                     * Остальные Unicode-символы и экранированный литеральный % сохраняются.
                     * Сам путь файла не изменяется.
                     */
                    function mtWindowsPathKey(uri) {
                        return uri.toLowerCase().replace(/%d0%(?:81|[9a][0-9a-f])/g, function(letter) {
                            return File.encode(File.decode(letter).toLowerCase()).toLowerCase();
                        });
                    }

                    var MTSettings = (
                        /**
                         * Создаёт автономный модуль настроек с владельцем EditEq. Предоставляет загрузку глобального/локального INI,
                         * чтение протокола и ограниченную запись только в MTGate.ini.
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
                             * Выбирает язык сообщения модуля настроек непосредственно по локали ExtendScript. Не использует внешний флаг
                             * языка отчётов.
                             */
                            function text(en, ru) {
                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                            }

                            /**
                             * Удаляет пробельные символы в начале и конце значения. Используется при разборе и проверке настроек.
                             */
                            function trim(value) {
                                return String(value).replace(/^\s+|\s+$/g, "");
                            }

                            /**
                             * Выбрасывает исключение с локализованным сообщением и необязательными подробностями. Прерывает текущую
                             * операцию модуля настроек.
                             */
                            function fail(en, ru, detail) {
                                throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")),
                                en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : ""));
                            }

                            /**
                             * Создаёт новый объект значений по схеме настроек. Платформу уточняет по File.fs, язык — по локали
                             * ExtendScript.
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
                             * Разбирает конечное числовое значение настроек с возможной десятичной запятой и экспонентой. Для неверного
                             * формата либо бесконечного числа возвращает null.
                             */
                            function number(value) {
                                var s = trim(value).replace(",", ".");
                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                var n = Number(s);
                                return isFinite(n) ? n : null;
                            }

                            /**
                             * Проверяет и приводит одно значение согласно типу строки схемы: строка, число, положительный масштаб,
                             * логический флаг, платформа, язык или расширение. Некорректное значение отклоняет с указанием секции и ключа.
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
                                } catch (LogReadError) {
                                    MTJournal.error('SETTINGS_READ', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    f.close();
                                }
                                return result;
                            }

                            /**
                             * Кодирует строку в байтовое представление UTF-16LE с BOM FF FE. Возвращает данные для бинарной записи
                             * служебного INI.
                             */
                            function utf16LEBytes(source) {
                                var bytes = ["\xFF\xFE"], blocks = [],
                                    i, code;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    bytes.push(String.fromCharCode(code & 255, code >>> 8));
                                    if (bytes.length >= 4096) {
                                        blocks.push(bytes.join(""));
                                        bytes = [];
                                    }
                                }
                                if (bytes.length) blocks.push(bytes.join(""));
                                return blocks.join("");
                            }

                            /**
                             * Определяет UTF-16LE, UTF-16BE или UTF-8 по BOM и признакам нулевых байтов; без таких признаков использует
                             * CP1251. Декодирует содержимое и удаляет BOM, проверяя целостность UTF-16.
                             * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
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
                                        if (chars.length >= 4096) {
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
                                } catch (LogReadError) {
                                    MTJournal.error('SETTINGS_TEXT_READ', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    f.close();
                                }
                                return result.replace(/^\uFEFF/, "");
                            }

                            /**
                             * Разбирает текст настроек на исходные строки и словарь значений INI с регистронезависимыми секциями и
                             * ключами. Пропускает комментарии и снимает парные кавычки со значений; отсутствие секций отмечает isIni=false
                             * для поддержки старого формата.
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
                             * Получает значение из словаря разобранного INI по секции и ключу без учёта регистра. Отсутствующему полю
                             * соответствует undefined.
                             */
                            function get(doc, section, key) {
                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                            }

                            /**
                             * Для существующего файла читает текст и возвращает разобранные настройки. Отсутствующий или неуказанный файл
                             * возвращает как null.
                             */
                            function read(file) {
                                return file && file.exists ? parse(readText(file)) : null;
                            }

                            /**
                             * Накладывает значения разобранного INI либо старого построчного формата на объект настроек по схеме.
                             * Проверяет старый формат, тип каждого значения и добавляет имя файла в сообщение о некорректном параметре.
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
                             * Изменяет или добавляет один ключ в массиве строк INI, сохраняя остальные строки. Удаляет повторные записи
                             * этого ключа и при отсутствии нужной секции создаёт её.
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
                             * Удаляет лишние пустые строки в конце массива и собирает текст INI с CRLF и одним завершающим переводом
                             * строки.
                             */
                            function finish(lines) {
                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                return lines.join("\r\n") + "\r\n";
                            }

                            /**
                             * Преобразует объект значений схемы в текст INI, используя прежние строки для сохранения неизвестных полей и
                             * комментариев. Логические значения записывает как 0 или 1, а значения с переводом строки или NUL отклоняет.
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
                             * Сравнивает URI двух файлов настроек; в Windows игнорирует регистр ASCII и А–Я/Ё. Предотвращает
                             * повторного назначения и смешения локального и глобального INI.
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

                            /**
                             * Подготавливает и побайтно проверяет UTF-16LE-файлы, создаёт резервные копии и устанавливает результаты через
                             * переименование. При отказе восстанавливает уже затронутые файлы в обратном порядке; после успешной установки
                             * удаление лишней копии выполняется без отмены результата.
                             */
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
                                // Installation is complete. Cleanup failure only retains an extra backup.
                                for (i = 0; i < staged.length; i++)
                                    if (staged[i].moved) {
                                        try {
                                            new File(staged[i].rollback.fullName).remove();
                                        } catch (_) {}
                                    }
                            }
                            /* Общая модель: глобальный INI обязателен; локальный создаётся один раз.
                               Только Dialog меняет общие настройки. Операции сохраняют свои локальные ключи. */
                            var kitFolder = new File($.fileName).parent;

                            /** Состояние для журнала без изменения публикации и настроек. */
                            function documentState(target) {
                                var fields = ['isValid', 'saved', 'modified', 'converted', 'recovered', 'readOnly'];
                                var details = ['HostVersion=' + app.version], i, value;
                                if (!target) return details[0] + '; Document=none';
                                for (i = 0; i < fields.length; i++) {
                                    try {
                                        value = target[fields[i]];
                                        details.push(fields[i] + '=' + (typeof value === 'boolean' ? value : 'unavailable'));
                                    } catch (_) {
                                        details.push(fields[i] + '=unavailable');
                                    }
                                }
                                return details.join('; ');
                            }


                            /**
                             * Требует действительный сохранённый документ и доступную папку публикации. Возвращает эту папку либо
                             * прекращает загрузку настроек с понятным сообщением.
                             */
                            function documentFolder(target) {
                                if (!target || target.isValid === false || !target.saved)
                                    fail('Open and save the active InDesign document first.',
                                        'Сначала откройте и сохраните активную публикацию InDesign.',
                                        documentState(target));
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
                             * Записывает событие загрузки или создания локального mtscript.ini в доступный журнал операции. Если
                             * предусмотрен внешний operationLog вместо log, использует его.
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
                                if (globalFile.exists && (!localDoc || !localDoc.isIni)) {
                                    // Сохраняем неизвестные глобальные ключи и комментарии при создании локального INI.
                                    writeBatch([{
                                        file: localFile,
                                        text: format(values, localDoc || globalDoc)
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
                                localNotice('OK', 'LOAD_SETTINGS', localFile);
                                MTUI.configureNotifications(values, folder, target);
                                return context;
                            }

                            /**
                             * Разрешает публичную запись только в MTGateCC/MTGate.ini текущей установки скриптов. Проверяет каждый путь и
                             * передаёт допустимые файлы внутренней пакетной процедуре записи.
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
                                parse: parse,
                                get: get,
                                readText: readText,
                                writeBatch: writeProtocol,
                                utf16LEBytes: utf16LEBytes
                            };

                        })();

                    var FSO = (
                        /**
                         * Создаёт файловый модуль FSO для проверки имён, сравнения путей и байтов, выбора папки и номера независимой
                         * копии. Возвращает только методы, используемые стартовым скриптом.
                         */
                        function() {

                            /**
                             * Декодирует имя File через File.decode и возвращает только имя без папки. Используется в проверках шаблона и
                             * пользовательских отчётах.
                             */
                            function name(f) {
                                return File.decode(f.name);
                            }

                            /**
                             * Ключ сравнения пути: по возможности разрешает alias; в Windows игнорирует регистр ASCII и А–Я/Ё.
                             * Ошибка разрешения alias оставляет исходный путь.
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
                             * Проверяет имя по шаблону Eqn, одна или более цифр, затем .eps, .wmf или .gif без учёта регистра. Возвращает
                             * совпадение с номером и расширением либо null.
                             */
                            function eq(f) {
                                return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(name(f));
                            }

                            /**
                             * Удаляет ведущие нули десятичного номера, сохраняя хотя бы одну цифру. Возвращает строку без преобразования
                             * всего номера в Number.
                             */
                            function norm(n) {
                                return String(n).replace(/^0+(?=\d)/, '');
                            }

                            /**
                             * Сравнивает десятичные номера как строки по длине и лексикографическому порядку после удаления ведущих нулей.
                             * Возвращает -1, 0 или 1 без потери точности длинных номеров.
                             */
                            function cmp(a, b) {
                                a = norm(a);
                                b = norm(b);
                                return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 :
                                1));
                            }

                            /**
                             * Увеличивает строковый десятичный номер на единицу с переносом разрядов. Не преобразует весь номер в число
                             * JavaScript.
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
                             * Дополняет нормализованный номер нулями слева до выбранной ширины. Если номер длиннее маски, оставляет все
                             * его цифры.
                             */
                            function padded(n, w) {
                                n = norm(n);
                                while (n.length < w) n = '0' + n;
                                return n;
                            }

                            /**
                             * Просматривает только непосредственные файлы папки с именами Eqn и расширениями EPS, WMF или GIF. Возвращает
                             * максимальный номер и частоты длины цифровой части, не изменяя файлы.
                             */
                            function scan(folder, progressUI) {
                                if (progressUI) progressUI.step(tr('Reading destination folder', 'Получение файлов папки'), 0, 0, folder, true);
                                var files = folder.exists ? folder.getFiles() : [],
                                    r = {
                                        max: '0',
                                        widths: {}
                                    },
                                    i, m;
                                if (progressUI) progressUI.step(tr('Checking file numbering', 'Проверка нумерации файлов'), 0, files.length, folder, true);
                                for (i = 0; i < files.length; i++) {
                                    if (files[i] instanceof File && (m = eq(files[i]))) {
                                        if (cmp(m[1], r.max) > 0) r.max = norm(m[1]);
                                        r.widths['$' + m[1].length] = (r.widths['$' + m[1].length] || 0) + 1;
                                    }
                                    if (progressUI) progressUI.step(tr('Checking file numbering', 'Проверка нумерации файлов'), i + 1, files.length, folder);
                                }
                                if (progressUI) progressUI.step(tr('Checking file numbering', 'Проверка нумерации файлов'), files.length, files.length, folder, true);
                                return r;
                            }

                            function binary(f) {
                                var expectedLength, readFailure = null;
                                
                                f = new File(f.fullName);
                                f.encoding = 'BINARY';
                                if (!f.open('r')) throw MTUI.prefix(Error('Cannot read: ' + f.fsName + ' ' + f.error), 'Cannot read: ', 'Не удалось прочитать файл: ');
                                try {
                                    // File.open может распознать BOM и изменить кодировку/позицию чтения.
                                    f.encoding = 'BINARY';
                                    expectedLength = f.length;
                                    if (expectedLength > 16 * 1024 * 1024) {
                                        var sizeError = new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName);
                                        sizeError.mtftCode = 'FILE_LIMIT';
                                        throw sizeError;
                                    }
                                    if (!f.seek(0, 0)) throw MTUI.prefix(Error('Cannot read: ' + f.fsName + ' ' + f.error), 'Cannot read: ', 'Не удалось прочитать файл: ');
                                    var s = (expectedLength > 0 ? f.read(expectedLength) : '');
                                    try {
                                        if (f.error || s.length !== f.length || s.length !== expectedLength) throw MTUI.prefix(Error('Incomplete read: ' + f.fsName + ' ' + f.error), 'Incomplete read: ', 'Файл прочитан не полностью: ');
                                    } finally {
                                        
                                    }
                                    return s;
                                } catch (LogReadError) {
                                    readFailure = LogReadError;
                                    MTJournal.error('EQUATION_READ', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    try {
                                        if (!f.close() && !readFailure)
                                            throw MTUI.prefix(new Error('Cannot close: ' + f.fsName + '; ' + f.error), 'Cannot close: ', 'Не удалось закрыть файл: ');
                                    } catch (closeFailure) {
                                        if (!readFailure) throw closeFailure;
                                    }
                                }
                            }

                            /**
                             * Побайтно сравнивает два существующих файла равной длины блоками не более 65536 байтов. Проверяет полноту
                             * каждого чтения; при несовпадении возвращает false.
                             * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
                             */
                            function sameBytes(a, b) {
                                a = new File(a.fullName);
                                b = new File(b.fullName);
                                if (!a.exists || !b.exists || a.length !== b.length) return false;
                                var remaining = a.length,
                                    count, x, y;
                                if (!a.open('r')) throw MTUI.prefix(Error('Cannot read: ' + a.fsName + ' ' + a.error), 'Cannot read: ', 'Не удалось прочитать файл: ');
                                try {
                                    a.encoding = 'BINARY';
                                    if (!a.seek(0, 0)) throw Error(a.error);
                                    if (!b.open('r')) throw MTUI.prefix(Error('Cannot read: ' + b.fsName + ' ' + b.error), 'Cannot read: ', 'Не удалось прочитать файл: ');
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
                                    } catch (LogReadError) {
                                        MTJournal.error('COMPARE_BYTES_READ', LogReadError);
                                        throw LogReadError;
                                    } finally {
                                        b.close();
                                    }
                                } catch (LogReadError) {
                                    MTJournal.error('COMPARE_BYTES', LogReadError);
                                    throw LogReadError;
                                } finally {
                                    a.close();
                                }
                            }
                            var serial = 0;

                            /**
                             * Создаёт незанятую временную подпапку .mt-stage с временем и счётчиком в указанной папке. Возвращает Folder;
                             * очистку выполняет вызывающий код.
                             */
                            function tempFolder(parent) {
                                var d;
                                do {
                                    d = new Folder(parent.fullName + '/.mt-stage-' + new Date().getTime() + '-' + (++serial));
                                } while (d.exists);
                                if (!d.create()) throw MTUI.prefix(Error('Cannot create: ' + d.fsName), 'Cannot create: ', 'Не удалось создать папку: ');
                                return d;
                            }

                            function logCopyFailure(source, stage, destination, originalError) {

                                try {
                                    MTJournal.error('COPY_FILE', originalError);
                                } catch (ignoredLogError) {}
                            }

                            /**
                             * Копирует исходный файл в новый путь через отдельную временную папку и проверяет промежуточную и итоговую
                             * копии побайтно. Проверяет отсутствие конечного файла перед копированием, очищает служебную папку и не
                             * удаляет источник.
                             */
                            function copy(source, dest) {
                                if (!source.exists) throw MTUI.prefix(Error('Source missing: ' + source.fsName), 'Source missing: ', 'Исходный файл отсутствует: ');
                                if (dest.exists) throw MTUI.prefix(Error('File already exists: ' + dest.fsName), 'File already exists: ', 'Файл уже существует: ');
                                var dir = tempFolder(dest.parent),
                                    stage = new File(dir.fullName + '/' + dest.name);
                                try {
                                    MTEditProgress.update(MTUI.text('Copying to temporary file', 'Копирование во временный файл'), 0, 5, stage, true);
                                    if (!source.copy(stage.fullName)) throw MTUI.prefix(Error('Copy failed: ' + source.fsName + ' -> ' +
                                        stage.fsName + '\n' + source.error), 'Copy failed: ', 'Не удалось скопировать файл: ');
                                    MTEditProgress.update(MTUI.text('Verifying temporary copy', 'Побайтная проверка временной копии'), 1, 5, stage, true);
                                    if (!sameBytes(source, stage)) throw MTUI.prefix(Error('Copy verification failed: ' + source.fsName), 'Copy verification failed: ', 'Проверка копии не пройдена: ');
                                    // Copy to a never-used destination only. Verify both before relinking.
                                    if (new File(dest.fullName).exists) throw MTUI.prefix(Error('Destination appeared: ' + dest.fsName), 'Destination appeared: ', 'Результирующий файл появился во время копирования: ');
                                    MTEditProgress.update(MTUI.text('Writing independent copy', 'Запись отдельной копии'), 2, 5, dest, true);
                                    if (!stage.copy(dest.fullName)) throw MTUI.prefix(Error('Copy failed: ' + stage.fsName + ' -> ' + dest.fsName + '\n' + stage.error), 'Copy failed: ', 'Не удалось скопировать файл: ');
                                    MTEditProgress.update(MTUI.text('Verifying written copy', 'Побайтная проверка записанной копии'), 3, 5, dest, true);
                                    if (!sameBytes(stage, dest)) throw MTUI.prefix(Error('Copy verification failed: ' + dest.fsName), 'Copy verification failed: ', 'Проверка копии не пройдена: ');
                                } catch (LogCopyError) {
                                    logCopyFailure(source, stage, dest, LogCopyError);
                                    throw LogCopyError;
                                } finally {
                                    MTEditProgress.update(MTUI.text('Removing temporary copy files', 'Удаление временных файлов копирования'), 0, 0, dir, true);
                                    if (stage.exists) stage.remove();
                                    dir.remove();
                                }
                                MTEditProgress.update(MTUI.text('Independent copy created', 'Отдельная копия создана'), 5, 5, dest, true);
                                return dest;
                            }

                            /**
                             * Предлагает выбор из записей label/value и возвращает значение выбранной строки. Для одного варианта не
                             * открывает диалог, при отмене возвращает null.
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
                             * Выбирает папку по наибольшему числу размещений связанных файлов Eqn в документе, затем ширину номера по
                             * наиболее частым именам файлов этой папки. При равенстве предлагает выбор; возвращает folder, width и max
                             * либо отменяет операцию при отмене выбора.
                             */
                            function majority(links, tr, progressUI) {
                                var folders = {},
                                    i, l, f, m, k, best = 0,
                                    choices = [],
                                    r, linkedMax = '0';
                                if (progressUI) progressUI.step(tr('Choosing destination folder', 'Определение папки назначения'), 0, links.length, undefined, true);
                                for (i = 0; i < links.length; i++) {
                                    if (progressUI) progressUI.step(tr('Choosing destination folder', 'Определение папки назначения'), i, links.length);
                                    l = links[i];
                                    if (l.status === LinkStatus.LINK_EMBEDDED) continue;
                                    try {
                                        f = new File(l.filePath);
                                        m = eq(f);
                                        if (!m) continue;
                                        k = '$' + path(f.parent);
                                        if (!folders[k]) folders[k] = {
                                            folder: f.parent,
                                            count: 0,
                                            linkedMax: '0'
                                        };
                                        // Missing Eqn files reserve their linked numbers too.
                                        if (cmp(m[1], folders[k].linkedMax) > 0) folders[k].linkedMax = norm(m[1]);
                                        folders[k].count++;
                                    } catch (_) {}
                                }
                                if (progressUI) progressUI.step(tr('Choosing destination folder', 'Определение папки назначения'), links.length, links.length, undefined, true);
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
                                     * Сортирует равноправные варианты папок по тексту label для устойчивого порядка диалога. Возвращает -1, если
                                     * первый label меньше второго, иначе 1.
                                     */
                                    function(a, b) {
                                        return a.label < b.label ? -1 : 1;
                                    });
                                if (progressUI) progressUI.close();
                                f = choose(choices, tr('Choose the destination folder (equal counts)',
                                    'Выберите папку назначения (одинаковое число размещений)'));
                                if (!f) cancelled(tr('Cancelled while choosing the destination folder.',
                                    'Отменено при выборе папки назначения.'));
                                if (!f.exists) throw Error(tr('The chosen folder is unavailable: ',
                                    'Выбранная папка недоступна: ') + f.fsName);
                                // Keep the chosen Folder value and the original voting rules.
                                for (k in folders)
                                    if (folders.hasOwnProperty(k) && folders[k].folder === f) {
                                        linkedMax = folders[k].linkedMax;
                                        break;
                                    }
                                r = scan(f, progressUI);
                                if (cmp(linkedMax, r.max) > 0) r.max = linkedMax;
                                best = 0;
                                choices = [];
                                for (k in r.widths)
                                    if (r.widths.hasOwnProperty(k)) best = Math.max(best, r.widths[k]);
                                for (k in r.widths)
                                    if (r.widths.hasOwnProperty(k) && r.widths[k] === best) choices.push({
                                        value: Number(k.substr(1)),
                                        label: 'Eqn' + padded('1', Number(k.substr(1))) + ' (' + best + ')'
                                    });
                                if (!choices.length) { // Missing source files still contribute to folder voting; infer width from their links.
                                    throw Error(tr('No Eqn files are available in the chosen folder.',
                                        'В выбранной папке нет доступных файлов Eqn.'));
                                }
                                choices.sort(
                                    /**
                                     * Сортирует варианты ширины номера по числовому value по возрастанию. Используется перед диалогом выбора маски
                                     * имени.
                                     */
                                    function(a, b) {
                                        return a.value - b.value;
                                    });
                                if (progressUI) progressUI.close();
                                var width = choose(choices, tr('Choose the number format (equal counts)',
                                    'Выберите длину номера (одинаковое число файлов)'));
                                if (width === null) cancelled(tr('Cancelled while choosing the number format.',
                                    'Отменено при выборе длины номера.'));
                                return {
                                    folder: f,
                                    width: width,
                                    max: r.max
                                };
                            }

                            /**
                             * Находит свободное имя Eqn со следующим номером после state.max и выбранным расширением. Сохраняет новый
                             * максимум в state и возвращает File, не создавая его.
                             */
                            function allocate(state, ext) {
                                var n = inc(state.max),
                                    f;
                                while (true) {
                                    f = new File(state.folder.fullName + '/Eqn' + padded(n, state.width) + '.' + ext);
                                    if (!f.exists && !new Folder(f.fullName).exists) break;
                                    n = inc(n);
                                }
                                state.max = n;
                                return f;
                            }
                            return {
                                allocate: allocate,
                                binary: binary,
                                copy: copy,
                                eq: eq,
                                majority: majority,
                                path: path,
                                sameBytes: sameBytes
                            };
                        })();

                    /**
                     * Безопасно получает имя конструктора DOM-объекта. При невозможности чтения возвращает пустую строку для
                     * дальнейшей проверки типа.
                     */
                    function kind(o) {
                        try {
                            return o.constructor.name;
                        } catch (_) {
                            return '';
                        }
                    }

                    /**
                     * Проверяет отсутствие null/undefined и явного isValid=false. Это предварительная проверка доступности, а не
                     * проверка всех свойств DOM-объекта.
                     */
                    function valid(o) {
                        return o !== null && o !== undefined && o.isValid !== false;
                    }

                    /**
                     * Разрешает DOM-спецификатор через getElements()[0], если метод имеется. В противном случае возвращает сам
                     * объект.
                     */
                    function concrete(o) {
                        return o.getElements ? o.getElements()[0] : o;
                    }

                    /**
                     * Читает необязательное свойство DOM-объекта и возвращает null при исключении. Позволяет проверять свойства
                     * объектов разных типов без аварийного завершения обхода.
                     */
                    function optional(o, name) {
                        try {
                            return o[name];
                        } catch (_) {
                            return null;
                        }
                    }

                    /**
                     * Ищет текстовую привязку объекта или его родительской группы по цепочке parent. Возвращает корневой
                     * привязанный объект и Character либо null для объекта страницы; подъём ограничен ста шагами.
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

                    // Windows directory rename cannot replace an existing directory. Each contender

                    /**
                     * Резервирует MTGate.lock атомарным переименованием отдельной папки-кандидата и записывает RequestId в
                     * Owner.txt. При занятой блокировке прекращает запуск, при отказе записи владельца удаляет только свою
                     * созданную блокировку.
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

                    function releaseRequestLock(id) {
                        var folder = new Folder(gateFolder.fullName + '/MTGate.lock'),
                            owner = new File(folder.fullName + '/Owner.txt');
                        if (!owner.exists || MTSettings.readText(owner).replace(/^\s+|\s+$/g, '') !== id)
                            throw MTUI.prefix(Error('Request lock owner mismatch; lock retained'), 'Request lock owner mismatch; lock retained', 'Владелец блокировки запроса не совпадает; блокировка сохранена');
                        if (!owner.remove() || !folder.remove()) throw MTUI.prefix(Error('Cannot release MTGate.lock'), 'Cannot release MTGate.lock', 'Не удалось снять блокировку MTGate.lock');
                    }

                    // Finish a proven pre-start cancellation locally: COM may be unavailable.

                    /**
                     * Повторно вызывает соответствующий Process для подтверждённой отмены до старта или недоставленной сохранённой
                     * квитанции. Проверяет тип, запрос, сеанс и путь обработчика, передаёт RequestId через scriptArgs и doScript,
                     * затем требует окончательного Processing.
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
                        if (isConvert && FSO.path(findCallback) === FSO.path(new File(mtIsCS4
                            ? cs4CallbackPath(p)
                            : get(p, 'Context', 'CallbackScript', true))))
                            callback = findCallback;
                        if (!callback.exists || FSO.path(callback) !== FSO.path(new File(mtIsCS4
                            ? cs4CallbackPath(p)
                            : get(p, 'Context', 'CallbackScript', true))))
                            throw MTUI.prefix(Error('Previous callback path mismatch or missing handler'), 'Previous callback path mismatch or missing handler', 'Путь предыдущего обработчика не совпадает или обработчик отсутствует');
                        app.scriptArgs.save();
                        try {
                            app.scriptArgs.setValue('MTGateCC.RequestId', id);
                            app.doScript(callback, ScriptLanguage.JAVASCRIPT, [id]);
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

                    /** Подготавливает нативный CallbackScript (fsName) к созданию File в CS4. */
                    function cs4CallbackPath(p) {
                        return get(p, 'Context', 'CallbackScript', true).replace(/%/g, '%25');
                    }

                    /**
                     * Завершает допустимое восстановление предыдущего запроса и отклоняет новый запуск, пока pending или
                     * Processing не завершены. Отдельно признаёт подтверждённую отмену Edit до запуска редактора без изменения
                     * документа.
                     */
                    function ensureIdle(state) {
                        if (!state.pending && requestState.isComplete(iniFile)) return;
                        var p = iniFile.exists ? readProtocol() : null,
                            id = '',
                            processing = '';
                        if (p) {
                            p = recoverPrevious(state, false, p);
                            id = get(p, 'Command', 'RequestId', true);
                            processing = get(p, 'Processing', 'Status', true);
                            if (get(p, 'Command', 'ProtocolVersion', true) !== '1') throw MTUI.prefix(Error('Unsupported MTGate protocol'), 'Unsupported MTGate protocol', 'Неподдерживаемый протокол MTGate');
                            // COM may be unavailable: acknowledge a proven cancellation BEFORE MathType,
                            // without invoking a callback or changing the document. The EXE has released its lock.
                            if (/^(EditEquation|0)$/i.test(get(p, 'Command', 'Type', false)) &&
                                get(p, 'Result', 'Status', false) === 'Cancelled' &&
                                get(p, 'Result', 'ErrorCode', false) === 'CancelledBeforeStart' &&
                                get(p, 'Result', 'Changed', false) === '0' &&
                                get(p, 'Result', 'RequestId', false) === id && get(p, 'Processing', 'RequestId', false) === id &&
                                /^(Waiting|Cancelled)$/.test(processing)) {
                                if (state.pending && (state.pending.id !== id || state.pending.iniPath !== iniFile.fsName ||
                                        get(p, 'Context', 'SessionId', true) !== state.id)) throw Error(
                                    'Cancelled request context mismatch');
                                var report = get(p, 'Result', 'Message', false),
                                    values = {
                                        Status: 'Cancelled',
                                        LinkUpdated: '0',
                                        LayoutApplied: '0',
                                        Message: oneLine(report),
                                        CompletedUTC: get(p, 'Result', 'CompletedUTC', false) || utcNow()
                                    };
                                if (processing === 'Waiting') processingWrite(id, values);
                                if (state.pending) rememberCompleted(state, id, {
                                    report: report,
                                    iniPath: iniFile.fsName,
                                    values: values
                                });
                                processing = 'Cancelled';
                                audit('OK', 'CANCELLED_BEFORE_START', iniFile.fsName, 'RequestId=' + id +
                                    '; previous context released');
                            }
                        }
                        if (state.pending) throw Error(tr(
                            'The previous edit request is still pending. Finish it before starting another.',
                            'Предыдущий запрос редактирования ещё не завершён. Сначала завершите его обработку.'));
                        if (!p) return;
                        var noCallback = processing === 'NotRequired' && get(p, 'Context', 'CallbackScript', false) === '' &&
                            /^(Succeeded|Failed|Cancelled)$/i.test(get(p, 'Result', 'Status', true)) && get(p, 'Result',
                                'RequestId', true) === id;
                        if (get(p, 'Processing', 'RequestId', true) !== id || (!terminal(processing) && !noCallback))
                            throw Error(tr('MTGate.ini contains an unfinished request: ',
                                'MTGate.ini содержит незавершённый запрос: ') + id);
                    }

                    /**
                     * Проверяет имя Eqn с цифровым номером, двоичный контейнер MTEF и соответствие его типа расширению файла.
                     * Записывает этап и результат проверки и возвращает распознанное расширение.
                     * Регистрирует проверяемый исходный файл, чтобы ошибка контейнера сохранялась вместе с его данными.
                     */
                    function checkedEquation(file) {
                        
                        audit('BEGIN', 'CHECK_EQUATION', file.fsName, 'Eqn<digits> + MTEF');
                        if (!FSO.eq(file)) throw Error(tr('The file name must match Eqn<digits>.eps/.wmf/.gif: ',
                            'Имя файла должно соответствовать Eqn<цифры>.eps/.wmf/.gif: ') + file.fsName);
                        var check = mtFileTools().inspect(FSO.binary(file), false, file.fsName);
                        if (!check.extension) throw Error(tr('No native MTEF equation data found: ',
                            'Не найдены данные формулы MTEF: ') + file.fsName + '\n' + check.reason);
                        if (check.extension !== file.name.split('.').pop().toLowerCase()) throw Error(tr(
                            'Content/extension mismatch: ', 'Содержимое не соответствует расширению: ') + file.fsName);
                        audit('OK', 'CHECK_MTEF', file.fsName, check.reason + '; format=' + check.extension);
                        return check.extension;
                    }

                    /**
                     * Заново получает единственную графику и её файловую связь из сохранённого фрейма. Обновляет target.frame,
                     * target.graphic и target.link после операций, способных заменить нативные объекты.
                     */
                    function refreshTarget(target) {
                        var frame = concrete(target.frame);
                        if (!valid(frame) || frame.graphics.length !== 1) throw MTUI.prefix(Error('Equation frame unavailable'), 'Equation frame unavailable', 'Фрейм формулы недоступен');
                        var graphic = concrete(frame.graphics.item(0));
                        if (!valid(graphic)) throw MTUI.prefix(Error('Equation graphic unavailable'), 'Equation graphic unavailable', 'Изображение формулы недоступно');
                        var link = graphic.itemLink;
                        if (!valid(link)) throw MTUI.prefix(Error('Equation link unavailable'), 'Equation link unavailable', 'Связь формулы недоступна');
                        target.frame = frame;
                        target.graphic = graphic;
                        target.link = link;
                        return link;
                    }

                    /** Проверяет актуальную связь до копирования или перепривязки, без чтения файла и MTEF. */
                    function sourceLink(target) {
                        var link = refreshTarget(target);
                        if (mtIsCS4
                                ? MTCS4DocumentId(documentOf(target.frame), true) !== cs4DocumentId
                                : !sameText(documentOf(target.frame).id, doc.id)) throw Error(tr(
                            'The equation belongs to a different document.',
                            'Формула относится к другой публикации.'));
                        if (link.status === LinkStatus.LINK_EMBEDDED ||
                            FSO.path(new File(link.filePath)) !== FSO.path(target.file)) throw Error(tr(
                            'The source link changed. Run MT-EditEq again.',
                            'Исходная связь изменилась. Запустите MT-EditEq снова.'));
                        if (!target.file.exists) throw Error(tr('Equation file not found: ',
                            'Не найден файл формулы: ') + target.file.fsName);
                        return link;
                    }

                    // Relink now, before starting MTGate. Roll back only a failed relink itself.

                    function connectCopy(target, copy) {
                        var original = target.file,
                            l, detail, restored = false;
                        audit('BEGIN', 'RELINK_COPY', original.fsName, copy.fsName);
                        // A changed source is not our failed relink: do not roll it back.
                        l = sourceLink(target);
                        try {
                            l.relink(copy);
                            l = refreshTarget(target);
                            l.update();
                            l = refreshTarget(target);
                            if (!valid(l) || l.status !== LinkStatus.NORMAL || FSO.path(new File(l.filePath)) !== FSO.path(copy))
                                throw Error(tr('Copy link verification failed.', 'Не прошла проверка связи с копией.'));
                            target.link = l;
                        } catch (e) {
                            MTJournal.error('RELINK_COPY', e);
                            detail = errorText(e);
                            try {
                                l = refreshTarget(target);
                                l.relink(original);
                                l = refreshTarget(target);
                                l.update();
                                l = refreshTarget(target);
                                restored = valid(l) && l.status === LinkStatus.NORMAL && FSO.path(new File(l.filePath)) === FSO.path(original);
                                if (!restored) throw MTUI.prefix(Error('Original link verification failed'), 'Original link verification failed', 'Проверка исходной связи не пройдена');
                                target.link = l;
                                if (log) log.attempt('OK', 'RESTORE_LINK', original.fsName,
                                    'Восстановлена после ошибки подключения копии');
                            } catch (rollback) {
                                MTJournal.error('RESTORE_LINK', rollback);
                                detail += '\n' + tr('Link restoration failed: ', 'Ошибка восстановления связи: ') + errorText(
                                    rollback);
                            }
                            throw Error(detail + '\n' + (restored ? tr('Original link restored.', 'Исходная связь восстановлена.') :
                                tr('Check the link manually.', 'Проверьте связь вручную.')) + '\n' + tr('Recovery copy: ',
                                'Копия для восстановления: ') + copy.fsName);
                        }
                    }

                    function main() {

                        var state, request, target, copied = null,
                            written = false,
                            launched = false,
                            separated = false,
                            id = '',
                            pending;
                        var ownsLock = false, cancellationReport = null;
                        var outcome = 'FAILED',
                            operation = 'START',
                            originalPath = '',
                            editFile = null,
                            detail = '',
                            logProblem = '';
                        try {
                            operation = 'PROFILE_CHECK';
                            MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
                            operation = 'START';
                            MTEditProgress.step(MTUI.text('Checking document and opening logs', 'Проверка публикации и открытие журналов'), 0, 0, undefined, true);
                            if (!app.documents.length) throw Error(tr('Open a document first. Nothing was changed.',
                                'Сначала откройте публикацию. Изменений нет.'));
                            doc = app.activeDocument;
                            if (mtIsCS4) {
                                // Единственный раз регистрируем исходный экземпляр. При
                                // неоднозначном выборе прерываемся до любых изменений вёрстки.
                                cs4DocumentId = MTCS4DocumentId(doc);
                            }
                            MTJournal.bind(doc);
                            log = MTLog.open(doc, 'MT-EditEq.jsx', String($.fileName));
                            MTEditProgress.step(MTUI.text('Loading settings', 'Загрузка настроек'), 0, 0, undefined, true);
                            operation = 'SETTINGS';
                            settings = loadSettings(doc);
                            ru = settings.myLanguage === 'Russian';
                            audit('OK', operation, doc.name, 'CheckDuplicates=' + (settings.myDoubleFlag ? '1' : '0'));
                            var exe = new File(gateFolder.fullName + '/MTGateCC.exe'),
                                callback = new File(scriptFolder.fullName + '/MT-EditEqProcess.jsx');
                            operation = 'CHECK_EXECUTABLE';
                            MTEditProgress.step(MTUI.text('Checking MTGate and result handler', 'Проверка MTGate и обработчика результата'), 0, 0, exe, true);
                            if (!exe.exists) throw Error(tr('MTGateCC.exe not found: ', 'MTGateCC.exe не найден: ') + exe.fsName);
                            if (!callback.exists) throw Error(tr('Result handler not found: ',
                                'Не найден обработчик результата: ') + callback.fsName);
                            audit('OK', operation, exe.fsName, callback.fsName);
                            MTEditProgress.step(MTUI.text('Checking previous request', 'Проверка предыдущего запроса'), 0, 0, undefined, true);
                            operation = 'CHECK_PENDING';
                            state = session(true);
                            // В CS4 нет фоновых IdleTask. Подтверждаем готовую отмену
                            // предыдущего Convert до получения блокировки новым запросом.
                            if (mtIsCS4 && typeof state.checkCS4ConvertCancellation === 'function') {
                                state.checkCS4ConvertCancellation();
                            }
                            
                            id = token();
                            acquireRequestLock(id);
                            ownsLock = true;
                            ensureIdle(state);
                            audit('OK', operation, iniFile.fsName, 'Нет незавершённого запроса');
                            MTEditProgress.step(MTUI.text('Checking selected equation (MTFileTools)', 'Проверка выбранной формулы (MTFileTools)'), 0, 0, undefined, true);
                            operation = 'CHECK_SELECTION';
                            target = findSelection();

                            if (mtIsCS4
                                    ? MTCS4DocumentId(documentOf(target.frame), true) !== cs4DocumentId
                                    : !sameText(documentOf(target.frame).id, doc.id)) throw Error(tr(
                                'The equation belongs to a different document.',
                                'Формула относится к другой публикации.'));
                            originalPath = target.file.fsName;
                            editFile = target.file;
                            
                            audit('OK', operation, originalPath, 'graphic.id=' + target.graphic.id + '; link.id=' + target.link.id);
                            var links, count = 0,
                                i, allocation, ext, sourceKey;
                            if (settings.myDoubleFlag) {
                                operation = 'CHECK_DUPLICATES';
                                MTEditProgress.step(MTUI.text('Reading document links', 'Получение связей документа'), 0, 0, undefined, true);
                                links = doc.links.length ? doc.links.everyItem().getElements() : [];
                                sourceKey = FSO.path(target.file);
                                MTEditProgress.step(MTUI.text('Checking duplicate placements', 'Проверка повторных размещений'), 0, links.length, undefined, true);
                                for (i = 0; i < links.length; i++) {
                                    
                                    if (!valid(links[i])) throw Error(tr('A link became unavailable during duplicate checking.',
                                        'Связь стала недоступна при проверке повторов.'));
                                    if (links[i].status !== LinkStatus.LINK_EMBEDDED && FSO.path(new File(links[i].filePath)) ===
                                        sourceKey) count++;
                                    MTEditProgress.step(MTUI.text('Checking duplicate placements', 'Проверка повторных размещений'), i + 1, links.length);
                                }
                                MTEditProgress.step(MTUI.text('Checking duplicate placements', 'Проверка повторных размещений'), links.length, links.length, undefined, true);
                                audit('OK', operation, originalPath, 'placements=' + count);
                                if (count > 1) {
                                    operation = 'CHOOSE_DESTINATION';
                                    allocation = FSO.majority(links, tr, MTEditProgress);
                                    links = null;
                                    if (!allocation) throw Error(tr('Unable to determine the destination and numbering format.',
                                        'Не удалось определить папку и шаблон номера для отдельной копии.'));
                                    // The folder chooser may have been open for a while: reread the source before copying.
                                    MTEditProgress.step(MTUI.text('Checking source equation (MTFileTools)', 'Проверка исходной формулы (MTFileTools)'), 0, 0, target.file, true);
                                    operation = 'CHECK_MTEF';
                                    ext = checkedEquation(target.file);
                                    operation = 'COPY';
                                    MTEditProgress.step(MTUI.text('Allocating copy filename', 'Подбор имени отдельной копии'), 0, 0, allocation.folder, true);
                                    copied = FSO.allocate(allocation, ext);
                                    allocation = null;
                                    audit('BEGIN', operation, originalPath, copied.fsName);
                                    MTEditProgress.step(MTUI.text('Creating an independent copy', 'Создание отдельной копии'), 0, 0, copied, true);
                                    sourceLink(target);
                                    FSO.copy(target.file, copied);
                                    MTEditProgress.step(MTUI.text('Checking copied equation (MTFileTools)', 'Проверка копии формулы (MTFileTools)'), 0, 0, copied, true);
                                    checkedEquation(copied);
                                    MTEditProgress.step(MTUI.text('Comparing source and copy', 'Побайтная проверка копии'), 0, 0, copied, true);
                                    if (!FSO.sameBytes(target.file, copied)) throw Error(tr('The source changed while copying.',
                                        'Исходный файл изменился во время копирования.'));
                                    audit('OK', operation, originalPath, copied.fsName + '; byte verification passed');
                                    MTEditProgress.step(MTUI.text('Relinking independent copy', 'Подключение отдельной копии'), 0, 0, copied, true);
                                    operation = 'RELINK_COPY';
                                    connectCopy(target, copied);
                                    separated = true;
                                    editFile = copied;
                                    audit('OK', operation, originalPath, copied.fsName + '; link.id=' + target.link.id +
                                        '; разделение сохранится при отмене редактирования');
                                }
                            } else audit('SKIP', 'CHECK_DUPLICATES', originalPath, 'CheckDuplicates=0');
                            links = null;
                            MTEditProgress.step(MTUI.text('Final equation check (MTFileTools)', 'Итоговая проверка формулы (MTFileTools)'), 0, 0, editFile, true);
                            operation = 'CHECK_MTEF';
                            checkedEquation(editFile);
                            // No more native inspections: release cached source bytes and MTEF reports.
                            mtNativeAdapter = null;
                            MTEditProgress.step(MTUI.text('Preparing MTGate request', 'Подготовка запроса MTGate'), 0, 0, editFile, true);
                            // The Process validates sourcePath against the CURRENT link.
                            // Both paths point to the already attached copy. isolated=false means no DEFERRED relink.
                            // The physical pre-separation source remains available in originalPath/IsolationSourcePath.
                            pending = {
                                id: id,
                                iniPath: iniFile.fsName,
                                document: doc,
                                frame: target.frame,
                                graphic: target.graphic,
                                linkId: target.link.id,
                                sourcePath: editFile.fsName,
                                editPath: editFile.fsName,
                                isolated: false,
                                originalPath: originalPath,
                                separated: separated,
                                stage: 'waiting'
                            };
                            // У CS4 нет Document.id. Сохраняем ключ открытого документа
                            // в памяти движка и передаём его же в INI для проверки callback.
                            if (mtIsCS4) {
                                pending.documentId = cs4DocumentId;
                            }
                            request = {
                                Command: {
                                    ProtocolVersion: '1',
                                    RequestId: id,
                                    Type: 'EditEquation',
                                    CreatedUTC: utcNow()
                                },
                                Context: {
                                    EquationPath: editFile.fsName,
                                    OriginalEquationPath: editFile.fsName,
                                    IsolatedCopy: separated ? '1' : '0',
                                    IsolationSourcePath: originalPath,
                                    DocumentId: mtIsCS4 ? pending.documentId : doc.id,
                                    DocumentName: doc.name,
                                    DocumentPath: doc.fullName.fsName,
                                    FrameId: target.frame.id,
                                    GraphicId: target.graphic.id,
                                    LinkId: target.link.id,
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
                                    Changed: '0',
                                    ErrorCode: '',
                                    Message: '',
                                    DetailCount: '0',
                                    CompletedUTC: ''
                                },
                                Processing: {
                                    RequestId: id,
                                    Status: 'Waiting',
                                    LinkUpdated: '0',
                                    LayoutApplied: '0',
                                    Message: '',
                                    CompletedUTC: ''
                                }
                            };
                            
                            target = null;
                            
                            operation = 'WRITE_REQUEST';
                            audit('BEGIN', operation, iniFile.fsName, 'RequestId=' + id + '; EquationPath=' + editFile.fsName);
                            
                            MTEditProgress.step(MTUI.text('Writing MTGate request', 'Запись запроса MTGate'), 0, 0, iniFile, true);
                            // Publish and launch as one step so an accepted cancellation cannot strand a request.
                            MTEditProgress.finishPreparation();
                            writeRequest(request);
                            written = true;
                            state.pending = pending;
                            request = null;
                            pending = null;
                            
                            audit('OK', operation, iniFile.fsName, 'RequestId=' + id);
                            operation = 'LAUNCH';
                            audit('BEGIN', operation, exe.fsName, 'RequestId=' + id + '; EquationPath=' + editFile.fsName);
                            MTEditProgress.update(MTUI.text('Starting MTGateCC', 'Запуск MTGateCC'), 0, 0, exe, true);
                            MTEditProgress.close();
                            if (!exe.execute()) throw Error(tr('The operating system could not start MTGateCC.exe.',
                                'Операционная система не смогла запустить MTGateCC.exe.') + '\n' + exe.error);
                            launched = true;
                            outcome = 'LAUNCHED';
                            audit('OK', operation, exe.fsName, 'RequestId=' + id + '; результат редактирования ожидается');
                            // Return to InDesign now; a modal success report would hold this script open.
                        } catch (e) {
                            mtNativeAdapter = null;
                            links = null;
                            allocation = null;
                            request = null;
                            pending = null;
                            target = null;
                            MTEditProgress.close();
                            try {
                                if (e && e.mtCancelled) MTJournal.write('CANCEL', operation, '', e);
                                else MTJournal.error(operation, e);
                            } catch (ignoredLogError) {}
                            detail = errorText(e);
                            if (e.mtCancelled) outcome = 'CANCELLED';
                            if (written && !launched) {
                                var receipt = {
                                    report: detail,
                                    iniPath: iniFile.fsName,
                                    values: {
                                        Status: 'LaunchFailed',
                                        LinkUpdated: '0',
                                        LayoutApplied: '0',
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
                                        'Resolve the INI write error and run MT-EditEqProcess in this InDesign session to record LaunchFailed.',
                                        'Устраните ошибку записи INI и запустите MT-EditEqProcess в этом сеансе InDesign для записи LaunchFailed.'
                                        );
                                }
                            }
                            if (separated) detail += tr('\nThe link remains attached to the independent copy: ',
                                '\nСвязь остаётся подключённой к отдельной копии: ') + copied.fsName;
                            else if (copied && copied.exists) detail += tr('\nThe copy was retained: ', '\nКопия сохранена: ') +
                                copied.fsName;
                            if (log) logProblem = log.attempt(e.mtCancelled ? 'CANCEL' : 'ERROR', operation, editFile ? editFile.fsName : doc.name, 'RequestId=' + id + '\n' + detail);
                            if (logProblem && !e.mtLogFailure) detail += '\n' + logProblem;
                            // Expose startupMessage location/failures without changing the operation result.
                            try {
                                var logPath = MTJournal.path();
                                
                                if (logPath) detail += MTUI.text('\nLog: ', '\nЖурнал: ') + logPath;
                                
                            } catch (ignoredLogReport) {}
                            var report = (launched ? tr(
                                    'MTGateCC.exe is already running. An error occurred after launch; the request remains pending.\n',
                                    'MTGateCC.exe уже запущен. Ошибка возникла после запуска; запрос остаётся активным.\n'
                                    ) :
                                tr('Editing was not started.\n', 'Редактирование не запущено.\n')) + detail;
                            if (e.mtCancelled) cancellationReport = {text: report, bad: !!logProblem};
                            else message(report, true, 'error');
                        } finally {
                            mtNativeAdapter = null;
                            MTEditProgress.close();
                            if (ownsLock && !launched) {
                                try {
                                    releaseRequestLock(id);
                                } catch (lockError) {
                                    MTJournal.error('RELEASE_REQUEST_LOCK', lockError);
                                    message(errorText(lockError), true);
                                }
                            }
                            if (log) {
                                logProblem = log.attempt('END', 'RUN', doc.name, 'result=' + outcome + '; launched=' + (launched ?
                                    '1' : '0') + '; separated=' + (separated ? '1' : '0') + '; RequestId=' + id);
                                if (logProblem && !detail) message(logProblem, true);
                            }
                        }
                        if (cancellationReport) message(cancellationReport.text, cancellationReport.bad,
                            cancellationReport.bad ? 'error' : 'info');
                    }

                    main();

                })(typeof arguments !== "undefined" ? arguments : []);
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            try { MTJournal.finish(); }
            finally { MTEditProgress.close(); }
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

