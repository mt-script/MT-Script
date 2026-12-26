/* MT-MathType2Latex.jsx, synchronous InDesign ExtendScript / ES3.
 * Read-only native conversion through MTFileTools; no MathType automation or callback.
 * Every occurrence is snapshotted before replacement. Source files are never written.
 * Expected preparation errors skip an occurrence. A DOM mutation failure aborts and
 * rolls back the entire named batch. Success records are published after commit.
 * UI/progress/journal mechanics originate in the supplied MT-Convert script.
 */
#target "InDesign"
#include "MT-PublicationLog.jsxinc"
#include "MT-Latex-DollarScanner.jsxinc"
(function () {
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
    loadFolder(folder);
    return api;
}
var MTUI = MTCreateUI(new File($.fileName).parent);


var title = 'MT-MathType2Latex';
var scriptFile = new File($.fileName), scriptFolder = scriptFile.parent;
var requestId = String(new Date().getTime()) + '-' + String(Math.floor(Math.random() * 2147483647));
var targetDoc = null, settings = {language: MTUI.language, showProgress: true};
var settingsErrors = [];
var perfStarted = new Date().getTime();
try { if (app.documents.length) targetDoc = app.activeDocument; } catch (ignoredActiveDocument) {}
var mtCS4OriginalId = null, mtCS4IdentityError = null;
if (mtIsCS4 && targetDoc) {
    try {
        // Фиксируем экземпляр до открытия временных документов и вызовов
        // MTFileTools. При дальнейших проверках новый маркер создавать нельзя.
        targetDoc = targetDoc.getElements()[0];
        mtCS4OriginalId = MTCS4DocumentId(targetDoc);
    } catch (captureError) {
        mtCS4IdentityError = captureError;
    }
}

// Read the document override BEFORE creating any progress window or message.
try {
    // При неоднозначном имени читаем общие настройки, без настроек чужой папки.
    settings = loadSettings(mtIsCS4 && !mtSameCS4Document(targetDoc) ? null : targetDoc);
} catch (settingsError) {
    settingsErrors.push(settingsError);
}
MTUI.setLanguage(settings.language);
        function MTCreateProgress(title, enabled) {
            // MT-PROGRESS-THROTTLE-250: общий предел перерисовки для всех фаз.
            var w = null, failed = false, closing = false, cancelRequested = false;
            var lastCompleted = 0, logicalTotal = 0, lastPaint = 0;
            var paintedPhase = null, paintedPath = null, paintedTotal = -1, paintedCompleted = -1;
            var paintedCount = null, paintedVisible = null;
            function warn(error) {
                try {
                    if (MTJournal) MTJournal.write('WARN', 'PROGRESS_UI', title, String(error));
                    else $.writeln('[' + title + ' progress] ' + String(error));
                } catch (ignoredProgressLog) {}
            }
            function close() {
                var old = w;
                w = null;
                closing = true;
                if (old) try { old.close(); }
                catch (closeError) { w = old; failed = true; warn(closeError); }
                lastCompleted = 0;
                logicalTotal = 0;
                lastPaint = 0;
                paintedPhase = null;
                paintedPath = null;
                paintedTotal = -1;
                paintedCompleted = -1;
                paintedCount = null;
                paintedVisible = null;
            }
            function update(phase, completed, total, path, force) {
                if (!enabled || failed || cancelRequested) return;
                try {
                    total = Math.max(0, Number(total) || 0);
                    completed = Math.max(0, Math.min(total, Number(completed) || 0));
                    lastCompleted = completed;
                    logicalTotal = total;
                    var now = new Date().getTime();
                    var elapsed = now - lastPaint;
                    if (w && !force && elapsed >= 0 && elapsed < 250) return;
                    if (!w) {
                        closing = false;
                        w = new Window('palette', title, undefined, {closeButton: false});
                        w.orientation = 'column';
                        w.alignChildren = ['fill', 'top'];
                        w.onClose = function() { return closing; };
                        w.phaseText = w.add('statictext', undefined, '');
                        w.phaseText.preferredSize = [520, 24];
                        w.fileText = w.add('statictext', undefined, '');
                        w.fileText.preferredSize = [520, 22];
                        w.bar = w.add('progressbar', undefined);
                        w.bar.preferredSize = [520, 18];
                        w.countText = w.add('statictext', undefined, '');
                        w.countText.preferredSize = [520, 22];
                        w.cancelButton = w.add('button', undefined, MTUI.text('Cancel', 'Отмена'));
                        w.cancelButton.onClick = function() {
                            if (!w || closing || cancelRequested) return;
                            cancelRequested = true;
                            try {
                                w.cancelButton.enabled = false;
                                w.phaseText.text = MTUI.text('Stopping after the current step', 'Остановка после текущего этапа');
                            } catch (progressError) { warn(progressError); }
                        };
                    }
                    // Нативный File читается только тогда, когда UI действительно обновляется.
                    var pathText = path ? File.decode(new File(path).name) : '';
                    var countText = total ? completed + ' / ' + total + ' (' + Math.floor(completed * 100 / total) + '%)' :
                        'Пожалуйста, подождите / Please wait';
                    var visible = total > 0;
                    var maxValue = Math.max(1, total);
                    if (phase !== paintedPhase) w.phaseText.text = MTUI.display(phase);
                    if (pathText !== paintedPath) w.fileText.text = pathText;
                    if (maxValue !== Math.max(1, paintedTotal)) {
                        // Сначала уменьшаем значение, если новый максимум меньше старого значения.
                        if (paintedCompleted > maxValue) { w.bar.value = 0; paintedCompleted = 0; }
                        w.bar.maxvalue = maxValue;
                    } else if (paintedTotal < 0) w.bar.maxvalue = maxValue;
                    if (completed !== paintedCompleted) w.bar.value = completed;
                    if (visible !== paintedVisible) w.bar.visible = visible;
                    if (countText !== paintedCount) w.countText.text = countText;
                    if (!w.visible) { w.show(); w.active = true; }
                    if (w.visible) w.update();
                    lastPaint = new Date().getTime();
                    paintedPhase = phase;
                    paintedPath = pathText;
                    paintedTotal = total;
                    paintedCompleted = completed;
                    paintedCount = countText;
                    paintedVisible = visible;
                } catch (progressError) {
                    failed = true;
                    close();
                    warn(progressError);
                }
            }
            return {update: update, close: close, cancelled: function() { return cancelRequested; }};
        }

        var MTJournal = (function() {
            var scriptName = 'MT-MathType2Latex.jsx';
            var logAllows = MTCreatePublicationLogFilter(String($.fileName));
            var scope = 'entry';
            var documentFolder = '';
            var commonLog = '';
            var runId = requestId;
            var failedWrite = false;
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
                var ownsLogLock = false, log, backup;
                try {
                    if (!candidate.create()) throw Error('Cannot create log lock: ' + candidate.error);
                    if (!candidate.rename('mt-script.log.lock')) return false;
                    ownsLogLock = true;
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
                        if (ownsLogLock) new Folder(lockPath).remove();
                        else if (candidate.exists) candidate.remove();
                    } catch (ignoredUnlock) {}
                }
            }
        
            function bind(doc) {
                if (!doc) return;
                // Одноимённый INDD в CS4 не должен получить чужой журнал.
                if (mtIsCS4 && !mtSameCS4Document(doc)) return;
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
                    failedWrite = true;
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
                finish: protect(finish),
                failed: function() { return failedWrite; }
            };
            try {
                runId = requestId;
            } catch (ignoredRunId) {}
            try {
                api.bind((function() { var doc = null; try { if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
            } catch (ignoredInitialDocument) {}
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope);
            return api;
        })();

// Everything below is local to this invocation: there is no resident job state,
// shared INI command, MathType process, timer, callback, or second JSX script.
var progress = MTCreateProgress(title, settings.showProgress);
var rows = [], ready = [], results = [], notes = [], sourceCount = 0;
var skipped = 0, replaced = 0, simplified = 0, overflowCount = 0;
var adapter = null, temporaryRoot = null, temporaryDocuments = [];
var committed = false, mutationStarted = false, rollbackConfirmed = false;
var transactionName = title + ' [' + requestId + ']';
var savedPreferences = [], fatal = '', rollbackFailure = '', logFailed = false;
var touchedRows = [];
var resultPositions = {}, latexStyle = null;
var perfEnabled = MTJournal.allows('PERF'), perfSince = perfStarted, perfPhase = 'settings', perfFields = [];

function text(en, ru) { return MTUI.text(en, ru); }
function trim(value) { return String(value).replace(/^\s+|\s+$/g, ''); }
function optional(value, name) { try { return value[name]; } catch (ignored) { return null; } }
function kind(value) { try { return value.constructor.name; } catch (ignored) { return ''; } }
function valid(value) {
    try { return value !== null && value !== undefined && value.isValid !== false; }
    catch (ignored) { return false; }
}
function concrete(value) {
    if (!valid(value)) throw Error(text('The object is no longer available.', 'Объект больше недоступен.'));
    return value.getElements ? value.getElements()[0] : value;
}
function list(collection) {
    var out = [], i;
    if (!collection) return out;
    for (i = 0; i < collection.length; i++) out.push(concrete(collection.item ? collection.item(i) : collection[i]));
    return out;
}
function identity(value) {
    value = concrete(value);
    var type = kind(value), id;
    if (mtHostVersion >= 6 && mtHostVersion < 9 && type === 'Cell') {
        // Смещения вставок и снимки отката различаем по таблице и ячейке.
        // У двух ячеек из разных таблиц может совпасть Cell.id.
        return 'Table:' + String(value.parentRow.parent.id) + ':Cell:' + String(value.id);
    }
    // Text ranges are addressed by specifier; Character has no DOM id.
    if (/^(Character|InsertionPoint|Text|TextStyleRange|TextColumn|Paragraph|Line|Word)$/.test(type))
        return String(value.toSpecifier());
    // Resolve the primitive here: a host property must not escape this try.
    try {
        id = value.id;
        if (id !== null && id !== undefined) {
            id = Number(id);
            if (isFinite(id)) return type + ':' + String(id);
        }
    } catch (ignoredIdentity) {}
    return String(value.toSpecifier());
}
function normalizedPath(value) {
    var result = new File(String(value)).fsName;
    return String($.os).toLowerCase().indexOf('windows') >= 0 ? result.toLowerCase() : result;
}
function errorInfo(error) { return MTJournal.errorInfo(error); }
function audit(level, action, subject, detail) {
    if (!MTJournal.write(level, action, subject || '', 'RequestId=' + requestId + '; ' + (detail || '')))
        logFailed = true;
}
function advance(phase, done, total, path, force) {
    progress.update(phase, done, total, path || '', force);
    return !progress.cancelled();
}

/** ASCII INI keys can be inspected in legacy ANSI and UTF-8 byte strings.
 * Keep the original bytes and encoding for a possible local-only update.
 */
function readSettingsBytes(file) {
    if (!file || !file.exists) return null;
    var input = new File(file.fullName), opened = false, raw;
    try {
        input.encoding = 'BINARY';
        if (!input.open('r')) throw Error('Read settings: ' + input.fsName + '; ' + input.error);
        opened = true;
        input.encoding = 'BINARY';
        if (!input.seek(0, 0)) throw Error('Seek settings: ' + input.fsName);
        raw = input.read();
        if (input.error || typeof raw !== 'string' || raw.length !== Number(input.length))
            throw Error('Read settings: ' + input.fsName + '; ' + input.error);
        return raw;
    } finally { if (opened && !input.close()) throw Error('Close settings: ' + input.fsName); }
}
function decodeSettings(raw, file) {
    if (raw === null) return {source: '', prefix: '\xFF\xFE', little: true};
    var source = '', i, start = 0, little = null;
    if (raw.substr(0, 2) === '\xFF\xFE' || raw.substr(0, 2) === '\xFE\xFF' ||
        (raw.length > 1 && (raw.charCodeAt(0) === 0 || raw.charCodeAt(1) === 0))) {
        little = raw.substr(0, 2) === '\xFF\xFE' ||
            (raw.substr(0, 2) !== '\xFE\xFF' && raw.charCodeAt(1) === 0);
        start = /^(\xFF\xFE|\xFE\xFF)/.test(raw) ? 2 : 0;
        if ((raw.length - start) % 2) throw Error('Odd UTF-16 settings length: ' + file.fsName);
        for (i = start; i < raw.length; i += 2)
            source += String.fromCharCode(little ? (raw.charCodeAt(i) & 255) + ((raw.charCodeAt(i + 1) & 255) << 8) :
                ((raw.charCodeAt(i) & 255) << 8) + (raw.charCodeAt(i + 1) & 255));
    } else {
        start = raw.substr(0, 3) === '\xEF\xBB\xBF' ? 3 : 0;
        source = raw.substring(start);
    }
    return {source: source, prefix: raw.substring(0, start), little: little};
}
function encodeSettings(source, fmt) {
    if (fmt.little === null) return fmt.prefix + source;
    var bytes = [fmt.prefix], i, code;
    for (i = 0; i < source.length; i++) {
        code = source.charCodeAt(i);
        bytes.push(String.fromCharCode(fmt.little ? code & 255 : code >>> 8,
            fmt.little ? code >>> 8 : code & 255));
    }
    return bytes.join('');
}
function settingsLines(file) {
    var raw = readSettingsBytes(file);
    return raw === null ? null : decodeSettings(raw, file).source.split(/\r\n|\r|\n/);
}
function settingsFile(folder) {
    return new File(folder.fullName + '/mtscript.ini');
}
function latexDelimiters(value) {
    var token = trim(value.replace(/^(["'])([\s\S]*)\1$/, '$2')).toLowerCase();
    if (token === 'parentheses') return {open: '\\(', close: '\\)'};
    if (token === 'singledollar') return {open: '$', close: '$'};
    return {open: '\\[', close: '\\]'};
}
function mergeSettings(file, destination, isLocal) {
    var lines = settingsLines(file), section = '', hasSection = false, i, match, key, value;
    if (!lines) return;
    function set(name, rawValue) {
        var clean = trim(rawValue);
        if (clean.length > 1 && ((clean.charAt(0) === '"' && clean.charAt(clean.length - 1) === '"') ||
            (clean.charAt(0) === "'" && clean.charAt(clean.length - 1) === "'"))) clean = clean.substring(1, clean.length - 1);
        if (name === 'language') {
            if (!/^(Russian|English|ru|en)$/i.test(clean)) throw Error('Invalid General/Language: ' + file.fsName);
            destination.language = /^(Russian|ru)$/i.test(clean) ? 'Russian' : 'English';
        } else {
            if (!/^(true|false|1|0)$/i.test(clean)) throw Error('Invalid General/ShowProgress: ' + file.fsName);
            destination.showProgress = /^(true|1)$/i.test(clean);
        }
    }
    for (i = 0; i < lines.length; i++) {
        match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
        if (match) { section = trim(match[1]).toLowerCase(); hasSection = true; continue; }
        if (section !== 'general' && !(isLocal && section === 'latex2mathtype')) continue;
        match = /^\s*([^=]+)\s*=\s*(.*?)\s*$/.exec(lines[i]);
        if (!match) continue;
        key = trim(match[1]).toLowerCase(); value = match[2];
        if (section === 'general' && (key === 'language' || key === 'showprogress')) set(key, value);
        // Use the same publication setting as the reverse conversion.
        if (section === 'latex2mathtype' && key === 'delimiter') destination.latexTags = latexDelimiters(value);
    }
    if (!hasSection && lines.length > 14 && /^(PC|Mac)$/i.test(trim(lines[13]))) {
        set('language', lines[14]); set('showprogress', lines[7]);
    }
}
function loadSettings(document) {
    var values = {language: MTUI.language, showProgress: true, latexTags: latexDelimiters('')},
        globalFile = settingsFile(scriptFolder);
    mergeSettings(globalFile, values, false);
    var folder = optional(document, 'filePath');
    if (folder) {
        var localFile = settingsFile(folder);
        if (!localFile.exists) {
            var migrateLocal = $.evalFile(new File(scriptFolder.fullName + '/MT-SettingsMigration.jsxinc'));
            localFile = migrateLocal(folder, scriptFolder, values.language === 'Russian');
        }
        if (normalizedPath(localFile.fsName) !== normalizedPath(globalFile.fsName)) mergeSettings(localFile, values, true);
    }
    return values;
}

function publicationSettingsFile(document) {
    var path = optional(document, 'filePath');
    if (!optional(document, 'saved') || !path)
        throw Error(text('Save the publication before converting MathType to LaTeX.',
            'Сохраните публикацию перед преобразованием MathType в LaTeX.'));
    var folder = new Folder(path.fullName);
    if (!folder.exists)
        throw Error(text('Publication folder is unavailable. ', 'Папка публикации недоступна. ') + folder.fsName);
    var publication = folder.alias ? folder.resolve() : folder;
    var kit = scriptFolder.alias ? scriptFolder.resolve() : scriptFolder;
    var file = settingsFile(folder), globalFile = settingsFile(scriptFolder);
    var globalTarget = globalFile.alias ? globalFile.resolve() : globalFile;
    var localTarget = publication && folder.alias ? new File(publication.fullName + '/' + file.name) : file;
    if (!publication || !kit || !globalTarget || file.alias || localTarget.alias ||
        normalizedPath(publication.fsName) === normalizedPath(kit.fsName) ||
        normalizedPath(localTarget.fsName) === normalizedPath(globalTarget.fsName))
        throw Error(text('A separate local settings file is required. ',
            'Требуется отдельный локальный файл настроек. ') + file.fsName);
    return file;
}
function styleSetting(source) {
    var lines = source.split(/\r\n|\r|\n/), section = '', value = '', i, match;
    for (i = 0; i < lines.length; i++) {
        match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
        if (match) { section = trim(match[1]).toLowerCase(); continue; }
        if (section !== 'mathtype2latex') continue;
        match = /^\s*CharacterStyle\s*=\s*(.*?)\s*$/i.exec(lines[i]);
        if (match) value = match[1].replace(/^(["'])([\s\S]*)\1$/, '$2');
    }
    return value;
}
function migrateLegacySettings(source, newline, file) {
    var lines = source.split(/\r\n|\r|\n/), i, j, row, out = [], legacy = false;
    for (i = 0; i < lines.length; i++) {
        if (/^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.test(lines[i])) return source;
        if (trim(lines[i]) && !/^\s*[;#]/.test(lines[i])) legacy = true;
    }
    if (!legacy) return source;
    // The final split entry after one terminating line break is not a field.
    if (/[\r\n]$/.test(source)) lines.pop();
    if (lines.length < 15 || !/^(PC|Mac)$/i.test(trim(lines[13])) ||
        !/^(Russian|English|ru|en)$/i.test(trim(lines[14])))
        throw Error(text('Unrecognized local settings file. ', 'Неизвестный формат локального файла настроек. ') + file.fsName);
    // Indices match the positional schema used by MT-Dialog and the R7 scripts.
    var sections = [
        ['General', [7, 'ShowProgress'], [9, 'ShowGateStatus'], [13, 'Platform'], [14, 'Language']],
        ['Equations', [1, 'BaselineShift'], [2, 'SpaceAbove'], [3, 'SpaceBelow'], [4, 'ApplyLeading'],
            [5, 'ScalePercent'], [6, 'ApplyScale'], [8, 'CheckDuplicates'], [10, 'UseSingleLineSpaceBelow'],
            [11, 'SingleLineSpaceBelow'], [12, 'CheckParagraphTransitions'], [16, 'Format']],
        ['Conversion', [15, 'PreferencesFile'], [17, 'LastPreferencesFile']]
    ];
    if (lines[0]) out.push('; ' + lines[0]);
    for (i = 18; i < lines.length; i++) if (lines[i]) out.push('; ' + lines[i]);
    for (i = 0; i < sections.length; i++) {
        row = sections[i];
        if (row[1][0] >= lines.length) continue;
        out.push('[' + row[0] + ']');
        for (j = 1; j < row.length; j++)
            if (row[j][0] < lines.length) out.push(row[j][1] + '=' + lines[row[j][0]]);
        out.push('');
    }
    return out.join(newline);
}
function writeStyleSetting(source, value, file) {
    var newline = (source.match(/\r\n|\r|\n/) || ['\r\n'])[0];
    source = migrateLegacySettings(source, newline, file);
    var lines = source.match(/[^\r\n]+(?:\r\n|\r|\n)?|\r\n|\r|\n/g) || [];
    var section = '', found = false, insertAt = -1, key = 'CharacterStyle=' + value, i, match, line;
    for (i = 0; i < lines.length; i++) {
        line = lines[i].replace(/[\r\n]+$/, '');
        match = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(line);
        if (match) section = trim(match[1]).toLowerCase();
        if (section !== 'mathtype2latex') continue;
        insertAt = i + 1;
        if (!match && /^\s*CharacterStyle\s*=/i.test(line)) {
            lines[i] = found ? '' : key + lines[i].substring(line.length);
            found = true;
        }
    }
    if (!found) {
        if (insertAt < 0) {
            if (source && !/[\r\n]$/.test(source)) lines.push(newline);
            if (source) lines.push(newline);
            lines.push('[MathType2Latex]' + newline + key + newline);
        } else {
            if (!/[\r\n]$/.test(lines[insertAt - 1])) lines[insertAt - 1] += newline;
            lines.splice(insertAt, 0, key + newline);
        }
    }
    return lines.join('');
}
function installStyleSettings(file, previous, updated) {
    var path = file.fullName, name = File.decode(file.name);
    var tmpPath = path + '.mt-tmp-' + requestId, oldPath = path + '.mt-rollback-' + requestId;
    var tmp = new File(tmpPath), backup = new File(oldPath);
    if (tmp.exists || backup.exists || tmp.alias || backup.alias)
        throw Error(text('A temporary settings name is already in use. ',
            'Имя временного файла настроек уже занято. ') + file.fsName);
    var opened = false, moved = false, installed = false, tempCreated = false, tempWritten = false, detail, current;
    var changed = text('Local settings changed during the update. ', 'Локальные настройки изменились во время записи. ') + file.fsName;
    try {
        tmp.encoding = 'BINARY';
        if (!tmp.open('w')) throw Error('Write settings: ' + tmp.fsName + '; ' + tmp.error);
        opened = true;
        tempCreated = true;
        try {
            tmp.encoding = 'BINARY';
            if (!tmp.write(updated) || tmp.error) throw Error('Write settings: ' + tmp.fsName + '; ' + tmp.error);
            tempWritten = true;
        } finally {
            if (!tmp.close()) throw Error('Close settings: ' + tmp.fsName + '; ' + tmp.error);
            opened = false;
        }
        if (readSettingsBytes(tmp) !== updated) throw Error('Verify settings: ' + tmp.fsName);
        current = new File(path);
        if (current.alias || readSettingsBytes(current) !== previous) throw Error(changed);
        if (previous !== null) {
            current = new File(path);
            if (current.alias) throw Error(changed);
            if (!current.rename(File.decode(backup.name))) throw Error('Back up settings: ' + file.fsName);
            moved = true;
            backup = new File(oldPath);
            if (backup.alias || readSettingsBytes(backup) !== previous) throw Error(changed);
        }
        tmp = new File(tmpPath);
        if (tmp.alias || readSettingsBytes(tmp) !== updated) {
            detail = text('Staged settings changed before installation. ', 'Временный файл настроек изменился перед установкой. ') + tmp.fsName;
            tmp = null;
            throw Error(detail);
        }
        current = new File(path);
        if (current.alias || current.exists || !tmp.rename(name))
            throw Error('Install settings: ' + file.fsName);
        installed = true;
        current = new File(path);
        if (current.alias || readSettingsBytes(current) !== updated) throw Error('Verify settings: ' + file.fsName);
    } catch (error) {
        detail = errorInfo(error);
        try {
            current = new File(path);
            if (installed) {
                if (current.alias || !current.exists || readSettingsBytes(current) !== updated)
                    throw Error('Local settings changed after installation: ' + file.fsName);
                if (!current.remove()) throw Error('Remove failed settings: ' + file.fsName);
            }
            current = new File(path);
            if (moved && (current.alias || current.exists || !new File(oldPath).rename(name)))
                throw Error('Restore settings: ' + file.fsName);
        } catch (restoreError) {
            detail += '\n' + errorInfo(restoreError);
            if (moved) detail += '\n' + text('Settings backup: ', 'Резервная копия настроек: ') + backup.fsName;
        }
        throw Error(detail);
    } finally {
        if (opened) try { tmp.close(); } catch (ignoreClose) {}
        try {
            current = new File(tmpPath);
            if (tmp && tempCreated && !current.alias && current.exists &&
                    (!tempWritten || readSettingsBytes(current) === updated) && !current.remove())
                audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', tmpPath, '');
        } catch (cleanupError) { audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', tmpPath, errorInfo(cleanupError)); }
    }
    if (moved) try {
        if (!new File(oldPath).remove()) audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', oldPath, '');
    } catch (backupError) { audit('WARNING', 'LOCAL_SETTINGS_CLEANUP', oldPath, errorInfo(backupError)); }
}
function resolveCharacterStyle(value) {
    if (!value) return null;
    var names = value.split('/'), container = targetDoc, style, i;
    try {
        for (i = 0; i < names.length; i++) names[i] = decodeURIComponent(names[i]);
    } catch (badEncoding) { return null; }
    for (i = 0; i < names.length - 1; i++) {
        if (!names[i]) return null;
        container = container.characterStyleGroups.itemByName(names[i]);
        if (!valid(container) || String(container.name) !== names[i]) return null;
    }
    if (!names[i]) return null;
    style = container.characterStyles.itemByName(names[i]);
    if (!valid(style) || String(style.name) !== names[i] ||
        String(style.id) === String(targetDoc.characterStyles.item(0).id)) return null;
    return concrete(style);
}
function prepareLatexStyle() {
    ensureDocument();
    var file = publicationSettingsFile(targetDoc), previous = readSettingsBytes(file);
    var fmt = decodeSettings(previous, file), style = resolveCharacterStyle(styleSetting(fmt.source));
    if (style) return style;
    var name = 'MT-LaTex', created = false;
    var updated = encodeSettings(writeStyleSetting(fmt.source, name, file), fmt);
    style = resolveCharacterStyle(name);
    try {
        if (!style) {
            var font = app.fonts.itemByName('Consolas\tRegular');
            if (!valid(font) || Number(font.status) !== Number(FontStatus.INSTALLED))
                throw Error(text('Consolas Regular must be installed to create MT-LaTex.',
                    'Для создания стиля MT-LaTex требуется установленный шрифт Consolas Regular.'));
            style = targetDoc.characterStyles.add({name: name});
            created = true;
            style.appliedFont = font;
            style.fontStyle = 'Regular';
            style.pointSize = '10pt';
        }
        installStyleSettings(file, previous, updated);
    } catch (error) {
        if (created) try { if (valid(style)) style.remove(); }
        catch (removeError) { throw Error(errorInfo(error) + '\n' + errorInfo(removeError)); }
        throw error;
    }
    return style;
}

function documentOf(value) {
    var current = value, count = 0;
    while (valid(current) && count++ < 150) {
        if (kind(current) === 'Document') return current;
        current = optional(current, 'parent');
    }
    throw Error(text('Unable to determine the equation document.', 'Не удалось определить публикацию формулы.'));
}
// Вызов с true только читает существующий маркер. Документ, заново
// открытый по тому же пути, считается другой публикацией.
function mtSameCS4Document(candidate) {
    return mtCS4OriginalId !== null &&
        MTCS4DocumentId(candidate, true) === mtCS4OriginalId;
}


function ensureDocument() {
    if (mtIsCS4) {
        if (mtCS4IdentityError) throw mtCS4IdentityError;
        if (mtCS4OriginalId === null) {
            throw Error(text('Unable to identify the open CS4 document.',
                'Не удалось определить исходную публикацию CS4.'));
        }
    }
    if (!valid(targetDoc) || (mtIsCS4 && !mtSameCS4Document(targetDoc))) throw Error(text('The original document has been closed.', 'Исходная публикация закрыта.'));
    var documents = list(app.documents), i;
    // В CS4 у Document нет id. Ключ сеанса отличает исходную публикацию
    // от временного документа, создаваемого для извлечения встроенной формулы.
    for (i = 0; i < documents.length; i++) {
        if (mtIsCS4 ? mtSameCS4Document(documents[i]) :
                String(documents[i].id) === String(targetDoc.id)) return;
    }
    throw Error(text('The original document has been closed.', 'Исходная публикация закрыта.'));
}
function fileTools() {
    if (!adapter) {
        var helper = new File(scriptFolder.fullName + '/MT-FileTools.jsxinc');
        if (!helper.exists) throw Error('MT-FileTools.jsxinc not found: ' + helper.fsName);
        var factory = $.evalFile(helper);
        if (!factory || typeof factory.createAdapter !== 'function') throw Error('Invalid MT-FileTools.jsxinc factory');
        var candidate = factory.createAdapter(scriptFile.fsName, targetDoc);
        if (!candidate || typeof candidate.mathTypeToLatexFiles !== 'function')
            throw Error(text('Update MT-FileTools.jsxinc: mathTypeToLatexFiles is missing.',
                'Обновите MT-FileTools.jsxinc: отсутствует mathTypeToLatexFiles.'));
        adapter = candidate;
    }
    return adapter;
}
function addGraphics(container, output) {
    var collection = optional(container, 'allGraphics'), i;
    if (!collection) return false;
    var phase = text('Collecting equation sources', 'Сбор исходных формул');
    for (i = 0; i < collection.length; i++) {
        if (i % 32 === 0 && !advance(phase, i, collection.length, '')) break;
        output.push(concrete(collection.item ? collection.item(i) : collection[i]));
    }
    return true;
}
function collectGraphics(selection) {
    var output = [], i, j, items, object, type;
    var phase = text('Collecting equation sources', 'Сбор исходных формул');
    if (!selection.length) {
        addGraphics(targetDoc, output);
        if (progress.cancelled()) return output;
        // Supplement Document.allGraphics with story/master scopes. This also
        // covers overset stories and master objects without relying on pages.
        items = list(optional(targetDoc, 'stories'));
        for (i = 0; i < items.length; i++) {
            if (!advance(phase, i, items.length, '')) return output;
            addGraphics(items[i], output);
            if (progress.cancelled()) return output;
        }
        items = list(optional(targetDoc, 'masterSpreads'));
        for (i = 0; i < items.length; i++) {
            if (!advance(phase, i, items.length, '')) return output;
            addGraphics(items[i], output);
            if (progress.cancelled()) return output;
        }
        return output;
    }
    phase = text('Collecting selected graphics', 'Сбор изображений выделения');
    for (i = 0; i < selection.length; i++) {
        if (!advance(phase, i, selection.length, '')) return output;
        object = concrete(selection[i]); type = kind(object);
        // A cursor is an empty selection scope; it NEVER widens to the story or document.
        if (type === 'InsertionPoint') continue;
        if (/^(EPS|WMF|Image)$/.test(type)) { output.push(object); continue; }
        if (/^(Row|Column)$/.test(type)) {
            items = list(optional(object, 'cells'));
            for (j = 0; j < items.length; j++) {
                if (!advance(phase, i, selection.length, '')) return output;
                addGraphics(items[j], output);
                if (progress.cancelled()) return output;
            }
        } else if (!addGraphics(object, output)) {
            audit('WARNING', 'UNSUPPORTED_SELECTION', type, 'Specifier=' + object.toSpecifier());
            notes.push(text('Unsupported selected object: ', 'Не поддерживается выделенный объект: ') + type);
        } else if (progress.cancelled()) return output;
    }
    return output;
}
function anchorOf(frame) {
    var child = frame, parent, count = 0;
    while (valid(child) && count++ < 150) {
        parent = optional(child, 'parent');
        if (kind(parent) === 'Character') return {root: child, character: concrete(parent)};
        if (!valid(parent) || /^(Page|Spread|MasterSpread|Document|Application|Cell)$/.test(kind(parent))) return null;
        child = parent;
    }
    return null;
}
function graphicCellOf(frame) {
    // В CS4–CS6 формула внутри ячейки привязана к символу её текста.
    // Обработчик anchorOf ниже распознаёт эту привязку. Отдельный тип
    // графической ячейки и его преобразование появились только в CC 2015.
    if (mtHostVersion >= 6 && mtHostVersion < 9) {
        return null;
    }

    var current = frame, count = 0;
    while (valid(current) && count++ < 150) {
        if (kind(current) === 'Character') return null;
        if (kind(current) === 'Cell')
            return Number(current.cellType) === Number(CellTypeEnum.GRAPHIC_TYPE_CELL) ? concrete(current) : null;
        if (/^(Page|Spread|MasterSpread|Document)$/.test(kind(current))) return null;
        current = optional(current, 'parent');
    }
    return null;
}
function textOwner(character) {
    var current = optional(character, 'parent'), count = 0;
    while (valid(current) && count++ < 150) {
        if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(kind(current))) return concrete(current);
        current = optional(current, 'parent');
    }
    var story = optional(character, 'parentStory');
    if (valid(story)) return concrete(story);
    throw Error(text('Unable to identify the anchor text container.', 'Не удалось определить текстовый контейнер привязки.'));
}
function characterIndexInOwner(character, owner) {
    // Character.index can be expressed in a containing text object's domain.
    // Resolve both references before comparing, then fall back to a local scan
    // rather than using an index from another cell, footnote, or story.
    var target = concrete(character).toSpecifier(), guess = Number(character.index), candidate, i;
    if (isFinite(guess) && guess >= 0 && guess < owner.characters.length) {
        candidate = concrete(owner.characters.item(guess));
        if (candidate.toSpecifier() === target) return guess;
    }
    for (i = 0; i < owner.characters.length; i++) {
        candidate = concrete(owner.characters.item(i));
        if (candidate.toSpecifier() === target) return i;
    }
    throw Error(text('The anchor is not in its recorded text container.', 'Привязка отсутствует в её текстовом контейнере.'));
}
function textNestingDepth(owner) {
    var current = owner, depth = 0, count = 0;
    while (valid(current) && count++ < 150) {
        if (/^(Cell|Footnote|Endnote|Story|XmlStory)$/.test(kind(current))) depth++;
        if (kind(current) === 'Document') break;
        current = optional(current, 'parent');
    }
    return depth;
}
function frameById(id) {
    var direct = optional(targetDoc, 'pageItems'), item;
    if (direct && typeof direct.itemByID === 'function') {
        try { item = direct.itemByID(id); if (valid(item) && String(item.id) === String(id)) return concrete(item); }
        catch (ignoredDirectLookup) {}
    }
    var all = list(targetDoc.allPageItems), i;
    for (i = 0; i < all.length; i++) if (String(all[i].id) === String(id)) return all[i];
    throw Error(text('The equation frame is unavailable: ', 'Фрейм формулы недоступен: ') + id);
}
function frameGraphic(frame, graphicId) {
    var graphics = list(frame.graphics);
    if (graphics.length !== 1 || String(graphics[0].id) !== String(graphicId))
        throw Error(text('The equation frame contents have changed.', 'Содержимое фрейма формулы изменилось.'));
    return graphics[0];
}
function skip(row, action, error) {
    skipped++;
    var detail = errorInfo(error), label = row ? row.sourceLabel : '';
    if (row) detail = 'GraphicId=' + row.graphicId + '; FrameId=' + row.frameId + '; ' + detail;
    audit('ERROR', action, label, detail);
    notes.push(label + (label ? '\n' : '') + detail);
}
function sourceStat(file) {
    var modified = optional(file, 'modified');
    return {size: Number(file.length), modified: modified ? modified.getTime() : null};
}
function assertSourceStat(row) {
    var file = new File(row.inputPath), stat;
    if (!file.exists) throw Error('Source file not found: ' + file.fsName);
    stat = sourceStat(file);
    if (stat.size !== row.stat.size || (stat.modified !== null && row.stat.modified !== null && stat.modified !== row.stat.modified))
        throw Error(text('The source file changed during conversion.', 'Исходный файл изменился во время преобразования.'));
}
function assertExternalLinkCurrent(link) {
    // Only a NORMAL external link identifies the file version currently placed
    // in the document. Reading a stale link's disk path would convert a newer
    // equation instead of the equation the user can still see in InDesign.
    if (link.status !== LinkStatus.NORMAL)
        throw Error(text('The external equation link is not current; update or restore it before conversion. Status=',
            'Внешняя ссылка на формулу неактуальна; обновите или восстановите её перед преобразованием. Статус=') + String(link.status));
}
function snapshotRow(graphic) {
    var link = graphic.itemLink;
    if (!valid(link) || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(String(link.name))) return null;
    var frame = concrete(graphic.parent), embedded = link.status === LinkStatus.LINK_EMBEDDED;
    var historicalPath = optional(link, 'filePath'), name = String(link.name), row;
    if (mtIsCS4 ? !mtSameCS4Document(documentOf(frame)) :
            String(documentOf(frame).id) !== String(targetDoc.id)) {
        throw Error('Graphic belongs to another document');
    }
    frameGraphic(frame, graphic.id);
    historicalPath = historicalPath === null || historicalPath === undefined ? '' : String(historicalPath);
    row = {graphic: concrete(graphic), frame: frame, graphicId: graphic.id, frameId: frame.id,
        linkId: link.id, embedded: embedded, linkName: name, historicalPath: historicalPath,
        sourcePath: historicalPath, sourceLabel: historicalPath || (name + (embedded ? ' [embedded; original path unavailable]' : '')),
        extension: /\.(eps|wmf|gif)$/i.exec(name)[1].toLowerCase(), inputPath: '', temporaryPath: '',
        latex: '', wrapped: '', diagnostics: [], status: '', nativeRequestId: '', result: null,
        frameBounds: listNumbers(frame.geometricBounds), originalParent: identity(frame.parent),
        originalParentKind: kind(frame.parent), originalTextOwnerId: null};
    if (row.originalParentKind === 'Character') {
        var originalOwner = textOwner(frame.parent);
        if (mtHostVersion >= 6 && mtHostVersion < 9 && kind(originalOwner) === 'Cell') {
            row.originalTextOwnerId = identity(originalOwner);
        } else {
            row.originalTextOwnerId = optional(originalOwner, 'id');
        }
        row.originalTextOwnerKind = kind(originalOwner);
    }
    if (!embedded) {
        assertExternalLinkCurrent(link);
        if (!historicalPath) throw Error('Missing source file path: ' + name);
        var file = new File(historicalPath);
        if (!/^Eqn\d+\.(eps|wmf|gif)$/i.test(File.decode(file.name))) throw Error('Invalid source equation name: ' + file.fsName);
        if (!file.exists) throw Error('Source file not found: ' + file.fsName);
        if (/\.(eps|wmf|gif)$/i.exec(File.decode(file.name))[1].toLowerCase() !== row.extension)
            throw Error('Link extension differs from source extension');
        row.inputPath = file.fsName; row.stat = sourceStat(file);
    }
    return row;
}
function listNumbers(values) {
    var output = [], i, value;
    for (i = 0; i < values.length; i++) {
        value = Number(values[i]);
        if (!isFinite(value)) throw Error('Invalid equation geometry: ' + values[i]);
        output.push(value);
    }
    return output;
}
function ensureTemporaryRoot() {
    if (!temporaryRoot) {
        var candidate = new Folder(Folder.temp.fullName + '/MT-MathType2Latex-' + requestId);
        // Publish the cleanup reference only after our successful creation.
        // An existing path or a failed/throwing create never becomes ours.
        if (candidate.exists || !candidate.create()) throw Error('Cannot create private extraction folder: ' + candidate.fsName);
        temporaryRoot = candidate;
    }
    return temporaryRoot;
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
            savedPreferences.push({object: preferences, name: 'userInteractionLevel', value: interaction});
            var detail = text('Unable to restore the InDesign interaction level: ',
                'Не удалось восстановить режим взаимодействия InDesign: ') + errorInfo(retryError);
            if (failed) detail = errorInfo(extractionError) + '\n' + detail;
            var fatal = Error(detail);
            fatal.mtInteractionFailure = true;
            throw fatal;
        }
    }
    if (failed) throw extractionError;
}
function isCS4HiddenDocument(document) {
    return valid(document) && !document.saved && document.layoutWindows.length === 0;
}

function requireCS4TemporaryDocument(document, instance) {
    if (instance === null || !isCS4HiddenDocument(document) ||
            MTCS4DocumentId(document, true) !== instance) {
        throw Error(text('The temporary publication cannot be identified safely.',
            'Не удалось подтвердить экземпляр временной публикации.'));
    }
}

function extractEmbedded(row, ordinal) {
    var folder = new Folder(ensureTemporaryRoot().fullName + '/embedded-' + ordinal),
        hidden = null, duplicate = null, failed = false;
    var hiddenInstance = null;
    if (folder.exists || !folder.create()) throw Error('Cannot create embedded extraction folder: ' + folder.fsName);
    try {
        hidden = app.documents.add(false);
        if (mtIsCS4) {
            // Обработчик afterNew может сохранить документ или открыть окно.
            // Полученный объект должен оставаться новым скрытым документом.
            if (!isCS4HiddenDocument(hidden)) {
                hidden = null;
                throw Error(text('The application did not return a new hidden publication.',
                    'Приложение не вернуло новую скрытую публикацию.'));
            }
            // В CS4 спецификатор скрытого INDD адресуется по имени. Храним
            // метку экземпляра, чтобы повторное открытие не подменило его.
            hiddenInstance = MTCS4DocumentId(hidden);
            // Событие создания временного INDD может изменить открытые документы.
            ensureDocument();
            if (!mtSameCS4Document(documentOf(row.frame))) {
                throw Error(text('The source equation no longer belongs to the original publication.',
                    'Исходная формула больше не принадлежит исходной публикации.'));
            }
        } else {
            temporaryDocuments.push(hidden);
        }
        // Duplicate ONLY the formula frame. The actual publication stays embedded.
        duplicate = concrete(row.frame.duplicate(hidden.pages.item(0)));
        if (mtIsCS4) requireCS4TemporaryDocument(documentOf(duplicate), hiddenInstance);
        var graphics = list(duplicate.allGraphics);
        if (graphics.length !== 1) throw Error('Embedded duplicate does not contain exactly one graphic');
        var link = graphics[0].itemLink;
        if (!valid(link) || link.status !== LinkStatus.LINK_EMBEDDED) throw Error('Embedded duplicate lost its embedded link');
        extractLinkQuietly(link, folder);
        graphics = list(duplicate.allGraphics);
        if (graphics.length !== 1 || graphics[0].itemLink.status === LinkStatus.LINK_EMBEDDED)
            throw Error('Temporary unembed did not produce an external source');
        var file = new File(graphics[0].itemLink.filePath);
        if (!file.exists || normalizedPath(file.parent.fsName) !== normalizedPath(folder.fsName))
            throw Error('Temporary unembed output is outside the private extraction folder');
        if (!/^Eqn\d+\.(eps|wmf|gif)$/i.test(File.decode(file.name))) throw Error('Invalid extracted equation filename: ' + file.fsName);
        row.inputPath = file.fsName; row.temporaryPath = file.fsName; row.stat = sourceStat(file);
        audit('OK', 'EXTRACT_EMBEDDED_COPY', row.sourceLabel,
            'GraphicId=' + row.graphicId + '; HistoricalPath=' + row.historicalPath + '; TemporaryPath=' + row.temporaryPath);
    } catch (extractError) {
        failed = true;
        throw extractError;
    } finally {
        if (hidden && valid(hidden)) try {
            if (mtIsCS4) requireCS4TemporaryDocument(hidden, hiddenInstance);
            hidden.close(SaveOptions.NO);
        } catch (closeError) {
            // В CS4 заново закрываем только экземпляры, закрытие которых
            // не подтвердилось. Успешно закрытая ссылка здесь не сохраняется.
            if (mtIsCS4) temporaryDocuments.push({document: hidden, instance: hiddenInstance});
            if (!failed) throw closeError;
            // The general cleanup retries closing this registered temporary document.
            audit('WARNING', 'CLOSE_TEMP_DOCUMENT', '', errorInfo(closeError));
        }
    }
}
function diagnosticDetail(diagnostic) {
    return 'severity=' + diagnostic.severity + '; code=' + diagnostic.code + '; sourcePosition=' + diagnostic.sourcePosition +
        '; byteOffset=' + diagnostic.byteOffset + '; encountered=' + diagnostic.encountered + '; action=' + diagnostic.action +
        '; lost=' + diagnostic.lost;
}
function acceptNative(row, report) {
    if (!report || typeof report.ok !== 'boolean' || typeof report.requestId !== 'string') throw Error('Invalid native conversion response');
    row.nativeRequestId = report.requestId;
    var i, diagnostic, loss = false, diagnostics = report.diagnostics;
    if (diagnostics === null || diagnostics === undefined) diagnostics = [];
    else if (Object.prototype.toString.call(diagnostics) !== '[object Array]')
        throw Error(text('Invalid native diagnostic list.', 'Некорректный список диагностических сообщений конвертера.'));
    for (i = 0; i < diagnostics.length; i++) {
        diagnostic = diagnostics[i];
        if (!diagnostic || (diagnostic.severity !== 'simplification' && diagnostic.severity !== 'loss'))
            throw Error('Invalid native conversion diagnostic');
        if (diagnostic.severity === 'loss') loss = true;
        audit(diagnostic.severity === 'loss' ? 'ERROR' : 'WARNING', 'NATIVE_DIAGNOSTIC', row.sourceLabel,
            'GraphicId=' + row.graphicId + '; NativeRequestId=' + report.requestId + '; ' + diagnosticDetail(diagnostic));
    }
    if (!report.ok) {
        if (!report.error || typeof report.error.code !== 'string' || typeof report.error.message !== 'string')
            throw Error('Invalid native item error');
        throw Error('MTFileTools [' + report.error.code + ']: ' + report.error.message + '; nativeRequestId=' + report.requestId);
    }
    if (loss) throw Error(text('Loss diagnostics forbid replacing the source formula.', 'Диагностика потери запрещает замену исходной формулы.'));
    if (report.extension !== row.extension || report.mtefVersion !== 5 || report.canonicalCycleVerified !== true ||
        (report.status !== 'exact' && report.status !== 'simplified') || typeof report.latex !== 'string')
        throw Error('Invalid native LaTeX result');
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(report.latex)) throw Error('Native LaTeX contains unsupported control characters');
    if (/\uFFFC/.test(report.latex)) throw Error(text('Native LaTeX contains a reserved object marker.',
        'Код LaTeX содержит служебный маркер объекта.'));
    if (!/\S/.test(report.latex)) throw Error(text('Native LaTeX is empty.',
        'Получен пустой код LaTeX.'));
    row.latex = report.latex;
    // The adapter decodes the LaTeX body. Add only the publication's delimiters.
    row.wrapped = settings.latexTags.open + row.latex + settings.latexTags.close;
    row.status = report.status; row.diagnostics = diagnostics;
    audit('OK', 'CONVERT_MTEF_TO_LATEX', row.sourceLabel,
        'GraphicId=' + row.graphicId + '; NativeRequestId=' + report.requestId + '; status=' + row.status +
        '; canonicalCycleVerified=true; TemporaryPath=' + row.temporaryPath);
}
function convertBatch(batch) {
    var files = [], active = [], i, reports;
    for (i = 0; i < batch.length; i++) {
        try {
            // Check again immediately before asking the native endpoint to read
            // the disk file. In particular, preparation must not authorize a
            // link that became OUT_OF_DATE after snapshotRow().
            validateContext(batch[i]);
            active.push(batch[i]); files.push(new File(batch[i].inputPath));
        } catch (contextError) { skip(batch[i], 'CONTEXT_CHANGED', contextError); }
    }
    if (!active.length) return;
    // Transport/protocol failures abort preparation. Structured item failures
    // skip only that occurrence; no document mutation has occurred yet.
    reports = fileTools().mathTypeToLatexFiles(files);
    if (!reports || reports.length !== active.length) throw Error('MTFileTools result count mismatch');
    for (i = 0; i < active.length; i++) {
        try { acceptNative(active[i], reports[i]); active[i].converted = true; }
        catch (conversionError) { skip(active[i], 'CONVERSION_FAILED', conversionError); }
    }
}
function validateContext(row) {
    ensureDocument();
    if (!valid(row.frame) || !valid(row.graphic) || String(row.frame.id) !== String(row.frameId) ||
        String(row.graphic.id) !== String(row.graphicId)) throw Error('Original equation was removed or replaced');
    if (mtIsCS4 ? !mtSameCS4Document(documentOf(row.frame)) :
            String(documentOf(row.frame).id) !== String(targetDoc.id)) {
        throw Error('Original equation was moved');
    }
    // Before our first mutation, require the exact captured position. Once
    // our transaction expands earlier text, its own index shifts are allowed.
    if (!mutationStarted && identity(row.frame.parent) !== row.originalParent)
        throw Error('Original equation position changed during preparation');
    if (row.originalParentKind === 'Character') {
        if (kind(row.frame.parent) !== 'Character') throw Error('Original equation anchor changed');
        var currentOwner = textOwner(row.frame.parent), currentOwnerId = optional(currentOwner, 'id');
        if (mtHostVersion >= 6 && mtHostVersion < 9 && kind(currentOwner) === 'Cell') {
            currentOwnerId = identity(currentOwner);
        }
        if (kind(currentOwner) !== row.originalTextOwnerKind ||
            (row.originalTextOwnerId !== null && row.originalTextOwnerId !== undefined &&
                String(currentOwnerId) !== String(row.originalTextOwnerId))) throw Error('Original text container changed');
    } else if (identity(row.frame.parent) !== row.originalParent) throw Error('Original equation container changed');
    var graphic = frameGraphic(row.frame, row.graphicId), link = graphic.itemLink;
    if (!valid(link) || String(link.id) !== String(row.linkId) || String(link.name) !== row.linkName ||
        (link.status === LinkStatus.LINK_EMBEDDED) !== row.embedded) throw Error('Original source link changed');
    if (!row.embedded) assertExternalLinkCurrent(link);
    var path = optional(link, 'filePath'); path = path === null || path === undefined ? '' : String(path);
    if (path !== row.historicalPath && (!path || !row.historicalPath || normalizedPath(path) !== normalizedPath(row.historicalPath)))
        throw Error('Original source path changed');
    assertSourceStat(row);
    return graphic;
}
// All text offsets sent to InDesign are Character offsets. Only the scanner
// uses UTF-16 offsets. Each call reads a single bounded half-open interval.
var textBlockSize = 4096;
function textSlice(owner, first, end) {
    if (first === end) return '';
    var size = end - first, chars = owner.characters, texts = optional(owner, 'texts');
    var span, value, i, error = text('Could not read the requested text range.',
        'Не удалось прочитать заданный диапазон текста.');
    if (first < 0 || size < 1 || size > textBlockSize) throw Error(error);
    if (texts && texts.itemByRange) {
        // Use one Text with explicit endpoints, as in MT-Latex2MathType.
        span = concrete(texts.itemByRange(concrete(chars.item(first)), concrete(chars.item(end - 1))));
        if (!valid(span) || span.characters.length !== size ||
                (kind(owner) === 'Story' && span.insertionPoints.item(0).index !== first)) throw Error(error);
    } else {
        span = chars.itemByRange(first, end - 1);
        if (!valid(span)) throw Error(error);
    }
    value = span.contents;
    if (value instanceof Array || Object.prototype.toString.call(value) === '[object Array]') {
        for (i = 0; i < value.length; i++) {
            if (value[i] === null || value[i] === undefined) throw Error(error);
            if (typeof value[i] !== 'string') {
                // Individual Character properties may be SpecialCharacters.
                if (value.length !== size) throw Error(error);
                value[i] = chars.item(first + i).texts.item(0).contents;
                if (typeof value[i] !== 'string') throw Error(error);
            }
        }
        value = value.join('');
    }
    if (value === null || value === undefined) throw Error(error);
    if (typeof value !== 'string' && size === 1)
        value = chars.item(first).texts.item(0).contents;
    if (typeof value !== 'string' || value.length < size) throw Error(error);
    return value;
}

// Ordinary environments such as {matrix} do not change delimiter rules.
// For verbatim, \verb or a partial \begin token, keep the exact text.
function needsLiteralScan(value) {
    return /\\(?:verb|begin(?!\{(?!verbatim\*?\})[A-Za-z]+\*?\}))/.test(value);
}
// Index only the part needed so far. Keep offsets and at most two text blocks,
// including when a verbatim token crosses a block boundary.
function dollarSource(owner, count) {
    var blocks = [], indexed = 0, current = null, previous = null, suffix = '';
    var requests = 0;
    function tick(done) {
        if (progress && ++requests % 8 === 0 &&
                !advance(text('Checking LaTeX delimiters', 'Проверка разделителей LaTeX'),
                    done, count, '', false)) throw dollarCancelled;
    }
    var api = {count:count, length:0, firstDollar:-1, lastDollar:-1, lastSlash:-1, plainTail:null, simple:true, checked:false};
    // Keep the structural characters and one whitespace/content flag per run.
    // Retain backslashes (escapes) and use the raw reader for literal commands.
    // Keep the index bounded even for a book consisting entirely of markup.
    var tokens = [], positions = {}, tokenCount = 0;
    function indexTokens(b) {
        if (!tokens) return;
        if (api.literal) { tokens = null; positions = null; return; }
        var reduced = b.value.replace(/[^$%{}\\\r\n\uFFFC]+/g, function (s) { return /\S/.test(s) ? 'x' : ' '; });
        if (tokenCount + reduced.length > 16 * textBlockSize) { tokens = null; positions = null; return; }
        var raw = -1, at = -1;
        while ((raw = b.value.indexOf('\uFFFC', raw + 1)) >= 0) {
            at = reduced.indexOf('\uFFFC', at + 1);
            positions['$' + (b.base + raw)] = tokenCount + at;
        }
        tokenCount += reduced.length;
        tokens.push(reduced);
    }
    function load(b) {
        if (current === b) return;
        if (previous !== b) {
            tick(b.first);
            var value = textSlice(owner, b.first, b.end);
            if (b.limit !== undefined && b.limit - b.base !== value.length)
                throw Error(text('Text changed during the delimiter check.', 'Текст изменился во время проверки разделителей.'));
            if (previous) previous.value = null;
            b.value = value;
        }
        previous = current;
        current = b;
    }
    function extend(limit) {
        if (!(limit >= 0 && limit <= count)) throw Error('Invalid delimiter scan boundary');
        var b, at;
        while (indexed < limit) {
            b = {first:indexed, end:Math.min(indexed + textBlockSize, count), base:api.length};
            load(b);
            var joined = suffix + b.value;
            if (joined.indexOf('$$') >= 0) api.simple = false;
            if (needsLiteralScan(joined)) { api.simple = false; api.literal = true; }
            suffix = joined.slice(-5);
            at = b.value.indexOf('$');
            if (at >= 0) {
                if (api.firstDollar < 0) api.firstDollar = b.base + at;
                api.lastDollar = b.base + b.value.lastIndexOf('$');
            }
            at = b.value.lastIndexOf('\\');
            if (at >= 0) api.lastSlash = b.base + at;
            if (count > 2 * textBlockSize) indexTokens(b);
            b.limit = b.base + b.value.length;
            blocks.push(b);
            indexed = b.end;
            api.length = b.limit;
            if (indexed === count && tokenCount && tokens) {
                api.tokens = tokens.join('');
                api.positions = positions;
                tokens = null;
            }
        }
    }
    function offset(pos) {
        extend(pos + 1);
        var b = blocks[Math.floor(pos / textBlockSize)];
        if (b.limit - b.base === b.end - b.first) return b.base + pos - b.first;
        return b.base + textSlice(owner, b.first, pos).length;
    }
    function charAt(pos) {
        if (pos < 0 || pos >= api.length) return '';
        if (pos < current.base || pos >= current.limit) {
            var lo = 0, hi = blocks.length - 1, mid;
            while (lo < hi) {
                mid = Math.floor((lo + hi) / 2);
                if (blocks[mid].limit <= pos) lo = mid + 1;
                else hi = mid;
            }
            load(blocks[lo]);
        }
        return current.value.charAt(pos - current.base);
    }
    api.extend = extend;
    api.offset = offset;
    api.charAt = charAt;
    return api;
}

// MTScanDollarLatex receives an empty boundary. Give it the same input code
// units as the old projected string, substituting just the selected anchor.
// Only positions are consumed. Do not copy unrelated tags into its results.
function dollarView(source, offset, wrapped) {
    var inserted = wrapped ? wrapped.length : 0;
    var length = source.length + (inserted ? inserted - 1 : 0);
    function charAt(i) {
        if (i < 0 || i >= length) return '';
        if (!inserted || i < offset) return source.charAt(i);
        if (i < offset + inserted) return wrapped.charAt(i - offset);
        return source.charAt(i - inserted + 1);
    }
    function substr(i, n) {
        var end = Math.min(i + n, length), s = '';
        while (i < end) s += charAt(i++);
        return s;
    }
    function indexOf(token, i) {
        var first = token.charAt(0), last = length - token.length;
        for (; i <= last; i++) if (charAt(i) === first && substr(i, token.length) === token) return i;
        return -1;
    }
    function substring(first, end) {
        return inserted && first === offset && end === offset + inserted ? wrapped : '';
    }
    return {length:length, charAt:charAt, substr:substr, indexOf:indexOf, substring:substring};
}
var dollarCancelled = {};
function dollarProgress(at, total) {
    if (progress && !advance(text('Checking LaTeX delimiters', 'Проверка разделителей LaTeX'),
            at, total, '', false)) throw dollarCancelled;
    return true;
}
function dollarPlacementMatches(source, offset, wrapped) {
    if (source.tokens && !/\\(?:verb|begin)/.test(wrapped)) {
        offset = source.positions['$' + offset];
        if (offset === undefined) return false;
        source = source.tokens;
    }
    if (source.charAt(offset) !== '\uFFFC') return false;
    var projection = dollarView(source, offset, wrapped);
    var found = MTScanDollarLatex(projection, 1, {}, false, undefined, dollarProgress), i, resume = 0;
    while (found.problem && found.problem.resume > resume && found.problem.resume <= offset) {
        resume = found.problem.resume;
        found = MTScanDollarLatex(projection, 1, {}, false, resume, dollarProgress);
    }
    for (i = 0; i < found.length && found[i].start <= offset; i++) {
        if (found[i].start === offset && found[i].end === offset + wrapped.length && found[i].tag === wrapped) return true;
    }
    return false;
}
// An unambiguous story can be paired once before the right-to-left edits.
// A new pair in plain text between complete formulas cannot change either
// neighbour. Keep the full projected scan for adjacent or ambiguous tokens.
function indexDollarPairs(source) {
    if (source.checked) return;
    var tail = source.lastDollar + 1, context = {}, input, found, lastEnd;
    source.plainTail = 0;
    if (source.simple || (tail && source.lastSlash < tail)) {
        input = dollarView(source.tokens || source, 0, '');
        found = MTScanDollarLatex(input, 1, {}, true, undefined, dollarProgress, context);
        if (!found.problem) {
            if (source.simple) source.pairs = found;
            lastEnd = source.tokens ? source.tokens.lastIndexOf('$') + 1 : tail;
            if (tail && source.lastSlash < tail && context.stablePairCount &&
                    found[context.stablePairCount - 1].end === lastEnd) source.plainTail = tail;
        }
    }
    source.checked = true;
}
function outsideDollarPairs(source, offset) {
    if (!source.pairs) return false;
    var pos = source.tokens ? source.positions['$' + offset] : offset;
    if (pos === undefined || (source.tokens || source).charAt(pos) !== '\uFFFC') return false;
    var pairs = source.pairs, low = 0, high = pairs.length, mid;
    while (low < high) {
        mid = Math.floor((low + high) / 2);
        if (pairs[mid].end <= pos) low = mid + 1;
        else high = mid;
    }
    return low === pairs.length || pos < pairs[low].start;
}
var preflightDollarOwner = null, preflightDollarSource = null;
function validateLatexPlacement(row, owner, start, preparing) {
    var chars = owner.characters, left = start - 1;
    var before = start ? chars.item(left).contents : '';
    var preceding = before, slashes = 0;
    while (preceding === '\\') {
        slashes++;
        preceding = left > 0 ? chars.item(--left).contents : '';
    }
    if (slashes % 2 !== 0)
        throw Error(text('The preceding text interferes with the opening LaTeX tag. The source formula was retained.',
            'Предшествующий текст мешает распознать открывающий тег LaTeX. Исходная формула сохранена.'));
    if (settings.latexTags.open !== '$') return;

    var count = chars.length, afterDollar = start + 1 < count && chars.item(start + 1).contents === '$';
    var source, offset, ownerKey = identity(owner);
    if (preparing) {
        if (preflightDollarOwner !== ownerKey || !preflightDollarSource || preflightDollarSource.count !== count) {
            preflightDollarSource = dollarSource(owner, count);
            preflightDollarOwner = ownerKey;
        }
        source = preflightDollarSource;
        // No dollar to the left and no adjacent dollar to the right: no
        // delimiter could consume this opener. Do not scan the rest.
        source.extend(start);
        if (!afterDollar && source.firstDollar === -1) {
            row.dollarContext = false;
            return;
        }
        offset = source.offset(start);
        row.dollarContext = afterDollar || (source.firstDollar !== -1 && source.firstDollar < offset);
        if (!row.dollarContext) return;
        source.extend(count);
        indexDollarPairs(source);
        if (!afterDollar && source.plainTail && offset > source.plainTail &&
                !/\\(?:verb|begin)/.test(row.wrapped)) {
            row.dollarContext = false;
            source = '\uFFFC';
            offset = 0;
        } else if (!afterDollar && before !== '$' && !needsLiteralScan(row.wrapped) &&
                outsideDollarPairs(source, offset)) {
            row.isolatedDollar = {start:start, key:ownerKey};
            source = '\uFFFC';
            offset = 0;
        }
    } else {
        var inserted = resultPositions['$' + ownerKey];
        var ownRightDelimiter = inserted && inserted.minimum + inserted.shift === start + 1;
        if ((!row.dollarContext || (row.isolatedDollar && row.isolatedDollar.start === start && row.isolatedDollar.key === ownerKey)) &&
                before !== '$' && (!afterDollar || ownRightDelimiter)) return;
        // The live story can already contain the replacements to our right.
        source = dollarSource(owner, count);
        source.extend(count);
        offset = source.offset(start);
    }
    // Use the same parser as the reverse command. Two adjacent dollars may
    // be the end of the previous formula and the beginning of the new one.
    if (!dollarPlacementMatches(source, offset, row.wrapped))
        throw Error(text('Adjacent text prevents reading the LaTeX formula with dollar delimiters. The source formula was retained.',
            'В соседнем тексте знаки доллара мешают распознать формулу LaTeX. Исходная формула сохранена.'));
}
function preflight(row) {
    validateContext(row);
    var cell = graphicCellOf(row.frame), anchor = anchorOf(row.frame), owner;
    row.cell = cell; row.cellId = cell ? cell.id : null;
    if (cell) {
        if (typeof cell.convertCellType !== 'function') throw Error('Graphic-cell conversion is unavailable');
        row.orderKey = 'cell:' + identity(cell); row.orderIndex = -1; row.orderDepth = textNestingDepth(cell);
    } else if (anchor && String(anchor.root.id) === String(row.frameId)) {
        owner = textOwner(anchor.character);
        row.orderKey = 'text:' + identity(owner); row.orderIndex = characterIndexInOwner(anchor.character, owner);
        row.orderDepth = textNestingDepth(owner);
        if (!isFinite(row.orderIndex) || row.orderIndex < 0) throw Error('Invalid anchor text index');
        validateLatexPlacement(row, owner, row.orderIndex, true);
    } else {
        if (optional(row.frame, 'contentType') === null) throw Error('The equation frame cannot contain text');
        row.orderKey = 'frame:' + row.frameId; row.orderIndex = -1; row.orderDepth = 0;
    }
    return row;
}
function rememberPreference(object, name, value) {
    savedPreferences.push({object: object, name: name, value: object[name]});
    object[name] = value;
}
function restorePreferences() {
    var i, entry;
    for (i = savedPreferences.length - 1; i >= 0; i--) {
        entry = savedPreferences[i];
        try { entry.object[entry.name] = entry.value; }
        catch (restoreError) { audit('ERROR', 'RESTORE_PREFERENCE', entry.name, errorInfo(restoreError)); }
    }
    savedPreferences = [];
}
function charactersText(range) {
    var value = range.contents;
    return value instanceof Array ? value.join('') : String(value);
}
// Register immediately before the first write. A setter can mutate the
// document and then throw, before this row is added to results. A graphic
// cell can be converted and then replaced in the same row.
function beginMutation(row) {
    if (!touchedRows.length || touchedRows[touchedRows.length - 1] !== row) touchedRows.push(row);
    mutationStarted = true;
}
function shiftResultPositions(ownerKey, start, delta) {
    var group = resultPositions['$' + ownerKey], i, entry, threshold;
    if (!group || delta === 0) return;
    threshold = start - group.shift;
    // Right-to-left replacement ordinarily shifts every earlier result in this
    // container. If live indices differ, update just the starts past the marker.
    if (threshold < group.minimum) {
        group.shift += delta;
        return;
    }
    for (i = 0; i < group.items.length; i++) {
        entry = group.items[i];
        if (entry.position > threshold) entry.position += delta;
    }
}
function trackResultPosition(result) {
    var key = '$' + result.ownerKey;
    var group = resultPositions[key];
    if (!group) group = resultPositions[key] = {items: [], shift: 0, minimum: result.start};
    // Keep each stored position relative to the container's accumulated shift.
    result.position = result.start - group.shift;
    group.minimum = Math.min(group.minimum, result.position);
    group.items.push(result);
}
function verifyLatexStyle(range) {
    var applied = range.appliedCharacterStyle, values = applied instanceof Array ? applied : [applied], i;
    if (values.length) {
        for (i = 0; i < values.length; i++)
            if (!valid(values[i]) || String(values[i].id) !== String(latexStyle.id)) break;
        if (i === values.length) return;
    }
    throw Error(text('The LaTeX character style was not applied to the whole replacement.',
        'Ко всему вставленному тексту LaTeX не применён заданный символьный стиль.'));
}
function applyLatexStyle(result) {
    var range = verifyTextResult(result);
    range.appliedCharacterStyle = latexStyle;
    range.clearOverrides(OverrideType.CHARACTER_ONLY);
    verifyTextResult(result);
}
function insertedTextMatches(owner, range, start, count, expected) {
    if (count <= textBlockSize) return charactersText(range) === expected;
    var first, end, part, offset = 0;
    for (first = start; first < start + count; first = end) {
        end = Math.min(first + textBlockSize, start + count);
        part = textSlice(owner, first, end);
        if (expected.substr(offset, part.length) !== part) return false;
        offset += part.length;
    }
    return offset === expected.length;
}
function verifyTextResult(result) {
    if (!valid(result.owner)) throw Error('Result text container disappeared');
    var count = result.length === undefined ? result.text.length : result.length;
    var start = result.position === undefined ? result.start :
        result.position + resultPositions['$' + result.ownerKey].shift;
    var range = result.owner.characters.itemByRange(start, start + count - 1);
    if (!valid(range) || !insertedTextMatches(result.owner, range, start, count, result.text)) throw Error('Inserted LaTeX does not match the conversion result');
    return range;
}
function replaceAnchor(row, anchor) {
    var marker = concrete(anchor.character), owner = textOwner(marker), start = characterIndexInOwner(marker, owner);
    var ownerKey = identity(owner);
    var previousCount = owner.characters.length;
    if (!isFinite(start) || start < 0 || start >= previousCount) throw Error('Invalid live anchor index');
    validateLatexPlacement(row, owner, start, false);
    var traceFirst = !mutationStarted && MTJournal.allows('TRACE');
    if (traceFirst) audit('TRACE', 'BEGIN_MARKER_CONTENTS', ownerKey,
        'GraphicId=' + row.graphicId + '; Anchor=' + start);
    beginMutation(row);
    marker.contents = row.wrapped;
    if (traceFirst) audit('TRACE', 'END_MARKER_CONTENTS', ownerKey, 'GraphicId=' + row.graphicId);
    var insertedCount = owner.characters.length - previousCount + 1;
    if (insertedCount <= 0) throw Error('Invalid inserted character count');
    var result = {owner: owner, ownerKey: ownerKey, start: start, length: insertedCount, text: row.wrapped, type: 'anchor'};
    applyLatexStyle(result);
    if (traceFirst) audit('TRACE', 'END_ANCHOR_STYLE', ownerKey, 'GraphicId=' + row.graphicId);
    shiftResultPositions(ownerKey, start, insertedCount - 1);
    row.result = result;
    if (valid(row.graphic) || valid(row.frame)) throw Error('The source anchored equation was not removed');
}
function replaceFrame(row) {
    var frame = row.frame, bounds = listNumbers(frame.geometricBounds), parentKey = identity(frame.parent);
    var source = frameGraphic(frame, row.graphicId);
    beginMutation(row);
    source.remove();
    frame.contentType = ContentType.TEXT_TYPE;
    frame = frameById(row.frameId);
    if (kind(frame) !== 'TextFrame') throw Error('Equation frame did not become a text frame');
    // No fitting or auto-enlargement: code remains complete even if overset.
    if (typeof AutoSizingTypeEnum !== 'undefined') frame.textFramePreferences.autoSizingType = AutoSizingTypeEnum.OFF;
    frame.contents = row.wrapped;
    var owner = concrete(frame.parentStory);
    row.result = {owner: owner, ownerKey: identity(owner), start: 0, length: owner.characters.length,
        text: row.wrapped, type: 'frame', frame: frame};
    applyLatexStyle(row.result);
    var current = listNumbers(frame.geometricBounds), i;
    for (i = 0; i < bounds.length; i++) if (Math.abs(current[i] - bounds[i]) > 0.001) throw Error('Text conversion changed frame geometry');
    // TextFrame.contents can omit overset text. Verify the complete Story.
    if (identity(frame.parent) !== parentKey) throw Error('Text frame parent changed');
    verifyTextResult(row.result);
}
function applyRow(row) {
    validateContext(row);
    if (row.cell && Number(row.cell.cellType) === Number(CellTypeEnum.GRAPHIC_TYPE_CELL)) {
        beginMutation(row);
        row.cell.convertCellType(CellTypeEnum.TEXT_TYPE_CELL, true);
        // Preserve-data conversion makes the existing page item inline. Its ID
        // must survive; never replace the whole cell contents blindly.
        row.frame = frameById(row.frameId);
        row.graphic = frameGraphic(row.frame, row.graphicId);
    }
    var anchor = anchorOf(row.frame);
    if (anchor && String(anchor.root.id) === String(row.frameId)) replaceAnchor(row, anchor);
    else replaceFrame(row); // Nested anchored groups retain ALL their siblings.
    trackResultPosition(row.result);
    results.push(row);
}
function verifyBatch() {
    ensureDocument();
    var i, row, phase = text('Verifying replacements', 'Проверка замен');
    for (i = 0; i < results.length; i++) {
        if (i % 64 === 0 && !advance(phase, i, results.length, '')) return;
        row = results[i]; verifyLatexStyle(verifyTextResult(row.result));
        if (valid(row.graphic) && String(row.graphic.id) === String(row.graphicId))
            throw Error('Source graphic still exists after replacement: ' + row.graphicId);
        if (row.result.type === 'frame') row.overflow = row.result.frame.overflows === true;
        else row.overflow = optional(row.result.owner, 'overflows') === true;
    }
    // A click queued during the final DOM verification must still reach the
    // existing rollback path before main commits the undo transaction.
    advance(phase, results.length, results.length, '', true);
}
function applyPreparedBatch() {
    var quotePrefs = targetDoc.textPreferences;
    var savedQuotes = quotePrefs.typographersQuotes;
    try {
        quotePrefs.typographersQuotes = false;
        if (quotePrefs.typographersQuotes !== false)
            throw Error('Cannot disable InDesign typographic quote substitution');
        var i;
        for (i = 0; i < ready.length; i++) {
            if (!advance(text('Replacing equations with LaTeX', 'Замена формул текстом LaTeX'), i,
                    ready.length, ready[i].sourceLabel)) return;
            // DO NOT catch-and-continue after mutation. One failed DOM operation
            // invalidates the named transaction; the caller owns its rollback.
            try { applyRow(ready[i]); }
            catch (applyError) {
                if (applyError === dollarCancelled && progress.cancelled()) return;
                throw applyError;
            }
        }
        if (!advance(text('Verifying replacements', 'Проверка замен'), 0, results.length, '', true)) return;
        perfStep('verify_replacements');
        verifyBatch();
    } finally {
        quotePrefs.typographersQuotes = savedQuotes;
    }
}
// Undo may restore a formula with new DOM references. Resolve only this
// equation, by its original link or frame ID if the old graphic is stale.
function restoredGraphic(row) {
    var graphic = row.graphic, link, frame;
    if (valid(graphic) && String(graphic.id) === String(row.graphicId)) return graphic;
    try {
        link = targetDoc.links.itemByID(row.linkId);
        if (valid(link)) {
            graphic = link.parent;
            if (valid(graphic) && String(graphic.id) === String(row.graphicId)) return graphic;
        }
    } catch (ignoredLinkLookup) {}
    frame = row.frame;
    if (!valid(frame) || String(frame.id) !== String(row.frameId)) {
        try { frame = targetDoc.pageItems.itemByID(row.frameId); }
        catch (ignoredFrameLookup) { return null; }
    }
    if (!valid(frame) || String(frame.id) !== String(row.frameId)) return null;
    return frameGraphic(frame, row.graphicId);
}
function restoredSources() {
    var i, row, graphic, frame, link;
    for (i = 0; i < touchedRows.length; i++) {
        row = touchedRows[i]; graphic = restoredGraphic(row);
        if (!valid(graphic)) return false;
        frame = graphic.parent; link = graphic.itemLink;
        if (!valid(frame) || !valid(link) ||
            String(frame.id) !== String(row.frameId) || String(link.id) !== String(row.linkId) ||
            String(link.name) !== row.linkName || (link.status === LinkStatus.LINK_EMBEDDED) !== row.embedded ||
            identity(frame.parent) !== row.originalParent) return false;
        if (row.cellId !== null && row.cellId !== undefined) {
            var restoredCell = graphicCellOf(frame);
            if (!valid(restoredCell) || String(restoredCell.id) !== String(row.cellId)) return false;
        }
        var restoredBounds = listNumbers(frame.geometricBounds), b;
        for (b = 0; b < row.frameBounds.length; b++) if (Math.abs(restoredBounds[b] - row.frameBounds[b]) > 0.001) return false;
    }
    return true;
}
function rollbackBatch() {
    ensureDocument();
    if (!mutationStarted) { rollbackConfirmed = true; return; }
    // Some host errors may already have reverted the transaction. Never undo
    // an unrelated user's action when our unique step is absent.
    var ownsStep = String(targetDoc.undoName) === transactionName;
    if (ownsStep) targetDoc.undo();
    if (!restoredSources()) {
        if (!ownsStep) throw Error(text('Owned undo step is unavailable; automatic rollback cannot be confirmed.',
            'Собственное действие Undo недоступно; автоматический откат не подтверждён.'));
        throw Error(text('Rollback verification failed; inspect the document before continuing.',
            'Проверка отката не пройдена; проверьте публикацию перед продолжением.'));
    }
    rollbackConfirmed = true;
    audit('WARNING', 'BATCH_ROLLED_BACK', targetDoc.name, 'Prepared=' + ready.length +
        '; Replaced=0; CheckedEquations=' + touchedRows.length);
}
function attemptRollback() {
    try {
        rollbackBatch();
    } catch (rollbackError) {
        rollbackFailure = errorInfo(rollbackError);
        // CS4 может потерять объект публикации, пока обрабатывается ошибка.
        // Тема записи вторична. Сохраняем причину отказа отката и исходную ошибку.
        audit('ERROR', 'ROLLBACK_FAILED', mtIsCS4 ? (optional(targetDoc, 'name') || '') :
            targetDoc.name, rollbackFailure);
    }
}
function removeTemporary(entry) {
    if (entry instanceof Folder) {
        var children = entry.getFiles(), i;
        for (i = 0; i < children.length; i++) removeTemporary(children[i]);
    }
    if (entry.exists && !entry.remove()) throw Error('Cannot remove temporary entry: ' + entry.fsName);
}
function cleanupTemporary() {
    var i;
    var keepTemporary = false;
    for (i = 0; i < temporaryDocuments.length; i++) {
        try {
            if (mtIsCS4) {
                var entry = temporaryDocuments[i];
                if (valid(entry.document)) {
                    requireCS4TemporaryDocument(entry.document, entry.instance);
                    entry.document.close(SaveOptions.NO);
                }
            } else {
                if (valid(temporaryDocuments[i])) temporaryDocuments[i].close(SaveOptions.NO);
            }
        } catch (closeError) {
            if (mtIsCS4) keepTemporary = true;
            audit('WARNING', 'CLOSE_TEMP_DOCUMENT', '', errorInfo(closeError));
            notes.push(errorInfo(closeError));
        }
    }
    if (mtIsCS4 && keepTemporary) {
        // Открытый временный документ может ссылаться на извлечённый файл.
        var retained = text('Temporary files retained: ', 'Временные файлы сохранены: ') + temporaryRoot.fsName;
        audit('WARNING', 'TEMP_CLEANUP', temporaryRoot.fsName, retained);
        notes.push(retained);
        return;
    }
    if (temporaryRoot && temporaryRoot.exists) {
        try { removeTemporary(temporaryRoot); }
        catch (cleanupError) { audit('WARNING', 'TEMP_CLEANUP', temporaryRoot.fsName, errorInfo(cleanupError)); notes.push(errorInfo(cleanupError)); }
    }
}
function commitLog() {
    var i, row;
    for (i = 0; i < results.length; i++) {
        row = results[i]; replaced++;
        if (row.status === 'simplified') simplified++;
        if (row.overflow) {
            overflowCount++;
            audit('WARNING', 'TEXT_OVERFLOW', row.sourceLabel, 'GraphicId=' + row.graphicId +
                '; Full LaTeX is stored; some text is overset; ' + row.wrapped);
        }
        // This is deliberately AFTER the transaction and final verification.
        audit('OK', 'REPLACED_WITH_LATEX', row.sourceLabel, 'GraphicId=' + row.graphicId + '; FrameId=' + row.frameId +
            '; LinkId=' + row.linkId + '; NativeRequestId=' + row.nativeRequestId + '; status=' + row.status +
            '; TemporaryPath=' + row.temporaryPath + '; Successfully replaced with ' + row.wrapped);
    }
}
function showReport() {
    var countKnown = committed || !mutationStarted || rollbackConfirmed;
    var report = text('Equation candidates: ', 'Кандидатов формул: ') + sourceCount + '\n' +
        (countKnown ? text('Replaced with LaTeX: ', 'Заменено на LaTeX: ') + replaced :
            text('The number of applied replacements could not be verified.',
                'Не удалось подтвердить число применённых замен.')) + '\n' +
        text('Skipped with errors: ', 'Пропущено с ошибками: ') + skipped;
    if (countKnown && sourceCount > replaced + skipped)
        report += '\n' + text('Not applied: ', 'Не применено: ') + (sourceCount - replaced - skipped);
    if (progress.cancelled()) report += '\n' + text('Cancelled by the user.', 'Остановлено пользователем.');
    if (simplified) report += '\n' + text('Converted with simplifications: ', 'Преобразовано с упрощениями: ') + simplified;
    if (overflowCount) report += '\n' + text('Text overflow warnings: ', 'Предупреждений о переполнении текста: ') + overflowCount;
    if (fatal) report += '\n\n' + MTUI.display(fatal);
    if (rollbackConfirmed && mutationStarted) report += '\n' + text('All replacements in this batch were rolled back.', 'Все замены этого пакета отменены.');
    if (rollbackFailure) report += '\n\n' + MTUI.display(rollbackFailure);
    if (notes.length) {
        report += '\n\n' + text('Details:', 'Подробности:');
        var i, budget = 10000;
        for (i = 0; i < notes.length && budget > 0; i++) {
            var line = MTUI.display(notes[i]);
            report += '\n\n' + line.substr(0, Math.min(line.length, budget)); budget -= line.length;
        }
        if (i < notes.length || budget < 0)
            report += '\n\n' + text('The details shown here were shortened.', 'Подробности в этом окне сокращены.');
    }
    var logPath = MTJournal.path();
    if (logPath) report += '\n\n' + text('Log: ', 'Журнал: ') + logPath;
    if (logFailed || MTJournal.failed()) report += '\n\n' + text('Some log records could not be written.', 'Не удалось записать часть записей журнала.');
    // Dialog matches the source scripts and keeps long diagnostics scrollable.
    var window = new Window('dialog', title);
    window.orientation = 'column'; window.alignChildren = ['fill', 'top'];
    var field = window.add('edittext', undefined, report, {multiline: true, readonly: true, scrolling: true});
    field.preferredSize = [700, 430];
    window.add('button', undefined, 'OK', {name: 'ok'});
    window.show();
}

function perfStep(nextPhase) {
    if (!perfEnabled) return;
    var now = new Date().getTime();
    if (perfPhase) perfFields.push(perfPhase + '_ms=' + Math.max(0, now - perfSince));
    perfSince = now;
    perfPhase = nextPhase;
}
function reportPerf() {
    if (!perfEnabled) return;
    perfStep('');
    var status = fatal || rollbackFailure ? 'FAILED' : progress.cancelled() ? 'CANCELLED' :
        !sourceCount ? 'EMPTY' : (skipped || simplified || overflowCount) ? 'PARTIAL' : 'SUCCESS';
    MTJournal.write('PERF', 'PERF_MATHTYPE2LATEX', '', 'status=' + status +
        '; total_ms=' + Math.max(0, perfSince - perfStarted) + '; selected=' + sourceCount +
        '; replaced=' + (rollbackFailure && !committed ? 'unknown' : replaced) + '; skipped=' + skipped +
        '; ' + perfFields.join('; '));
}
function main() {
    perfStep('collect_graphics');
    if (!targetDoc) throw Error(text('Open a document first.', 'Сначала откройте публикацию.'));
    ensureDocument();
    var i, graphic, row, key, seen = {};
    for (i = 0; i < settingsErrors.length; i++) throw settingsErrors[i];
    if (!advance(text('Collecting equation sources', 'Сбор исходных формул'), 0, 0, '', true)) return;
    var selection = list(app.selection);
    audit('BEGIN', 'COLLECT', targetDoc.name, 'Scope=' + (selection.length ? 'Selection' : 'Document'));
    var graphics = collectGraphics(selection);
    if (progress.cancelled()) return;
    perfStep('prepare_sources');
    for (i = 0; i < graphics.length; i++) {
        graphic = graphics[i]; key = '$' + identity(graphic);
        if (seen[key]) continue;
        seen[key] = true;
        if (!advance(text('Checking equation sources', 'Проверка исходных формул'), i, graphics.length, '')) return;
        var link = optional(graphic, 'itemLink');
        if (!valid(link) || !/^Eqn\d+\.(eps|wmf|gif)$/i.test(String(link.name))) continue;
        sourceCount++; row = null;
        try {
            row = snapshotRow(graphic);
            if (row.embedded) extractEmbedded(row, sourceCount);
            rows.push(row);
        } catch (prepareError) {
            if (prepareError && prepareError.mtInteractionFailure) throw prepareError;
            skip(row || {sourceLabel: String(optional(link, 'filePath') || link.name), graphicId: optional(graphic, 'id'),
                frameId: optional(optional(graphic, 'parent'), 'id')}, 'PREPARE_FAILED', prepareError);
        }
    }
    graphics = null; seen = null;
    perfStep('convert_mtef_to_latex');
    for (i = 0; i < rows.length; i++) {
        row = rows[i];
        if (!advance(text('Converting MTEF to LaTeX', 'Преобразование MTEF в LaTeX'), i, rows.length, row.sourceLabel)) return;
        convertBatch([row]);
    }
    perfStep('preflight');
    for (i = 0; i < rows.length; i++) if (rows[i].converted) {
        if (!advance(text('Checking text placement', 'Проверка размещения в тексте'), i, rows.length, rows[i].sourceLabel)) return;
        try { ready.push(preflight(rows[i])); }
        catch (contextError) {
            if (contextError === dollarCancelled || progress.cancelled()) return;
            skip(rows[i], 'CONTEXT_CHANGED', contextError);
        }
    }
    preflightDollarOwner = null; preflightDollarSource = null;
    // No live app.selection, document.currentSelection, or external callback is
    // consulted once preparation finishes. Each text container is independent.
    ready.sort(function(a, b) {
        // Outer text runs first. Later cell/footnote edits do not shift the
        // parent story's table/footnote markers or its inserted result ranges.
        if (a.orderDepth !== b.orderDepth) return a.orderDepth - b.orderDepth;
        if (a.orderKey < b.orderKey) return -1;
        if (a.orderKey > b.orderKey) return 1;
        return b.orderIndex - a.orderIndex;
    });
    audit('OK', 'PREPARED', targetDoc.name, 'Candidates=' + sourceCount + '; Ready=' + ready.length + '; Skipped=' + skipped);
    if (!ready.length || !advance(text('Replacing equations with LaTeX', 'Замена формул текстом LaTeX'),
            0, ready.length, '', true)) return;
    perfStep('apply_replacements');
    // The default style and its saved local setting are document setup. The
    // formula transaction can be undone without leaving a stale INI reference.
    latexStyle = prepareLatexStyle();
    rememberPreference(app.scriptPreferences, 'enableRedraw', false);
    try {
        app.doScript(applyPreparedBatch, ScriptLanguage.JAVASCRIPT, [], UndoModes.ENTIRE_SCRIPT, transactionName);
    } catch (mutationError) {
        perfStep('rollback');
        attemptRollback();
        throw mutationError;
    }
    if (progress.cancelled()) {
        perfStep('rollback');
        attemptRollback();
        return;
    }
    committed = true;
    perfStep('commit_report');
    commitLog();
}

// MT-MATHTYPE2LATEX-ENTRY: tests may replace this final entry block in memory.
try {
    main();
} catch (error) {
    fatal = errorInfo(error);
    audit('ERROR', committed ? 'POST_COMMIT_ERROR' : 'RUN_FAILED', targetDoc ? optional(targetDoc, 'name') : '', fatal);
} finally {
    perfStep('restore_and_cleanup');
    restorePreferences();
    cleanupTemporary();
    progress.close();
    audit('END', 'RUN', targetDoc ? optional(targetDoc, 'name') : '', 'Committed=' + committed +
        '; Replaced=' + replaced + '; Skipped=' + skipped + '; Cancelled=' + progress.cancelled() + '; RollbackConfirmed=' + rollbackConfirmed);
    reportPerf();
    MTJournal.finish();
}
showReport();
})();
