/* MT-MathML2Mathtype.jsx — synchronous InDesign ExtendScript / ES3.
 * Finds complete MathML roots inside the existing LaTeX-to-MathType selection scope.
 * MTFileTools creates and saves the MathType file through the new text endpoint.
 * Each file is placed inline before its source is removed. Formatting is deferred
 * to one MT-TreatEq run over only the successfully inserted inline anchors.
 */
#target "InDesign"
#include "MT-PublicationLog.jsxinc"
#include "MT-FormulaLabel-MathMLCompare.jsxinc"
#include "MT-FormulaLabel-FileDigest.jsxinc"
#include "MT-GateProfile.jsxinc"
#include "MT-EquationDestination.jsxinc"
(function () {
    // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
    var mtHostVersion = parseFloat(app.version);
    var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;
    // Endnotes appeared in InDesign 13 (CC 2018), not in CS4-CC 2017.
    var mtIsLegacyEndnotesHost = mtHostVersion < 13;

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
var scriptFile = new File($.fileName), scriptFolder = scriptFile.parent;
var title = 'MT-MathML2Mathtype';
var requestId = String(new Date().getTime()) + '-' + String(Math.floor(Math.random() * 2147483647));
var MTUI = MTCreateUI(scriptFolder);
var doc = null, context = null, settings = {}, ranges = [], notes = [], results = [];
var scanCompleted = false;
var sourceCount = 0, placedCount = 0, replaced = 0, partialCount = 0, skipped = 0, adapter = null, progress = null;
var formattingIssue = false, protectedOffsets = {};
var scopeCancellation = {};
var perfEnabled = false, perfSince = 0, perfStarted = 0, perfPhase = '', perfFields = [];
var renderMs = 0, renderCalls = 0, placementMs = 0, placementCalls = 0, perfDialogMs = 0;
var rangeSeen = {}, itemSeen = {}, logFailed = false, fatal = '', restored = [];
try { if (app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {}
var mtCS4OriginalId = null, mtCS4IdentityError = null;

function MTCreateProgress(title, enabled) {
    // MT-PROGRESS-THROTTLE-250: общий предел перерисовки для всех фаз.
    var w = null, failed = false, closing = false, cancelRequested = false, cancellable = true;
    var lastCompleted = 0, logicalTotal = 0, lastPaint = 0;
    var paintedPhase = null, paintedPath = null, paintedTotal = -1, paintedCompleted = -1;
    var paintedCount = null, paintedVisible = null;
    function warn(error) {
        try {
            if (MTJournal) MTJournal.write('WARN', 'PROGRESS_UI', title, String(error));
            else $.writeln('[' + title + ' progress] ' + String(error));
        } catch (ignoredProgressLog) {}
    }
    function requestCancel() {
        if (!cancellable || cancelRequested) return;
        cancelRequested = true;
        if (w) try {
            w.cancelButton.enabled = false;
            w.phaseText.text = MTUI.text('Stopping after the current step', 'Остановка после текущего этапа');
        } catch (progressError) { warn(progressError); }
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
                w.cancelButton.enabled = cancellable;
                w.cancelButton.onClick = function() {
                    if (w && !closing) requestCancel();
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
    return {update: update, close: close, requestCancel: requestCancel, cancelled: function() { return cancelRequested; },
        finish: function() {
            cancellable = false;
            if (w) try { if (w.cancelButton) w.cancelButton.enabled = false; }
            catch (progressError) { warn(progressError); }
        }};
}

var MTJournal = (function() {
    var scriptName = 'MT-MathML2Mathtype.jsx';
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
    api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
    return api;
})();

var MTSettings = (
    /**
     * Создаёт автономный модуль MTSettings с OWNER=Latex2MathType, схемой общих параметров и локальным контекстом
     * загрузки. Читает настройки и сохраняет параметры размещения в локальном INI.
     */
    function() {
        var OWNER = "Latex2MathType";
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
        function readText(file, raw) {
            if (raw === undefined) raw = readBytes(file);
            var f, result, encoding = "CP1251",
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
            if (!file || !file.exists) return null;
            var raw = readBytes(file), parsed = parse(readText(file, raw));
            parsed.snapshot = raw;
            return parsed;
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
            return File.fs === "Windows" ? MTGatePathKey(a) === MTGatePathKey(b) :
                a.fullName === b.fullName;
        }

        /**
         * Возвращает путь к mtscript.ini в указанной папке. Сам файл не создаёт.
         */
        function iniIn(folder) {
            return new File(folder.fullName + "/mtscript.ini");
        }

        function localIniIn(folder, globalFolder, globalFile) {
            var file = iniIn(folder),
                local = folder.alias ? folder.resolve() : folder,
                global = globalFolder.alias ? globalFolder.resolve() : globalFolder,
                globalTarget = globalFile.alias ? globalFile.resolve() : globalFile;
            if (!local || !global || !globalTarget || sameFile(local, global) || file.alias ||
                    sameFile(globalTarget, file) || (folder.alias && sameFile(globalTarget, iniIn(local))))
                fail('A separate local settings file is required.', 'Требуется отдельный локальный файл настроек.', file.fsName);
            return file;
        }

        function requireSettingsSnapshot(file, expected) {
            if (file.alias) fail('Cannot overwrite a settings shortcut.',
                'Нельзя заменять ярлык вместо файла настроек.', file.fsName);
            if (expected !== undefined && (file.exists ? readBytes(file) : null) !== expected)
                fail('Settings changed during saving.', 'Настройки изменились во время сохранения.', file.fsName);
        }

        function writeBatch(items) {

            var staged = [],
                stamp = String(new Date().getTime()) + "-" + (++serial),
                i, j, item, f, temp, backup, state, err;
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
                        bytes: utf16LEBytes(item.text),
                        existed: f.exists,
                        tempOpened: false,
                        tempWritten: false,
                        moved: false,
                        installed: false
                    };
                    if (temp.exists || temp.alias || state.rollback.exists || state.rollback.alias) fail("Temporary file already exists",
                        "Временный файл уже существует", temp.fsName);
                    staged.push(state);
                    temp.encoding = "BINARY";
                    if (!temp.open("w")) fail("Unable to create temporary file",
                        "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                    state.tempOpened = true;
                    try {
                        temp.encoding = "BINARY";
                        if (!temp.write(state.bytes) || temp.error) fail("Unable to write settings",
                            "Не удалось записать настройки", temp.fsName + "\n" + temp.error);
                        state.tempWritten = true;
                    } catch (LogWriteError) {

                        try {
                            MTJournal.error('SETTINGS_WRITE_BYTES', LogWriteError);
                        } catch (ignoredLogError) {}
                        throw LogWriteError;
                    } finally {
                        if (!temp.close()) fail("Unable to close settings file",
                            "Не удалось закрыть файл настроек", temp.fsName);
                    }
                    if (readBytes(temp) !== state.bytes) fail("Settings verification failed",
                        "Не прошла проверка записанных настроек", temp.fsName);
                    if (state.existed) {
                        backup = new File(f.fullName + ".bak");
                        requireSettingsSnapshot(backup);
                        if (!f.copy(backup.fullName)) fail("Unable to create backup",
                            "Не удалось создать резервную копию", backup.fsName);
                    }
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
                    requireSettingsSnapshot(new File(state.file.fullName), null);
                    temp = new File(state.temp.fullName);
                    requireSettingsSnapshot(temp, state.bytes);
                    if (!temp.rename(state.file.name)) fail("Unable to install settings file",
                        "Не удалось установить файл настроек", state.file.fsName + "\n" + temp.error
                        );
                    state.installed = true;
                    requireSettingsSnapshot(new File(state.file.fullName), state.bytes);
                }
            } catch (error) {

                try {
                    MTJournal.error('SETTINGS_WRITE', error);
                } catch (ignoredLogError) {}
                err = error && error.message ? error.message : String(error);
                for (i = staged.length - 1; i >= 0; i--) {
                    state = staged[i];
                    if (state.installed) {
                        f = new File(state.file.fullName);
                        try {
                            if (!f.alias && f.exists && readBytes(f) === state.bytes) {
                                if (f.remove()) state.installed = false;
                                else err += "\n" + text("Unable to roll back: ", "Не удалось откатить: ") + f.fsName;
                            }
                        } catch (unavailableInstalledFile) {}
                    }
                    if (state.moved) {
                        f = new File(state.file.fullName);
                        if (state.installed || f.exists || f.alias || !new File(state.rollback.fullName).rename(state.file.name))
                            err += "\n" + text("Restore from backup: ",
                            "Восстановите из резервной копии: ") + state.rollback.fsName;
                    }
                    temp = new File(state.temp.fullName);
                    try {
                        if (state.tempOpened && !temp.alias && temp.exists && (!state.tempWritten || readBytes(temp) === state.bytes)) temp.remove();
                    } catch (unavailableStagedFile) {}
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

        /** Возвращает папку формул этой операции, наследуя локальный NewEq/Folder. */
        function ownDefaults(folder, local) {
            var previous = local ? get(local, 'NewEq', 'Folder') : undefined;
            return {
                Folder: previous === undefined || !trim(previous)
                    ? folder.fullName + '/Equations' : previous
            };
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
         * локальный INI собственными ключами операции. При предварительной проверке открывает INI только для чтения.
         * Возвращает context с файлами, документом и значениями.
         */
        function load(folder, target, preflightOnly) {
            folder = new Folder(folder);
            kitFolder = folder;
            if (!target) target = app.documents.length ? app.activeDocument : null;
            var localFolder = documentFolder(target),
                globalFile = iniIn(folder),
                localFile = localIniIn(localFolder, folder, globalFile);
            if (!globalFile.exists && OWNER !== 'Dialog') fail(
                'Global settings are missing. Run MT-Dialog first.',
                'Глобальный mtscript.ini отсутствует. Установите параметры через MT-Dialog и повторите запуск.',
                globalFile.fsName);
            var globalDoc = read(globalFile),
                localDoc = read(localFile),
                values = defaults(),
                lines, folderSetting, hasFolder;
            merge(globalDoc, values, globalFile);
            if (!localDoc) {
                var migrateLocal = $.evalFile(new File(folder.fullName + '/MT-SettingsMigration.jsxinc'));
                localFile = migrateLocal(localFolder, folder, values.myLanguage === 'Russian');
                localDoc = read(localFile);
            }
            merge(localDoc, values, localFile);
            folderSetting = localDoc ? get(localDoc, OWNER, 'Folder') : undefined;
            hasFolder = folderSetting !== undefined && trim(folderSetting) !== '';
            values.myPath = hasFolder ? folderSetting : ownDefaults(localFolder, localDoc).Folder;
            values.myLatexDelimiter = localDoc ? get(localDoc, OWNER, 'Delimiter') : undefined;
            values.myDestinationFolder = localDoc ? get(localDoc, 'NewEq', 'Folder') : undefined;
            values.myNumberMask = localDoc ? get(localDoc, 'NewEq', 'Mask') : undefined;
            values.myFirstNumber = localDoc ? get(localDoc, 'NewEq', 'FirstNumber') : undefined;
            if (!preflightOnly && globalFile.exists && (!localDoc || !localDoc.isIni || !hasFolder)) {
                // Выбор разделителей и символьного стиля относится к отдельной публикации.
                lines = localDoc ? (localDoc.isIni ? localDoc.lines.slice(0) : parse(format(values, localDoc)).lines) :
                    parse(format(values, globalDoc)).lines;
                if (!localDoc && globalDoc) {
                    if (get(globalDoc, OWNER, 'Delimiter') !== undefined)
                        set(lines, OWNER, 'Delimiter', 'Brackets');
                    if (get(globalDoc, 'MathType2Latex', 'CharacterStyle') !== undefined)
                        set(lines, 'MathType2Latex', 'CharacterStyle', '');
                }
                set(lines, OWNER, 'Folder', values.myPath);
                writeBatch([{
                    file: localFile,
                    snapshot: localDoc ? localDoc.snapshot : null,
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
            current = context;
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
         * Сохраняет параметры назначения в локальном INI публикации.
         * Проверяет адрес назначения и записывает все изменения одной операцией.
         */
        function saveLocal(context, changes) {
            if (!context) context = current;
            if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
            var expected = localIniIn(documentFolder(context.document), new Folder(context.folder),
                    new File(context.globalFile.fullName)),
                sections = {Folder: OWNER, DestinationFolder: 'NewEq', Mask: 'NewEq', FirstNumber: 'NewEq', Format: 'Equations'},
                k, key, section, value, changed = false;
            if (!sameFile(expected, context.documentFile) || sameFile(expected, context.globalFile))
                fail('Invalid local settings destination', 'Неверный путь локальных настроек');
            var previous = read(expected);
            var lines = !previous ? [] : previous.isIni ? previous.lines.slice(0) :
                parse(format(context.values, previous)).lines;
            for (k in changes)
                if (changes.hasOwnProperty(k)) {
                    if (!sections.hasOwnProperty(k))
                        fail('The script cannot change this setting',
                            'Скрипту запрещено менять этот параметр', OWNER + '/' + k);
                    section = sections[k];
                    key = k === 'DestinationFolder' ? 'Folder' : k;
                    value = String(changes[k]);
                    if (/[\r\n\x00]/.test(value)) fail('Invalid setting value',
                        'Значение настройки содержит перевод строки или NUL', section + '/' + k);
                    if (!previous || get(previous, section, key) !== value) {
                        set(lines, section, key, value);
                        changed = true;
                    }
                }
            if (!changed) return;
            writeBatch([{
                file: expected,
                snapshot: previous ? previous.snapshot : null,
                text: finish(lines)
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
            var gate = new File(kitFolder.fullName + '/MTGateCC/MTGate.ini'),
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

        function padded(n, width) {
            while (n.length < width) n = '0' + n;
            return n;
        }

        function scan(folder) {
            var files = folder.getFiles(),
                result = {max: '0', widths: {}},
                i, m, width;
            if (!files) throw Error(tr('The chosen folder is unavailable: ',
                'Выбранная папка недоступна: ') + folder.fsName);
            for (i = 0; i < files.length; i++) {
                if (!(files[i] instanceof File) || !(m = eq(files[i]))) continue;
                if (MTEquationDestination.greater(m[1], result.max)) result.max = MTEquationDestination.normalize(m[1]);
                width = '$' + m[1].length;
                result.widths[width] = (result.widths[width] || 0) + 1;
            }
            return result;
        }

        function checkFolderCancellation() {
            if (!progress) return;
            progress.update(MTUI.text('Preparing the equation folder', 'Подготовка папки формул'), 0, sourceCount, '', true);
            if (progress.cancelled()) throw scopeCancellation;
        }

        /**
         * Выбирает значение из массива вариантов {label, value}. Единственный вариант принимает без окна; несколько
         * предлагает в диалоге, при отмене возвращает null.
         */
        function choose(items, title) {
            if (items.length === 1) return items[0].value;
            checkFolderCancellation();
            var w = new Window('dialog', title),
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
            var dialogStarted = perfEnabled ? new Date().getTime() : 0;
            try {
                return w.show() === 1 ? items[d.selection.index].value : null;
            } finally {
                if (perfEnabled) perfDialogMs += Math.max(0, new Date().getTime() - dialogStarted);
            }
        }

        function destinations(doc) {
            var links = list(doc.links), folders = {}, maxima = {}, available = false,
                i, link, file, m, k;
            for (i = 0; i < links.length; i++) {
                if (progress && links.length > 64 && i % 64 === 0) {
                    progress.update(tr('Checking formula links', 'Проверка связей формул'), i, links.length, '', false);
                    if (progress.cancelled()) throw scopeCancellation;
                }
                link = links[i];
                try {
                    if (link.status === LinkStatus.LINK_EMBEDDED) continue;
                    file = new File(link.filePath.replace(/%/g, '%25'));
                    m = eq(file);
                    if (!m) continue;
                    k = '$' + path(file.parent);
                    if (MTEquationDestination.greater(m[1], maxima[k] || '0'))
                        maxima[k] = MTEquationDestination.normalize(m[1]);
                    if (!file.exists) continue;
                    available = true;
                    if (!folders[k]) folders[k] = {folder: file.parent, count: 0};
                    folders[k].count++;
                } catch (ignoredLink) {}
            }
            return {folders: folders, maxima: maxima, available: available};
        }

        // A missing linked equation reserves its number in that folder without affecting the choice of folder or mask.
        function majority(destinations, tr, preferred) {
            var folders = destinations.folders, choices = [], best = 0, k, f, r, max;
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
            if (!f) throw scopeCancellation;
            if (!f.exists) throw Error(tr('The chosen folder is unavailable: ',
                'Выбранная папка недоступна: ') + f.fsName);
            r = scan(f);
            max = linkedMaximum(destinations, f);
            if (MTEquationDestination.greater(r.max, max)) max = r.max;
            if (preferred.folder && /^#{4,100}$/.test(preferred.mask) &&
                    path(new Folder(preferred.folder)) === path(f)) {
                var first = /^\d{1,100}$/.test(preferred.first) ? MTEquationDestination.normalize(preferred.first) : '1';
                return {folder: f, width: preferred.mask.length, max: max, first: first};
            }
            best = 0;
            choices = [];
            for (k in r.widths)
                if (r.widths.hasOwnProperty(k)) best = Math.max(best, r.widths[k]);
            for (k in r.widths)
                if (r.widths.hasOwnProperty(k) && r.widths[k] === best) choices.push({
                    value: Number(k.substr(1)),
                    label: 'Eqn' + padded('1', Number(k.substr(1))) + ' (' + best + ')'
                });
            if (!choices.length) { // A previously admitted file may have disappeared during the scan.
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
            if (width === null) throw scopeCancellation;
            return {
                folder: f,
                width: width,
                max: max
            };
        }

        function linkedMaximum(destinations, folder) {
            return destinations.maxima['$' + path(folder)] || '0';
        }

        return {
            checkFolderCancellation: checkFolderCancellation,
            destinations: destinations,
            majority: majority,
            linkedMaximum: linkedMaximum
        };
    })();


function tr(en, ru) { return MTUI.text(en, ru); }
function optional(o, name) { try { return o === null || o === undefined ? null : o[name]; } catch (ignored) { return null; } }
function kind(o) { try { return o.constructor.name; } catch (ignored) { return ''; } }
function valid(o) { try { return o !== null && o !== undefined && o.isValid !== false; } catch (ignored) { return false; } }
function concrete(o) { if (!valid(o)) throw Error(tr('The object is unavailable.', 'Объект недоступен.')); return o.getElements ? o.getElements()[0] : o; }
function list(c, step) {
    var a = [], i;
    if (c) for (i = 0; i < c.length; i++) {
        if (step && i % 32 === 0) step();
        a.push(concrete(c.item ? c.item(i) : c[i]));
    }
    return a;
}
function collectionItem(c, i) { if (!c) return null; if (i < 0) i += c.length; if (i < 0 || i >= c.length) return null; return concrete(c.item ? c.item(i) : c[i]); }
function key(o) {
    o = concrete(o);
    var type = kind(o), id;
    if (mtHostVersion >= 6 && mtHostVersion < 9 && type === 'Cell') {
        // Cell.id уникален внутри таблицы. Номер таблицы отличает ячейки
        // с одним ID и одинаковыми границами текста в разных таблицах.
        return 'Table:' + String(o.parentRow.parent.id) + ':Cell:' + String(o.id);
    }
    // Text ranges have positional specifiers, not individual DOM IDs.
    if (/^(Character|InsertionPoint|Text|TextStyleRange|TextColumn|Paragraph|Line|Word)$/.test(type))
        return String(o.toSpecifier());
    // Materialize an ID here so a deferred host error stays inside this try.
    try {
        id = o.id;
        if (id !== null && id !== undefined) {
            id = Number(id);
            if (isFinite(id)) return type + ':' + String(id);
        }
    } catch (ignoredIdentity) {}
    return String(o.toSpecifier());
}
function fail(message) { throw Error(message); }
function finite(value, name) { if (typeof value !== 'number' || !isFinite(value)) fail(name + ' = ' + String(value)); return value; }
function errorText(e) { return MTJournal.errorInfo(e); }
function audit(level, action, subject, detail) { if (!MTJournal.write(level, action, subject || '', 'RequestId=' + requestId + '; ' + (detail || ''))) logFailed = true; }
function rowLabel(row) { return row.ownerKey + '; ' + row.start + ':' + row.end; }
function remember(o, name, value) { var old = o[name]; restored.push({object:o,name:name,value:old}); o[name] = value; }
function restorePreferences() {
    for (var i = restored.length - 1; i >= 0; i--) {
        try {
            restored[i].object[restored[i].name] = restored[i].value;
        } catch (e) {
            audit('ERROR', 'RESTORE_PREFERENCE', restored[i].name, errorText(e));
        }
    }
    restored = [];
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
            fail(tr('Unable to identify the open CS4 document.',
                'Не удалось определить исходную публикацию CS4.'));
        }
    }
    if (!valid(doc) || (mtIsCS4 && !mtSameCS4Document(doc))) fail(tr('The original document has been closed.', 'Исходная публикация закрыта.'));
    var docs = list(app.documents), i;
    // Document.id появился в CS5. В CS4 сравниваем открытые публикации
    // по метке открытия. Неоднозначное имя останавливает обработку.
    for (i = 0; i < docs.length; i++) {
        if (mtIsCS4 ? mtSameCS4Document(docs[i]) :
                String(docs[i].id) === String(doc.id)) return;
    }
    fail(tr('The original document has been closed.', 'Исходная публикация закрыта.'));
}
function documentOf(o) { var n=0; while (valid(o) && n++<150) { if (kind(o)==='Document') return o; o=optional(o,'parent'); } fail('Unable to determine the text document.'); }
function fileTools() {
    if (!adapter) {
        var helper = new File(scriptFolder.fullName + '/MT-FileTools.jsxinc');
        if (!helper.exists) fail('MT-FileTools.jsxinc not found: ' + helper.fsName);
        var factory = $.evalFile(helper);
        if (!factory || typeof factory.createAdapter !== 'function') fail('Invalid MT-FileTools.jsxinc: ' + helper.fsName);
        var candidate = factory.createAdapter(scriptFile.fsName, doc);
        if (!candidate || typeof candidate.mathMLTextToMathTypeFile !== 'function') fail('Update MT-FileTools.jsxinc: mathMLTextToMathTypeFile is missing.');
        adapter = candidate;
    }
    return adapter;
}
function ownerOf(point) {
    var o=concrete(point), n=0, type;
    while (valid(o) && n++<150) {
        type=kind(o);
        if (type === 'Note') {
            // Позиции в редакторском примечании принадлежат Note. Переход
            // к окружающему Story подменил бы выбранный пользователем текст.
            fail(tr('Conversion inside an editorial note is unavailable.',
                'Преобразование внутри редакторского примечания недоступно.'));
        }
        if (/^(Story|XmlStory|Cell|Footnote|Endnote)$/.test(type)) return o;
        if (/^(TextFrame|EndnoteTextFrame|TextPath)$/.test(type)) return o.parentStory;
        o=optional(o,'parent');
    }
    fail(tr('Unable to determine the text container.', 'Не удалось определить контейнер текста.'));
}
function offset(point,owner) { return finite(Number(point.index)-Number(owner.insertionPoints.item(0).index),'Text offset'); }
function descriptor(text) {
    text=concrete(text);
    var points=optional(text,'insertionPoints'), nested;
    if (!points) { nested=collectionItem(optional(text,'texts'),0); if (nested) {text=nested; points=optional(text,'insertionPoints');} }
    var first=collectionItem(points,0), last=collectionItem(points,-1);
    if (!first || !last) fail('Unable to obtain text boundaries: '+kind(text));
    var owner=ownerOf(first), start=offset(first,owner), end=offset(last,owner);
    if (key(owner)!==key(ownerOf(last)) || start<0 || end<start || start%1 || end%1) fail('Invalid text boundaries.');
    return {owner:owner,ownerKey:key(owner),start:start,end:end};
}
function rangeText(r) {
    if (r.end<=r.start) fail('Empty text range.');
    // Ask for one Text bounded by two characters. Navigating texts on a
    // collective Character specifier can resolve only its first text part.
    var chars=r.owner.characters, text=concrete(r.owner.texts.itemByRange(
        concrete(chars.item(r.start)),concrete(chars.item(r.end-1)))), actual=descriptor(text);
    if (actual.ownerKey!==r.ownerKey || actual.start!==r.start || actual.end!==r.end)
        fail('Text range boundaries changed: '+rowLabel(r));
    return text;
}
function protectNestedMarker(range, point) {
    var owner = ownerOf(point), at = offset(point, owner), id = '$' + range.ownerKey;
    if (key(owner) !== range.ownerKey || at < range.start || at >= range.end) return false;
    if (!protectedOffsets[id]) protectedOffsets[id] = [];
    protectedOffsets[id].push(at);
    return true;
}

function hasProtectedContent(row) {
    if (row.tag.indexOf('\uFFFC') !== -1 || row.tag.indexOf('\u0016') !== -1 || row.tag.indexOf('\u0004') !== -1)
        return true;
    var offsets = protectedOffsets['$' + row.ownerKey];
    if (!offsets) return false;
    var low = 0, high = offsets.length, mid;
    while (low < high) {
        mid = Math.floor((low + high) / 2);
        if (offsets[mid] < row.start) low = mid + 1;
        else high = mid;
    }
    return low < offsets.length && offsets[low] < row.end;
}
function scopeStep() {
    if (!progress) return;
    progress.update(tr('Collecting text ranges', 'Сбор текстовых диапазонов'), 0, 0, '', false);
    if (progress.cancelled()) throw scopeCancellation;
}
function addText(text) {
    scopeStep();
    text=concrete(text);
    if(kind(text)==='Cell' && typeof CellTypeEnum!=='undefined') {
        var cellType=optional(text,'cellType'), graphicType=optional(CellTypeEnum,'GRAPHIC_TYPE_CELL'),
            legacyGraphicType=optional(CellTypeEnum,'GRAPHIC_TYPE'), children,childIndex;
        if(cellType!==null && cellType!==undefined &&
                ((graphicType!==null && graphicType!==undefined && Number(cellType)===Number(graphicType)) ||
                 (legacyGraphicType!==null && legacyGraphicType!==undefined && Number(cellType)===Number(legacyGraphicType)))) {
            // Graphic cells do not expose text insertion points. Their nested
            // page objects may still contain text, including text on a path.
            children=list(optional(text,'allPageItems'), scopeStep);
            for(childIndex=0;childIndex<children.length;childIndex++) collectItem(children[childIndex]);
            return;
        }
    }
    var r=descriptor(text), id='$'+r.ownerKey+':'+r.start+':'+r.end;
    if (r.end<=r.start || rangeSeen[id]) return;
    // В диапазон может попасть только текст исходной публикации.
    if (mtIsCS4 ? !mtSameCS4Document(documentOf(r.owner)) :
            String(documentOf(r.owner).id)!==String(doc.id)) {
        fail('Text belongs to another document.');
    }
    rangeSeen[id]=true; ranges.push(r);
}
function addCells(o) { var a=list(optional(o,'cells'), scopeStep),i; for(i=0;i<a.length;i++) addText(a[i]); }
function anchorOf(item) {
    var child=item,p,n=0;
    while(valid(child)&&n++<150) { p=optional(child,'parent'); if(kind(p)==='Character') return {root:child,character:concrete(p)}; if(!valid(p)||/^(Page|Spread|MasterSpread|Document|Application|Cell)$/.test(kind(p))) return null; child=p; }
    return null;
}
function collectItem(item) {
    scopeStep();
    if(!valid(item)) fail('The selected object is unavailable.');
    var id='$'+key(item),type=kind(item),a,i;
    if(itemSeen[id]) return; itemSeen[id]=true;
    if(/^(Table|Row|Column)$/.test(type)) { addCells(item); return; }
    if(/^(Cell|Footnote|Endnote|Story|XmlStory|TextFrame|EndnoteTextFrame|TextPath|Text|TextStyleRange|TextColumn|Paragraph|Line|Word|Character)$/.test(type)) {
        addText(item);
        if (/^(TextFrame|EndnoteTextFrame)$/.test(type)) {
            a=list(optional(item,'textPaths'), scopeStep); for(i=0;i<a.length;i++) collectItem(a[i]);
        }
        return;
    }
    if(type==='InsertionPoint') return;
    // A selected Group, page object, spread or other text-bearing object owns
    // its descendants; never ascend to an enclosing frame/story from a graphic.
    a=list(optional(item,'pageItems'), scopeStep);
    if(!a.length) a=list(optional(item,'allPageItems'), scopeStep);
    for(i=0;i<a.length;i++) collectItem(a[i]);
    // Only path-bearing objects expose textPaths. Imported graphics and
    // groups must not be probed for this unsupported host property.
    a=[];
    if(/^(SplineItem|Polygon|GraphicLine|Rectangle|Oval|EPSText)$/.test(type)) {
        a=list(item.textPaths, scopeStep); for(i=0;i<a.length;i++) collectItem(a[i]);
    }
    if(!a.length && !optional(item,'pageItems') && optional(item,'texts')) addText(item);
}
function mergeRanges(input) {
    input.sort(function(a,b) {return a.ownerKey<b.ownerKey?-1:a.ownerKey>b.ownerKey?1:a.start-b.start||a.end-b.end;});
    var out=[],i,last,r;
    for(i=0;i<input.length;i++) {r=input[i];last=out.length?out[out.length-1]:null; if(last&&last.ownerKey===r.ownerKey&&r.start<=last.end) last.end=Math.max(last.end,r.end); else out.push({owner:r.owner,ownerKey:r.ownerKey,start:r.start,end:r.end});}
    return out;
}
function hasFormattingSelection(selection) {
    return Boolean(selection && selection.length && !(selection.length === 1 && kind(selection[0]) === 'InsertionPoint'));
}
function collectScope(selection) {
    scopeStep();
    ranges=[];rangeSeen={};itemSeen={};protectedOffsets={};
    var i,j,a,r,t,anchor,all=!hasFormattingSelection(selection);
    if(all) {
        a=list(optional(doc,'stories'), scopeStep); for(i=0;i<a.length;i++) addText(a[i]);
        a=list(optional(doc,'allPageItems'), scopeStep); for(i=0;i<a.length;i++) collectItem(a[i]);
        // Endnote text is present in document stories and endnote frames
        // (allPageItems). Document itself has no documented .endnotes collection.
        // References to endnotes are collected below from Story/Cell owners.
        a=list(optional(doc,'masterSpreads'), scopeStep); for(i=0;i<a.length;i++) collectItem(a[i]);
    } else for(i=0;i<selection.length;i++) {scopeStep();collectItem(concrete(selection[i]));}
    ranges=mergeRanges(ranges);
    // Discover nested text only through markers inside an admitted interval.
    for(i=0;i<ranges.length;i++) {
        scopeStep();
        r=ranges[i];t=rangeText(r);
        a=list(optional(t,'tables'), scopeStep); for(j=0;j<a.length;j++) {scopeStep();if(protectNestedMarker(r,a[j].storyOffset)) addCells(a[j]);}
        a=list(optional(t,'footnotes'), scopeStep); for(j=0;j<a.length;j++) {scopeStep();if(protectNestedMarker(r,a[j].storyOffset)) addText(a[j]);}
        // Endnotes is not a member of Text, Footnote or Endnote; it is a
        // collection of Story and Cell (among others). A deferred host object
        // may fail only when accessing .length, after optional() has returned.
        if (!mtIsLegacyEndnotesHost && /^(Story|Cell)$/.test(kind(r.owner))) {
            a=list(optional(r.owner,'endnotes'), scopeStep);
            for(j=0;j<a.length;j++) {scopeStep();if(protectNestedMarker(r,a[j].storyOffset)) addText(a[j]);}
        }
        a=list(optional(t,'allPageItems'), scopeStep); for(j=0;j<a.length;j++) {scopeStep();anchor=anchorOf(a[j]);if(anchor&&protectNestedMarker(r,anchor.character.insertionPoints.item(0))) collectItem(a[j]);}
    }
    for (var ownerKey in protectedOffsets)
        if (protectedOffsets.hasOwnProperty(ownerKey))
            protectedOffsets[ownerKey].sort(function (a, b) { return a - b; });
    ranges=mergeRanges(ranges); return ranges;
}
function latexDelimiters(token) {
    var open='\\[', close='\\]';
    token=String(token===undefined || token===null?'':token).replace(/^\s+|\s+$/g,'').toLowerCase();
    if(token==='parentheses') {open='\\(';close='\\)';}
    else if(token==='singledollar') open=close='$';
    return {open:open,close:close,label:open+' … '+close};
}
function oddBackslashesBefore(chars, offset) {
    var count=0;
    while(offset>0 && String(chars.item(offset-1).contents)==='\\') {
        offset--;
        count++;
        if(count%64===0) scopeStep();
    }
    return count%2!==0;
}
/** Read only the adjacent lexical context. A selection can cut an escape
 * sequence or a delimiter, but a tag outside it cannot complete a pair. */
function latexBoundaries(r, source, delimiters) {
    var first=source.charAt(0),last=source.charAt(source.length-1),dollar=delimiters.open===delimiters.close;
    var slashOpen=delimiters.open.charAt(1),slashClose=delimiters.close.charAt(1);
    var boundary={},chars,before,after;
    if(r.start>0 && (first==='\\' || (dollar && first==='$') || (!dollar && (first===slashOpen || first===slashClose)))) {
        chars=r.owner.characters;
        before=String(chars.item(r.start-1).contents);
        if(before==='\\') {
            if(first==='\\' || dollar) boundary.escapedFirst=oddBackslashesBefore(chars,r.start);
            else boundary.slashBefore=oddBackslashesBefore(chars,r.start);
        }
        if(dollar && first==='$' && before==='$' && !oddBackslashesBefore(chars,r.start-1)) {
            // A run can contain the end of one formula and the start of
            // another. The prefix only determines syntax at the selected boundary.
            boundary.dollarPrefix=String(rangeText({
                owner:r.owner,ownerKey:r.ownerKey,start:0,end:r.start
            }).contents);
        }
    }
    if((dollar && last==='$') || (!dollar && last==='\\')) {
        chars=r.owner.characters;
        if(r.end<chars.length) {
            after=String(chars.item(r.end).contents);
            if(dollar) boundary.dollarAfter=after==='$';
            else boundary.slashAfter=after===slashOpen || after===slashClose;
        }
    }
    return boundary;
}
/** Find the end of a LaTeX literal. -1 means no literal and -2 means an
 * unterminated verbatim environment. */
function latexLiteralEnd(source,at) {
    if(source.substr(at,6)==='\\begin') {
        var begin=at+6,group,end;
        while(begin<source.length) {
            while(/[ \t\r\n]/.test(source.charAt(begin))) begin++;
            if(source.charAt(begin)!=='%') break;
            while(begin<source.length && !/[\r\n]/.test(source.charAt(begin))) begin++;
        }
        if(source.substr(begin,10)==='{verbatim}') group='{verbatim}';
        else if(source.substr(begin,11)==='{verbatim*}') group='{verbatim*}';
        else return -1;
        var close='\\end'+group;
        end=source.indexOf(close,begin+group.length);
        return end<0?-2:end+close.length;
    }
    if(source.substr(at,5)!=='\\verb' || /[A-Za-z]/.test(source.charAt(at+5))) return -1;
    var i=at+5;
    // A literal space before '*' makes it the delimiter of unstarred \\verb.
    while(/[\t\r\n]/.test(source.charAt(i))) i++;
    if(source.charAt(i)==='*') i++;
    while(/[ \t\r\n]/.test(source.charAt(i))) i++;
    var delimiter=source.charAt(i),c;
    if(!delimiter || /\s/.test(delimiter)) return -1;
    for(i++;i<source.length;i++) {
        c=source.charAt(i);
        if(c===delimiter) return i+1;
        if(c==='\r'||c==='\n') break;
    }
    return -1;
}
function scanDollarLatex(source, selectedWidth, boundary, includeEmpty, resumeAt) {
    var left=boundary.dollarPrefix?boundary.dollarPrefix.length:0,right=left+source.length;
    var text=left?boundary.dollarPrefix+source:source;
    if(boundary.dollarAfter) text+='$';
    function run(foreign, resumeAt) {
        var out=[],i=resumeAt>=0?resumeAt:(!left&&boundary.escapedFirst?1:0);
        var start=-1,width=0,comment=false,hasContent=false,groupDepth=0;
        var c,n,tagWidth,verbEnd,checkpoint=i+8192,otherOpen=false,nested=[];
        var foreignChain=-1,foreignEnd=-1,hiddenSelected=false,nestedProblem=-1;
        function problem(kind, at, resume, opener) {
            out.problem={kind:kind,at:Math.max(0,at-left)};
            if(resume!==undefined) out.problem.resume=resume-left;
            if(opener!==undefined) out.problem.opener=opener-left;
            return out;
        }
        while(i<right) {
            if(i>=checkpoint) {
                if(progress) {
                    progress.update(tr('Scanning text for MathML', 'Поиск MathML в тексте'), Math.max(0,i-left), source.length, '', false);
                    if(progress.cancelled()) return null;
                }
                checkpoint=i+8192;
            }
            c=text.charAt(i);n=text.charAt(i+1);
            if(comment) {if(c==='\r'||c==='\n') comment=false;i++;continue;}
            if(width && c==='%') {comment=true;i++;continue;}
            if(c==='\\') {
                verbEnd=latexLiteralEnd(text,i);
                if(verbEnd===-2) return problem('literal',i);
                if(verbEnd>=0) {if(width) hasContent=true;i=verbEnd;continue;}
                if(n && !/[A-Za-z]/.test(n)) {if(width) hasContent=true;i+=2;continue;}
            }
            if(width && c==='{') groupDepth++;
            else if(groupDepth && c==='}') {
                if(nested.length && nested[nested.length-1]===groupDepth) {
                    nested.pop();
                    if(nestedProblem<0) nestedProblem=i;
                }
                groupDepth--;
            }
            // A text group in inline math can contain its own paired math shifts.
            if(c==='$' && groupDepth && width===selectedWidth) {
                if(nested.length && nested[nested.length-1]===groupDepth) nested.pop();
                else nested.push(groupDepth);
            }
            if(c!=='$' || groupDepth) {
                if(width && !hasContent && /\S/.test(c)) hasContent=true;
                i++;continue;
            }
            tagWidth=n==='$'?2:1;
            if(!width) {
                if(tagWidth===2 && text.charAt(i+2)==='$' && text.charAt(i+3)!=='$') {
                    if(!foreign && otherOpen) {i+=3-selectedWidth;otherOpen=false;continue;}
                    if(i>=left) return problem('dollarRun',i,i+3);
                }
                if(tagWidth!==selectedWidth && !foreign) {i+=tagWidth;otherOpen=!otherOpen;continue;}
                if(i+tagWidth>right) {
                    if(tagWidth===selectedWidth) return problem('boundary',i);
                    break;
                }
                if(i<left && i+tagWidth>left && tagWidth===selectedWidth) return problem('boundary',i);
                if(tagWidth!==selectedWidth && (selectedWidth===1 || i!==foreignEnd)) {
                    foreignChain=i;
                    hiddenSelected=false;
                }
                start=i;width=tagWidth;hasContent=false;otherOpen=false;
                i+=tagWidth;continue;
            }
            if(width===2 && tagWidth===1) {
                if(width!==selectedWidth && i>=left) hiddenSelected=true;
                hasContent=true;i++;continue;
            }
            // In active inline math the first $ closes it, even when a
            // second $ immediately begins another display/inline delimiter.
            if(width!==selectedWidth && tagWidth===selectedWidth && i>=left) hiddenSelected=true;
            if(width===selectedWidth) {
                if((i<left && i+width>left) || i+width>right) return problem('boundary',i);
                if(start<left && i>=left) return problem('outsideMate',i);
                // With the outer closing tag known, context scans can resume
                // after a malformed formula outside the selected text.
                if(nestedProblem>=0) return problem('group',nestedProblem,i+width,start);
                if(start>=left && (hasContent || includeEmpty)) out.push({start:start-left,end:i+width-left,
                    tag:text.substring(start,i+width),latex:text.substring(start+width,i),empty:!hasContent});
            } else foreignEnd=i+width;
            i+=width;width=0;start=-1;
        }
        if(width===selectedWidth && start>=left) return problem('oddDollar',start);
        if(width && width!==selectedWidth && hiddenSelected)
            out.retryFrom=selectedWidth===2?foreignChain:start;
        return out;
    }
    var result=run(true,resumeAt),retry;
    if(!result || result.retryFrom===undefined) return result;
    // Recheck only the unfinished chain. Earlier, completed formulas keep
    // their original delimiter roles, even if the chain includes raw prices.
    retry=run(false,result.retryFrom);
    if(!retry) return null;
    result=result.concat(retry);
    if(retry.problem) result.problem=retry.problem;
    return result;
}
/** Tokenize straightforward bracket and parenthesis pairs. Return undefined
 * when the text needs the full TeX-aware parser. */
function scanPairedTagsQuickly(source, delimiters, boundary, includeEmpty, resumeAt) {
    var open=delimiters.open,close=delimiters.close;
    if (boundary.slashBefore || boundary.slashAfter ||
            !((open==='\\[' && close==='\\]') || (open==='\\(' && close==='\\)'))) return undefined;

    // Read only lexical tokens in small strings. Escape pairs can cross the
    // window boundary, so include lookahead and advance past consumed tokens.
    var tokens=/\\(?:[\\\[\]()%]|begin|verb)|%/g;
    var from=resumeAt>=0?resumeAt:(boundary.escapedFirst?1:0),start=-1,out=[];
    var stop,chunk,match,at,token,next,tag,latex,empty;
    while(from<source.length) {
        stop=Math.min(from+8192,source.length);
        chunk=source.substring(from,stop+5);
        tokens.lastIndex=0;
        next=stop;
        while((match=tokens.exec(chunk))!==null) {
            at=from+match.index;
            if(at>=stop) break;
            token=match[0];
            if(at+token.length>next) next=at+token.length;
            if(token===open) {
                if(start>=0) {
                    // Parentheses can open nested math within a text group.
                    if(open==='\\(') return undefined;
                    out.problem={kind:'nested',at:at,resume:at,opener:start};
                    return out;
                }
                start=at;
            } else if(token===close) {
                if(start<0) {
                    out.problem={kind:'closer',at:at,resume:at+close.length};
                    return out;
                }
                tag=source.substring(start,at+close.length);
                latex=tag.substring(open.length,tag.length-close.length);
                empty=!/\S/.test(latex);
                if(!empty || includeEmpty) out.push({start:start,end:at+close.length,tag:tag,latex:latex,empty:empty});
                start=-1;
            } else if ((token==='%' && start>=0) ||
                    ((token==='\\verb' || token==='\\begin') && latexLiteralEnd(source,at)!==-1)) {
                // Preserve all existing diagnostics and pairing for TeX comments and literals.
                return undefined;
            }
        }
        from=next;
        if(progress && from<source.length) {
            progress.update(tr('Scanning text for MathML', 'Поиск MathML в тексте'),from,source.length,'',false);
            if(progress.cancelled()) return null;
        }
    }
    if(start>=0) out.problem={kind:'opener',at:start};
    return out;
}
/** Pair exactly the configured tags. TeX comments are meaningful within a
 * block; a complete control symbol (\%, \\, \$, etc.) consumes its next char. */
function scanLatex(source, delimiters, boundary, includeEmpty, resumeAt) {
    source=String(source);
    delimiters=delimiters || latexDelimiters('Brackets');
    boundary=boundary || {};
    if(delimiters.open===delimiters.close)
        return scanDollarLatex(source,delimiters.open.length,boundary,includeEmpty,resumeAt);
    var quick=scanPairedTagsQuickly(source,delimiters,boundary,includeEmpty,resumeAt);
    if(quick!==undefined) return quick;
    var out=[],i=resumeAt>=0?resumeAt:(boundary.escapedFirst?1:0),start=-1,comment=false,hasContent=false;
    var open=delimiters.open,close=delimiters.close,inline=open==='\\(';
    var c,n,verbEnd,checkpoint=i+8192,groupDepth=0,nested=[];
    function problem(kind, at, resume, opener) {
        out.problem={kind:kind,at:at};
        if(resume!==undefined) out.problem.resume=resume;
        if(opener!==undefined) out.problem.opener=opener;
        return out;
    }
    if(boundary.slashBefore) return problem('boundary',0);
    while(i<source.length) {
        if (i >= checkpoint) {
            if (progress) {
                progress.update(tr('Scanning text for MathML', 'Поиск MathML в тексте'), i, source.length, '', false);
                if (progress.cancelled()) return null;
            }
            checkpoint = i + 8192;
        }
        c=source.charAt(i);n=source.charAt(i+1);
        if(comment) {if(c==='\r'||c==='\n') comment=false;i++;continue;}
        if(start>=0 && c==='%') {comment=true;i++;continue;}
        if(c==='\\') {
            if(!n && boundary.slashAfter) return problem('boundary',i);
            if(c+n===open) {
                if(start>=0) {
                    if(!inline || groupDepth<=(nested.length?nested[nested.length-1]:0))
                        return problem('nested',i,!groupDepth?i:undefined,start);
                    nested.push(groupDepth);i+=open.length;continue;
                }
                start=i;hasContent=false;i+=open.length;continue;
            }
            if(c+n===close) {
                if(start<0) return problem('closer',i,i+close.length);
                if(nested.length) {
                    if(groupDepth!==nested[nested.length-1]) return problem('group',i,undefined,start);
                    nested.pop();i+=close.length;continue;
                }
                if(hasContent || includeEmpty) out.push({start:start,end:i+close.length,tag:source.substring(start,i+close.length),
                    latex:source.substring(start+open.length,i),empty:!hasContent});
                start=-1;groupDepth=0;i+=close.length;continue;
            }
            verbEnd=latexLiteralEnd(source,i);
            if(verbEnd===-2) return problem('literal',i);
            if(verbEnd>=0) {if(start>=0) hasContent=true;i=verbEnd;continue;}
            if(n && !/[A-Za-z]/.test(n)) {
                if(start>=0) hasContent=true;
                i+=2;continue;
            }
        }
        if(inline && start>=0) {
            if(c==='{') groupDepth++;
            else if(c==='}' && groupDepth) {
                if(nested.length && groupDepth===nested[nested.length-1]) return problem('group',i,undefined,start);
                groupDepth--;
            }
        }
        if(start>=0 && !hasContent && /\S/.test(c)) hasContent=true;
        i++;
    }
    return start<0?out:problem('opener',start);
}
/** DOM character offsets need not equal UTF-16 offsets for supplementary
 * characters. Verify or map the complete admitted span before using a match. */
function offsetMap(r,source) {
    if(source.length===r.end-r.start) return null;
    var map=[],offset=0,start,end,i,s,j,text,parts;
    var phase=tr('Resolving text positions', 'Сопоставление позиций текста');
    map[0]=r.start;
    for(start=r.start;start<r.end;start=end) {
        end=Math.min(r.end,start+2048);
        if(progress) {
            progress.update(phase,start-r.start,r.end-r.start,'',start===r.start);
            if(progress.cancelled()) return null;
        }
        try {
            text=rangeText({owner:r.owner,ownerKey:r.ownerKey,start:start,end:end});
            parts=text.characters.everyItem().contents;
            if(!parts || typeof parts==='string' || parts.length!==end-start) parts=null;
            for(i=0;parts && i<parts.length;i++) {
                if(typeof parts[i]!=='string' || !parts[i].length) parts=null;
            }
            if(parts) {
                text=parts.join('');
                if(source.substring(offset,offset+text.length)!==text) parts=null;
            }
        } catch (unsupportedBatchContents) { parts=null; }
        if(!parts) {
            // Host versions can return special-character enums or flatten a
            // collective specifier differently from a single Character.
            parts=[];
            for(i=start;i<end;i++) {
                if(progress && i>start && (i-start)%64===0) {
                    progress.update(phase,i-r.start,r.end-r.start,'',false);
                    if(progress.cancelled()) return null;
                }
                parts.push(String(r.owner.characters.item(i).texts.item(0).contents));
            }
            text=parts.join('');
            if(source.substring(offset,offset+text.length)!==text)
                fail('Cannot map text characters to UTF-16 offsets: '+rowLabel(r));
        }
        for(i=start;i<end;i++) {
            s=parts[i-start];
            for(j=0;j<s.length;j++) map[offset+j]=i;
            offset+=s.length;
            map[offset]=i+1;
        }
    }
    if(offset!==source.length) fail('Cannot map text characters to UTF-16 offsets: '+rowLabel(r));
    return map;
}
function failLatexPairing(delimiters, problem, range, at) {
    var open=delimiters.open, close=delimiters.close, reason;
    if(problem.kind==='nested') reason=tr('Another opening tag appeared before the previous closing tag.',
        'Новый открывающий тег встретился до закрывающего тега предыдущей формулы.');
    else if(problem.kind==='closer') reason=tr('Closing tag '+close+' has no opening tag '+open+'.',
        'Для закрывающего тега '+close+' нет открывающего тега '+open+'.');
    else if(problem.kind==='opener') reason=tr('Opening tag '+open+' has no closing tag '+close+'.',
        'Для открывающего тега '+open+' нет закрывающего тега '+close+'.');
    else if(problem.kind==='boundary') reason=tr('The selection boundary cuts a configured tag.',
        'Граница выделения разрезает выбранный тег.');
    else if(problem.kind==='dollarRun') reason=tr('Three consecutive unescaped dollar signs cannot open a formula.',
        'Три знака доллара подряд без экранирования не могут открывать формулу.');
    else if(problem.kind==='outsideMate') reason=tr('A paired tag is outside the selected text.',
        'Парный тег находится вне выделенного текста.');
    else if(problem.kind==='group') reason=tr('A nested formula was not closed in the same group.',
        'Вложенная формула не закрыта в той же группе фигурных скобок.');
    else if(problem.kind==='literal') reason=tr('The verbatim environment has no closing tag.',
        'У блока verbatim отсутствует закрывающий тег.');
    else if(problem.kind==='context') reason=tr('A pairing error prevents confirming the formula boundaries in the selected text. Check the surrounding tags.',
        'Ошибка парности мешает подтвердить границы формулы в выделении. Проверьте соседние теги.');
    else if(problem.kind==='contextRead') reason=tr('Could not verify the formula boundaries against the surrounding text.',
        'Не удалось проверить границы формулы по окружающему тексту.');
    else reason=tr('An odd number of '+open+' tags was found in one text range.',
        'В одном текстовом диапазоне найдено нечётное число тегов '+open+'.');
    var heading=problem.kind==='contextRead'?
        tr('LaTeX conversion was cancelled because tag pairing could not be verified.',
            'Преобразование LaTeX отменено, так как не удалось проверить парность тегов.') :
        tr('LaTeX conversion was cancelled because the tags are not paired.',
            'Преобразование LaTeX отменено из-за ошибки парности тегов.');
    fail(heading+'\n'+
        tr('Configured tags ', 'Выбранные теги ')+delimiters.label+'\n'+reason+'\n'+
        tr('Text position ', 'Позиция в тексте ')+(at+1)+' ('+range.ownerKey+')');
}
function scanUnverifiedSelection(r, source, delimiters) {
    // Without the enclosing text, a closing tag and the next opener can
    // appear to be a complete formula. Use the local scan only for diagnosis.
    var local=scanLatex(source,delimiters,latexBoundaries(r,source,delimiters));
    if(local && (local.problem || local.length))
        local.problem={kind:'contextRead',at:local.problem?local.problem.at:local[0].start};
    return local;
}
/** Project verified pairs from the text container into a partial selection.
 * Recover only past a known invalid token outside the selected interval. */
function scanInContext(r, source, delimiters, ownerScan) {
    var count=r.owner.characters.length;
    if (r.start===0 && r.end===count) return null;
    if (delimiters.open===delimiters.close) {
        if (source.indexOf('$')<0) return [];
    } else if (source.indexOf('\\')<0 && source.charAt(0)!==delimiters.open.charAt(1) &&
            source.charAt(0)!==delimiters.close.charAt(1)) return [];
    var full, all, from=r.start, to, i, pair, openEnd, closeStart, local, issue, checkpoint, resume, out=[];
    if (ownerScan.key!==r.ownerKey) {
        ownerScan.key=r.ownerKey;
        ownerScan.source=null;
        try {
            full=String(rangeText({owner:r.owner,ownerKey:r.ownerKey,start:0,end:count}).contents);
        } catch (unavailableContext) { return scanUnverifiedSelection(r,source,delimiters); }
        all=scanLatex(full,delimiters,null,true);
        if (!all) return null;
        ownerScan.source=full;
        ownerScan.pairs=all;
        ownerScan.index=0;
    }
    full=ownerScan.source;
    if (full===null) return scanUnverifiedSelection(r,source,delimiters);
    if (from && full.length!==count) {
        try {
            from=r.start===0?0:String(rangeText({owner:r.owner,ownerKey:r.ownerKey,start:0,end:r.start}).contents).length;
        } catch (unavailablePrefix) { return scanUnverifiedSelection(r,source,delimiters); }
    }
    to=from+source.length;
    if(full.substring(from,to)!==source) return scanUnverifiedSelection(r,source,delimiters);
    all=ownerScan.pairs;
    checkpoint=all.problem?all.problem.at+8192:0;
    while(all.problem && all.problem.resume!==undefined && all.problem.resume<=from) {
        resume=all.problem.resume;
        if(progress && resume>=checkpoint) {
            progress.update(tr('Scanning text for MathML', 'Поиск MathML в тексте'), resume, full.length, '', false);
            if(progress.cancelled()) return null;
            checkpoint=resume+8192;
        }
        all=scanLatex(full,delimiters,null,true,resume);
        if(!all) return null;
        ownerScan.pairs=all;
        ownerScan.index=0;
    }
    while (ownerScan.index<all.length && all[ownerScan.index].end<=from) ownerScan.index++;
    for (i=ownerScan.index;i<all.length && all[i].start<to;i++) {
        pair=all[i];
        if (pair.start>=from && pair.end<=to) {
            if (!pair.empty) out.push({start:pair.start-from,end:pair.end-from,tag:pair.tag,latex:pair.latex});
            continue;
        }
        openEnd=pair.start+delimiters.open.length;
        closeStart=pair.end-delimiters.close.length;
        if (from<openEnd || to>closeStart) {
            out.problem={kind:(from>pair.start && from<openEnd) || (from>closeStart && from<pair.end) ||
                (to>pair.start && to<openEnd) || (to>closeStart && to<pair.end)?'boundary':'outsideMate',
                at:Math.max(from,from<openEnd?pair.start:closeStart)-from};
            return out;
        }
    }
    issue=all.problem;
    if(issue && (issue.at<to || (issue.opener!==undefined && issue.opener<to))) {
        // A local scan can diagnose a broken tag, but it cannot turn a
        // completely unverified pair after a context error into a formula.
        local=scanLatex(source,delimiters,latexBoundaries(r,source,delimiters));
        if(!local || local.problem) return local;
        for(i=0;i<local.length;i++) {
            if(!out[i] || local[i].start!==out[i].start || local[i].end!==out[i].end) {
                out.problem={kind:'context',at:local[i].start};
                return out;
            }
        }
    }
    return out;
}
function findLatex(delimiters) {
    var hits=[],ownerScan={key:null},depths={},i,j,r,source,found,row,map,depthKey;
    for(i=0;i<ranges.length;i++) {
        if (progress) {
            progress.update(tr('Finding MathML blocks', 'Поиск блоков MathML'), i, ranges.length, '', false);
            if (progress.cancelled()) return hits;
        }
        r=ranges[i];source=String(rangeText(r).contents);
        found=scanInContext(r,source,delimiters,ownerScan);
        if (progress && progress.cancelled()) return hits;
        if (!found) found=scanLatex(source,delimiters,latexBoundaries(r,source,delimiters));
        if (!found) return hits;
        if(!found.length && !found.problem) continue;
        map=offsetMap(r,source);
        if (progress && progress.cancelled()) return hits;
        if(found.problem) failLatexPairing(delimiters,found.problem,r,map?map[found.problem.at]:r.start+found.problem.at);
        depthKey='$'+r.ownerKey;
        if(depths[depthKey]===undefined) depths[depthKey]=ownerDepth(r.owner);
        for(j=0;j<found.length;j++) {
            row=found[j];row.owner=r.owner;row.ownerKey=r.ownerKey;row.ownerDepth=depths[depthKey];row.scopeRange=r;
            row.start=map?map[row.start]:r.start+row.start;row.end=map?map[row.end]:r.start+row.end;
            hits.push(row);
        }
    }
    // Outer text first: nested cells/notes remain live even when their parent
    // story offsets shift. All changes within one owner proceed right to left.
    hits.sort(function(a,b) {return a.ownerDepth-b.ownerDepth||(a.ownerKey<b.ownerKey?-1:a.ownerKey>b.ownerKey?1:b.start-a.start);});
    return hits;
}
function ownerDepth(o) { var n=0,p=o; while(valid(p)&&n<150) {n++;p=optional(p,'parent');if(kind(p)==='Document') break;}return n; }
function rememberEquationFolder(folder) {
    try {
        MTSettings.saveLocal(context,{Folder:folder.fullName});
    } catch(error) {
        var detail=tr('The equation folder is usable, but its setting could not be saved.',
            'Папка формул доступна, но сохранить её в настройках не удалось.')+'\n'+errorText(error);
        notes.push(detail);
        audit('WARN','EQUATION_FOLDER_NOT_SAVED',folder.fsName,detail);
    }
}
function outputDialog(selection) {
    var publicationFolder = new Folder(doc.filePath.fullName);
    var hasSelection = selection.length > 0 && kind(selection[0]) !== 'InsertionPoint';
    var dialogStarted = perfEnabled ? new Date().getTime() : 0;
    try {
        return MTEquationDestination.show(publicationFolder, {
            folder: settings.myDestinationFolder || settings.myPath,
            mask: settings.myNumberMask,
            first: settings.myFirstNumber,
            format: settings.myEPS_WMF
        }, tr, {selection: hasSelection, available: hasSelection});
    } finally {
        if (perfEnabled) perfDialogMs += Math.max(0, new Date().getTime() - dialogStarted);
    }
}
function folderState(links, choice) {
    var preferencesFile = settings.mySetPrefFile, file, state;
    if (preferencesFile) {
        file = MTEquationDestination.preferencesFile(preferencesFile);
        if (!file.exists) fail(tr('MathType preferences file not found',
            'Не найден файл настроек MathType') + '\n' + preferencesFile);
        preferencesFile = file;
    }
    if (choice) {
        ensureDocument();
        FSO.checkFolderCancellation();
        state = MTEquationDestination.prepare(choice, FSO.linkedMaximum(links, choice.folder), tr);
    } else {
        state = FSO.majority(links, tr, {folder: settings.myDestinationFolder, mask: settings.myNumberMask,
            first: settings.myFirstNumber});
    }
    // Process a click queued while the synchronous folder scan was running.
    FSO.checkFolderCancellation();
    if (!state.folder.exists) fail(tr('The chosen folder is unavailable: ',
        'Выбранная папка недоступна: ') + state.folder.fsName);
    state.preferencesFile = preferencesFile;
    if (choice) {
        MTSettings.saveLocal(context, {DestinationFolder: state.folder.fullName, Format: state.format,
            FirstNumber: choice.first, Mask: choice.mask});
    } else {
        state.format = settings.myEPS_WMF;
        rememberEquationFolder(state.folder);
    }
    return state;
}
function characterCount(owner) {
    var count = Number(owner.characters.length);
    if (!isFinite(count) || count < 0 || count % 1) fail('Invalid text container length.');
    return count;
}

// Matches are grouped by owner and sorted right to left. Keep every
// matching range, including ranges where placement may only partly succeed.
function prepareFormattingScope(matches, selection) {
    var plan = {ranges: [], owners: {}, selected: hasFormattingSelection(selection), reliable: true};
    var i, range, key;
    try {
        for (i = 0; i < matches.length; i++) {
            range = matches[i].scopeRange;
            if (i && range === matches[i - 1].scopeRange) continue;
            plan.ranges.push(range);
            range.delta = 0;
            key = '$' + range.ownerKey;
            if (!plan.owners[key])
                plan.owners[key] = {owner: range.owner, count: characterCount(range.owner)};
            if (range.end > plan.owners[key].count) plan.reliable = false;
        }
    } catch (unavailableLength) { plan.reliable = false; }
    return plan;
}

function placementBoundary(plan, row, count) {
    var owner = plan.owners['$' + row.ownerKey];
    if (owner && row.scopeRange && count === owner.count) return owner;
    plan.reliable = false;
    if (owner && count !== owner.count)
        fail(tr('The text container changed during conversion. The source range cannot be verified.',
            'Текстовый контейнер изменился при преобразовании. Невозможно подтвердить исходный диапазон.'));
    return null;
}

function recordPlacement(plan, row, owner, inserted, removed) {
    if (!owner) return;
    try {
        var count = characterCount(row.owner), delta = count - owner.count;
        // Inline placement inserts one InDesign character. A successful removal
        // removes the exact range in DOM units, regardless of UTF-16 length.
        if (delta === (inserted ? 1 : 0) - (removed ? row.end - row.start : 0)) {
            owner.count = count;
            row.delta = delta;
            row.scopeRange.delta += delta;
            return;
        }
    } catch (unavailableLength) {}
    plan.reliable = false;
}

/* Check the exact bytes published by MTFileTools before changing the text.
 * A server response containing a digest alone does not establish that the
 * destination still contains those bytes when InDesign is about to place it. */
function MTVerifyGeneratedMathMLFile(row, nativeResult) {
    var file = row.outputFile;
    if (!file || !file.exists || Number(file.length) !== nativeResult.bytes)
        fail(tr('Generated equation file is missing or changed before placement.',
            'Созданный файл формулы отсутствует или изменён до размещения.'));
    var digest = MTFormulaLabelFileDigest(file, nativeResult.bytes);
    if (String(digest).toLowerCase() !== String(nativeResult.outputSha256).toLowerCase())
        fail(tr('Generated equation checksum does not match the verified server result.',
            'Контрольная сумма созданной формулы не совпадает с ответом сервера.'));
}

function mayRemoveMisplacedFrame(frame, graphic) {
    var graphicId = optional(graphic, 'id'), graphics = optional(frame, 'graphics');
    var items = optional(frame, 'allPageItems');
    if (kind(frame) !== 'Rectangle' || !optional(graphic, 'itemLink') ||
            graphicId === null || graphicId === undefined || !graphics || graphics.length !== 1 ||
            !items || typeof items.length !== 'number') return false;
    if (String(optional(collectionItem(graphics, 0), 'id')) !== String(graphicId)) return false;
    return items.length === 0 || (items.length === 1 &&
        String(optional(collectionItem(items, 0), 'id')) === String(graphicId));
}

function placeEquation(row, plan) {
    if (mtIsCS4 && !mtSameCS4Document(documentOf(row.owner)))
        fail(tr('The placement object no longer belongs to the original publication.',
            'Объект размещения больше не принадлежит исходной публикации.'));

    var owner, count, inserted = false, removed = false, placed, graphic, source, frame, frameId;
    // Native rendering and progress callbacks may have changed the text.
    // Reject a stale source before place() can insert an anchor.
    row.stage = 'CHECK_SOURCE';
    count = characterCount(row.owner);
    owner = placementBoundary(plan, row, count);
    source = rangeText(row);
    if (!sameMathMLSource(row, source))
        fail(tr('The MathML text changed during conversion.', 'Текст MathML изменился при преобразовании.'));
    try {
        // The anchor is strictly after the source range and stays outside its removal.
        row.stage = 'IMPORT_FILE';
        placed = row.owner.insertionPoints.item(row.end).place(row.outputFile, false);
        graphic = typeof optional(placed, 'length') === 'number' ? placed[0] : placed;
        if (!graphic || optional(graphic, 'isValid') === false)
            fail(tr('InDesign did not place the equation file.', 'InDesign не поместил файл формулы.'));
        inserted = true;
        row.placedAt = row.end;
        placedCount++;

        // Import handlers can edit text. Never remove a different range or undo a successful import.
        row.stage = 'REMOVE_MATHML';
        if (mtIsCS4 && !mtSameCS4Document(documentOf(row.owner)))
            fail(tr('The original publication changed during import.', 'Исходная публикация изменилась при импорте.'));
        source = rangeText(row);
        if (characterCount(row.owner) !== count + 1 || !sameMathMLSource(row, source)) {
            plan.reliable = false;
            fail(tr('The MathML text changed during import. The equation file was placed.', 'Текст MathML изменился при импорте. Файл формулы размещён.'));
        }
        row.stage = 'VERIFY_ANCHOR';
        var anchored, point, cleanupError = '';
        try {
            frame = concrete(optional(graphic, 'itemLink') ? graphic.parent : graphic);
            frameId = optional(frame, 'id');
            anchored = anchorOf(frame);
            if (frameId !== null && frameId !== undefined && anchored &&
                    String(optional(anchored.root, 'id')) === String(frameId)) {
                point = collectionItem(optional(anchored.character, 'insertionPoints'), 0);
            }
        } catch (unavailableAnchor) {}
        if (!point || !keyOfAnchor(point, row.owner, row.ownerKey, row.end)) {
            // A handler may relocate the newly imported frame. Only remove the
            // returned frame when it is still a self-contained anchor in this owner.
            // A group, a different story or uncertain identity is left untouched.
            try {
                if (point && key(ownerOf(point)) === row.ownerKey && mayRemoveMisplacedFrame(frame, graphic)) {
                    frame.remove();
                    if (valid(frame)) fail('InDesign did not remove the misplaced equation frame.');
                    inserted = false;
                    row.placedAt = undefined;
                    placedCount--;
                }
            } catch (cleanupFailure) {
                cleanupError = '\n' + errorText(cleanupFailure);
            }
            if (inserted) plan.reliable = false;
            fail(tr('The equation was not anchored at the expected position. The source text was retained.',
                'Формула не привязана в ожидаемой позиции. Исходный текст сохранён.') + cleanupError);
        }
        row.stage = 'REMOVE_MATHML';
        source.remove();
        removed = true;
        row.placedAt = row.start;
        row.frameId = frameId;
    } finally {
        recordPlacement(plan, row, owner, inserted, removed);
    }

    // Labels exist only for diagnostics and must never affect the placement result.
    try {
        frame.insertLabel('MT.MathML2MathType.Request', requestId);
    } catch (ignoredLabel) {}
}

function formattingRanges(plan, converted) {
    function failBoundaries() {
        fail(tr('InDesign changed the text unexpectedly. The formatting boundaries cannot be verified.',
            'InDesign изменил текст неожиданным образом. Границы области оформления невозможно подтвердить.'));
    }
    // The placement loop processes source ranges from right to left.  The reverse
    // traversal below therefore accumulates changes to the LEFT of each anchor.
    // Include the delta of a partially completed replacement in the offsets, but
    // NEVER include its anchor in the formatting request.
    if (!plan.reliable) failBoundaries();
    var i, row, key, owner, start, offsets = {}, target = [], range, text, items, j, anchored, point, matched;
    for (key in plan.owners) {
        if (!plan.owners.hasOwnProperty(key)) continue;
        owner = plan.owners[key];
        if (characterCount(owner.owner) !== owner.count) failBoundaries();
    }
    for (i = converted.length - 1; i >= 0; i--) {
        row = converted[i]; key = '$' + row.ownerKey;
        if (row.convertedSuccessfully === true) {
            if (typeof row.placedAt !== 'number' || !isFinite(row.placedAt) ||
                    row.placedAt !== row.start || row.frameId === undefined || row.frameId === null)
                failBoundaries();
            start = row.placedAt + (offsets[key] || 0);
            range = {owner: row.owner, ownerKey: row.ownerKey, start: start, end: start + 1};
            owner = plan.owners[key];
            if (!owner || start < 0 || range.end > owner.count) failBoundaries();
            text = rangeText(range);
            // Verify that the single-character range is the newly placed
            // frame, rather than an existing neighbouring formula after a
            // shift. MT-TreatEq scans allPageItems on the same Text object.
            items = list(optional(text, 'allPageItems'));
            matched = false;
            for (j = 0; j < items.length; j++) {
                anchored = anchorOf(items[j]);
                if (!anchored || String(optional(anchored.root, 'id')) !== String(row.frameId)) continue;
                point = collectionItem(optional(anchored.character, 'insertionPoints'), 0);
                if (point && keyOfAnchor(point, range.owner, range.ownerKey, start)) {
                    matched = true; break;
                }
            }
            if (!matched) {
                fail(tr('The inserted equation anchor cannot be verified for formatting: ',
                    'Невозможно подтвердить привязку новой формулы для оформления: ') + row.path);
            }
            target.push(encodeURIComponent(text.toSpecifier()));
        }
        offsets[key] = (offsets[key] || 0) + (row.delta || 0);
    }
    if (!target.length) failBoundaries();
    return target.join('\n');
}

function keyOfAnchor(point, expectedOwner, expectedKey, expectedStart) {
    try {
        return key(ownerOf(point)) === expectedKey &&
            offset(point, expectedOwner) === expectedStart;
    } catch (unavailableAnchor) {
        return false;
    }
}

function formatSelection(plan, converted) {
    var script = new File(scriptFolder.fullName + '/MT-TreatEq.jsx');
    var args = app.scriptArgs, response, stats, detail, header, target;
    try {
        ensureDocument();
        target = formattingRanges(plan, converted);
        script.encoding = 'UTF-8';
        if (script.open('r')) {
            try { header = script.read(2048); }
            finally { script.close(); }
        }
        if (!header || header.indexOf('MT.TreatEq.BatchRanges/1') === -1)
            fail(tr('A compatible MT-TreatEq.jsx is required. Update both scripts from the same package.',
                'Нужна совместимая версия MT-TreatEq.jsx. Обновите оба скрипта из одного архива.'));
        args.save();
        try {
            args.setValue('MT.TreatEq.BatchRanges', '1');
            args.setValue('MT.TreatEq.Ranges', target);
            args.setValue('MT.TreatEq.Document', mtIsCS4 ? doc.fullName.fullName : String(doc.id));
            args.setValue('MT.TreatEq.Result', '');
            app.doScript(script, ScriptLanguage.JAVASCRIPT);
            response = args.getValue('MT.TreatEq.Result');
        } finally {
            args.restore();
        }
        stats = /^(OK|PARTIAL|CANCELLED|FAILED)\|(\d+)\|(\d+)\|(\d+)\|(\d+)$/.exec(response);
        if (!stats)
            fail(tr('MT-TreatEq did not return a formatting report. Check its version and log.',
                'MT-TreatEq не вернул отчёт об оформлении. Проверьте его версию и журнал.'));
        detail = tr('Formatting inserted equations, equations formatted ', 'Обработка вставленных формул, оформлено формул ') + stats[2];
        if (stats[3] !== '0') detail += tr(', errors ', ', ошибок ') + stats[3];
        if (stats[4] !== '0') detail += tr(', skipped ', ', пропущено ') + stats[4];
        if (stats[5] !== '0') detail += tr(', pending ', ', осталось ') + stats[5];
        if (stats[1] === 'FAILED') detail += '\n' + tr('Formatting failed. See the MT-TreatEq log.', 'Оформление завершилось ошибкой. См. журнал MT-TreatEq.');
        if (stats[1] === 'CANCELLED') detail += '\n' + tr('Formatting was cancelled.', 'Оформление отменено.');
        formattingIssue = stats[1] !== 'OK';
        notes.unshift(detail);
        audit(formattingIssue ? 'WARN' : 'OK', 'FORMAT_SCOPE', doc.name, response);
    } catch (error) {
        formattingIssue = true;
        detail = tr('Could not format the scoped equations.', 'Не удалось оформить формулы в заданной области.') + '\n' + errorText(error);
        notes.unshift(detail);
        audit('ERROR', 'FORMAT_SCOPE', optional(doc, 'name'), detail);
    }
}
function showReport() {
    var report=scanCompleted ? tr('MathML constructions found: ','Найдено конструкций MathML: ')+sourceCount :
        tr('The MathML search was not completed.', 'Поиск формул MathML не завершён.');
    report+='\n'+tr('Replaced with MathType: ','Заменено на MathType: ')+replaced+'\n'+
        tr('Skipped with errors: ','Пропущено с ошибками: ')+skipped;
    if (placedCount !== replaced) report += '\n' + tr('Equation files placed: ', 'Файлов формул размещено: ') + placedCount;
    if (progress && progress.cancelled()) {
        report += '\n' + tr('Cancelled by the user.', 'Остановлено пользователем.');
        if (scanCompleted && sourceCount > replaced + skipped)
            report += '\n' + tr('Not applied: ', 'Не применено: ') + (sourceCount - replaced - skipped);
    }
    if (partialCount) report += '\n' + tr('Replaced with content loss: ', 'Заменено с потерями: ') + partialCount;
    if(fatal)report+='\n\n'+MTUI.display(fatal);
    var i,budget=10000,line;for(i=0;i<notes.length&&budget>0;i++){line=MTUI.display(notes[i]);report+='\n\n'+line.substr(0,budget);budget-=line.length;}
    if(i<notes.length||budget<0)report+='\n\n'+tr('The details shown here were shortened.','Подробности в этом окне сокращены.');
    if(MTJournal.path())report+='\n\n'+tr('Log: ','Журнал: ')+MTJournal.path();
    if(logFailed||MTJournal.failed())report+='\n\n'+tr('Some log records could not be written.','Не удалось записать часть записей журнала.');
    var w=new Window('dialog',title);w.orientation='column';w.alignChildren=['fill','top'];var field=w.add('edittext',undefined,report,{multiline:true,readonly:true,scrolling:true});field.preferredSize=[700,430];w.add('button',undefined,'OK',{name:'ok'});w.show();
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
    var status = fatal ? 'FAILED' : (progress && progress.cancelled()) ? 'CANCELLED' :
        !sourceCount ? 'EMPTY' : (skipped || partialCount || formattingIssue) ? 'PARTIAL' : 'SUCCESS';
    MTJournal.write('PERF', 'PERF_MATHML2MATHTYPE', '', 'status=' + status +
        '; total_ms=' + Math.max(0, perfSince - perfStarted) + '; dialog_ms=' + perfDialogMs + '; selected=' + sourceCount +
        '; replaced=' + replaced + '; skipped=' + skipped +
        '; native_render_ms=' + renderMs + '; native_render_calls=' + renderCalls +
        '; place_ms=' + placementMs + '; place_calls=' + placementCalls +
        '; ' + perfFields.join('; '));
}

/* MathML scanning deliberately replaces only the LaTeX lexer, not the
   selection, destination, insertion, formatting, logging or Undo machinery.
   Tokenization honours quoted >, comments, CDATA, processing instructions,
   and nesting. A root partially outside the selected interval is rejected. */
var mathMLPageSize = 4096;
function readMathMLPart(r, start, end, existing) {
    if (start < 0 || end <= start || end-start > mathMLPageSize) fail('Invalid MathML text window');
    var span = existing || rangeText({owner:r.owner, ownerKey:r.ownerKey, start:start, end:end});
    var value = span.contents, k;
    if (value instanceof Array || Object.prototype.toString.call(value)==='[object Array]') {
        for (k=0;k<value.length;k++) {
            if (typeof value[k]!=='string') {
                if (value.length!==end-start) fail('Incomplete MathML text window');
                value[k]=r.owner.characters.item(start+k).texts.item(0).contents;
                if (typeof value[k]!=='string') fail('Invalid special character in MathML text');
            }
        }
        value=value.join('');
    }
    if (typeof value!=='string' && end-start===1)
        value=r.owner.characters.item(start).texts.item(0).contents;
    if (typeof value!=='string' || value.length<end-start) fail('Incomplete MathML text window');
    return value;
}
function sameMathMLSource(row, span) {
    var start,end,part,at=0;
    for(start=row.start;start<row.end;start=end) {
        end=Math.min(start+mathMLPageSize,row.end);
        part=readMathMLPart(row,start,end,end-start===row.end-row.start?span:null);
        if(row.tag.substr(at,part.length)!==part) return false;
        at+=part.length;
    }
    return at===row.tag.length;
}

// Keep the current and previous page. The small index of DOM and UTF-16
// boundaries also lets the XML lexer revisit a malformed outer tag without
// keeping the story text or a character-by-character map of the whole story.
function MTMathMLReader(r, stop) {
    var total = r.owner.characters.length, limit = 16*1024*1024;
    var pages = [], indexed = 0, current = null, previous = null, mapped = null, offsets;
    var api = {length:0};
    if (total > limit) throw Error('The text range exceeds the MathML scanner limit');
    if (stop <= 0 || stop > total) throw Error('Invalid MathML selection boundaries');

    function fetch(b) {
        if (current === b) return b.value;
        if (previous !== b) {
            if (progress) {
                progress.update(tr('Finding MathML blocks','Поиск блоков MathML'),b.start,total,'',false);
                if (progress.cancelled()) throw scopeCancellation;
            }
            var value = readMathMLPart(r,b.start,b.end);
            if (b.limit !== undefined && value.length !== b.limit-b.base)
                fail('Text changed while scanning MathML');
            if (previous) previous.value = null;
            b.value = value;
        }
        previous = current;
        current = b;
        return b.value;
    }

    // End a page exactly at the last selected position. Only the parser of
    // an already open XML construct may request text beyond that position.
    function pageAt(i) {
        if (i < 0) return null;
        if (current && current.base <= i && i < current.limit) return current;
        var b, lo, hi, mid;
        while (i >= api.length && indexed < total) {
            b = {start:indexed, end:Math.min(indexed+mathMLPageSize,indexed<stop?stop:total), base:api.length};
            b.limit = b.base + fetch(b).length;
            // Include the known UTF-16 expansion of supplementary characters.
            // Do not read unrelated text beyond a selection just to measure it.
            if (b.limit + (total - b.end) > limit)
                throw Error('The text range exceeds the MathML scanner limit');
            pages.push(b);
            indexed = b.end;
            api.length = b.limit;
            if (indexed === stop) api.stop = api.length;
        }
        if (i >= api.length) return null;
        lo = 0; hi = pages.length-1;
        while (lo < hi) {
            mid = Math.floor((lo+hi)/2);
            if (pages[mid].limit <= i) lo = mid+1;
            else hi = mid;
        }
        return pages[lo];
    }

    function charAt(i) {
        var b = pageAt(i);
        return b ? fetch(b).charAt(i-b.base) : '';
    }
    function substring(from,to) {
        var b, end, parts;
        while (from < to) {
            b = pageAt(from);
            if (!b) break;
            if (!parts && to <= b.limit) return fetch(b).substring(from-b.base,to-b.base);
            if (!parts) parts = [];
            end = Math.min(to,b.limit);
            parts.push(fetch(b).substring(from-b.base,end-b.base));
            from = end;
        }
        return parts ? parts.join('') : '';
    }
    function indexOf(needle,p,outer) {
        var b, k, first = needle.charAt(0);
        while (!outer || api.stop === undefined || p < api.stop) {
            b = pageAt(p);
            if (!b) break;
            k = fetch(b).indexOf(first,p-b.base);
            if (k < 0) { p = b.limit; continue; }
            p = b.base+k;
            if (needle.length === 1 || substring(p,p+needle.length) === needle) return p;
            p++;
        }
        return -1;
    }
    function domAt(i) {
        if (i === api.length) return indexed;
        var b = pageAt(i);
        if (!b) fail('Invalid MathML match offset');
        if (i === b.base || b.limit-b.base === b.end-b.start) return b.start+i-b.base;
        if (mapped !== b) {
            offsets = offsetMap({owner:r.owner,ownerKey:r.ownerKey,start:b.start,end:b.end},fetch(b));
            if (!offsets) throw scopeCancellation;
            mapped = b;
        }
        return offsets[i-b.base];
    }
    api.charAt = charAt;
    api.charCodeAt = function(i) { return charAt(i).charCodeAt(0); };
    api.substring = substring;
    api.substr = function(i,n) { return substring(i,i+n); };
    api.indexOf = indexOf;
    api.domAt = domAt;
    return api;
}

// Only XML syntax errors are recoverable in unselected prose. A failed DOM
// read, a changed range or cancellation must always terminate the scan.
function MTXMLSyntaxError(message) {
    var e = Error(message);
    e.mtXMLSyntax = true;
    return e;
}

function MTXMLTagAt(source, at) {
    var p = at + 1, lead = source.charAt(p), quote = '', c, start, closing = false,
        selfClosing = false, name;
    if (lead === '!' && source.substr(at, 4) === '<!--') {
        p = source.indexOf('-->', at + 4);
        if (p < 0) throw MTXMLSyntaxError('Unterminated XML comment at ' + at);
        return {end:p+3,kind:'comment'};
    }
    if (lead === '!' && source.substr(at, 9) === '<![CDATA[') {
        p = source.indexOf(']]>', at + 9);
        if (p < 0) throw MTXMLSyntaxError('Unterminated XML CDATA at ' + at);
        return {end:p+3,kind:'cdata'};
    }
    if (lead === '?') {
        p = source.indexOf('?>',at+2);
        if (p < 0) throw MTXMLSyntaxError('Unterminated XML processing instruction at ' + at);
        return {end:p+2,kind:'pi'};
    }
    if (lead === '!') {
        // No DOCTYPE or arbitrary declaration is permitted inside a formula;
        // leave outer text unchanged if such a declaration is encountered.
        return {end:MTXMLDeclarationEnd(source, at),kind:'decl'};
    }
    if (lead === '/') {closing=true;p++;}
    start=p;
    name=MTXMLNameAt(source,start);
    if (!name) return {end:at+1,kind:'not-tag'};
    p+=name.length;
    for (;(c=source.charAt(p))!=='';p++) {
        if (quote) {
            if (c===quote) quote='';
        } else if (c==='"'||c==="'") quote=c;
        // A raw '<' outside quotes cannot be part of an XML tag.
        else if (c==='<') return {end:p,kind:'not-tag'};
        else if (c==='>') {
            if (!closing) {
                var q=p-1;while(q>start && /\s/.test(source.charAt(q)))q--;
                selfClosing=source.charAt(q)==='/';
            }
            return {end:p+1,kind:closing?'close':'open',name:name,selfClosing:selfClosing};
        }
    }
    throw MTXMLSyntaxError('Unterminated XML tag ' + name + ' at ' + at);
}
function MTXMLDeclarationEnd(source, at) {
    var doctype = source.substr(at, 9) === '<!DOCTYPE' && /[ \t\r\n]/.test(source.charAt(at + 9));
    var depth = 0, p = at + 2, ch, end;
    for (; (ch = source.charAt(p)) !== ''; p++) {
        if (ch === '"' || ch === "'") {
            end = source.indexOf(ch, p + 1);
            if (end < 0) break;
            p = end;
        } else if (doctype && source.substr(p, 4) === '<!--') {
            end = source.indexOf('-->', p + 4);
            if (end < 0) break;
            p = end + 2;
        } else if (doctype && source.substr(p, 2) === '<?') {
            end = source.indexOf('?>', p + 2);
            if (end < 0) break;
            p = end + 1;
        } else if (doctype && ch === '[') depth++;
        else if (doctype && ch === ']' && depth) depth--;
        else if (ch === '>' && !depth) return p + 1;
    }
    // A malformed outer DOCTYPE still cannot supply a formula from an entity.
    // The strict MathML parser separately rejects any declaration in a formula.
    if (doctype) return source.length;
    throw MTXMLSyntaxError('Unterminated XML declaration at ' + at);
}
// XML 1.0 Fifth Edition name ranges. A colon in a candidate is checked as a
// QName separator by the same namespace-aware validator used for the formula.
var MTXMLNameStartBMP = /[A-Za-z_\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/;
var MTXMLNamePartExtra = /[:0-9_.\u00B7\u0300-\u036F\u203F-\u2040-]/;
function MTXMLNameUnitLength(source, at, first) {
    var ch = source.charAt(at);
    if (MTXMLNameStartBMP.test(ch) || (!first && MTXMLNamePartExtra.test(ch))) return 1;
    var high = source.charCodeAt(at), low;
    if (high >= 0xD800 && high <= 0xDB7F) {
        low = source.charCodeAt(at + 1);
        if (low >= 0xDC00 && low <= 0xDFFF) return 2;
    }
    return 0;
}
function MTXMLNameAt(source, start) {
    var width = MTXMLNameUnitLength(source, start, true), end = start + width;
    if (!width) return '';
    while ((width = MTXMLNameUnitLength(source, end, false))) end += width;
    return source.substring(start, end);
}
var MTMathMLTextValidator = MTFormulaLabelMathMLCompare();
// mergeRanges has sorted the non-overlapping intervals by owner and start.
// One XML pass supplies context for every selection in the same container.
function MTMathMLScanSource(source, first, last, hits) {
    var p=0,root,stack,start,token,name,found,rootDOM,endDOM,depth;
    var cursor=first, r=ranges[first];
    while (true) {
        start=source.indexOf('<',p,true);
        if(start<0)break;
        // Only an actual MathML root is subject to strict validation here.
        // Text outside it is not XML and may contain unfinished '<word' text.
        try { token=MTXMLTagAt(source,start); }
        catch (outerError) {
            if(!outerError.mtXMLSyntax) throw outerError;
            name=MTXMLNameAt(source,start+1);
            if(/(^|:)math$/.test(name) && /[\s\/>]/.test(source.charAt(start+1+name.length))) {
                rootDOM=source.domAt(start);
                while(cursor<last && rootDOM>=r.end) r=ranges[++cursor];
                if(rootDOM>=r.start) throw outerError;
            }
            p=start+1;continue;
        }
        p=token.end;
        if(token.kind!=='open' || !/(^|:)math$/.test(token.name)) continue;
        root=start;
        rootDOM=source.domAt(root);
        while(cursor<last && rootDOM>=r.end) r=ranges[++cursor];
        stack=token.selfClosing?[]:[token.name];
        try {
            while(stack.length) {
                start=source.indexOf('<',p);
                if(start<0)throw MTXMLSyntaxError('MathML is missing a closing tag at text position '+root);
                token=MTXMLTagAt(source,start);
                if(token.kind==='not-tag') throw MTXMLSyntaxError('Unexpected less-than sign in MathML at '+start);
                if(token.kind==='decl') throw MTXMLSyntaxError('DOCTYPE and declarations inside MathML are prohibited at '+start);
                if(token.kind==='open'&&!token.selfClosing)stack.push(token.name);
                else if(token.kind==='close') {
                    if(token.name!==stack[stack.length-1])
                        throw MTXMLSyntaxError('Mismatched MathML closing tag '+token.name+' at '+start);
                    stack.pop();
                }
                p=token.end;
                if(p-root>8*1024*1024) throw MTXMLSyntaxError('MathML exceeds the 8 MiB text limit');
            }
        } catch (invalidOuterMathML) {
            // Resume inside an unrelated malformed root preceding this selection.
            if(invalidOuterMathML.mtXMLSyntax && rootDOM<r.start) {p=root+1;continue;}
            throw invalidOuterMathML;
        }
        endDOM=source.domAt(p);
        if(endDOM<=r.start) continue;
        if(rootDOM<r.start || endDOM>r.end)
            throw Error('The selection cuts a MathML formula at text position '+root);
        found=source.substring(root,p);
        MTMathMLTextValidator.validate(found);
        if(depth===undefined) depth=ownerDepth(r.owner);
        hits.push({start:rootDOM,end:endDOM,tag:found,mathml:found,
            owner:r.owner,ownerKey:r.ownerKey,ownerDepth:depth,scopeRange:r});
    }
}
function findMathML() {
    var hits=[],i,last,r;
    for(i=0;i<ranges.length;i=last+1) {
        if(progress) {
            progress.update(tr('Finding MathML blocks','Поиск блоков MathML'),i,ranges.length,'',false);
            if(progress.cancelled())return hits;
        }
        r=ranges[i];last=i;
        while(last+1<ranges.length && ranges[last+1].ownerKey===r.ownerKey) last++;
        MTMathMLScanSource(MTMathMLReader(r,ranges[last].end),i,last,hits);
    }
    hits.sort(function(a,b){return a.ownerDepth-b.ownerDepth ||
        (a.ownerKey<b.ownerKey?-1:a.ownerKey>b.ownerKey?1:b.start-a.start);});
    return hits;
}

function main() {
    MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
    if (mtIsCS4 && doc) {
        try {
            // Фиксируем экземпляр до открытия временных документов и вызовов
            // MTFileTools. При дальнейших проверках новый маркер создавать нельзя.
            doc = doc.getElements()[0];
            mtCS4OriginalId = MTCS4DocumentId(doc);
        } catch (captureError) {
            mtCS4IdentityError = captureError;
        }
    }
    perfEnabled = MTJournal.allows('PERF');
    if (perfEnabled) {
        perfStarted = new Date().getTime();
        perfSince = perfStarted;
        perfPhase = 'settings';
    }
    if(!doc)fail(tr('Open and save a document first.','Сначала откройте и сохраните публикацию.'));
    ensureDocument();
    var gateLock=new Folder(scriptFolder.fullName+'/MTGateCC/MTGate.lock');
    if(gateLock.exists)fail(tr('Another MathType operation is pending. Complete it before starting this script.','Другая операция MathType ещё не завершена. Дождитесь её завершения.'));
    context=MTSettings.load(scriptFolder,doc,true);settings=context.values;MTUI.setLanguage(settings.myLanguage);MTJournal.bind(doc);
    var delimiters={open:'<math',close:'</math>',label:'<math> ... </math>'};
    progress=MTCreateProgress(title,settings.myCP);
    audit('BEGIN','RUN',scriptFile.fsName,'format='+settings.myEPS_WMF+'; preferences='+settings.mySetPrefFile+
        '; syntax=xml-math-root');
    var selection=list(app.selection),links=FSO.destinations(doc),choice=null;
    var state = null;
    if (!links.available) {
        perfStep('options_dialog');
        choice=outputDialog(selection);
        if (!choice) throw scopeCancellation;
        if (!choice.selection) selection=[];
        perfStep('prepare_output');
        state=folderState(links,choice);
    }
    remember(app.scriptPreferences, 'enableRedraw', false);
    perfStep('collect_ranges');
    progress.update(tr('Collecting text ranges', 'Сбор текстовых диапазонов'), 0, 0, '', true);
    if (progress.cancelled()) return;
    var rows=collectScope(selection),i,row,nativeResult,d,diagnostics,diagnostic,reason;
    if (progress.cancelled()) return;
    audit('OK','COLLECT_SCOPE',doc.name,'ranges='+rows.length+'; selection='+selection.length);
    perfStep('find_mathml');
    var findStarted=new Date().getTime();
    results=findMathML();
    if (progress.cancelled()) return;
    scanCompleted=true;
    sourceCount=results.length;
    audit('OK','FIND_MATHML',doc.name,'found='+sourceCount+'; elapsed_ms='+Math.max(0,new Date().getTime()-findStarted));
    if (!sourceCount) {
        var message=tr('No MathML formulas found in the chosen scope.',
            'В выбранной области не найдены формулы MathML.')+'';
        notes.push(message);
        audit('INFO','NO_MATHML_FOUND',doc.name,message);
        return;
    }
    if (!state) {
        perfStep('prepare_output');
        progress.update(tr('Preparing the equation folder', 'Подготовка папки формул'), 0, sourceCount, '', true);
        if (progress.cancelled()) return;
        state=folderState(links,null);
    }
    audit('OK','OUTPUT_OPTIONS',state.folder.fsName,'format='+state.format+'; preferences='+(state.preferencesFile ? state.preferencesFile.fsName : '')+
        '; mask_width='+state.width+'; first='+MTEquationDestination.nextNumber(state));
    var formatPlan = prepareFormattingScope(results, selection);

    var options={format:state.format.substr(1),preferencesFile:state.preferencesFile,gateRequestFile:new File(scriptFolder.fullName+'/MTGateCC/MTGate.ini')};
    perfStep('convert_and_place');
    var placementPhase=tr('Creating and placing MathType equations','Создание и размещение формул MathType');
    try {
    for(i=0;i<results.length;i++) {
        row=results[i];row.convertedSuccessfully=false;row.stage='CHECK_SOURCE';
        row.outputFile=MTEquationDestination.allocate(state,options.format);row.path=row.outputFile.fsName;
        progress.update(placementPhase,i,results.length,row.path,false);
        if (progress.cancelled()) return;
        try {
            if (hasProtectedContent(row))
                fail(tr('The MathML range contains an existing object or note marker.',
                    'Диапазон MathML содержит существующий объект или маркер сноски.'));
            audit('BEGIN','MATHML_TO_MATHTYPE',row.path,'source='+row.tag+'; '+rowLabel(row));
            row.stage='NATIVE_RENDER';
            for (var retry = 0; ; retry++) {
                var renderStarted = perfEnabled ? new Date().getTime() : 0;
                try {
                    nativeResult=fileTools().mathMLTextToMathTypeFile(row.mathml,row.outputFile,options);
                    break;
                } catch (renderError) {
                    // Retry only after a definite rejection before any write.
                    if (retry >= 2 || renderError.mtftCode !== 'FILE_EXISTS' || renderError.mtftUncertain !== false)
                        throw renderError;
                } finally {
                    if (perfEnabled) {
                        renderMs += Math.max(0, new Date().getTime() - renderStarted);
                        renderCalls++;
                    }
                }
                audit('WARN','OUTPUT_COLLISION',row.path,'Another file occupies the destination');
                progress.update(placementPhase,i,results.length,row.path,true);
                if (progress.cancelled()) return;
                ensureDocument();
                if (!sameMathMLSource(row))
                    fail(tr('The MathML text changed during conversion.', 'Текст MathML изменился при преобразовании.'));
                MTEquationDestination.refresh(state,tr);
                row.outputFile=MTEquationDestination.allocate(state,options.format);row.path=row.outputFile.fsName;
                progress.update(placementPhase,i,results.length,row.path,true);
                if (progress.cancelled()) return;
            }
            audit('OK','FILE_SAVED',row.path,'NativeRequestId='+nativeResult.requestId+'; status='+nativeResult.status+'; bytes='+nativeResult.bytes);
            // Finish placing a file that MathType has already written, even if Cancel was pressed.
            progress.update(placementPhase,i,results.length,row.path,true);
            diagnostics = nativeResult.diagnostics || [];
            for (d = 0; d < diagnostics.length; d++) {
                diagnostic = diagnostics[d];
                audit('WARN', 'MATHML_RENDER_DIAGNOSTIC', row.path,
                    'code=' + diagnostic.code + '; ' + diagnostic.message);
            }
            // The text is still intact if the file has been altered since export.
            row.stage = 'VERIFY_OUTPUT_BYTES';
            MTVerifyGeneratedMathMLFile(row, nativeResult);
            var placementStarted = perfEnabled ? new Date().getTime() : 0;
            try {
                placeEquation(row, formatPlan);
                row.convertedSuccessfully=true;
                replaced++;
            } finally {
                if (perfEnabled) {
                    placementMs += Math.max(0, new Date().getTime() - placementStarted);
                    placementCalls++;
                }
            }
            audit('OK','REPLACED_WITH_MATHTYPE',row.path,'Successfully replaced '+row.tag+'; '+rowLabel(row)+'; frameId='+(row.frameId || '')+'; NativeRequestId='+nativeResult.requestId+'; status='+nativeResult.status);
        } catch(e) {
            skipped++;notes.push(row.path+'\n'+rowLabel(row)+'\n'+errorText(e));audit('ERROR','REPLACEMENT_FAILED',row.path,'stage='+row.stage+'; source='+row.tag+'; '+errorText(e));
        }
        // Respond to cancellation before starting the next conversion.
        progress.update(placementPhase,i+1,results.length,row.path,true);
        if (progress.cancelled()) return;
    }
    progress.finish();
    } finally {
        // A Cancel stops NEW conversions, but cannot leave earlier successful
        // placements without their prescribed formatting. In particular, the
        // return statements inside the conversion loop must run this block.
        progress.close();
        if (replaced) {
            perfStep('format_scope');
            formatSelection(formatPlan, results);
        }
    }
}
// MT-MATHML2MATHTYPE-ENTRY: tests may replace this final entry block in memory.
try {main();}
catch (error) {
    if (error === scopeCancellation) {
        if (progress) progress.requestCancel();
    } else {
        fatal=errorText(error);
        audit('ERROR','RUN_FAILED',doc?optional(doc,'name'):'',fatal);
    }
}
finally {
    perfStep('restore');
    restorePreferences();
    if (progress) progress.close();
    audit('END', 'RUN', doc ? optional(doc, 'name') : '', 'Found=' + sourceCount +
        '; Placed=' + placedCount + '; Replaced=' + replaced + '; Partial=' + partialCount + '; Skipped=' + skipped +
        '; Cancelled=' + Boolean(progress && progress.cancelled()));
    reportPerf();
    MTJournal.finish();
}
showReport();
})();
