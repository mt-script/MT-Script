/*
MT-ClearDoubleLinks.jsx — 11 October 2026. Standalone ExtendScript (ES3).
Only external links named Eqn<digits>.eps/.wmf/.gif are processed.
The first placement keeps its file; each further placement gets one new copy.
Destination voting and number-width voting follow the original clear operation.
Only names, paths and file-operation metadata are inspected.
Verified copies are retained if relinking fails, for recovery and document undo.
*/
#target "InDesign"
#include "MT-PublicationLog.jsxinc"

(function () {
    // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
    var mtHostVersion = parseFloat(app.version);
    var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;
    var cs4DocumentVerified = false;


function MTCreateUI(folder) {
    var pairs = [], api = {ru: false, language: 'English', progressEnabled: true};
    function safe(value) { try { return value === null || value === undefined ? '' : String(value); } catch (ignored) { return ''; } }
    function property(value, key) { try { return value && value[key]; } catch (ignored) { return undefined; } }
    function choose(value) {
        api.ru = /^(Russian|ru)$/i.test(safe(value).replace(/^\s+|\s+$/g, ''));
        api.language = api.ru ? 'Russian' : 'English';
    }
    function loadFolder(parent, progressOnly) {
        if (!progressOnly) choose('English');
        if (!parent) return api.language;
        var file, opened = false, raw = '', problem = '', i, section = '', m, value, lines, text = '', start = 0, little;
        var progressValue = '';
        try {
            if (!progressOnly || !parent.fullName)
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
                m = /^\s*(Language|ShowProgress)\s*=\s*(.*?)\s*$/i.exec(lines[i]);
                if (m) {
                    value = m[2];
                    if (value.length > 1 && ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
                        (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'"))) value = value.substring(1, value.length - 1);
                    if (m[1].toLowerCase() === 'showprogress') progressValue = value;
                    else if (!progressOnly) choose(value);
                }
            }
            // Retain compatibility with the existing 18-line settings format.
            if (!section && lines.length > 14 && /^(PC|Mac)$/i.test(lines[13].replace(/^\s+|\s+$/g, ''))) {
                if (!progressOnly) choose(lines[14]);
                progressValue = lines[7];
            }
        } catch (ignoredRead) {
            progressValue = '';
            if (!progressOnly) choose('English');
        } finally {
            if (opened) {
                try { if (!file.close()) progressValue = null; }
                catch (ignoredClose) { progressValue = null; }
                if (progressValue === null && !progressOnly) choose('English');
            }
        }
        if (/^\s*(?:1|true)\s*$/i.test(progressValue)) api.progressEnabled = true;
        else if (/^\s*(?:0|false)\s*$/i.test(progressValue)) api.progressEnabled = false;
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

    var title = 'MT-ClearDoubleLinks';
    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
    try { ru = app.locale === Locale.RUSSIAN_LOCALE; } catch (ignoredLocale) {}
    ru = MTUI.ru;

    var doc = null, errors = [], remainingRows = [];
    var total = 0, done = 0, external = 0, embedded = 0;
    var remaining = null, unknown = 0, outcome = 'OK', progressProblem = '', cancelledInProgress = false;

    function tr(en, rus) { return ru ? rus : en; }

        var MTJournal = (function() {
            var scriptName = 'MT-ClearDoubleLinks.jsx';
            var logAllows = MTCreatePublicationLogFilter(String($.fileName));
            var documentFolder = '';
            var runId = 'startup';
            var sequence = 0;
            var writingLog = false;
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
                                return true;
                            }
                        } catch (ignoredWrite) {}
                    }
                    return false;
                } finally {
                    writingLog = false;
                }
            }
        
            var api = {
                bind: protect(bind),
                write: protect(write),
                allows: function(level, action) { return logAllows(level, action); },
                errorInfo: protect(errorInfo)
            };
            try {
                runId = string(new Date().getTime()) + '-' + string(Math.floor(Math.random() * 2147483647));
            } catch (ignoredRunId) {}
            return api;
        })();

    function errorText(error) { return MTJournal.errorInfo(error); }

    function uiSubject(subject) {
        if (subject.indexOf('Link ID=') === 0)
            return MTUI.text('Link ID=', 'ID связи=') + subject.substring('Link ID='.length);
        if (subject.indexOf('Link index=') === 0)
            return MTUI.text('Link index=', 'Индекс связи=') + subject.substring('Link index='.length);
        return subject;
    }

    function operationError(action, subject, error) {
        var detail = errorText(error);
        errors.push(uiSubject(subject) + ': ' + MTUI.errorText(error));
        MTJournal.write('ERROR', action, subject, detail);
    }

    var perfStarted = null, perfPhase = '', perfPhaseStarted = 0, perfTimes = {}, choiceMs = 0;

    function measurePhase(name) {
        if (perfStarted === null) return;
        var now = new Date().getTime();
        if (perfPhase) perfTimes[perfPhase] = (perfTimes[perfPhase] || 0) + Math.max(0, now - perfPhaseStarted);
        perfPhase = name;
        perfPhaseStarted = now;
    }

    function reportTiming() {
        if (perfStarted === null) return;
        measurePhase('');
        var name, detail = [
            'status=' + outcome, 'total_ms=' + Math.max(0, perfPhaseStarted - perfStarted),
            'choice_dialog_ms=' + choiceMs, 'candidates=' + total, 'completed=' + done,
            'external=' + external, 'embedded=' + embedded, 'errors=' + errors.length
        ];
        for (name in perfTimes) if (perfTimes.hasOwnProperty(name)) detail.push(name + '_ms=' + perfTimes[name]);
        MTJournal.write('PERF', 'PERF_CLEAR_DOUBLE_LINKS', '', detail.join('; '));
    }

    var progress = (function () {
        var w = null, failed = false, closing = false, lastPaint = 0, cancelRequested = false;

        function close() {
            closing = true;
            if (w) {
                try { w.close(); }
                catch (error) {
                    if (!progressProblem) progressProblem = MTUI.errorText(error);
                    MTJournal.write('WARN', 'PROGRESS_CLOSE', '', errorText(error));
                }
            }
            w = null;
        }

        function update(phase, completed, count, file, force) {
            if (!MTUI.progressEnabled || failed) return;
            var now = new Date().getTime();
            if (w && !force && now >= lastPaint && now - lastPaint < 250) return;
            try {
                if (!w) {
                    closing = false;
                    w = new Window('palette', 'MT-Script', undefined, {closeButton: false});
                    w.orientation = 'column';
                    w.alignChildren = ['fill', 'top'];
                    w.onClose = function () { return closing; };
                    w.phase = w.add('statictext', undefined, '');
                    w.phase.preferredSize = [560, 24];
                    w.file = w.add('statictext', undefined, '');
                    w.file.preferredSize = [560, 22];
                    w.bar = w.add('progressbar', undefined, 0, 0, 1);
                    w.bar.preferredSize = [560, 18];
                    w.count = w.add('statictext', undefined, '');
                    w.count.preferredSize = [560, 22];
                    w.cancel = w.add('button', undefined, tr('Cancel', 'Отмена'));
                    w.cancel.alignment = 'right';
                    w.cancel.onClick = function () { cancelRequested = true; if (w) w.cancel.enabled = false; };
                    w.show();
                }
                var path = file ? file.fsName : '';
                if (path.length > 110) {
                    var first = 38, last = path.length - 71;
                    // Keep both UTF-16 units of a boundary character out of the shortened display.
                    if (path.charCodeAt(first - 1) >= 0xd800 && path.charCodeAt(first - 1) <= 0xdbff &&
                        path.charCodeAt(first) >= 0xdc00 && path.charCodeAt(first) <= 0xdfff) first--;
                    if (path.charCodeAt(last - 1) >= 0xd800 && path.charCodeAt(last - 1) <= 0xdbff &&
                        path.charCodeAt(last) >= 0xdc00 && path.charCodeAt(last) <= 0xdfff) last++;
                    path = path.substr(0, first) + '…' + path.substr(last);
                }
                w.phase.text = phase;
                w.file.text = path;
                w.bar.value = 0;
                w.bar.maxvalue = Math.max(1, count);
                w.bar.value = completed;
                w.bar.visible = true;
                w.count.text = count > 0 ? completed + ' / ' + count : tr('Please wait', 'Пожалуйста, подождите');
                w.update();
                lastPaint = new Date().getTime();
            } catch (error) {
                failed = true;
                progressProblem = MTUI.errorText(error);
                close();
                MTJournal.write('WARN', 'PROGRESS', '', errorText(error));
            }
        }
        function step(phase, completed, count, file, force) {
            update(phase, completed, count, file, force);
            if (cancelRequested) {
                var error = Error(tr('Operation cancelled by the user.', 'Операция отменена пользователем.'));
                error.mtCancelled = true;
                throw error;
            }
        }
        return {step: step, close: close};
    })();

    function equationName(name) {
        return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(File.decode(String(name)));
    }

    // Canonical keys are only for comparison; the original File is kept for rollback.
    function pathKey(file) {
        var path = file.fullName;
        if (file.alias) {
            var resolved = file.resolve();
            if (!resolved) throw MTUI.prefix(Error('Cannot resolve alias: ' + file.fsName), 'Cannot resolve alias: ', 'Не удалось определить путь ярлыка: ');
            path = resolved.fullName;
        }
        if (File.fs !== 'Windows') return path;
        // Fold ASCII and Russian А–Я/Ё in the URI key; preserve all other Unicode bytes.
        return path.toLowerCase().replace(/%d0%(?:81|[9a][0-9a-f])/g, function(letter) {
            return File.encode(File.decode(letter).toLowerCase()).toLowerCase();
        });
    }

    function normalize(number) { return String(number).replace(/^0+(?=\d)/, ''); }

    function compare(a, b) {
        a = normalize(a);
        b = normalize(b);
        return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 : 1));
    }

    function increment(number) {
        var digits = normalize(number).split(''), i = digits.length - 1;
        for (; i >= 0 && digits[i] === '9'; i--) digits[i] = '0';
        if (i < 0) digits.unshift('1');
        else digits[i] = String(Number(digits[i]) + 1);
        return digits.join('');
    }

    function padded(number, width) {
        number = normalize(number);
        while (number.length < width) number = '0' + number;
        return number;
    }

    // This function never updates or relinks a source during analysis.
    function readEquation(link) {
        if (!equationName(link.name)) return null;
        if (!link.isValid) throw MTUI.prefix(Error('Invalid equation link'), 'Invalid equation link', 'Некорректная связь формулы');
        var status = link.status;
        if (status === LinkStatus.LINK_EMBEDDED) return {embedded: true};
        var rawPath = link.filePath;
        if (!rawPath) throw MTUI.prefix(Error('Equation link has no external file path'), 'Equation link has no external file path', 'У связи формулы нет пути к внешнему файлу');
        var file = new File(rawPath), match = equationName(file.name);
        if (!match) return null;
        return {
            link: link,
            file: file,
            key: pathKey(file),
            number: match[1],
            ext: match[2].toLowerCase(),
            status: status,
            subject: 'Link ID=' + link.id + '; ' + file.fsName
        };
    }

    function getLinks(phase) {
        progress.step(phase, 0, 0, null, true);
        return doc.links.length ? doc.links.everyItem().getElements() : [];
    }

    function scanLinks() {
        var links = getLinks(tr('Reading document link list', 'Чтение списка связей публикации'));
        var groups = {}, folders = {}, copies = [];
        var i, record, group, folder, key, vote, repeated;
        var phase = tr('Reading Eqn links', 'Чтение связей Eqn');
        progress.step(phase, 0, links.length, null, true);
        for (i = 0; i < links.length; i++) {
            record = null;
            try {
                record = readEquation(links[i]);
                if (record) {
                    if (record.embedded) embedded++;
                    else {
                        external++;
                        key = '$' + record.key;
                        group = groups[key];
                        repeated = !!group;
                        if (repeated) total++;
                        else group = groups[key] = {exists: record.file.exists};

                        folder = record.file.parent;
                        key = '$' + pathKey(folder);
                        vote = folders[key];
                        if (!vote) vote = folders[key] = {folder: folder, count: 0, linkedMax: '0'};
                        // Missing/inaccessible paths are reserved too, even if they do not vote.
                        if (compare(record.number, vote.linkedMax) > 0) vote.linkedMax = normalize(record.number);

                        if (!group.exists) throw MTUI.prefix(Error('Source missing: ' + record.file.fsName), 'Source missing: ', 'Исходный файл отсутствует: ');
                        if (record.status !== LinkStatus.NORMAL && record.status !== LinkStatus.LINK_OUT_OF_DATE)
                            throw MTUI.prefix(Error('Equation link unavailable: status=' + String(record.status)), 'Equation link unavailable: status=', 'Связь формулы недоступна: статус=');
                        vote.count++;
                        if (repeated) copies.push(record);
                    }
                }
            } catch (error) {
                operationError('SCAN', record && record.subject ? record.subject : 'Link index=' + i, error);
            }
            progress.step(phase, i + 1, links.length);
        }
        progress.step(phase, links.length, links.length, null, true);
        MTJournal.write('INFO', 'SCAN_LINKS', doc.name, 'links=' + links.length + '; external=' + external +
            '; embedded=' + embedded + '; duplicates=' + total + '; availableCopies=' + copies.length);
        return {copies: copies, folders: folders};
    }

    function choose(items, caption) {
        if (items.length === 1) return items[0].value;
        progress.close();
        var w = new Window('dialog', 'MT-Script'), list = w.add('dropdownlist', undefined, []), i;
        for (i = 0; i < items.length; i++) list.add('item', items[i].label);
        list.selection = 0;
        list.preferredSize.width = 620;
        var buttons = w.add('group');
        buttons.add('button', undefined, MTUI.text('OK', 'ОК'), {name: 'ok'});
        buttons.add('button', undefined, tr('Cancel', 'Отмена'), {name: 'cancel'});
        var started = perfStarted === null ? null : new Date().getTime();
        try { return w.show() === 1 ? items[list.selection.index].value : null; }
        finally { if (started !== null) choiceMs += Math.max(0, new Date().getTime() - started); }
    }

    function destination(folders) {
        var key, best = 0, choices = [], selected, folder, files, widths = {};
        var maximum, i, match, width;
        for (key in folders) if (folders.hasOwnProperty(key)) best = Math.max(best, folders[key].count);
        if (!best) throw MTUI.prefix(Error('No available destination folder'), 'No available destination folder', 'Нет доступной папки назначения');
        for (key in folders) if (folders.hasOwnProperty(key) && folders[key].count === best)
            choices.push({value: folders[key], label: folders[key].folder.fsName + ' (' + best + ')'});
        choices.sort(function (a, b) { return a.label < b.label ? -1 : (a.label === b.label ? 0 : 1); });
        selected = choose(choices, tr('Choose destination folder (equal counts)',
            'Выберите папку назначения (одинаковое число размещений)'));
        if (!selected) return null;
        folder = selected.folder;
        if (!folder.exists) throw MTUI.prefix(Error('Destination folder unavailable: ' + folder.fsName), 'Destination folder unavailable: ', 'Папка назначения недоступна: ');
        progress.step(tr('Reading destination folder', 'Чтение папки назначения'), 0, 0, folder, true);
        files = folder.getFiles();
        if (!files) throw MTUI.prefix(Error('Cannot list destination folder: ' + folder.fsName), 'Cannot list destination folder: ', 'Не удалось прочитать список файлов папки назначения: ');
        maximum = selected.linkedMax;
        var phase = tr('Checking Eqn numbering', 'Проверка нумерации Eqn');
        progress.step(phase, 0, files.length, folder, true);
        for (i = 0; i < files.length; i++) {
            if (files[i] instanceof File && (match = equationName(files[i].name))) {
                if (compare(match[1], maximum) > 0) maximum = normalize(match[1]);
                key = '$' + match[1].length;
                widths[key] = (widths[key] || 0) + 1;
            }
            progress.step(phase, i + 1, files.length, files[i]);
        }
        progress.step(phase, files.length, files.length, folder, true);
        files = null;
        choices = [];
        best = 0;
        for (key in widths) if (widths.hasOwnProperty(key)) best = Math.max(best, widths[key]);
        for (key in widths) if (widths.hasOwnProperty(key) && widths[key] === best)
            choices.push({value: Number(key.substr(1)), label: 'Eqn' + padded('1', Number(key.substr(1))) + ' (' + best + ')'});
        if (!choices.length) throw MTUI.prefix(Error('No Eqn files available in destination: ' + folder.fsName), 'No Eqn files available in destination: ', 'В папке назначения нет доступных файлов Eqn: ');
        choices.sort(function (a, b) { return a.value - b.value; });
        width = choose(choices, tr('Choose number width (equal counts)',
            'Выберите длину номера (одинаковое число файлов)'));
        if (width === null) return null;
        return {folder: folder, width: width, max: maximum};
    }

    function allocate(state, ext) {
        var number = increment(state.max), file;
        while (true) {
            file = new File(state.folder.fullName + '/Eqn' + padded(number, state.width) + '.' + ext);
            if (!file.exists && !new Folder(file.fullName).exists) break;
            number = increment(number);
        }
        state.max = number;
        return file;
    }

    function copyFile(source, dest) {
        source = new File(source.fullName);
        if (!source.exists) throw MTUI.prefix(Error('Source missing: ' + source.fsName), 'Source missing: ', 'Исходный файл отсутствует: ');
        if (new File(dest.fullName).exists || new Folder(dest.fullName).exists)
            throw MTUI.prefix(Error('Destination already exists: ' + dest.fsName), 'Destination already exists: ', 'Файл назначения уже существует: ');
        var length = source.length;
        if (!source.copy(dest.fullName)) throw MTUI.prefix(Error('Copy failed: ' + source.fsName + ' -> ' + dest.fsName + '\n' + source.error), 'Copy failed: ', 'Не удалось скопировать: ');
        var created = new File(dest.fullName), refreshedSource = new File(source.fullName);
        if (!created.exists || created.length !== length || !refreshedSource.exists || refreshedSource.length !== length)
            throw MTUI.prefix(Error('Copy verification failed: ' + dest.fsName), 'Copy verification failed: ', 'Не пройдена проверка копии: ');
    }

    function verifyLink(link, expected) {
        if (!link.isValid || link.status === LinkStatus.LINK_EMBEDDED || pathKey(new File(link.filePath)) !== expected)
            throw MTUI.prefix(Error('Link path verification failed'), 'Link path verification failed', 'Не пройдена проверка пути связи');
        if (link.status !== LinkStatus.NORMAL) throw MTUI.prefix(Error('Relinked equation unavailable: status=' + String(link.status)), 'Relinked equation unavailable: status=', 'Перепривязанная формула недоступна: статус=');
    }

    function relinkFile(record, dest) {
        var link = record.link, original = record.file, expected = pathKey(dest);
        try {
            link.relink(dest);
            // Updating is only permitted after assigning this placement its own copy.
            if (link.status === LinkStatus.LINK_OUT_OF_DATE) link.update();
            verifyLink(link, expected);
        } catch (error) {
            var rollbackError = '', uiRollbackError = '', restored = false;
            try {
                // Avoid refreshing the original if relink failed before changing the path.
                if (!link.isValid || pathKey(new File(link.filePath)) !== record.key) {
                    link.relink(original);
                    if (link.status === LinkStatus.LINK_OUT_OF_DATE) link.update();
                }
            } catch (rollback) {
                rollbackError = '\nRollback: ' + errorText(rollback);
                uiRollbackError = MTUI.text('\nRollback: ', '\nОткат: ') + MTUI.errorText(rollback);
            }
            try { restored = link.isValid && link.status !== LinkStatus.LINK_EMBEDDED && pathKey(new File(link.filePath)) === record.key; }
            catch (ignoredCheck) {}
            var visibleError = MTUI.errorText(error) + (restored ?
                MTUI.text('\nOriginal link path restored.', '\nИсходный путь связи восстановлен.') :
                MTUI.text('\nCheck link manually.', '\nПроверьте связь вручную.')) +
                MTUI.text('\nRetained copy: ', '\nСохраненная копия: ') + dest.fsName + uiRollbackError;
            throw MTUI.attach(Error(errorText(error) + (restored ? '\nOriginal link path restored.' : '\nCheck link manually.') +
                '\nRetained copy: ' + dest.fsName + rollbackError), visibleError, visibleError);
        }
    }

    function processCopies(copies, state) {
        var i, planned, current, dest, stage;
        var phase = tr('Checking, copying and relinking Eqn files', 'Проверка, копирование и перепривязка файлов Eqn');
        progress.step(phase, 0, copies.length, state.folder, true);
        MTJournal.write('INFO', 'PLAN', state.folder.fsName, 'copies=' + copies.length + '; maximum=' + state.max + '; width=' + state.width);
        for (i = 0; i < copies.length; i++) {
            planned = copies[i];
            dest = null;
            stage = 'CHECK';
            progress.step(phase, i, copies.length, planned.file, i === 0);
            try {
                current = readEquation(planned.link);
                if (!current || current.embedded || current.key !== planned.key)
                    throw MTUI.prefix(Error('Equation source changed after analysis'), 'Equation source changed after analysis', 'Исходный файл формулы изменился после анализа');
                if (current.status !== LinkStatus.NORMAL && current.status !== LinkStatus.LINK_OUT_OF_DATE)
                    throw MTUI.prefix(Error('Equation link unavailable: status=' + String(current.status)), 'Equation link unavailable: status=', 'Связь формулы недоступна: статус=');
                dest = allocate(state, current.ext);
                stage = 'COPY';
                copyFile(current.file, dest);
                stage = 'RELINK';
                relinkFile(current, dest);
                done++;
                MTJournal.write('OK', 'RELINK', current.subject, 'destination=' + dest.fsName);
            } catch (error) {
                operationError(stage, planned.subject + (dest ? ' -> ' + dest.fsName : ''), error);
            }
            copies[i] = null;
            current = null;
        }
        progress.step(phase, copies.length, copies.length, state.folder, true);
    }

    // Count remaining repeats even if the files are missing or inaccessible.
    function verifyDocument() {
        var links = getLinks(tr('Reading links for final verification', 'Чтение связей для итоговой проверки'));
        var paths = {}, i, record, key;
        remaining = 0;
        unknown = 0;
        remainingRows = [];
        var phase = tr('Checking remaining duplicate links', 'Проверка оставшихся повторных связей');
        progress.step(phase, 0, links.length, null, true);
        for (i = 0; i < links.length; i++) {
            record = null;
            try {
                record = readEquation(links[i]);
                if (record && !record.embedded) {
                    key = '$' + record.key;
                    if (paths[key]) {
                        remaining++;
                        remainingRows.push(uiSubject(record.subject));
                    } else paths[key] = true;
                }
            } catch (error) {
                unknown++;
                operationError('VERIFY', 'Link index=' + i, error);
            }
            // Once the last link is checked, the result is final.
            if (i + 1 < links.length) progress.step(phase, i + 1, links.length);
        }
    }

    function report() {
        var text = tr('Duplicate placements found: ', 'Найдено повторных размещений: ') + total +
            tr('\nCompleted: ', '\nИсправлено: ') + done +
            tr('\nRemaining duplicates: ', '\nОсталось повторов: ') + (remaining === null ? tr('not checked', 'не проверено') : remaining) +
            tr('\nEmbedded Eqn links skipped: ', '\nПропущено встроенных связей Eqn: ') + embedded +
            tr('\nErrors: ', '\nОшибок: ') + errors.length;
        if (unknown) text += tr('\nLinks not verified: ', '\nНе удалось проверить связей: ') + unknown;
        if (cancelledInProgress) text += tr('\nProcessing stopped. Changes already made were kept.',
            '\nОбработка остановлена. Выполненные изменения сохранены.');
        else if (outcome === 'CANCELLED') text += tr('\nCancelled. No copies were created and no links were changed.',
            '\nОтменено. Копии не созданы, связи не изменены.');
        else if (outcome === 'FAILED') text += tr('\nProcessing failed. See details below.', '\nОбработка прервана ошибкой. Подробности ниже.');
        else if (!errors.length && remaining === 0 && !unknown) text += tr('\nAll external Eqn links have individual files.',
            '\nВсе внешние связи Eqn используют отдельные файлы.');
        else text += tr('\nSome equations could not be processed. See details below.',
            '\nЧасть формул не удалось обработать. Подробности ниже.');
        if (progressProblem) text += tr('\nProgress display failed: ', '\nОшибка отображения индикатора: ') + progressProblem;

        var details = errors.join('\n\n');
        if (remainingRows.length) details += (details ? '\n\n' : '') +
            tr('Remaining duplicate placements:', 'Оставшиеся повторные размещения:') + '\n' + remainingRows.join('\n');
        MTUI.notify(text, outcome === 'FAILED' ? 'error' : (outcome === 'PARTIAL' || progressProblem ? 'warning' : (outcome === 'CANCELLED' || !done ? 'info' : 'success')));
        if (!details) { MTUI.alert(text, 'MT-Script', false, 'none'); return; }
        var w = new Window('dialog', 'MT-Script');
        w.add('statictext', undefined, text, {multiline: true});
        var box = w.add('edittext', undefined, details, {multiline: true, scrolling: true, readonly: true});
        box.preferredSize = [720, 350];
        w.add('button', undefined, MTUI.text('OK', 'ОК'), {name: 'ok'});
        w.show();
    }

    try {
        if (!app.documents.length) {
            outcome = 'NO_DOCUMENT';
        } else {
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
                cs4DocumentVerified = true;
            }
            var publicationFolder = null;
            var migratingLocalIni = false;
            try { publicationFolder = doc.filePath; } catch (noDocumentPath) {}
            if (publicationFolder) {
                if (!new File(publicationFolder.fullName + '/mtscript.ini').exists) {
                    migratingLocalIni = true;
                    var kitFolder = new File($.fileName).parent;
                    var migrateLocal = $.evalFile(new File(kitFolder.fullName + '/MT-SettingsMigration.jsxinc'));
                    migrateLocal(publicationFolder, kitFolder, MTUI.ru);
                    migratingLocalIni = false;
                }
                MTUI.loadFolder(publicationFolder, true);
                if (mtIsCS4) MTUI.configureNotifications(null, null, doc);
            }
            MTJournal.bind(doc);
            if (MTJournal.allows('PERF')) perfStarted = new Date().getTime();
            measurePhase('setup');
        }
        MTJournal.write('START', 'RUN', title + '.jsx', String($.fileName));
        if (doc) {
            progress.step(tr('Preparing document and log', 'Подготовка публикации и журнала'), 0, 0, null, true);
            measurePhase('scan_links');
            var scan = scanLinks(), state = null;
            if (scan.copies.length) {
                measurePhase('choose_destination');
                state = destination(scan.folders);
                if (!state) outcome = 'CANCELLED';
            }
            scan.folders = null;
            if (state) {
                measurePhase('copy_and_relink');
                processCopies(scan.copies, state);
            }
            scan = null;
            measurePhase('verify_links');
            verifyDocument();
            if (outcome === 'OK' && (errors.length || remaining || unknown)) outcome = 'PARTIAL';
        }
    } catch (error) {
        if (error && error.mtCancelled) {
            outcome = 'CANCELLED';
            cancelledInProgress = true;
            remaining = null;
            remainingRows = [];
            unknown = 0;
            MTJournal.write('CANCEL', 'RUN', title, errorText(error));
        } else {
            outcome = 'FAILED';
            operationError('RUN', title, error);
            // В CS4 после отказа идентификации не читаем связи неоднозначного документа.
            // При ошибке уже начатой операции итоговая проверка остаётся штатной.
            if (!migratingLocalIni && (mtIsCS4 ? doc && cs4DocumentVerified : doc)) {
                try { measurePhase('verify_links'); verifyDocument(); }
                catch (verificationError) {
                    remaining = null;
                    if (verificationError && verificationError.mtCancelled) {
                        remainingRows = [];
                        unknown = 0;
                    } else operationError('VERIFY_DOCUMENT', title, verificationError);
                }
            }
        }
    } finally {
        reportTiming();
        progress.close();
        MTJournal.write('END', 'RUN', title, 'result=' + outcome + '; external=' + external + '; candidates=' + total +
            '; completed=' + done + '; embedded=' + embedded + '; remaining=' + remaining + '; unknown=' + unknown + '; errors=' + errors.length);
    }
    if (!doc) MTUI.alert(tr('Open a document first.', 'Сначала откройте публикацию.'), 'MT-Script', false, 'warning');
    else report();
})();
