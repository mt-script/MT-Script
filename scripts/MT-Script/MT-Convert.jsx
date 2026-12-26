/* MT-Convert, r26, 2026-11-13-reviewed-handoff-3. Callback: MT-ConvertProcess.
UI settings: shared Equations/Format and Conversion/PreferencesFile only.
Local values override global values; OK saves these two keys in the local INI.
Legacy Convert/Format and Convert/PreferencesFile do not override the UI.
Convert: validate MTEF, snapshot inputs/preferences, reserve one MTGateCC/MTGateConvert.ini
request and launch MTGateCC.exe asynchronously. Empty PreferencesFile preserves
each formula's existing preferences after MTXFormReset.
Process: apply only successful ResultN, including partial/cancelled batches.
Inline formulas: TreatEq baseline/leading. Above-line/custom: preserve offsets
and leading. Page objects: scale, fit, wrap without text positioning.
Same extension: overwrite the source and update its link. Changed extension: new Eqn + relink.
Unembed V2 accepts a one-shot authorized list; stale engine arguments open normal Convert.
Its summary is included in the final report. Legacy V1 arguments do not trigger automatic mode.
Each request gets a new document-local .mt-convert-stage/<RequestId> folder. Earlier requests and converted graphics are retained.
Receipt delivery is idempotent.
*/
#target "InDesign"
#targetengine "MTEditEqAsync"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"
#include "MT-FormulaLabel-FileDigest.jsxinc"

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



/* MT-UI-LANGUAGE-BEGIN */
function MTCreateUI(folder) {
    var pairs = [], pairByText = null, api = {ru: false, language: 'English'};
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
        var key, pair, i;
        if (pairByText) {
            key = '$' + original;
            if (Object.prototype.hasOwnProperty.call(pairByText, key)) pair = pairByText[key];
        } else {
            for (i = 0; i < pairs.length; i++) {
                if (pairs[i][0] === original) { pair = pairs[i]; break; }
            }
        }
        if (pair) {
            pair[1] = safe(en);
            pair[2] = safe(russian);
        } else {
            pair = [original, safe(en), safe(russian)];
            pairs.push(pair);
            if (pairByText) {
                key = '$' + original;
                if (!Object.prototype.hasOwnProperty.call(pairByText, key)) pairByText[key] = pair;
            } else if (pairs.length >= 32) {
                // Keep the array order used by display. Index only larger batches of messages.
                pairByText = {};
                for (i = pairs.length - 1; i >= 0; i--) pairByText['$' + pairs[i][0]] = pairs[i];
            }
        }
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
    var raw = value === null || value === undefined ? '' : String(value), lines = raw.split(/\r\n|\r|\n/), i, j, k, pair, tail, pieces, translated, match;
    var known = [
        ['Open log: ', 'Не удалось открыть журнал: '],
        ['Write log: ', 'Не удалось записать журнал: '],
        ['Close log: ', 'Не удалось закрыть журнал: '],
        ['Cannot create log lock: ', 'Не удалось создать блокировку журнала: '],
        ['Log record exceeds 100 MiB.', 'Размер записи журнала превышает 100 МиБ.'],
        ['Cannot remove log backup: ', 'Не удалось удалить резервную копию журнала: '],
        ['Cannot rotate log: ', 'Не удалось выполнить ротацию журнала: '],
        ['Files retained: ', 'Файлы сохранены: '],
        ['Operation files retained: ', 'Файлы операции сохранены: '],
        ['Error code: ', 'Код ошибки: '],
        ['Expected file: ', 'Ожидаемый файл: '],
        ['Actual file: ', 'Фактический файл: ']
    ];
    var counters = [
        ['Submitted: ', 'Отправлено: '],
        ['Converted by MathType: ', 'Преобразовано MathType: '],
        ['Files overwritten: ', 'Перезаписано файлов: '],
        ['Links updated: ', 'Обновлено связей: '],
        ['Formatted: ', 'Оформлено: '],
        ['Not fully processed: ', 'Не обработано полностью: '],
        ['Skipped during preparation: ', 'Пропущено при подготовке: '],
        ['Candidates: ', 'Кандидатов: '],
        ['Extracted: ', 'Извлечено: '],
        ['Skipped: ', 'Пропущено: '],
        ['Errors: ', 'Ошибок: '],
        ['Replaced: ', 'Заменено: ']
    ];
    var headings = [
        ['Equation extraction: ', 'Извлечение формул: '],
        ['Conversion: ', 'Преобразование: ']
    ];
    function summaryPart(line) {
        var n, suffix;
        for (n = 0; n < counters.length; n++) {
            if (line.indexOf(counters[n][0]) === 0) suffix = line.substring(counters[n][0].length);
            else if (line.indexOf(counters[n][1]) === 0) suffix = line.substring(counters[n][1].length);
            else continue;
            if (/^\d+$/.test(suffix)) return [counters[n][0] + suffix, counters[n][1] + suffix];
        }
        for (n = 0; n < headings.length; n++)
            if (line === headings[n][0] || line === headings[n][1]) return headings[n];
        return null;
    }
    for (i = 0; i < lines.length; i++) {
        for (j = 0; j < known.length; j++) MTUI.prefix(lines[i], known[j][0], known[j][1]);
        pair = summaryPart(lines[i]);
        if (pair) MTUI.record(lines[i], pair[0], pair[1]);
        // Processing.Message can contain the same numeric summary joined with the original " | " delimiter.
        pieces = lines[i].split(' | '); translated = [[], []];
        if (pieces.length > 1) {
            for (j = 0; j < pieces.length; j++) {
                pair = summaryPart(pieces[j]);
                if (!pair) break;
                translated[0].push(pair[0]); translated[1].push(pair[1]);
            }
            if (j === pieces.length) MTUI.record(lines[i], translated[0].join(' | '), translated[1].join(' | '));
        }
        match = /^(?:Find\/Change: requested (\d+); replaced (\d+); layout applied (\d+); failed (\d+); warnings (\d+)|Поиск\/замена: отправлено (\d+); заменено (\d+); оформлено (\d+); ошибок (\d+); предупреждений (\d+))(?=$|\s)/.exec(lines[i]);
        if (match) {
            k = match[1] === undefined ? 6 : 1;
            MTUI.record(match[0], 'Find/Change: requested ' + match[k] + '; replaced ' + match[k + 1] + '; layout applied ' + match[k + 2] + '; failed ' + match[k + 3] + '; warnings ' + match[k + 4],
                'Поиск/замена: отправлено ' + match[k] + '; заменено ' + match[k + 1] + '; оформлено ' + match[k + 2] + '; ошибок ' + match[k + 3] + '; предупреждений ' + match[k + 4]);
        }
        match = /^(?:Unembed: candidates (\d+); extracted (\d+); skipped (\d+); remarks (\d+)|Unembed: кандидатов (\d+); извлечено (\d+); пропущено (\d+); замечаний (\d+))(?=$|\s)/.exec(lines[i]);
        if (match) {
            k = match[1] === undefined ? 5 : 1;
            MTUI.record(match[0], 'Unembed: candidates ' + match[k] + '; extracted ' + match[k + 1] + '; skipped ' + match[k + 2] + '; remarks ' + match[k + 3],
                'Unembed: кандидатов ' + match[k] + '; извлечено ' + match[k + 1] + '; пропущено ' + match[k + 2] + '; замечаний ' + match[k + 3]);
        }
        // Register complete diagnostic lines; never replace a generic word in a path or filename.
        for (j = 0; j < 2; j++) {
            pair = j === 0 ? ['Log: ', 'Журнал: '] : ['Baseline: ', 'Базовая линия: '];
            if (lines[i].indexOf(pair[0]) === 0) tail = lines[i].substring(pair[0].length);
            else if (lines[i].indexOf(pair[1]) === 0) tail = lines[i].substring(pair[1].length);
            else continue;
            for (k = 0; k < known.length; k++) MTUI.prefix(tail, known[k][0], known[k][1]);
            tail = MTUI.display(tail);
            MTUI.record(lines[i], pair[0] + tail, pair[1] + tail);
        }
    }
    return MTUI.display(raw);
}

/* MT-UI-LANGUAGE-END */
        
        // The diagnostics build accumulates elapsed time in memory and writes one record per run.
        function prepNow() { return prepTimingEnabled ? new Date().getTime() : 0; }
        var prepTimingEnabled = true, prepStarted = prepNow();
        var prepTimers = {
            journal: {ms: 0, calls: 0},
            progress: {ms: 0, calls: 0},
            inspect: {ms: 0, calls: 0},
            snapshot_mtef: {ms: 0, calls: 0},
            stage_create: {ms: 0, calls: 0},
            validate_row: {ms: 0, calls: 0},
            encode_ini: {ms: 0, calls: 0},
            previous_convert_check: {ms: 0, calls: 0},
            previous_legacy_check: {ms: 0, calls: 0},
            previous_done_match: {ms: 0, calls: 0},
            protocol_read_binary: {ms: 0, calls: 0},
            protocol_decode_utf16: {ms: 0, calls: 0},
            protocol_parse_strict: {ms: 0, calls: 0},
            protocol_encode_utf16: {ms: 0, calls: 0},
            protocol_write_temp: {ms: 0, calls: 0},
            protocol_verify_temp: {ms: 0, calls: 0}
        };
        var prepInspectedFiles = 0, prepSnapshotChars = 0;

        function prepRecord(timer, started) {
            if (!prepTimingEnabled) return;
            timer.calls++;
            timer.ms += Math.max(0, prepNow() - started);
        }

        /** Немодальный прогресс: обычная перерисовка до 4 раз/с; явный force показывает важный этап сразу. */
        function MTCreateProgress(title, enabled) {
            // MT-PROGRESS-THROTTLE-250: общий предел перерисовки для всех фаз.
            var w = null, failed = false, closing = false;
            var cancellationRequested = false, canCancel = true;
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
            function lockCancellation() {
                canCancel = false;
                if (w) try {
                    w.cancelButton.enabled = false;
                    if (w.visible) w.update();
                } catch (disableError) { warn(disableError); }
            }
            function update(phase, completed, total, path, force) {
                if (!enabled || failed) return;
                var painting = false, paintStarted;
                try {
                    total = Math.max(0, Number(total) || 0);
                    completed = Math.max(0, Math.min(total, Number(completed) || 0));
                    lastCompleted = completed;
                    logicalTotal = total;
                    var now = new Date().getTime();
                    var elapsed = now - lastPaint;
                    if (w && !force && elapsed >= 0 && elapsed < 250) return;
                    painting = true;
                    paintStarted = prepNow();
                    if (!w) {
                        closing = false;
                        w = new Window('palette', 'MT-Script', undefined, {closeButton: false});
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
                        w.cancelButton.enabled = canCancel && !cancellationRequested;
                        w.cancelButton.onClick = function() {
                            if (!w || closing || !canCancel || cancellationRequested) return;
                            cancellationRequested = true;
                            w.cancelButton.enabled = false;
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
                } finally {
                    if (painting) prepRecord(prepTimers.progress, paintStarted);
                }
            }
            return {
                update: update,
                close: close,
                isCancellationRequested: function() { return cancellationRequested; },
                lockCancellation: lockCancellation
            };
        }

        var MTConvertProgress = MTCreateProgress('MT-Convert', true);
        MTConvertProgress.update('Подготовка: журнал и настройки / Logs and settings', 0, 0, '');
        var MTJournal = (function() {
            var scriptName = 'MT-Convert.jsx';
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
                var logStarted = prepNow();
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
                    prepRecord(prepTimers.journal, logStarted);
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
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
            return api;
        })();
        prepTimingEnabled = MTJournal.allows('PERF');
        try {
            (
                /**
                 * Изолирует переменные подготовки Convert, принимает обычные аргументы либо пакет Unembed и вызывает main().
                 * Передача контекста в обработчик выполняется через общий движок MTEditEqAsync и MTGateConvert.ini.
                 */
                function(callbackArgs) {
                    var ENGINE = 'MTEditEqAsync',
                        STATE_KEY = MTGateSessionKey($.fileName),
                        MAX_REQUEST_BYTES = 10 * 1024 * 1024,
                        MAX_PROTOCOL_BYTES = 24 * 1024 * 1024,
                        MAX_BATCH_ITEMS = 10000;
                    var title = 'MT-Convert',
                        ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                    var scriptFolder = new File($.fileName).parent,
                        gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
                    var requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
                    var iniFile = new File(gateFolder.fullName + '/MTGateConvert.ini'),
                        legacyIniFile = new File(gateFolder.fullName + '/MTGate.ini'),
                        doc, settings, notes = [];
                    var cs4DocumentId;
                    var stageInputs = null;
                    var lastReport = '',
                        reportError = false,
                        log = null,
                        runId = '',
                        progress = MTConvertProgress;
                    var cancelPreparation = {};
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

                    var mtNativeAdapter = null,
                        mtNativeScriptFile = String($.fileName);

                    /** Загружает общий клиент один раз для этого запуска; MathType разбирается в MTFileTools. */
                    function mtFileTools() {
                        if (!mtNativeAdapter) {
                            var helper = new File(new File(mtNativeScriptFile).parent.fullName + '/MT-FileTools.jsxinc');
                            if (!helper.exists) throw MTUI.prefix(Error('MTFileTools client not found: ' + helper.fsName), "MTFileTools client not found: ", "Клиент MTFileTools не найден: ");
                            var factory = $.evalFile(helper);
                            if (!factory || typeof factory.createAdapter !== 'function') throw MTUI.prefix(Error('Invalid MTFileTools client: ' + helper.fsName), "Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: ");
                            mtNativeAdapter = factory.createAdapter(mtNativeScriptFile);
                        }
                        return mtNativeAdapter;
                    }

                    function tr(en, russian) {
                        var selected = ru ? russian : en;
                        return String(en).length >= 24 ? MTUI.record(selected, en, russian) : selected;
                    }

                    /**
                     * Сохраняет итоговый текст и признак ошибки, затем показывает alert для короткого текста или модальное окно с
                     * прокручиваемым полем для длинного. Само сообщение не выполняет преобразование или обновление связи.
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
                     * Возвращает текущий момент UTC в формате YYYY-MM-DDTHH:MM:SSZ. Используется в полях CreatedUTC и CompletedUTC
                     * протокола.
                     */
                    function utcNow() {
                        var d = new Date();

                        /**
                         * Дополняет компонент UTC-даты нулём слева для чисел меньше десяти. Используется только внутри utcNow().
                         */
                        function pad(n) {
                            return n < 10 ? '0' + n : String(n);
                        }
                        return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + 'Z';
                    }

                    function rememberCompleted(state, id, receipt) {

                        state.completed['$' + id] = receipt;
                        state.order.push(id);
                        while (state.order.length > 20) delete state.completed['$' + state.order.shift()];
                        if (state.pending && state.pending.id === id) state.pending = null;
                    }

                    /**
                     * Загружает настройки именно переданного документа через MTSettings.load() и возвращает объект values. Не
                     * заменяет исходный документ активной публикацией при наличии явного target.
                     */
                    function loadSettings(target) {
                        return MTSettings.load(scriptFolder, target).values;
                    }

                    /**
                     * Преобразует значение в строку INI и запрещает CR, LF и NUL, чтобы значение не создало дополнительную строку
                     * или ключ. null и undefined превращает в пустую строку.
                     */
                    function scalar(value) {
                        var s = String(value === undefined || value === null ? '' : value);
                        if (/[\r\n\x00]/.test(s)) throw MTUI.prefix(Error(tr('An INI value contains a line break or NUL.',
                            'Значение INI содержит перевод строки или NUL.')), 'An INI value contains a line break or NUL.', 'Значение INI содержит перевод строки или NUL.');
                        return s;
                    }

                    function oneLine(value) {
                        return String(value === undefined ? '' : value).replace(/[\r\n\x00]+/g, ' | ');
                    }

                    function readProtocol(file) {
                        if (!file.exists) throw MTUI.prefix(Error('Request file not found: ' + file.fsName),
                            'Request file not found: ', 'Не найден файл запроса: ');

                        var strict = file === iniFile,
                            protocolText = MTSettings.readText(file, strict ? MAX_PROTOCOL_BYTES : undefined);
                        if (strict && protocolText.indexOf('\x00') >= 0)
                            throw MTUI.prefix(Error('Invalid NUL in conversion INI: ' + file.fsName),
                                'Invalid NUL in conversion INI: ', 'Недопустимый нулевой символ в INI преобразования: ');
                        var parseStarted = prepNow();
                        var parsed = strict ? MTSettings.parseConvertProtocol(protocolText, file) : MTSettings.parse(protocolText);
                        protocolText = null;
                        if (!parsed.isIni) throw MTUI.prefix(Error('Request file is not in INI format: ' + file.fsName),
                            'Request file is not in INI format: ', 'Файл запроса не имеет формата INI: ');
                        if (strict) {
                            prepRecord(prepTimers.protocol_parse_strict, parseStarted);
                            return parsed;
                        }
                        // Keep the legacy protocol checks for non-Convert requests.
                        var seen = {},
                            legacyCanMark = true,
                            sections = {},
                            section = '',
                            lines = parsed.lines,
                            m, key, i, line, pos;
                        for (i = 0; i < lines.length; i++) {
                            line = String(lines[i]).replace(/^\s+|\s+$/g, '');
                            if (!strict && line.indexOf('\x00') >= 0) legacyCanMark = false;
                            if (!line || /^[;#]/.test(line)) continue;
                            m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(line);
                            if (m) {
                                section = m[1].replace(/^\s+|\s+$/g, '').toLowerCase();
                                if (sections['$' + section]) throw MTUI.prefix(Error(tr('Duplicate INI section: ',
                                    'Повторяющийся раздел INI: ') + section), 'Duplicate INI section: ', 'Повторяющийся раздел INI: ');
                                sections['$' + section] = true;
                                if (!strict && !/^[a-z0-9]+$/.test(section)) legacyCanMark = false;
                                continue;
                            }
                            pos = line.indexOf('=');
                            if (!strict && (!section || pos < 1 || !/^[A-Za-z0-9]+$/.test(
                                    line.substr(0, pos).replace(/^\s+|\s+$/g, '')))) legacyCanMark = false;
                            if (pos < 0) continue;
                            key = '$' + section + '/' + line.substr(0, pos).replace(/^\s+|\s+$/g, '').toLowerCase();
                            if (seen[key]) throw MTUI.prefix(Error(tr('Duplicate INI key: ', 'Повторяющийся ключ INI: ') + key.substr(1)), 'Duplicate INI key: ', 'Повторяющийся ключ INI: ');
                            seen[key] = true;
                        }
                        
                        parsed.legacyCanMark = legacyCanMark;
                        return parsed;
                    }

                    /**
                     * Читает строковое значение из указанной секции протокола. Если ключ обязателен, отсутствие или пустое
                     * значение вызывает исключение; необязательное отсутствующее значение возвращает как пустую строку.
                     */
                    function get(p, s, k, required) {
                        var v = MTSettings.get(p, s, k);
                        if (required && (v === undefined || v === '')) throw MTUI.prefix(Error(tr('Missing INI value: ',
                            'Не задано значение INI: ') + s + '/' + k), 'Missing INI value: ', 'Не задано значение INI: ');
                        return v === undefined ? '' : String(v);
                    }

                    /**
                     * Определяет окончательные состояния Processing: Succeeded, Warning, Failed, Cancelled и LaunchFailed без
                     * учёта регистра. Pending, Running и Waiting окончательными не считает.
                     */
                    function terminal(value) {
                        return /^(Succeeded|Warning|Failed|Cancelled|LaunchFailed)$/i.test(value);
                    }

                    function processingWrite(id, values) {
                        
                        var p = readProtocol(iniFile);
                        if (protocolId(p) !== id) throw MTUI.prefix(Error(tr('The request changed; its result was not overwritten.',
                            'Запрос изменился; его результат не перезаписан.')), 'The request changed; its result was not overwritten.', 'Запрос изменился; его результат не перезаписан.');
                        var input = p.lines,
                            output = [],
                            inside = false,
                            inserted = false,
                            i, m, section;

                        /**
                         * Добавляет в формируемый INI секцию Processing, RequestId и проверенные значения результата. Устанавливает
                         * inserted, чтобы секция была вставлена ровно один раз.
                         */
                        function append() {
                            output.push('[Processing]');
                            output.push('RequestId=' + id);
                            for (var k in values)
                                if (values.hasOwnProperty(k)) output.push(k + '=' + scalar(values[k]));
                            output.push('');
                            inserted = true;
                        }
                        for (i = 0; i < input.length; i++) {
                            m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(input[i]);
                            if (m) {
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
                        if (!inserted) append();
                        while (output.length && output[output.length - 1] === '') output.pop();
                        MTSettings.writeProtocol(output.join('\r\n') + '\r\n', id);
                    }

                    /**
                     * Поднимается по parent от DOM-объекта до его Document с ограничением в сто шагов. Возвращает исходную
                     * публикацию объекта либо сообщает, что определить её не удалось.
                     */
                    function documentOf(item) {
                        var o = item,
                            i = 0;
                        while (valid(o) && i++ < 100) {
                            if (kind(o) === 'Document') return o;
                            o = optional(o, 'parent');
                        }
                        throw MTUI.prefix(Error(tr('Unable to determine the equation document.', 'Не удалось определить публикацию формулы.')), 'Unable to determine the equation document.', 'Не удалось определить публикацию формулы.');
                    }

                    /**
                     * Записывает действие через открытый журнал, добавляя текущий RequestId к подробностям. Если журнал ещё не
                     * создан, вызов ничего не записывает.
                     */
                    function audit(level, action, subject, detail) {
                        if (log) log.write(level, action, subject, 'RequestId=' + runId + '; ' + (detail || ''));
                    }

                    /**
                     * Возвращает имя конструктора DOM-объекта для определения его типа. При недоступном constructor возвращает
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
                     * Проверяет, что значение не null и не undefined и объект не помечен isValid=false. Это предварительная
                     * проверка доступности, а не проверка полного состава объекта.
                     */
                    function valid(o) {
                        return o !== null && o !== undefined && o.isValid !== false;
                    }

                    /**
                     * Разрешает DOM-спецификатор через getElements()[0], если метод доступен. Для уже конкретного объекта
                     * возвращает переданное значение.
                     */
                    function concrete(o) {
                        return o.getElements ? o.getElements()[0] : o;
                    }

                    /**
                     * Создаёт ключ DOM-объекта из типа и id, а при отсутствии id использует toSpecifier(). Недоступный объект
                     * вызывает исключение; ключ используется для сопоставления и удаления повторов.
                     */
                    function key(o) {
                        if (!valid(o)) throw MTUI.prefix(new Error(tr('The object is no longer available.', 'Объект больше недоступен.')), 'The object is no longer available.', 'Объект больше недоступен.');
                        var id = optional(o, 'id');
                        if (id !== null && id !== undefined) return kind(o) + ':' + id;
                        return o.toSpecifier();
                    }

                    /**
                     * Делает снимок коллекции или массива в обычный массив, разрешая каждый DOM-спецификатор. Для коллекций
                     * InDesign использует item(i), для массивов — индекс.
                     */
                    function list(c, onProgress) {
                        if (!c) return [];
                        var a = [],
                            i;
                        for (i = 0; i < c.length; i++) {
                            a.push(concrete(c.item ? c.item(i) : c[i]));
                            if (onProgress) try { onProgress(i + 1, c.length); }
                            catch (progressError) { if (progressError === cancelPreparation) throw progressError; }
                        }
                        return a;
                    }

                    /**
                     * Безопасно читает необязательное свойство DOM-объекта. Если чтение свойства вызывает исключение, возвращает
                     * null.
                     */
                    function optional(o, name) {
                        try {
                            return o[name];
                        } catch (_) {
                            return null;
                        }
                    }

                    /**
                     * Ищет текстовую привязку фрейма или его родительской группы, поднимаясь до Character. Возвращает корень
                     * привязанного объекта и символ привязки, либо null для объекта без текстовой привязки.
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

                    /**
                     * Проверяет, что фрейм содержит ровно одно изображение и корень его текстовой привязки не объединяет несколько
                     * графических объектов. При неоднозначной структуре запрещает индивидуальное оформление одной формулы.
                     */
                    function checkFrame(frame) {
                        if (frame.graphics.length !== 1) throw MTUI.prefix(Error(tr('The frame must contain exactly one graphic.',
                            'Фрейм должен содержать ровно одно изображение.')), 'The frame must contain exactly one graphic.', 'Фрейм должен содержать ровно одно изображение.');
                        var a = anchorOf(frame);
                        if (a && a.root.allGraphics.length !== 1) throw MTUI.prefix(Error(tr(
                            'An anchored group with several graphics cannot be aligned as one equation.',
                            'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.')), 'An anchored group with several graphics cannot be aligned as one equation.', 'Привязанную группу с несколькими изображениями нельзя выровнять как одну формулу.');
                    }

                    var MTSettings = (
                        /**
                         * Создаёт модуль MTSettings со схемой общих параметров и локальных настроек операции Convert. Модуль читает
                         * старый позиционный формат и INI, применяет локальные переопределения и предоставляет запись протокола.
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
                             * Выбирает русский или английский текст ошибок настроек по $.locale. Этот выбор не зависит от рабочего флага
                             * ru внешнего скрипта.
                             */
                            function text(en, ru) {
                                return String($.locale).toLowerCase().indexOf("ru") === 0 ? ru : en;
                            }

                            /**
                             * Удаляет пробельные символы в начале и конце строкового значения настройки. Возвращает новую строку.
                             */
                            function trim(value) {
                                return String(value).replace(/^\s+|\s+$/g, "");
                            }

                            /**
                             * Бросает локализованное исключение настроек с дополнительным описанием, если оно передано. Используется при
                             * неверном формате, значении или отказе доступа к файлу.
                             */
                            function fail(en, ru, detail) {
                                throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")),
                                    en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : ""));
                            }

                            /**
                             * Создаёт объект стандартных значений из schema. Платформу определяет по File.fs, язык — по $.locale.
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
                             * Разбирает конечное числовое значение, принимая десятичную запятую и экспоненциальную запись. Для
                             * синтаксически неверного или бесконечного числа возвращает null.
                             */
                            function number(value) {
                                var s = trim(value).replace(",", ".");
                                if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
                                var n = Number(s);
                                return isFinite(n) ? n : null;
                            }

                            /**
                             * Преобразует значение настройки по типу записи schema: строка, число, положительный масштаб, Boolean,
                             * платформа, язык или расширение. Неверное значение вызывает исключение с именем секции и ключа.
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

                            function checkProtocolSize(file, size, limit) {
                                if (limit !== undefined && size > limit)
                                    fail("Conversion INI exceeds " + (limit / (1024 * 1024)) + " MiB",
                                        "Размер INI преобразования превышает " + (limit / (1024 * 1024)) + " МиБ", file.fsName);
                            }

                            /** Reads the file as binary and bounds reads of the conversion protocol. */
                            function readBytes(file, limit) {
                                var f = new File(file.fullName),
                                    result, error, size;
                                f.encoding = "BINARY";
                                if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
                                try {
                                    f.encoding = "BINARY";
                                    if (!f.seek(0, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName +
                                        "\n" + f.error);
                                    if (limit === undefined) result = f.read();
                                    else {
                                        size = f.length;
                                        checkProtocolSize(f, size, limit);
                                        result = size > 0 ? f.read(size) : "";
                                    }
                                    error = f.error;
                                    if (error || typeof result !== "string" || result.length !== f.length ||
                                            (limit !== undefined && result.length !== size))
                                        fail("Unable to read the complete file", "Не удалось прочитать файл полностью", f.fsName + (error ? "\n" + error : ""));
                                } catch (diagnosticReadError) {
                                    MTJournal.error('SETTINGS_READ', diagnosticReadError);
                                    throw diagnosticReadError;
                                } finally {
                                    f.close();
                                }
                                return result;
                            }

                            // Keep ordinary settings on the original codec. Validate the host bulk primitive once.
                            var bulkCharCodes;

                            function tryCodeBlock(codes) {
                                try {
                                    var value = String.fromCharCode.apply(null, codes);
                                    return value.length === codes.length ? value : null;
                                } catch (unsupported) {
                                    return null;
                                }
                            }

                            function canUseBulkCharCodes() {
                                if (bulkCharCodes === undefined) {
                                    var sample = "\x00\x80\xFF\u0416\uFEFF\uD83E\uDDEA\uD800\uFFFF";
                                    while (sample.length < 1024) sample += sample;
                                    sample = sample.substr(0, 1024);
                                    var codes = [];
                                    for (var i = 0; i < sample.length; i++) codes[i] = sample.charCodeAt(i);
                                    bulkCharCodes = tryCodeBlock(codes) === sample;
                                }
                                return bulkCharCodes;
                            }

                            function utf16LEBytesBulk(source) {
                                var blocks = ["\xFF\xFE"], codes = [], index = 0, i, code, chunk;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    codes[index++] = code & 255;
                                    codes[index++] = code >>> 8;
                                    if (index === 1024) {
                                        chunk = tryCodeBlock(codes);
                                        if (chunk === null) return null;
                                        blocks.push(chunk);
                                        index = 0;
                                    }
                                }
                                if (index) {
                                    codes.length = index;
                                    chunk = tryCodeBlock(codes);
                                    if (chunk === null) return null;
                                    blocks.push(chunk);
                                }
                                return blocks.join("");
                            }

                            function utf16TextBulk(raw, skip, little) {
                                var blocks = [], codes = [], index = 0, i, chunk;
                                for (i = skip; i < raw.length; i += 2) {
                                    codes[index++] = little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) << 8) :
                                        (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1);
                                    if (index === 1024) {
                                        chunk = tryCodeBlock(codes);
                                        if (chunk === null) return null;
                                        blocks.push(chunk);
                                        index = 0;
                                    }
                                }
                                if (index) {
                                    codes.length = index;
                                    chunk = tryCodeBlock(codes);
                                    if (chunk === null) return null;
                                    blocks.push(chunk);
                                }
                                return blocks.join("").replace(/^\uFEFF/, "");
                            }

                            /** Encodes UTF-16LE with BOM in bounded blocks. */
                            function utf16LEBytes(source) {
                                var blocks = ["\xFF\xFE"], chars = [], i, code;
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

                            /** Decodes the working UTF-16 format with bounded character blocks. */
                            function readText(file, limit) {
                                var readStarted = limit !== undefined ? prepNow() : 0;
                                var raw = readBytes(file, limit),
                                    f, result, encoding = "CP1251",
                                    skip = 0,
                                    error, chars, blocks, i, little;
                                if (limit !== undefined) {
                                    prepRecord(prepTimers.protocol_read_binary, readStarted);
                                    readStarted = prepNow();
                                }
                                if (limit !== undefined && raw.substr(0, 2) !== "\xFF\xFE")
                                    fail("Conversion INI must use UTF-16LE with BOM",
                                        "INI преобразования должен иметь кодировку UTF-16LE с BOM", file.fsName);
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
                                    result = null;
                                    if (limit !== undefined && canUseBulkCharCodes()) {
                                        result = utf16TextBulk(raw, skip, little);
                                        if (result === null) bulkCharCodes = false;
                                    }
                                    if (result === null) {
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
                                        result = blocks.join("").replace(/^\uFEFF/, "");
                                    }
                                    if (limit !== undefined) prepRecord(prepTimers.protocol_decode_utf16, readStarted);
                                    return result;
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
                                } catch (diagnosticReadError) {
                                    MTJournal.error('SETTINGS_TEXT_READ', diagnosticReadError);
                                    throw diagnosticReadError;
                                } finally {
                                    f.close();
                                }
                                return result.replace(/^\uFEFF/, "");
                            }

                            /**
                             * Разбирает текст INI в исходные lines и карту values с приведёнными к нижнему регистру именами секций и
                             * ключей. Пропускает пустые строки и комментарии, снимает парные кавычки вокруг значения.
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

                            function parseConvertProtocol(source, file) {
                                var lines = String(source).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
                                var result = {lines: lines, sections: {}, isIni: false};
                                var section = "", values, sectionHasSlash, slashKeys = {}, invalidBeforeSection = 0;
                                var i, s, m, k, key, value, fullKey;

                                function malformed(lineNumber) {
                                    throw MTUI.prefix(Error('Malformed conversion INI entry: ' + file.fsName + ':' + lineNumber),
                                        'Malformed conversion INI entry: ', 'Некорректная строка в INI преобразования: ');
                                }

                                function duplicate(fullKey) {
                                    throw MTUI.prefix(Error(tr('Duplicate INI key: ', 'Повторяющийся ключ INI: ') + fullKey),
                                        'Duplicate INI key: ', 'Повторяющийся ключ INI: ');
                                }

                                for (i = 0; i < lines.length; i++) {
                                    s = trim(lines[i]);
                                    if (!s || s.charAt(0) === ';' || s.charAt(0) === '#') continue;
                                    m = s.charAt(0) === '[' ? /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s) : null;
                                    if (m) {
                                        if (invalidBeforeSection) malformed(invalidBeforeSection);
                                        section = trim(m[1]).toLowerCase();
                                        if (result.sections["$" + section]) throw MTUI.prefix(Error(tr('Duplicate INI section: ',
                                            'Повторяющийся раздел INI: ') + section), 'Duplicate INI section: ', 'Повторяющийся раздел INI: ');
                                        values = result.sections["$" + section] = {};
                                        sectionHasSlash = section.indexOf("/") >= 0;
                                        result.isIni = true;
                                        continue;
                                    }
                                    k = s.indexOf("=");
                                    if (s.charAt(0) === '[' || k < 1 || !section) {
                                        if (result.isIni) malformed(i + 1);
                                        if (!invalidBeforeSection) invalidBeforeSection = i + 1;
                                        continue;
                                    }
                                    key = trim(s.substring(0, k)).toLowerCase();
                                    if (values["$" + key] !== undefined) duplicate(section + "/" + key);
                                    // Preserve the original duplicate rule for unusual keys or sections containing "/".
                                    if (sectionHasSlash || key.indexOf("/") >= 0) {
                                        fullKey = "$" + section + "/" + key;
                                        if (slashKeys[fullKey]) duplicate(fullKey.substr(1));
                                        slashKeys[fullKey] = true;
                                    }
                                    value = trim(s.substring(k + 1));
                                    if (value.length >= 2 && ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
                                            (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'")))
                                        value = value.substring(1, value.length - 1);
                                    values["$" + key] = value;
                                }
                                return result;
                            }

                            /**
                             * Возвращает значение из карты разобранного INI по секции и ключу без учёта регистра. Для отсутствующего ключа
                             * возвращает undefined.
                             */
                            function get(doc, section, key) {
                                if (doc.sections) {
                                    var values = doc.sections["$" + section.toLowerCase()];
                                    return values ? values["$" + key.toLowerCase()] : undefined;
                                }
                                return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()];
                            }

                            /**
                             * Читает и разбирает существующий файл настроек. Для отсутствующего файла или пустой ссылки возвращает null.
                             */
                            function read(file) {
                                return file && file.exists ? parse(readText(file)) : null;
                            }

                            /**
                             * Накладывает распознанные значения файла на объект настроек по schema. Поддерживает INI и проверенный старый
                             * позиционный формат; неизвестные ключи не преобразует.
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
                             * Изменяет или добавляет ключ в массиве строк INI и удаляет повторные записи этого ключа в той же секции. При
                             * отсутствии секции создаёт её, сохраняя остальные строки.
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
                             * Удаляет пустые строки в конце массива и собирает текст INI с окончаниями CRLF. Возвращает текст с одним
                             * завершающим переводом строки.
                             */
                            function finish(lines) {
                                while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
                                return lines.join("\r\n") + "\r\n";
                            }

                            /**
                             * Сериализует все известные параметры schema, сохраняя имеющиеся строки и неизвестные ключи INI. Проверяет
                             * типы значений и запрещает переводы строк и NUL внутри значений.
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
                             * Сравнивает fullName двух файлов, игнорируя регистр на Windows. Используется для защиты от повторной записи в
                             * тот же файл и смешения глобального и локального INI.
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

                            /** Writes one UTF-16LE file as exact binary bytes, with a recovery copy. */
                            function writeText(file, source, limit) {
                                var f = new File(file.fullName),
                                    stamp = String(new Date().getTime()) + "-" + (++serial),
                                    temp = new File(f.fullName + ".mt-tmp-" + stamp),
                                    rollback = new File(f.fullName + ".mt-rollback-" + stamp),
                                    existed = f.exists, moved = false, err, install, bytes;
                                source = String(source);
                                checkProtocolSize(f, 2 + 2 * source.length, limit);
                                if (!f.parent.exists) fail("Settings folder does not exist",
                                    "Папка настроек не существует", f.parent.fsName);
                                if (temp.exists || rollback.exists) fail("Temporary file already exists",
                                    "Временный файл уже существует", temp.fsName);
                                try {
                                    var writeStarted = limit !== undefined ? prepNow() : 0;
                                    bytes = null;
                                    if (limit !== undefined && canUseBulkCharCodes()) {
                                        bytes = utf16LEBytesBulk(source);
                                        if (bytes === null) bulkCharCodes = false;
                                    }
                                    if (bytes === null) bytes = utf16LEBytes(source);
                                    if (limit !== undefined) {
                                        prepRecord(prepTimers.protocol_encode_utf16, writeStarted);
                                        writeStarted = prepNow();
                                    }
                                    temp.encoding = "BINARY";
                                    if (!temp.open("w")) fail("Unable to create temporary file",
                                        "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                                    try {
                                        temp.encoding = "BINARY";
                                        if (!temp.write(bytes) || temp.error) fail("Unable to write settings",
                                            "Не удалось записать настройки", temp.fsName + "\n" + temp.error);
                                    } finally {
                                        if (!temp.close()) fail("Unable to close settings file",
                                            "Не удалось закрыть файл настроек", temp.fsName);
                                    }
                                    if (limit !== undefined) {
                                        prepRecord(prepTimers.protocol_write_temp, writeStarted);
                                        writeStarted = prepNow();
                                    }
                                    if (readBytes(temp, limit) !== bytes)
                                        fail("Settings verification failed", "Не прошла проверка записанных настроек", temp.fsName);
                                    if (limit !== undefined) prepRecord(prepTimers.protocol_verify_temp, writeStarted);
                                    bytes = null;
                                    if (existed) {
                                        if (!f.copy(f.fullName + ".bak")) fail("Unable to create backup",
                                            "Не удалось создать резервную копию", f.fsName + ".bak");
                                        // rename() changes the File object; preserve f, temp and rollback paths.
                                        install = new File(f.fullName);
                                        if (!install.rename(rollback.name)) fail("Unable to replace settings file",
                                            "Не удалось заменить файл настроек", f.fsName + "\n" + install.error);
                                        moved = true;
                                    }
                                    install = new File(temp.fullName);
                                    if (!install.rename(f.name)) fail("Unable to install settings file",
                                        "Не удалось установить файл настроек", f.fsName + "\n" + install.error);
                                } catch (error) {
                                    try { MTJournal.error('SETTINGS_WRITE', error); } catch (ignoredLogError) {}
                                    err = error && error.message ? error.message : String(error);
                                    if (moved) {
                                        try {
                                            if (!new File(rollback.fullName).rename(f.name)) err += "\n" + text(
                                                "Restore from backup: ", "Восстановите из резервной копии: ") + f.fsName + ".bak";
                                        } catch (restoreError) {
                                            err += "\n" + text("Restore from backup: ", "Восстановите из резервной копии: ") +
                                                f.fsName + ".bak";
                                        }
                                    }
                                    try { if (temp.exists) temp.remove(); } catch (ignoredTempCleanup) {}
                                    throw new Error(err);
                                }
                                // The new file is installed; cleanup cannot change the outcome.
                                if (moved) try { new File(rollback.fullName).remove(); } catch (ignoredRollbackCleanup) {}
                            }
                            /* Общая модель: глобальный INI обязателен; локальный создаётся один раз.
                               Только Dialog меняет общие настройки. Операции сохраняют свои локальные ключи. */
                            var current = null,
                                kitFolder = new File($.fileName).parent;

                            /**
                             * Требует действующий сохранённый документ и доступную папку его файла. Возвращает Folder публикации для
                             * локальных настроек и рабочих файлов.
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
                             * Записывает факт загрузки или сохранения локальных настроек в уже открытый журнал операции. При отсутствии
                             * подходящего журнала отдельный журнал не создаёт.
                             */
                            function localNotice(level, action, file) {
                                // Используем уже открытый журнал операции, если он предусмотрен скриптом.
                                if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName,
                                    'mtscript.ini; RequestId=' + runId);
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
                                // При создании локального INI сохраняются все неизвестные глобальные ключи.
                                if (globalFile.exists && (!localDoc || !localDoc.isIni)) {
                                    writeText(localFile, format(values, localDoc || globalDoc));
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
                             * Сохраняет выбранные Format в Equations и PreferencesFile в Conversion локального INI публикации.
                             * Проверяет назначение файла и состав ключей; все остальные параметры, включая старые ключи Convert,
                             * сохраняет. Если значения не изменились, файл не переписывается.
                             */
                            function saveLocal(context, changes) {
                                if (!context) context = current;
                                if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
                                var expected = iniIn(documentFolder(context.document)),
                                    k, section, value, changed = false;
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
                                        if (k !== 'Format' && k !== 'PreferencesFile')
                                            fail('The script cannot change this setting',
                                                'Скрипту запрещено менять этот параметр', 'Convert/' + k);
                                        value = String(changes[k]);
                                        if (/[\r\n\x00]/.test(value)) fail('Invalid setting value',
                                            'Значение настройки содержит перевод строки или NUL', 'Convert/' + k);
                                        section = k === 'Format' ? 'Equations' : 'Conversion';
                                        if (get(previous, section, k) !== value) {
                                            set(lines, section, k, value);
                                            changed = true;
                                        }
                                    }
                                if (!changed) return;
                                var output = finish(lines);
                                if (output !== readText(expected)) writeText(expected, output);
                                localNotice('OK', 'LOCAL_SETTINGS_SAVE', expected);
                            }

                            /** Writes only this script kit's dedicated Convert protocol. */
                            function writeProtocol(source, writeId) {
                                requestState.invalidate(iniFile, writeId);
                                writeText(iniFile, source, MAX_PROTOCOL_BYTES);
                            }
                            return {
                                load: load,
                                saveLocal: saveLocal,
                                context:
                                    /**
                                     * Возвращает последний контекст загрузки MTSettings: документ, глобальный и локальный файлы и текущие
                                     * значения. Используется при сохранении двух параметров Convert.
                                     */
                                    function() {
                                        return current;
                                    },
                                parse: parse,
                                parseConvertProtocol: parseConvertProtocol,
                                get: get,
                                readText: readText,
                                writeProtocol: writeProtocol
                            };

                        })();

                    var FSO = (
                        /**
                         * Создаёт модуль FSO для имён Eqn, сравнения путей, чтения бинарных файлов, выбора номера и проверенного
                         * копирования. Возвращает только методы, нужные подготовке Convert.
                         */
                        function() {
                            var serial = 0;

                            /**
                             * Декодирует имя объекта File через File.decode() и возвращает имя без каталога. Используется для
                             * распознавания маски Eqn и читаемых подписей.
                             */
                            function name(f) {
                                return File.decode(f.name);
                            }

                            /**
                             * Возвращает полный путь для сравнения, по возможности разрешая alias. На Windows приводит путь к нижнему
                             * регистру.
                             */
                            function path(f) {
                                var s = f.fullName;
                                try {
                                    if (f.alias) {
                                        var r = f.resolve();
                                        if (r) s = r.fullName;
                                    }
                                } catch (_) {}
                                return File.fs === 'Windows' ? s.toLowerCase() : s;
                            }

                            /**
                             * Проверяет имя файла по маске Eqn, одна или более десятичных цифр и расширение EPS, WMF или GIF без учёта
                             * регистра. Возвращает совпадение с номером и расширением либо null.
                             */
                            function eq(f) {
                                return /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(name(f));
                            }

                            /**
                             * Удаляет лишние ведущие нули из десятичного номера, оставляя одну цифру. Номер хранится строкой, чтобы не
                             * терять точность длинных значений.
                             */
                            function norm(n) {
                                return String(n).replace(/^0+(?=\d)/, '');
                            }

                            /**
                             * Сравнивает десятичные номера как строки: по длине без ведущих нулей и затем лексикографически. Возвращает
                             * -1, 0 или 1 без преобразования всего номера в Number.
                             */
                            function cmp(a, b) {
                                a = norm(a);
                                b = norm(b);
                                return a.length !== b.length ? (a.length < b.length ? -1 : 1) : (a === b ? 0 : (a < b ? -1 :
                                1));
                            }

                            /**
                             * Дополняет десятичный номер нулями слева до заданной ширины. Более длинный номер сохраняет полностью.
                             */
                            function padded(n, w) {
                                n = norm(n);
                                while (n.length < w) n = '0' + n;
                                return n;
                            }

                            /**
                             * Обходит непосредственные файлы папки с маской Eqn и собирает максимальный номер и частоты ширины номера.
                             * Подпапки не обходит и файлы не изменяет.
                             */
                            function scan(folder, onProgress) {
                                var files = folder.exists ? folder.getFiles() : [],
                                    r = {
                                        max: '0',
                                        widths: {}
                                    },
                                    i, m;
                                for (i = 0; i < files.length; i++) {
                                    if (files[i] instanceof File && (m = eq(files[i]))) {
                                        if (cmp(m[1], r.max) > 0) r.max = norm(m[1]);
                                        r.widths['$' + m[1].length] = (r.widths['$' + m[1].length] || 0) + 1;
                                    }
                                    if (onProgress) try { onProgress(i + 1, files.length); }
                                    catch (progressError) { if (progressError === cancelPreparation) throw progressError; }
                                }
                                return r;
                            }

                            /**
                             * Сравнивает существование, длину и содержимое двух файлов по блокам 65536 байт. Возвращает Boolean; ошибки
                             * чтения сообщает исключением.
                             * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
                             */
                            function sameBytes(a, b) {
                                a = new File(a.fullName); b = new File(b.fullName);
                                if (!a.exists || !b.exists || a.length !== b.length) return false;
                                var length = a.length, remaining = length, count, x, y;
                                a.encoding = b.encoding = 'BINARY';
                                if (!a.open('r')) throw Error(a.error);
                                try {
                                    a.encoding = 'BINARY';
                                    if (!a.seek(0, 0)) throw Error(a.error || 'Cannot seek: ' + a.fsName);
                                    if (!b.open('r')) throw Error(b.error);
                                    try {
                                        b.encoding = 'BINARY';
                                        if (!b.seek(0, 0)) throw Error(b.error || 'Cannot seek: ' + b.fsName);
                                        while (remaining > 0) {
                                            count = Math.min(65536, remaining);
                                            x = a.read(count); y = b.read(count);
                                            if (a.error || b.error || x.length !== count || y.length !== count)
                                                throw Error(tr('Incomplete binary read: ', 'Неполное двоичное чтение: ') + a.fsName + ' / ' + b.fsName);
                                            if (x !== y) return false;
                                            remaining -= count;
                                        }
                                        return a.eof && b.eof && a.length === length && b.length === length;
                                    } finally { b.close(); }
                                } finally { a.close(); }
                            }

                            /**
                             * Создаёт рабочую папку одного запроса под .mt-convert-stage.
                             * Корень общий для публикаций и установок. В нём могут оставаться
                             * результаты старых версий и файлы ещё работающего MTGate.
                             * Содержимое корня и ранее созданных подпапок не читаем.
                             */
                            function prepareWorkFolder(parent, requestId) {
                                if (typeof requestId !== 'string' ||
                                        !/^mtconvert-[a-z0-9]+-[a-z0-9]+-[a-z0-9]+$/.test(requestId)) {
                                    throw Error(tr('Invalid conversion request ID.', 'Некорректный идентификатор запроса Convert.'));
                                }

                                var root = new Folder(parent.fullName + '/.mt-convert-stage');
                                if (root.alias || (!root.exists && new File(root.fullName).exists)) {
                                    throw Error(tr('Invalid staging folder: ', 'Недопустимая рабочая папка: ') + root.fsName);
                                }
                                // Другой экземпляр InDesign может первым создать общий корень.
                                if (!root.exists && !root.create() && !root.exists) {
                                    throw Error(tr('Cannot create work folder: ', 'Не удалось создать рабочую папку: ') + root.fsName);
                                }
                                if (root.alias) throw Error(tr('Work folder is an alias: ', 'Рабочая папка является псевдонимом: ') + root.fsName);

                                var folder = new Folder(root.fullName + '/' + requestId);
                                if (folder.exists || folder.alias || new File(folder.fullName).exists) {
                                    throw Error(tr('Request folder already exists; retained: ', 'Папка запроса уже существует и сохранена: ') + folder.fsName);
                                }

                                // Публикуем пустую собственную папку переименованием. На Windows
                                // rename откажет, если этот RequestId уже заняла другая установка.
                                // Снимки пишутся только после успешного переименования.
                                var claimPath = root.fullName + '/.claim-' + token();
                                var claim = new Folder(claimPath);
                                if (claim.exists || claim.alias || new File(claim.fullName).exists || !claim.create()) {
                                    throw Error(tr('Cannot reserve work folder: ', 'Не удалось зарезервировать рабочую папку: ') + claim.fsName);
                                }
                                if (!claim.rename(requestId)) {
                                    var problem = claim.error;
                                    // Удаляем только свою пустую временную папку. Folder.remove()
                                    // не удаляет непустые каталоги. Каталог по requestId не трогаем.
                                    var unused = new Folder(claimPath);
                                    if (unused.exists && !unused.alias) unused.remove();
                                    throw Error(tr('Cannot claim request folder: ', 'Не удалось занять папку запроса: ') + folder.fsName + '; ' + problem);
                                }
                                return folder;
                            }


                            function logCopyFailure(source, stage, destination, originalError) {

                                try {
                                    MTJournal.error('COPY_FILE', originalError);
                                } catch (ignoredLogError) {}
                            }

                            /**
                             * Копирует файл на новый незанятый путь через временный файл в папке назначения и проверяет побайтовое
                             * совпадение. Переименованием устанавливает конечное имя и удаляет только оставшийся исходный временный путь.
                             */
                            function copy(source, dest) {
                                if (!source.exists) throw MTUI.prefix(Error('Source missing: ' + source.fsName), "Source missing: ", "Исходный файл отсутствует: ");
                                if (dest.exists) throw MTUI.prefix(Error('File already exists: ' + dest.fsName), "File already exists: ", "Файл уже существует: ");
                                var stage, stagePath;
                                do {
                                    stage = new File(dest.parent.fullName + '/.mt-convert-' + new Date().getTime() + '-' + (++
                                        serial) + '.tmp');
                                } while (stage.exists);
                                stagePath = stage.fullName;
                                try {
                                    if (!source.copy(stagePath) || !sameBytes(source, stage)) throw MTUI.prefix(Error(
                                        'Copy verification failed: ' + source.fsName), "Copy verification failed: ", "Проверка копирования не выполнена: ");
                                    // On Windows, rename in the same folder refuses an existing destination.
                                    // Never use File.copy directly onto the final Eqn name: it could overwrite it.
                                    if (new File(dest.fullName).exists || !stage.rename(dest.name)) throw MTUI.prefix(Error(
                                        'Cannot install new file: ' + dest.fsName + '; ' + stage.error), "Cannot install new file: ", "Не удалось установить новый файл: ");
                                    if (!sameBytes(source, dest)) throw MTUI.prefix(Error(
                                        'Installed copy verification failed; file retained: ' + dest.fsName), "Installed copy verification failed; file retained: ", "Проверка установленной копии не выполнена; файл сохранён: ");
                                } catch (LogCopyError) {
                                    logCopyFailure(source, stagePath, dest, LogCopyError);
                                    throw LogCopyError;
                                } finally {
                                    // rename can change the File object; only clean the ORIGINAL temporary path.
                                    var remaining = new File(stagePath);
                                    if (remaining.exists) remaining.remove();
                                }
                                return dest;
                            }

                            /**
                             * Показывает выбор среди вариантов label/value, либо сразу возвращает единственный вариант. При отмене диалога
                             * возвращает null.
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

                            return {
                                name: name,
                                path: path,
                                eq: eq,
                                padded: padded,
                                scan: scan,
                                prepareWorkFolder: prepareWorkFolder,
                                copy: copy,
                                choose: choose
                            };
                        })();

                    /**
                     * Выбирает ширину нового номера по наиболее частым маскам существующих Eqn в папке. При равенстве предлагает
                     * выбор, при пустой папке использует ширину четыре; максимальный номер обработчик позднее сканирует заново.
                     */
                    function folderAllocation(folder) {
                        if (!folder.exists) throw MTUI.prefix(Error('Source folder is unavailable: ' + folder.fsName), "Source folder is unavailable: ", "Исходная папка недоступна: ");
                        stepProgress(0, 0, MTUI.text('Reading equation folder', 'Получение файлов папки формул'), '');
                        var scan = FSO.scan(folder, function(n, total) {
                                stepProgress(n, total, MTUI.text('Checking file numbering', 'Проверка нумерации файлов'), '');
                            }),
                            best = 0,
                            choices = [],
                            k;
                        for (k in scan.widths)
                            if (scan.widths.hasOwnProperty(k)) best = Math.max(best, scan.widths[k]);
                        for (k in scan.widths)
                            if (scan.widths.hasOwnProperty(k) && scan.widths[k] === best)
                                choices.push({
                                    value: Number(k.substr(1)),
                                    label: 'Eqn' + FSO.padded('1', Number(k.substr(1))) + ' (' + best + ')'
                                });
                        choices.sort(
                            /**
                             * Сортирует варианты ширины номера по возрастанию числового value. Используется перед показом диалога выбора
                             * маски.
                             */
                            function(a, b) {
                                return a.value - b.value;
                            });
                        if (choices.length > 1) closeProgress();
                        var width = choices.length ? FSO.choose(choices, tr('Choose number width: ', 'Выберите длину номера: ') +
                            folder.fsName) : 4;
                        if (width === null) throw cancelPreparation;
                        return {
                            folder: folder,
                            width: width,
                            max: scan.max
                        };
                    }

                    /**
                     * Создаёт идентификатор запроса или сеанса из времени и двух случайных чисел в системе счисления 36.
                     * Возвращает строку для различения операций.
                     */
                    function token() {
                        return new Date().getTime().toString(36) + '-' + Math.floor(Math.random() * 2147483647).toString(36) + '-' +
                            Math.floor(Math.random() * 2147483647).toString(36);
                    }

                    /**
                     * Возвращает состояние движка для текущего комплекта. При create=true и отсутствии состояния создаёт
                     * id, pending, completed и order для единственной активной операции и её квитанций.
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

                    function writeRequest(data) {
                        var text, started = prepNow();
                        try {
                            text = encodeIni(data);
                        } finally {
                            prepRecord(prepTimers.encode_ini, started);
                        }
                        // UTF-16LE uses two bytes per code unit plus the two-byte BOM.
                        var size = text.length * 2 + 2;
                        if (size > MAX_REQUEST_BYTES) {
                            var count = data.Context.ItemCount;
                            var en = 'MTGateConvert.ini exceeds the 10 MiB request limit (' + size + ' bytes for ' +
                                count + ' formulas). Convert a smaller selection.';
                            var russian = 'Запрос MTGateConvert.ini превышает 10 МиБ (' + size + ' байт, формул: ' +
                                count + '). Запустите преобразование для меньшего выделения.';
                            throw MTUI.attach(Error(en), en, russian);
                        }
                        // Handoff is one operation once the new request is committed.
                        stepProgress(0, 1, MTUI.text('Writing MTGate request', 'Запись запроса MTGate'), iniFile.fsName, true);
                        progress.lockCancellation();
                        MTSettings.writeProtocol(text, data.Command.RequestId);
                        return size;
                    }

                    /**
                     * Резервирует MTGate.lock через переименование собственного каталога и пишет RequestId в Owner.txt. При
                     * занятой блокировке прекращает запуск; при ошибке создания владельца удаляет собственные служебные объекты.
                     * Сохраняет исходную причину до закрытия файлов; чтение, запись и порядок close не меняет.
                     */
                    function acquireRequestLock(id) {
                        var candidate = new Folder(gateFolder.fullName + '/MTGate.claim-' + id);
                        var targetLock = new Folder(gateFolder.fullName + '/MTGate.lock');
                        if (targetLock.exists) throw MTUI.prefix(Error(tr('MTGate is busy. Finish the previous request.',
                            'MTGate занят. Завершите предыдущий запрос; после аварии проверьте MTGate.lock.')), 'MTGate is busy. Finish the previous request.', 'MTGate занят. Завершите предыдущий запрос; после аварии проверьте MTGate.lock.');
                        if (!candidate.create()) throw MTUI.prefix(Error('Cannot create request lock: ' + candidate.error), "Cannot create request lock: ", "Не удалось создать блокировку запроса: ");
                        if (!candidate.rename('MTGate.lock')) {
                            candidate.remove();
                            throw MTUI.prefix(Error(tr('Another request owns MTGate.lock.', 'MTGate.lock занят другим запросом.')), 'Another request owns MTGate.lock.', 'MTGate.lock занят другим запросом.');
                        }
                        var owner = new File(targetLock.fullName + '/Owner.txt');
                        try {
                            owner.encoding = 'UTF-8';
                            if (!owner.open('w')) throw MTUI.prefix(Error('Cannot open lock owner: ' + owner.error), "Cannot open lock owner: ", "Не удалось открыть файл владельца блокировки: ");
                            var problem = '';
                            try {
                                if (!owner.write(id)) problem = owner.error || 'Cannot write lock owner';
                            } catch (LogWriteError) {
                                MTJournal.error('REQUEST_LOCK_WRITE', LogWriteError);
                                throw LogWriteError;
                            } finally {
                                if (!owner.close()) problem += ' Cannot close lock owner: ' + owner.error;
                            }
                            if (problem) throw Error(problem);
                        } catch (e) {

                            MTJournal.error('ACQUIRE_REQUEST_LOCK', e);
                            if (owner.exists) owner.remove();
                            targetLock.remove();
                            throw e;
                        }
                    }

                    /**
                     * Снимает MTGate.lock только при совпадении Owner.txt с переданным RequestId. Удаляет файл владельца и каталог
                     * либо сообщает отказ, оставляя чужую блокировку.
                     */
                    function releaseRequestLock(id) {
                        var folder = new Folder(gateFolder.fullName + '/MTGate.lock'),
                            owner = new File(folder.fullName + '/Owner.txt');
                        if (!owner.exists || MTSettings.readText(owner).replace(/^\s+|\s+$/g, '') !== id)
                            throw MTUI.prefix(Error('Request lock owner mismatch; lock retained'), "Request lock owner mismatch; lock retained", "Владелец блокировки запроса не совпадает; блокировка сохранена");
                        if (!owner.remove() || !folder.remove()) throw MTUI.prefix(Error('Cannot release MTGate.lock'), "Cannot release MTGate.lock", "Не удалось освободить MTGate.lock");
                    }

                    function cleanCS4CancellationClaim(folder) {
                        try {
                            var owner = new File(folder.fullName + '/Owner.txt');
                            if ((owner.exists && !owner.remove()) || !folder.remove()) {
                                throw Error('Cannot clean cancellation claim: ' + folder.fsName);
                            }
                        } catch (error) {
                            MTJournal.error('CANCELLATION_WATCH_CLEANUP', error);
                        }
                    }

                    /**
                     * Служебная проверка CS4 вызывается при сохранении. Записываем владельца
                     * в собственной папке до захвата общей блокировки, чтобы сбой записи
                     * или закрытия Owner.txt не оставил MTGate.lock без владельца.
                     */
                    function acquireCS4CancellationClaim(id) {
                        var claimPath = gateFolder.fullName + '/MTGate.claim-' + id,
                            claim = new Folder(claimPath),
                            lock = new Folder(gateFolder.fullName + '/MTGate.lock');
                        if (lock.exists || claim.exists || !claim.create()) {
                            throw Error('Cannot create cancellation claim: ' + claim.fsName);
                        }
                        try {
                            var owner = new File(claim.fullName + '/Owner.txt');
                            owner.encoding = 'UTF-8';
                            if (!owner.open('w')) throw Error('Cannot open cancellation claim owner: ' + owner.error);
                            try {
                                if (!owner.write(id)) throw Error('Cannot write cancellation claim owner: ' + owner.error);
                            } finally {
                                if (!owner.close()) throw Error('Cannot close cancellation claim owner: ' + owner.error);
                            }
                            if (lock.exists || !claim.rename('MTGate.lock')) {
                                throw Error('Cannot acquire MTGate.lock for cancellation check');
                            }
                        } catch (error) {
                            // После rename() объект Folder может указывать уже на другое
                            // имя. Уборка всегда касается исходной личной папки.
                            var privateClaim = new Folder(claimPath);
                            if (privateClaim.exists) cleanCS4CancellationClaim(privateClaim);
                            throw error;
                        }
                    }

                    /**
                     * Сначала освобождаем имя MTGate.lock переименованием только своей
                     * папки. Если переименование временно недоступно, Owner.txt остаётся
                     * на месте для повторной попытки. Уборка уже отдельной папки не может
                     * заблокировать следующий запрос.
                     */
                    function releaseCS4CancellationClaim(id) {
                        var lock = new Folder(gateFolder.fullName + '/MTGate.lock');
                        if (!lock.exists) return;
                        var owner = new File(lock.fullName + '/Owner.txt');
                        if (!owner.exists) throw Error('Cannot read cancellation claim owner: ' + owner.fsName);
                        if (MTSettings.readText(owner).replace(/^\s+|\s+$/g, '') !== id) return;
                        var retired = new Folder(gateFolder.fullName + '/MTGate.claim-' + id);
                        if (retired.exists || !lock.rename(retired.name)) {
                            throw Error('Cannot release MTGate.lock for cancellation check: ' + lock.error);
                        }
                        cleanCS4CancellationClaim(retired);
                    }

                    /** Проверяет оба файла протокола под общей блокировкой MTGate.lock. */
                    function ensureIdle(state, ownerId) {
                        var first = state.pending && state.pending.iniPath === iniFile.fsName ? iniFile : legacyIniFile,
                            second = first === iniFile ? legacyIniFile : iniFile;
                        checkPreviousRequest(state, first, ownerId);
                        checkPreviousRequest(state, second, ownerId);
                        if (state.pending) throw MTUI.prefix(Error(tr('Finish the previous request first.',
                            'Сначала завершите предыдущий запрос.')), 'Finish the previous request first.', 'Сначала завершите предыдущий запрос.');
                    }

                    function checkPreviousRequest(state, file, ownerId) {
                        var started = prepNow();
                        try {
                            if (!state.pending && requestState.isComplete(file)) {
                                prepRecord(prepTimers.previous_done_match, started);
                                return;
                            }
                            var p = recoverPrevious(state, file);
                            ensureRequestComplete(p, file);
                            if (p && !state.pending && (file === iniFile || p.legacyCanMark)) {
                                requestState.markComplete(file, get(p, 'Command', 'RequestId', false),
                                    get(p, 'Processing', 'Status', false), get(p, 'Result', 'RequestId', false),
                                    get(p, 'Result', 'Status', false), get(p, 'Result', 'ErrorCode', false), ownerId, MTJournal);
                            }
                        } finally {
                            prepRecord(file === iniFile ? prepTimers.previous_convert_check :
                                prepTimers.previous_legacy_check, started);
                        }
                    }

                    /** Допускает только завершённую обработку либо окончательный результат без callback. */
                    function ensureRequestComplete(p, file) {
                        if (!p) return;
                        var id = get(p, 'Command', 'RequestId', true),
                            status = get(p, 'Processing', 'Status', true);
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1') throw MTUI.prefix(Error('Unsupported protocol'), "Unsupported protocol", "Неподдерживаемый протокол");
                        var noCallback = status === 'NotRequired' && get(p, 'Context', 'CallbackScript', false) === '' &&
                            /^(Succeeded|Failed|Cancelled)$/i.test(get(p, 'Result', 'Status', true)) && get(p, 'Result',
                                'RequestId', true) === id;
                        if (get(p, 'Processing', 'RequestId', true) !== id || (!terminal(status) && !noCallback))
                            throw MTUI.prefix(Error('Unfinished request in ' + file.name + ': ' + id +
                                '\nINI=' + file.fsName + '\nProcessing.Status=' + status),
                                'Unfinished request in ', 'Незавершённый запрос в ');
                    }

                    /** Завершает доказанную отмену MTGateCC до старта под общей блокировкой, без обращения к публикации. */
                    function acknowledgeCancelledConversion(state, p, id) {
                        if (protocolId(p) !== id || id.indexOf('mtconvert-') !== 0 ||
                                get(p, 'Result', 'Status', false) !== 'Cancelled' ||
                                get(p, 'Result', 'ErrorCode', false) !== 'CancelledBeforeStart' ||
                                get(p, 'Result', 'Changed', false) !== '0' ||
                                get(p, 'Processing', 'Status', false) !== 'Waiting') return false;

                        var pending = state.pending,
                            sessionId = get(p, 'Context', 'SessionId', true);
                        if (pending) {
                            if (pending.id !== id || pending.iniPath !== iniFile.fsName ||
                                    pending.type !== 'ConvertEquations' || pending.stage !== 'waiting' ||
                                    sessionId !== state.id) return false;
                        } else if (sessionId === state.id || state.completed['$' + id]) return false;

                        var submitted = get(p, 'Context', 'ItemCount', true),
                            count = Number(submitted),
                            callback = new File(scriptFolder.fullName + '/MT-ConvertProcess.jsx'),
                            // В INI записан нативный fsName. Защищаем в CS4 буквальный % перед чтением File.
                            registeredPath = get(p, 'Context', 'CallbackScript', true),
                            validResult = /^[1-9][0-9]*$/.test(submitted) && count <= MAX_BATCH_ITEMS &&
                                (!pending || pending.rows.length === count) &&
                                get(p, 'Result', 'RequestId', true) === id &&
                                get(p, 'Processing', 'RequestId', true) === id &&
                                get(p, 'Result', 'ItemCount', true) === submitted &&
                                get(p, 'Result', 'Cancelled', true) === submitted &&
                                get(p, 'Result', 'Succeeded', true) === '0' &&
                                get(p, 'Result', 'Failed', true) === '0' &&
                                get(p, 'Result', 'Skipped', true) === '0' &&
                                get(p, 'Result', 'CompletedUTC', true) !== '' &&
                                get(p, 'Context', 'CallbackEngine', true) === ENGINE &&
                                FSO.path(callback) === FSO.path(new File(mtIsCS4 ? registeredPath.replace(/%/g, '%25') : registeredPath)),
                            i, section;
                        for (i = 1; validResult && i <= count; i++) {
                            section = 'Result' + i;
                            validResult = get(p, section, 'RequestId', true) === id &&
                                get(p, section, 'ItemId', true) === String(i) &&
                                get(p, section, 'Status', true) === 'Cancelled' &&
                                get(p, section, 'ErrorCode', true) === 'CancelledBeforeStart' &&
                                MTSettings.get(p, section, 'OutputPath') === '';
                        }
                        if (!validResult) throw MTUI.prefix(Error('Invalid conversion cancellation result'),
                            'Invalid conversion cancellation result', 'Некорректный результат отмены преобразования');

                        var report = MTUI.text('Conversion was cancelled before start.', 'Преобразование отменено до запуска.'),
                            values = {
                                Status: 'Cancelled',
                                Requested: count,
                                Converted: '0',
                                Updated: '0',
                                LayoutApplied: '0',
                                Failed: count,
                                Message: report,
                                DetailCount: '0',
                                CompletedUTC: utcNow()
                            };
                        processingWrite(id, values);
                        // MTGate подтвердил CancelledBeforeStart для каждого ItemN.
                        // Используем исключительно собственный живой манифест этого сеанса.
                        if (pending && pending.stageInputs) pending.stageInputs.finish(id, true);
                        rememberCompleted(state, id, {report: report, iniPath: iniFile.fsName, values: values});
                        audit('OK', 'RECOVER_CANCELLED_BEFORE_START', iniFile.fsName, 'RequestId=' + id);
                        return true;
                    }

                    /** Снимает ожидание только после подтверждённой отмены до запуска MathType. */
                    function watchCancellation(state, id) {
                        var task = null,
                            lock = new Folder(gateFolder.fullName + '/MTGate.lock'),
                            canRetry = true,
                            unreleasedClaimId = '';

                        function stop() {
                            var current = task;
                            task = null;
                            if (!current) return;
                            try {
                                current.remove();
                            } catch (error) {
                                // Сохраняем ссылку при временном отказе remove():
                                // повторный вызов сможет снять обработчик, не читая протокол.
                                if (mtIsCS4) task = current;
                                MTJournal.error('CANCELLATION_WATCH_REMOVE', error);
                            }
                        }

                        function onIdle() {
                            if (!task) return;
                            if (mtIsCS4 && unreleasedClaimId) {
                                try {
                                    releaseCS4CancellationClaim(unreleasedClaimId);
                                    unreleasedClaimId = '';
                                } catch (releaseError) {
                                    MTJournal.error('CANCELLATION_WATCH_UNLOCK', releaseError);
                                    return;
                                }
                            }
                            var pending = state.pending;
                            if (!pending || pending.id !== id || pending.iniPath !== iniFile.fsName ||
                                    pending.stage !== 'waiting') {
                                stop();
                                return;
                            }
                            // MTGateCC owns the lock while converting and applying results.
                            if (lock.exists) return;

                            var claimId = 'mtconvert-' + token(),
                                ownsLock = false, retry = false;
                            try {
                                if (mtIsCS4) {
                                    acquireCS4CancellationClaim(claimId);
                                } else {
                                    acquireRequestLock(claimId);
                                }
                                ownsLock = true;
                                if (mtIsCS4) {
                                    var currentProtocol = readProtocol(iniFile);
                                    var acknowledged = acknowledgeCancelledConversion(state, currentProtocol, id);
                                    // afterSave бывает до готовности результата. Сохраняем
                                    // наблюдение только за всё ещё ожидающим своим запросом.
                                    retry = !acknowledged && state.pending === pending &&
                                        protocolId(currentProtocol) === id &&
                                        get(currentProtocol, 'Processing', 'Status', false) === 'Waiting' &&
                                        get(currentProtocol, 'Result', 'Status', false) === 'Pending';
                                } else {
                                    acknowledgeCancelledConversion(state, readProtocol(iniFile), id);
                                }
                            } catch (error) {
                                retry = !ownsLock && lock.exists;
                                if (mtIsCS4 && !retry) {
                                    // Здесь нет таймера. Следующая проверка будет только при
                                    // сохранении или запуске команды. Сбой чтения не должен
                                    // отключать единственный оставшийся путь получить отмену.
                                    retry = true;
                                    if (canRetry) {
                                        canRetry = false;
                                        MTJournal.error('CANCELLATION_WATCH', error);
                                    }
                                }
                                if (!retry && canRetry) {
                                    // A transient file error must not strand the cancelled request.
                                    canRetry = false;
                                    retry = true;
                                }
                                if (!retry) MTJournal.error('CANCELLATION_WATCH', error);
                            } finally {
                                if (ownsLock) try {
                                    if (mtIsCS4) {
                                        releaseCS4CancellationClaim(claimId);
                                    } else {
                                        releaseRequestLock(claimId);
                                    }
                                } catch (releaseError) {
                                    if (mtIsCS4) {
                                        // Даже после подтверждения отмены нужно освободить
                                        // наш захват при следующем сохранении или запуске.
                                        unreleasedClaimId = claimId;
                                        retry = true;
                                    } else {
                                        retry = false;
                                    }
                                    MTJournal.error('CANCELLATION_WATCH_UNLOCK', releaseError);
                                }
                                if (!retry) stop();
                            }
                        }

                        if (mtIsCS4) {
                            // В CS4 нет периодического события onIdle. Проверяем квитанцию
                            // после сохранения публикации и перед следующим запросом MTGate.
                            // Обработчик не редактирует вёрстку и не ждёт освобождения lock.
                            // Пока пользователь бездействует, проверка остаётся отложенной.
                            // Save As использует отдельное событие afterSaveAs CS4.
                            var saveEvents = ['afterSave', 'afterSaveAs'],
                                saveListeners = [],
                                i;
                            task = {
                                remove: function() {
                                    for (var j = 0; j < saveListeners.length; j++) {
                                        if (saveListeners[j] && saveListeners[j].isValid) saveListeners[j].remove();
                                        saveListeners[j] = null;
                                    }
                                    if (state.checkCS4ConvertCancellation === onIdle) {
                                        delete state.checkCS4ConvertCancellation;
                                    }
                                }
                            };
                            state.checkCS4ConvertCancellation = onIdle;
                            for (i = 0; i < saveEvents.length; i++) {
                                try {
                                    saveListeners[i] = app.addEventListener(saveEvents[i], onIdle, false);
                                } catch (listenerError) {
                                    // Если событие недоступно, остаётся проверка при следующей команде.
                                    MTJournal.error('CANCELLATION_WATCH_AFTER_SAVE', listenerError);
                                }
                            }
                            return;
                        }

                        try {
                            if (!app.idleTasks) return;
                            task = app.idleTasks.add({name: 'MT-Convert cancellation ' + id, sleep: 500});
                            task.addEventListener('onIdle', onIdle);
                        } catch (error) {
                            stop();
                            MTJournal.error('CANCELLATION_WATCH_START', error);
                        }
                    }

                    /**
                     * Доставляет обработчику предыдущую доказанную отмену до старта или сохранённую квитанцию, ещё не записанную в
                     * Processing. Проверяет принадлежность запросу и сеансу, запускает соответствующий Process через
                     * app.doScript() и проверяет завершение. Возвращает текущий разбор INI либо null при отсутствии файла.
                     */
                    function recoverPrevious(state, file) {
                        if (!file.exists) return null;
                        var p = readProtocol(file),
                            type = get(p, 'Command', 'Type', true),
                            id = get(p, 'Command', 'RequestId', true);
                        var isNew = /^(NewEquation|5)$/i.test(type),
                            isEdit = /^(EditEquation|0)$/i.test(type),
                            isConvert = /^(ConvertEquations|3)$/i.test(type);
                        var callback, registeredPath = get(p, 'Context', 'CallbackScript', false);
                        if (file === iniFile) {
                            protocolId(p);
                            callback = new File(scriptFolder.fullName + '/MT-ConvertProcess.jsx');
                        } else if (isNew || isEdit) {
                            callback = new File(scriptFolder.fullName + '/' + (isNew ?
                                'MT-NewEqProcess.jsx' : 'MT-EditEqProcess.jsx'));
                        } else if (isConvert && registeredPath) {
                            // Find/Change retains the legacy protocol and its own result handler.
                            callback = new File(scriptFolder.fullName + '/MT-FindChangeProcess.jsx');
                            if (FSO.path(callback) !== FSO.path(new File(mtIsCS4 ? registeredPath.replace(/%/g, '%25') : registeredPath))) return p;
                        } else return p;
                        var receipt = state.completed['$' + id],
                            processing = get(p, 'Processing', 'Status', true);
                        var cancelled = get(p, 'Result', 'Status', false) === 'Cancelled' &&
                            get(p, 'Result', 'ErrorCode', false) === 'CancelledBeforeStart' && get(p, 'Result', 'Changed',
                            false) === '0' &&
                            (!isNew || get(p, 'Result', 'Created', false) === '0') && /^(Waiting|Cancelled)$/.test(processing);
                        if (!cancelled && !(receipt && receipt.values && !terminal(processing))) return p;
                        if (terminal(processing) && (!state.pending || state.pending.iniPath !== file.fsName)) return p;
                        if (file === iniFile && cancelled && !state.pending && !receipt &&
                                acknowledgeCancelledConversion(state, p, id)) return readProtocol(file);
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1' || get(p, 'Result', 'RequestId', true) !== id ||
                            get(p, 'Processing', 'RequestId', true) !== id || get(p, 'Context', 'SessionId', true) !== state.id)
                            throw MTUI.prefix(Error('Previous request identity/session mismatch'), "Previous request identity/session mismatch", "Идентификатор предыдущего запроса или сеанс не совпадает");
                        if (state.pending && (state.pending.id !== id || state.pending.iniPath !== file.fsName))
                            throw MTUI.prefix(Error('Previous pending request mismatch'), "Previous pending request mismatch", "Предыдущий ожидающий запрос не совпадает");
                        if (receipt && receipt.iniPath !== file.fsName) throw MTUI.prefix(Error('Receipt INI path mismatch'), "Receipt INI path mismatch", "Путь INI в сохранённом результате не совпадает");
                        if (!callback.exists || !registeredPath || FSO.path(callback) !== FSO.path(new File(mtIsCS4 ? registeredPath.replace(/%/g, '%25') : registeredPath)))
                            throw MTUI.prefix(Error('Previous callback path mismatch or missing handler'), "Previous callback path mismatch or missing handler", "Путь предыдущего обработчика не совпадает либо обработчик отсутствует");
                        app.scriptArgs.save();
                        try {
                            app.scriptArgs.setValue('MTGateCC.RequestId', id);
                            closeProgress();
                            app.doScript(callback, ScriptLanguage.JAVASCRIPT, [id]);
                        } finally {
                            app.scriptArgs.restore();
                        }
                        openProgress(0, MTUI.text('Checking recovery result', 'Проверка завершения предыдущего запроса'));
                        var after = readProtocol(file);
                        if (state.pending || get(after, 'Command', 'RequestId', true) !== id || !terminal(get(after, 'Processing',
                                'Status', true)))
                            throw MTUI.prefix(Error(tr('The previous request could not be completed. See the handler report.',
                                'Не удалось завершить предыдущий запрос. См. отчёт обработчика.')), 'The previous request could not be completed. See the handler report.', 'Не удалось завершить предыдущий запрос. См. отчёт обработчика.');
                        audit('OK', 'RECOVER_PREVIOUS', file.fsName, 'RequestId=' + id + '; type=' + type);
                        return after;
                    }

                    /**
                     * Собирает полный текст нового протокола: Command, Context, Result, Processing и пары ItemN/ResultN. Значения
                     * проверяет scalar(), секции записывает с CRLF.
                     */
                    function encodeIni(data) {
                        var sections = ['Command', 'Context', 'Result', 'Processing'],
                            parts = ['; MTGate protocol 1; UTF-16LE BOM; CRLF\r\n'],
                            count = Number(data.Context.ItemCount), i, k, n, section, sectionData;

                        for (n = 1; n <= count; n++) {
                            sections.push('Item' + n);
                            sections.push('Result' + n);
                        }
                        for (i = 0; i < sections.length; i++) {
                            section = sections[i];
                            parts.push('\r\n[' + section + ']\r\n');
                            sectionData = data[section];
                            for (k in sectionData) {
                                if (sectionData.hasOwnProperty(k)) {
                                    parts.push(k + '=' + scalar(sectionData[k]) + '\r\n');
                                }
                            }
                        }
                        return parts.join('');
                    }

                    /**
                     * Показывает начальный диалог выбора EPS/WMF/GIF, необязательного файла .eqp и области «Вся публикация» или
                     * «Текущее выделение». Возвращает ext, pref и selected при OK либо null при отмене.
                     */
                    function convertOptions() {
                        // One source for the UI and MT-Dialog: the loaded shared settings context.
                        var context = MTSettings.context(), values = context.values;
                        var settingsTip = MTUI.text('Local INI (priority): ', 'Локальный INI (приоритет): ') +
                            context.documentFile.fsName + '\n' +
                            MTUI.text('Global INI: ', 'Глобальный INI: ') + context.globalFile.fsName + '\n' +
                            MTUI.text('Script: ', 'Скрипт: ') + new File(mtNativeScriptFile).fsName;
                        var w = new Window('dialog', 'MT-Script');
                        w.alignChildren = 'left';
                        w.add('statictext', undefined, MTUI.text('Output format', 'Выходной формат'));
                        var fmt = w.add('dropdownlist', undefined, ['EPS', 'WMF', 'GIF']);
                        var formatName = values.myEPS_WMF.substring(1).toUpperCase();
                        var formatItem = fmt.find(formatName);
                        if (!formatItem) {
                            throw MTUI.prefix(new Error('Формат отсутствует в списке: ' + formatName), 'Format is not available in the list: ', 'Формат отсутствует в списке: ');
                        }
                        fmt.selection = formatItem;
                        if (!fmt.selection || fmt.selection.text !== formatName) {
                            throw MTUI.prefix(new Error('Не удалось выбрать формат: ' + formatName), 'Unable to select the format: ', 'Не удалось выбрать формат: ');
                        }
                        fmt.helpTip = '[Equations] Format\n' + settingsTip;
                        w.add('statictext', undefined, MTUI.text('MathType preferences file (optional)',
                            'Файл настроек MathType (необязательно)'));
                        w.add('statictext', undefined, MTUI.text('Empty: keep each equation’s existing preferences.',
                            'Пустое поле: сохранить существующие настройки каждой формулы.'));
                        var row = w.add('group'),
                            pref = row.add('edittext', undefined, values.mySetPrefFile);
                        pref.helpTip = '[Conversion] PreferencesFile\n' + settingsTip;
                        pref.preferredSize.width = 490;
                        var browse = row.add('button', undefined, '…');
                        browse.onClick =
                            /**
                             * Открывает диалог выбора файла MathType .eqp и при выборе записывает системный путь в поле настроек. Отмена
                             * сохраняет прежнее содержимое поля.
                             */
                            function() {
                                var f = File.openDialog(MTUI.text('MathType preferences', 'Настройки MathType'), '*.eqp');
                                if (f) pref.text = f.fsName;
                            };
                        var scope = w.add('dropdownlist', undefined, [MTUI.text('Entire document', 'Вся публикация'), MTUI.text(
                            'Current selection', 'Текущее выделение')]);
                        scope.selection = app.selection.length ? 1 : 0;
                        var buttons = w.add('group'),
                            ok = buttons.add('button', undefined, MTUI.text('OK', 'ОК'), {
                                name: 'ok'
                            }),
                            cancel = buttons.add('button', undefined, MTUI.text('Cancel', 'Отмена'), {
                                name: 'cancel'
                            }),
                            out = null;
                        ok.onClick =
                            /**
                             * Проверяет существование выбранного .eqp и наличие выделения для режима Selection. При успехе сохраняет
                             * выходной формат, путь настроек и область обработки и закрывает диалог.
                             */
                            function() {
                                if (pref.text && !new File(pref.text).exists) {
                                    MTUI.alert(MTUI.text('Preferences file not found: ', 'Не найден файл настроек: ') + pref.text, 'MT-Script', true);
                                    return;
                                }
                                if (scope.selection.index === 1 && !app.selection.length) {
                                    MTUI.alert(MTUI.text('Select the equations first.', 'Сначала выделите формулы.'), 'MT-Script', true);
                                    return;
                                }
                                out = {
                                    ext: '.' + fmt.selection.text.toLowerCase(),
                                    pref: pref.text ? new File(pref.text).fsName : '',
                                    selected: scope.selection.index === 1
                                };
                                w.close(1);
                            };

                                            /*

                                            var localIni = MTSettings.parse(
                                                MTSettings.readText(context.documentFile)
                                            );

                                            alert(
                                                settingsTip +
                                                '\n\nFormat в локальном INI: ' +
                                                MTSettings.get(localIni, 'Equations', 'Format') +
                                                '\nЗагруженное значение: ' + values.myEPS_WMF +
                                                '\nВыбрано в списке: ' +
                                                (fmt.selection ? fmt.selection.text : '<нет выбора>') +
                                                '\nПорядок элементов: ' +
                                                fmt.items[0].text + ', ' +
                                                fmt.items[1].text + ', ' +
                                                fmt.items[2].text,
                                                title
                                            );

                                            */
                        return w.show() === 1 ? out : null;
                    }

                    /**
                     * Записывает только выбранные Equations/Format и Conversion/PreferencesFile в локальный INI. Параметры оформления
                     * и путь служебной копии .eqp не меняет.
                     */
                    function saveOptions(opts) {
                        MTSettings.saveLocal(MTSettings.context(), {
                            Format: opts.ext,
                            PreferencesFile: opts.pref
                        });
                    }

                    function writeMTEF(entries) {
                        var started = prepNow();
                        for (var i = 0; i < entries.length; i++) prepSnapshotChars += entries[i].text.length;
                        try {
                            mtFileTools().writeTextFiles(entries);
                        } catch (writeError) {
                            MTJournal.error(writeError.mtftCode === 'WRITE_VERIFY' ? 'MTEF_VERIFY' : 'MTEF_WRITE',
                                writeError);
                            throw writeError;
                        } finally {
                            prepRecord(prepTimers.snapshot_mtef, started);
                        }
                    }

                    // Only Eqn + a decimal number + EPS/WMF/GIF is an equation candidate.

                    /**
                     * Распознаёт кандидата по имени действующей связи Eqn с одной или более цифрами и расширением EPS, WMF или
                     * GIF. Не читает содержимое файла и не проверяет MTEF.
                     */
                    function isEquationLink(link) {
                        return valid(link) && /^Eqn\d+\.(eps|wmf|gif)$/i.test(String(link.name));
                    }

                    /**
                     * Для всей публикации делает снимок doc.allGraphics; для выделения берёт allGraphics каждого выбранного
                     * объекта. Прямо выбранные EPS, WMF и Image добавляет сами, не читая itemLink у произвольного текста или
                     * фрейма; повторы устраняются позднее.
                     */
                    function conversionGraphics(selected) {
                        if (!selected) return list(doc.allGraphics, function(n, total) {
                            stepProgress(n, total, MTUI.text('Collecting document graphics', 'Сбор изображений публикации'), '');
                        });
                        var selection = app.selection,
                            out = [],
                            graphics, i, j;
                        if (!selection.length)
                            throw MTUI.prefix(Error(tr('There is no current selection.', 'Нет текущего выделения.')), 'There is no current selection.', 'Нет текущего выделения.');
                        for (i = 0; i < selection.length; i++) {
                            stepProgress(i, selection.length, MTUI.text('Collecting selected objects', 'Сбор выбранных объектов'), '');
                            // itemLink принадлежит изображению, не тексту или фрейму.
                            // Не проверяем это свойство на произвольном выделенном объекте.
                            if (/^(EPS|WMF|Image)$/.test(kind(selection[i]))) {
                                out.push(concrete(selection[i]));
                                stepProgress(i + 1, selection.length, MTUI.text('Collecting selected objects', 'Сбор выбранных объектов'), '');
                                continue;
                            }
                            graphics = list(selection[i].allGraphics, function(n, total) {
                                stepProgress(n, total, MTUI.text('Collecting selected graphics', 'Сбор изображений выбранного объекта'), '');
                            });
                            for (j = 0; j < graphics.length; j++) {
                                out.push(graphics[j]);
                                stepProgress(j + 1, graphics.length, MTUI.text('Preparing selected graphics', 'Подготовка изображений выбранного объекта'), '');
                            }
                            stepProgress(i + 1, selection.length, MTUI.text('Collecting selected objects', 'Сбор выбранных объектов'), '');
                        }
                        // Повторы уже исключаются по ID в основном цикле подготовки.
                        return out;
                    }

                    /**
                     * Требует ProtocolVersion=1 и команду ConvertEquations либо её числовое обозначение 3. Возвращает обязательный
                     * RequestId протокола.
                     */
                    function protocolId(p) {
                        if (get(p, 'Command', 'ProtocolVersion', true) !== '1' || !/^(ConvertEquations|3)$/i.test(get(p, 'Command',
                                'Type', true)))
                            throw MTUI.prefix(Error('Expected ConvertEquations protocol 1'), "Expected ConvertEquations protocol 1", "Ожидался протокол ConvertEquations версии 1");
                        return get(p, 'Command', 'RequestId', true);
                    }

                    /** Проверяет результат для текущего исходника, включая совпадение расширения контейнера. */
                    function checkedEquation(file, info) {
                        if (!info || typeof info.ok !== 'boolean') throw MTUI.prefix(Error('Invalid MTFileTools inspect result: ' + file.fsName), "Invalid MTFileTools inspect result: ", "Некорректный результат проверки MTFileTools: ");
                        if (!info.ok) {
                            var detail = info.error;
                            if (!detail || typeof detail.code !== 'string' || typeof detail.message !== 'string')
                                throw MTUI.prefix(Error('Invalid MTFileTools item error: ' + file.fsName), "Invalid MTFileTools item error: ", "Некорректное описание ошибки объекта MTFileTools: ");
                            var error = Error('MTFileTools [' + detail.code + ']: ' + detail.message + '; path=' + file.fsName +
                                '; requestId=' + info.requestId + '; itemId=' + info.id);
                            MTUI.attach(error, error.message, 'MTFileTools [' + detail.code + ']: ' + MTUI.display(detail.message) + '; путь=' + file.fsName + '; запрос=' + info.requestId + '; объект=' + info.id);
                            error.mtftCode = detail.code;
                            throw error;
                        }
                        var ext = /\.(eps|wmf|gif)$/i.exec(FSO.name(file));
                        if (!ext || !info.extension || ext[1].toLowerCase() !== info.extension)
                            throw MTUI.prefix(Error(tr('Unsupported or damaged MathType equation: ',
                                'Неподдерживаемая или повреждённая формула MathType: ') + file.fsName + '; ' + info.reason), 'Unsupported or damaged MathType equation: ', 'Неподдерживаемая или повреждённая формула MathType: ');
                        if (typeof info.convertText !== 'string') throw MTUI.prefix(Error('Missing MTFileTools convertText: ' + file.fsName), "Missing MTFileTools convertText: ", "Отсутствует текст преобразования MTFileTools: ");
                        return info;
                    }

                    function skipEquation(graphicId, error, reportNotes) {
                        MTJournal.error('CHECK_EQUATION', error);
                        reportNotes.push('[GraphicId=' + graphicId + '] ' + errorText(error));
                        audit('WARNING', 'SKIP', String(graphicId), errorText(error));
                    }

                    /**
                     * Запоминает только входные снимки, созданные этим запуском. Приватная
                     * пустая подпапка отличает наше владение от замены каталога по тому же
                     * пути. Ключ хранится в памяти сеанса и не восстанавливается из чужого INI.
                     * Графические результаты не удаляем: другая публикация уже могла связать
                     * свой фрейм с этим EPS, WMF или GIF, даже если сейчас она закрыта.
                     */
                    function trackStageInputs(folder, requestId) {
                        var uri = folder.fullName;
                        var marker = new Folder(uri + '/.mt-inputs-' + token());
                        if (marker.alias || marker.exists || !marker.create()) {
                            audit('WARNING', 'STAGE_INPUTS_RETAINED', folder.fsName, 'Cannot reserve cleanup marker');
                            return null;
                        }

                        return {count: 0, hasPreference: false, finish: finish};


                        function finish(id, mayBeEmpty) {
                            // Работаем исключительно с родным URI (важно для % в путях CS4).
                            // При потере владения любые оставшиеся файлы сохраняются.
                            try {
                                if (id !== requestId || folder.name !== id ||
                                        folder.parent.name !== '.mt-convert-stage' || folder.alias ||
                                        folder.parent.alias || !marker.exists || marker.alias ||
                                        this.count < 0 || this.count > MAX_BATCH_ITEMS ||
                                        this.count !== Math.floor(this.count)) return false;

                                var i, stem;
                                for (i = 1; i <= this.count; i++) {
                                    stem = FSO.padded(String(i), 6);
                                    removeInput('MTEF-' + stem + '.txt');
                                }
                                if (this.hasPreference) removeInput('preferences.eqp');
                                if (!marker.remove()) throw Error(marker.fsName + ': ' + marker.error);

                                // После отмены до записи INI результатов MTGate ещё нет.
                                // Folder.remove сам сохраняет каталог, если в нём остался файл.
                                if (mayBeEmpty) folder.remove();
                                return true;
                            } catch (cleanupError) {
                                MTJournal.error('REMOVE_CONVERT_INPUTS', cleanupError);
                                return false;
                            }
                        }


                        function removeInput(name) {
                            var input = new File(uri + '/' + name);
                            if (input.alias) throw Error('Alias: ' + input.fsName);
                            if (input.exists && !input.remove()) throw Error(input.fsName + ': ' + input.error);
                        }
                    }


                    /** Передаёт только пути одного небольшого пакета; исходники читает MTFileTools.exe. */
                    function flushEquationBatch(records, folder, ext, prepared, reportNotes, completed, total) {
                        if (!records.length) return 0;
                        var files = [], reports, skipped = 0, stagedRows = [], snapshots = [],
                            i, record, info, frame, row, payload, number, stem, started;
                        var inspectPhase = MTUI.text('Inspecting equation files', 'Проверка файлов формул');
                        stepProgress(completed, total, inspectPhase, records[0].file.fsName);
                        for (i = 0; i < records.length; i++) files.push(records[i].file);
                        started = prepNow();
                        prepInspectedFiles += files.length;
                        try {
                            reports = mtFileTools().inspectFiles(files, ext.substr(1));
                        } finally {
                            prepRecord(prepTimers.inspect, started);
                        }
                        files = null;
                        for (i = 0; i < records.length; i++) {
                            record = records[i];
                            stepProgress(completed, total, inspectPhase, record.file.fsName);
                            row = null;
                            payload = null;
                            started = prepNow();
                            try {
                                info = checkedEquation(record.file, reports[i]);
                                var sourceSha256 = '';
                                if (info.extension === ext.substr(1)) {
                                    sourceSha256 = info.sourceSha256;
                                    if (sourceSha256 === undefined) {
                                        // Older MTFileTools cannot return a digest with its path snapshot.
                                        // Inspect the exact bytes used to compute the fallback digest.
                                        var chunks = [], length = Number(record.file.length);
                                        if (length > 16 * 1024 * 1024)
                                            throw Error('Equation snapshot exceeds 16 MiB: ' + record.file.fsName);
                                        sourceSha256 = MTFormulaLabelFileDigest(record.file, length,
                                            function (bytes) { chunks.push(bytes); });
                                        info = checkedEquation(record.file,
                                            mtFileTools().inspect(chunks.join(''), true, record.file));
                                        chunks = null;
                                    }
                                    if (typeof sourceSha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(sourceSha256))
                                        throw MTUI.prefix(Error('Invalid source SHA-256: ' + record.file.fsName),
                                            'Invalid source SHA-256: ', 'Некорректный SHA-256 исходного файла: ');
                                    sourceSha256 = sourceSha256.toLowerCase();
                                }
                                audit('OK', 'CHECK_MTEF', record.file.fsName, info.reason);
                                frame = concrete(record.graphic.parent);
                                // В CS4 получаем ключ текущего открытия документа. Числовой DOM-ID есть с CS5.
                                if (mtIsCS4
                                        ? MTCS4DocumentId(documentOf(frame), true) !== cs4DocumentId
                                        : String(documentOf(frame).id) !== String(doc.id)) throw MTUI.prefix(Error(
                                    'Graphic belongs to another document'), "Graphic belongs to another document", "Изображение принадлежит другой публикации");
                                checkFrame(frame);
                                row = {
                                    frame: frame,
                                    graphic: concrete(record.graphic),
                                    linkId: record.link.id,
                                    frameId: frame.id,
                                    graphicId: record.graphic.id,
                                    sourcePath: record.file.fsName,
                                    sourceSha256: sourceSha256,
                                    inputFormat: info.extension
                                };
                                payload = info.convertText;
                            } catch (equationError) {
                                row = null;
                                skipped++;
                                skipEquation(optional(record.graphic, 'id'), equationError, reportNotes);
                            } finally {
                                info = null;
                                frame = null;
                                record = null;
                                records[i] = null;
                                reports[i] = null;
                                prepRecord(prepTimers.validate_row, started);
                            }
                            if (!row) continue;
                            number = prepared.length + stagedRows.length + 1;
                            if (number > MAX_BATCH_ITEMS) {
                                var en = 'At least ' + number + ' eligible formulas found. The limit per request is ' +
                                    MAX_BATCH_ITEMS + '. Convert a smaller selection.';
                                var russian = 'Найдено не менее ' + number + ' подходящих формул. Лимит одного запроса — ' +
                                    MAX_BATCH_ITEMS + '. Запустите преобразование для меньшего выделения.';
                                throw MTUI.attach(Error(en), en, russian);
                            }
                            stem = FSO.padded(String(number), 6);
                            row.mtefPath = new File(folder.fullName + '/MTEF-' + stem + '.txt').fsName;
                            row.outputPath = new File(folder.fullName + '/Eqn' + stem + ext).fsName;
                            audit('BEGIN', 'PREPARE_ITEM', row.sourcePath, 'ItemId=' + number + '; ' + row.mtefPath);
                            snapshots.push({file: row.mtefPath, text: payload});
                            stagedRows.push(row);
                            payload = null;
                        }
                        // До отправки в MTGate должны быть подтверждены все снимки пакета.
                        if (snapshots.length) {
                            var snapshotPhase = MTUI.text('Saving MTEF snapshots', 'Сохранение снимков MTEF');
                            stepProgress(completed, total, snapshotPhase, snapshots[0].file);
                            writeMTEF(snapshots);
                            // Запись всего пакета подтверждена до возможной отмены в окне прогресса.
                            if (stageInputs) stageInputs.count = prepared.length + stagedRows.length;
                            stepProgress(completed, total, snapshotPhase, '');
                        }
                        for (i = 0; i < stagedRows.length; i++) {
                            row = stagedRows[i];
                            prepared.push(row);
                            audit('OK', 'PREPARE_ITEM', row.sourcePath, 'ItemId=' + prepared.length + '; ' + row.mtefPath);
                        }
                        return skipped;
                    }

                    /**
                     * Распознаёт плоские аргументы автозапуска V2, однократно потребляет разрешение и разбирает документ, формат,
                     * маску, отчёт и список извлечённых объектов. Проверяет число аргументов, счётчики и совпадение количества
                     * rows с числом успешно извлечённых формул.
                     */
                    function unembedLaunch(args) {
                        if (!args || !args.length || String(args[0]) !== 'MT.Unembed.Convert.V2') return null;
                        var launchKey = 'MT.Unembed.Convert.ActiveLaunch', launchToken = args.length > 1 ? String(args[1]) : '';
                        if (!launchToken || app.extractLabel(launchKey) !== launchToken) {
                            MTJournal.write('INFO', 'IGNORE_STALE_UNEMBED_ARGUMENTS', '', 'Normal Convert launch');
                            return null;
                        }
                        // Потребляем до разбора и проверки документа, в том числе при последующей ошибке.
                        app.insertLabel(launchKey, '');
                        var pos = 2,
                            out = {
                                summary: {
                                    errors: [],
                                    notes: []
                                },
                                rows: []
                            },
                            i, n;

                        /**
                         * Читает следующую строку плоского массива аргументов Unembed и передвигает позицию pos. При отсутствии
                         * обязательного элемента сообщает неполные аргументы.
                         */
                        function value() {
                            if (pos >= args.length) throw MTUI.prefix(Error('Incomplete Unembed arguments'), "Incomplete Unembed arguments", "Неполные параметры извлечения формул");
                            return String(args[pos++]);
                        }

                        /**
                         * Читает из аргументов Unembed неотрицательный десятичный счётчик до 2147483647. Для неверного или слишком
                         * большого значения бросает исключение.
                         */
                        function count() {
                            var s = value(),
                                v = Number(s);
                            if (!/^\d+$/.test(s) || !isFinite(v) || v > 2147483647) throw MTUI.prefix(Error('Invalid Unembed count'), "Invalid Unembed count", "Некорректное количество извлекаемых формул");
                            return v;
                        }
                        out.documentId = value();
                        out.documentPath = value();
                        out.ext = value().toLowerCase();
                        out.width = count();
                        if (!/^\.(eps|wmf|gif)$/.test(out.ext) || out.width < 4) throw MTUI.prefix(Error('Invalid Unembed format/number mask'), "Invalid Unembed format/number mask", "Некорректный формат или маска номера извлекаемой формулы");
                        out.summary.total = count();
                        out.summary.done = count();
                        out.summary.skipped = count();
                        n = count();
                        for (i = 0; i < n; i++) out.summary.errors.push(value());
                        n = count();
                        for (i = 0; i < n; i++) out.summary.notes.push(value());
                        n = count();
                        for (i = 0; i < n; i++) out.rows.push({
                            frameId: value(),
                            graphicId: value(),
                            path: value()
                        });
                        if (pos !== args.length || !n || n !== out.summary.done) throw MTUI.prefix(Error('Unembed item count mismatch'), "Unembed item count mismatch", "Количество извлечённых объектов не совпадает");
                        return out;
                    }

                    /**
                     * Находит исходный открытый документ Unembed по id и проверяет сохранённое состояние и совпадение пути.
                     * Возвращает найденный документ, не подменяя его activeDocument.
                     */
                    function unembedDocument(request) {
                        var documents = list(app.documents),
                            i, target, candidateId;
                        for (i = 0; i < documents.length; i++) {
                            if (mtIsCS4) {
                                // Unembed передал ключ уже зарегистрированного документа.
                                // При поиске не создаём новых ключей у остальных публикаций.
                                candidateId = MTCS4DocumentId(documents[i], true);
                                if (candidateId === null || String(candidateId) !== request.documentId) continue;
                                target = documents[i];
                                break;
                            }
                            if (String(documents[i].id) === request.documentId) {
                                target = documents[i];
                                break;
                            }
                        }
                        // Unembed передаёт fsName. В CS4 папка с буквальным %20 и папка с пробелом различны.
                        if (!valid(target) || !target.saved || FSO.path(target.fullName) !==
                            FSO.path(new File(mtIsCS4 ? request.documentPath.replace(/%/g, '%25') : request.documentPath)))
                            throw MTUI.prefix(Error(tr('The original Unembed document is no longer available.',
                                'Исходная публикация Unembed больше недоступна.')), 'The original Unembed document is no longer available.', 'Исходная публикация Unembed больше недоступна.');
                        return target;
                    }

                    /**
                     * Получает извлечённую графику по graphicId и проверяет родительский frameId, действующую внешнюю связь и
                     * исходный путь. Если действующая связь уже имеет другое имя вне Eqn-маски, возвращает null для молчаливого
                     * пропуска.
                     */
                    function unembedGraphic(item, index) {
                        var g = index['$' + item.graphicId],
                            link;
                        if (!valid(g)) throw MTUI.prefix(Error('Unembed graphic/frame is no longer available: ' + item.graphicId), "Unembed graphic/frame is no longer available: ", "Извлечённое изображение или фрейм больше недоступны: ");
                        link = g.itemLink;
                        if (valid(link) && !isEquationLink(link)) return null;
                        if (String(g.parent.id) !== item.frameId) throw MTUI.prefix(Error('Unembed graphic/frame is no longer available: ' +
                            item.graphicId), "Unembed graphic/frame is no longer available: ", "Извлечённое изображение или фрейм больше недоступны: ");
                        if (!valid(link) || link.status === LinkStatus.LINK_EMBEDDED || FSO.path(new File(link.filePath)) !== FSO.path(new File(item.path)))
                            throw MTUI.prefix(Error('Unembed equation link changed: ' + item.path), "Unembed equation link changed: ", "Связь извлечённой формулы изменилась: ");
                        return g;
                    }

                    /**
                     * Формирует текстовую сводку Unembed с количеством кандидатов, извлечённых и пропущенных объектов и
                     * накопленными замечаниями. Используется в сообщениях до запуска Convert и при ошибке подготовки.
                     */
                    function unembedReport(summary) {
                        if (!summary) return '';
                        var text = tr('Unembed: candidates ', 'Unembed: кандидатов ') + summary.total +
                            tr('; extracted ', '; извлечено ') + summary.done + tr('; skipped ', '; пропущено ') + summary.skipped +
                            tr('; remarks ', '; замечаний ') + summary.errors.length;
                        if (summary.errors.length) text += '\n' + summary.errors.join('\n');
                        if (summary.notes.length) text += '\n' + summary.notes.join('\n');
                        return text + '\n\n';
                    }

                    /** Сохраняет контроллер до конца finally, чтобы повторить неудачное закрытие. */
                    function closeProgress() {
                        if (progress) progress.close();
                    }

                    /** Convert, как и прежде, показывает прогресс независимо от ShowProgress. */
                    function openProgress(total, phase) {
                        if (!progress) progress = MTCreateProgress(title, true);
                        stepProgress(0, total, phase, '', true);
                    }

                    /** Обычные обновления ограничены 4/с; force явно показывает важный этап. */
                    function stepProgress(done, total, phase, path, force) {
                        if (!progress) return;
                        progress.update(phase, done, total, path, force);
                        checkCancellation();
                    }

                    function checkCancellation() {
                        if (progress && progress.isCancellationRequested()) throw cancelPreparation;
                    }

                    /**
                     * Находит панель Links либо «Связи» и скрывает её, если она действительна и видима. После операции прежнюю
                     * видимость не восстанавливает.
                     */
                    function hideLinksPanel() {
                        var panel = app.panels.itemByName('Links');

                        if (!panel.isValid)
                            panel = app.panels.itemByName('Связи');

                        if (panel.isValid && panel.visible)
                            panel.visible = false;
                    }

                    function main() {

                        var state, pending = null,
                            id = '',
                            ownsLock = false,
                            written = false,
                            launched = false,
                            cancelled = false,
                            folder = null,
                            rows = [],
                            checked = 0,
                            skipped = 0,
                            summary = '',
                            failure = '',
                            automatic = null,
                            opts, graphicsCount = 0, preparedCount = 0, requestBytes = 0;
                        var phase = 'setup', phaseStarted = prepStarted, phaseTimes = [];
                        var totalMs = 0, timingStopped = false;

                        function nextPhase(name) {
                            var now = prepNow();
                            phaseTimes.push(phase + '_ms=' + Math.max(0, now - phaseStarted));
                            phase = name;
                            phaseStarted = now;
                        }

                        function stopTiming() {
                            if (timingStopped) return;
                            nextPhase('');
                            totalMs = Math.max(0, phaseStarted - prepStarted);
                            timingStopped = true;
                        }

                        function reportTiming(didLaunch, didFail, hasOptions) {
                            if (!prepTimingEnabled) return;
                            var status;
                            if (didFail) status = didLaunch ? 'failed_after_launch' : 'failed';
                            else if (didLaunch) status = 'launched';
                            else status = hasOptions ? 'no_items' : 'cancelled';
                            var detail = ['request_id=' + id, 'status=' + status, 'total_ms=' + totalMs,
                                'format=' + (opts ? opts.ext.substr(1) : ''),
                                'scope=' + (opts ? (automatic ? 'unembed' : opts.selected ? 'selection' : 'document') : ''),
                                'graphics=' + graphicsCount, 'checked=' + checked, 'prepared=' + preparedCount,
                                'skipped=' + skipped, 'request_bytes=' + requestBytes, 'inspected_files=' + prepInspectedFiles,
                                'snapshot_payload_chars=' + prepSnapshotChars];
                            var name, timer;
                            for (name in prepTimers) if (Object.prototype.hasOwnProperty.call(prepTimers, name)) {
                                timer = prepTimers[name];
                                detail.push(name + '_ms=' + timer.ms, name + '_calls=' + timer.calls);
                            }
                            MTJournal.write('PERF', 'PERF_CONVERT_PREP', '', detail.concat(phaseTimes).join('; '));
                        }

                        try {
                            MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
                            checkCancellation();
                            if (!app.documents.length) throw MTUI.prefix(Error(tr('Open and save a document first.',
                                'Сначала откройте и сохраните публикацию.')), 'Open and save a document first.', 'Сначала откройте и сохраните публикацию.');
                            // MTGateCC selects the dedicated protocol from this id in the shared Owner.txt.
                            id = 'mtconvert-' + token();
                            runId = id;
                            openProgress(0, MTUI.text('Reading launch context', 'Чтение параметров запуска'));
                            automatic = unembedLaunch(callbackArgs);
                            openProgress(0, MTUI.text('Locating source document', 'Поиск публикации'));
                            doc = automatic ? unembedDocument(automatic) : app.activeDocument;
                            if (mtIsCS4) {
                                // Единственный раз регистрируем исходный экземпляр. При
                                // неоднозначном выборе прерываемся до любых изменений вёрстки.
                                cs4DocumentId = MTCS4DocumentId(doc);
                            }
                            MTJournal.bind(doc);
                            log = MTLog.open(doc, 'MT-Convert.jsx', String($.fileName) + '; RequestId=' + id);
                            nextPhase('load_settings');
                            openProgress(0, MTUI.text('Loading settings', 'Загрузка настроек'));
                            settings = loadSettings(doc);
                            ru = settings.myLanguage === 'Russian';
                            var exe = new File(gateFolder.fullName + '/MTGateCC.exe'),
                                callback = new File(scriptFolder.fullName + '/MT-ConvertProcess.jsx');
                            if (!exe.exists) throw MTUI.prefix(Error('MTGateCC.exe not found: ' + exe.fsName), "MTGateCC.exe not found: ", "MTGateCC.exe не найден: ");
                            if (!callback.exists) throw MTUI.prefix(Error('Callback not found: ' + callback.fsName), "Callback not found: ", "Обработчик результата не найден: ");
                            nextPhase('claim_request');
                            openProgress(0, MTUI.text('Checking previous request', 'Проверка предыдущего запроса'));
                            
                            state = session(true);
                            // В CS4 нет фоновых IdleTask. Подтверждаем готовую отмену
                            // предыдущего Convert до получения блокировки новым запросом.
                            if (mtIsCS4 && typeof state.checkCS4ConvertCancellation === 'function') {
                                state.checkCS4ConvertCancellation();
                            }

                            acquireRequestLock(id);
                            
                            ownsLock = true;
                            
                            ensureIdle(state, id);
                            closeProgress();
                            nextPhase('options_dialog');
                            opts = automatic ? {
                                ext: automatic.ext,
                                pref: settings.mySetPrefFile,
                                selected: true
                            } : convertOptions();
                            if (!opts) return;
                            nextPhase('save_settings');
                            openProgress(0, MTUI.text('Checking conversion options', 'Проверка параметров преобразования'));

                            if (opts.pref && !new File(opts.pref).exists) throw MTUI.prefix(Error(tr('Preferences file not found: ',
                                'Не найден файл настроек: ') + opts.pref), 'Preferences file not found: ', 'Не найден файл настроек: ');
                            // Save accepted choices before collecting equations or creating work files.
                            audit('BEGIN', 'SAVE_OPTIONS', MTSettings.context().documentFile.fsName, '');
                            openProgress(0, MTUI.text('Saving conversion options', 'Сохранение параметров преобразования'));
                            saveOptions(opts);
                            audit('OK', 'SAVE_OPTIONS', MTSettings.context().documentFile.fsName, '');
                            hideLinksPanel();
                            nextPhase('collect_graphics');
                            audit('BEGIN', 'PREPARE', doc.name, 'format=' + opts.ext + '; preferences=' + (opts.pref ||
                                'existing equation preferences'));
                            openProgress(1, MTUI.text('Collecting graphics', 'Сбор изображений'));
                            audit('BEGIN', 'COLLECT', doc.name, 'scope=' + (automatic ? 'Unembed' : opts.selected ? 'Selection' :
                                'Document'));
                            var graphics = automatic ? automatic.rows : conversionGraphics(opts.selected),
                                prepared = [],
                                seen = {},
                                g, l, f, i, r, number, allocations = {},
                                folderKey, graphicKey, graphicIndex = {},
                                batchRecords = [], batchBytes = 0,
                                candidate;
                            graphicsCount = graphics.length;
                            audit('OK', 'COLLECT', doc.name, 'scope=' + (automatic ? 'Unembed' : opts.selected ? 'Selection' :
                                'Document') + '; graphics=' + graphics.length);
                            if (automatic) {
                                stepProgress(0, 0, MTUI.text('Collecting document graphics', 'Сбор изображений публикации'), '');
                                var all = list(doc.allGraphics, function(n, total) {
                                    stepProgress(n, total, MTUI.text('Collecting document graphics', 'Сбор изображений публикации'), '');
                                });
                                for (i = 0; i < all.length; i++) {
                                    graphicIndex['$' + all[i].id] = all[i];
                                    stepProgress(i + 1, all.length, MTUI.text('Indexing document graphics', 'Индексирование изображений публикации'), '');
                                }
                                all = null;
                            }
                            nextPhase('prepare_items');
                            for (i = 0; i < graphics.length; i++) {
                                candidate = null;
                                g = null;
                                f = null;
                                checked++;
                                
                                stepProgress(i, graphics.length, MTUI.text('Checking equations', 'Проверка формул'), '');
                                try {
                                    if (automatic && !FSO.eq(new File(graphics[i].path))) {
                                        checked--;
                                        continue;
                                    }
                                    g = automatic ? unembedGraphic(graphics[i], graphicIndex) : graphics[i];
                                    
                                    if (g === null) {
                                        checked--;
                                        continue;
                                    }
                                    graphicKey = '$' + key(g);
                                    if (seen[graphicKey]) {
                                        checked--;
                                        continue;
                                    }
                                    seen[graphicKey] = true;
                                    l = g.itemLink;
                                    
                                    if (!isEquationLink(l)) {
                                        checked--;
                                        continue;
                                    }
                                    if (l.status === LinkStatus.LINK_EMBEDDED) throw MTUI.prefix(Error(tr('Unembed the graphic first.',
                                        'Сначала извлеките встроенную графику.')), 'Unembed the graphic first.', 'Сначала извлеките встроенную графику.');
                                    f = new File(l.filePath);
                                    
                                    if (!FSO.eq(f)) {
                                        checked--;
                                        f = null;
                                        continue;
                                    }
                                    if (!f.exists) throw MTUI.prefix(Error('Source file not found: ' + f.fsName), "Source file not found: ", "Исходный файл не найден: ");
                                    stepProgress(i, graphics.length, MTUI.text('Reading equation', 'Чтение формулы'), f.fsName);
                                    audit('BEGIN', 'CHECK_EQUATION', f.fsName, 'GraphicId=' + g.id);
                                    candidate = {graphic: g, link: l, file: f, size: Number(f.length)};
                                } catch (e) {
                                    if (e === cancelPreparation) throw e;
                                    var graphicId = automatic ? graphics[i].graphicId : (g ? optional(g, 'id') : '?');
                                    skipped++;
                                    skipEquation(graphicId, e, notes);
                                } finally {
                                    stepProgress(i + 1, graphics.length, MTUI.text('Checking equations', 'Проверка формул'), f ? f.fsName :
                                        '');
                                }
                                if (candidate) {
                                    if (!folder) {
                                        var workParent = new Folder(doc.filePath);
                                        stepProgress(i + 1, graphics.length, MTUI.text('Creating request folder', 'Создание рабочей папки запроса'), '');
                                        audit('BEGIN', 'PREPARE_WORK_FOLDER', workParent.fsName, '.mt-convert-stage/' + id);
                                        var folderStarted = prepNow();
                                        try {
                                            folder = FSO.prepareWorkFolder(workParent, id);
                                            stageInputs = trackStageInputs(folder, id);
                                        } finally {
                                            prepRecord(prepTimers.stage_create, folderStarted);
                                        }
                                        audit('OK', 'PREPARE_WORK_FOLDER', folder.fsName, 'Created request folder');
                                    }
                                    // До 16 исходников и 2 MiB на обычный пакет; более крупный файл идёт отдельно.
                                    // Вызовы flush вне catch пропуска формулы: отказ записи прекращает подготовку.
                                    if (batchRecords.length && (batchRecords.length >= 16 ||
                                            batchBytes + candidate.size > 2 * 1024 * 1024)) {
                                        skipped += flushEquationBatch(batchRecords, folder, opts.ext, prepared, notes, i + 1, graphics.length);
                                        batchRecords = []; batchBytes = 0;
                                    }
                                    batchRecords.push(candidate);
                                    batchBytes += candidate.size;
                                    candidate = null;
                                    if (batchRecords.length >= 16 || batchBytes >= 2 * 1024 * 1024) {
                                        skipped += flushEquationBatch(batchRecords, folder, opts.ext, prepared, notes, i + 1, graphics.length);
                                        batchRecords = []; batchBytes = 0;
                                    }
                                }
                            }
                            skipped += flushEquationBatch(batchRecords, folder, opts.ext, prepared, notes, graphics.length, graphics.length);
                            batchRecords = null;
                            graphics = null; seen = null; graphicIndex = null;
                            g = null; l = null; f = null; candidate = null;
                            if (automatic) automatic.rows = null;
                            audit('OK', 'PREPARE_COMPLETE', doc.name, 'checked=' + checked + '; prepared=' + prepared.length +
                                '; skipped=' + skipped);
                            if (!prepared.length) {
                                if (stageInputs) stageInputs.finish(id, true);
                                stopTiming();
                                closeProgress();
                                message(unembedReport(automatic ? automatic.summary : null) + tr('No eligible equations.\n',
                                    'Нет подходящих формул.\n') + notes.join('\n'), false,
                                    notes.length || (automatic && (automatic.summary.errors.length || automatic.summary.notes.length)) ? 'warning' : 'info');
                                return;
                            }
                            nextPhase('reserve_names');
                            // Новый номер нужен только при изменении расширения. Unembed уже выбрал маску.
                            for (i = 0; i < prepared.length; i++) {
                                stepProgress(i, prepared.length, MTUI.text('Preparing file names', 'Подготовка имён файлов'), prepared[i].sourcePath);
                                if (automatic) {
                                    prepared[i].width = automatic.width;
                                    continue;
                                }
                                if (prepared[i].inputFormat === opts.ext.substr(1)) {
                                    prepared[i].width = 4;
                                    continue;
                                }
                                f = new File(prepared[i].sourcePath);
                                folderKey = '$' + FSO.path(f.parent);
                                if (!allocations[folderKey]) allocations[folderKey] = folderAllocation(f.parent);
                                prepared[i].width = allocations[folderKey].width;
                            }
                            stepProgress(prepared.length, prepared.length, MTUI.text('Preparing file names', 'Подготовка имён файлов'), '');
                            nextPhase('snapshot_preferences');
                            var preference = '';
                            if (opts.pref) {
                                stepProgress(0, 1, MTUI.text('Copying preferences', 'Копирование настроек MathType'), opts.pref);
                                audit('BEGIN', 'COPY_PREFERENCES', opts.pref, '');
                                var snapshot = new File(folder.fullName + '/preferences.eqp');
                                FSO.copy(new File(opts.pref), snapshot);
                                preference = snapshot.fsName;
                                if (stageInputs) stageInputs.hasPreference = true;
                                audit('OK', 'COPY_PREFERENCES', preference, '');
                                stepProgress(1, 1, MTUI.text('Copying preferences', 'Копирование настроек MathType'), opts.pref);
                            }
                            nextPhase('build_request');
                            allocations = null;
                            rows = prepared;
                            prepared = null;
                            pending = {
                                id: id,
                                type: 'ConvertEquations',
                                iniPath: iniFile.fsName,
                                document: doc,
                                // Фиксируем идентичность сейчас: за время работы MathType
                                // пользователь может закрыть файл и открыть его заново.
                                documentId: mtIsCS4 ? String(cs4DocumentId) : String(doc.id),
                                documentPath: doc.fullName.fsName,
                                rows: rows,
                                format: opts.ext.substr(1),
                                preferencesFile: preference,
                                workFolder: folder.fsName,
                                stageInputs: stageInputs,
                                notes: notes.slice(0),
                                checked: checked,
                                skipped: skipped,
                                stage: 'waiting',
                                unembedSummary: automatic ? automatic.summary : null
                            };
                            var request = {
                                Command: {
                                    ProtocolVersion: '1',
                                    RequestId: id,
                                    Type: 'ConvertEquations',
                                    CreatedUTC: utcNow()
                                },
                                Context: {
                                    Format: pending.format,
                                    PreferencesFile: preference,
                                    SourcePreferencesFile: opts.pref,
                                    ItemCount: rows.length,
                                    WorkFolder: folder.fsName,
                                    MTEFEncoding: 'UTF-8',
                                    Scope: opts.selected ? 'Selection' : 'Document',
                                    DocumentId: pending.documentId,
                                    DocumentName: doc.name,
                                    DocumentPath: doc.fullName.fsName,
                                    SessionId: state.id,
                                    InDesignVersion: app.version,
                                    CallbackScript: callback.fsName,
                                    CallbackEngine: ENGINE,
                                    ScriptsFolder: scriptFolder.fsName,
                                    Language: settings.myLanguage
                                },
                                Result: {
                                    RequestId: id,
                                    Status: 'Pending',
                                    Changed: '0',
                                    ItemCount: rows.length,
                                    ErrorCode: '',
                                    Message: '',
                                    DetailCount: '0',
                                    CompletedUTC: ''
                                },
                                Processing: {
                                    RequestId: id,
                                    Status: 'Waiting',
                                    Requested: rows.length,
                                    Updated: '0',
                                    LayoutApplied: '0',
                                    Failed: '0',
                                    Message: '',
                                    DetailCount: '0',
                                    CompletedUTC: ''
                                }
                            };
                            stepProgress(0, rows.length, MTUI.text('Building MTGate request', 'Подготовка пакета MTGate'), '');
                            for (i = 0; i < rows.length; i++) {
                                r = rows[i];
                                number = i + 1;
                                request['Item' + number] = {
                                    ItemId: number,
                                    SourcePath: r.sourcePath,
                                    InputFormat: r.inputFormat,
                                    MTEFFile: r.mtefPath,
                                    OutputPath: r.outputPath,
                                    FrameId: r.frameId,
                                    GraphicId: r.graphicId,
                                    LinkId: r.linkId
                                };
                                request['Result' + number] = {
                                    RequestId: id,
                                    ItemId: number,
                                    Status: 'Pending',
                                    OutputPath: '',
                                    ErrorCode: '',
                                    Message: '',
                                    DetailCount: '0'
                                };
                                stepProgress(i + 1, rows.length, MTUI.text('Building MTGate request', 'Подготовка пакета MTGate'), r.sourcePath);
                            }
                            nextPhase('write_request');
                            stepProgress(0, 1, MTUI.text('Encoding MTGate request', 'Кодирование пакета MTGate'), iniFile.fsName, true);
                            audit('BEGIN', 'WRITE_REQUEST', iniFile.fsName, 'items=' + rows.length);

                            requestBytes = writeRequest(request);
                            request = null;
                            written = true;
                            state.pending = pending;

                            audit('OK', 'WRITE_REQUEST', iniFile.fsName, 'items=' + rows.length + '; bytes=' + requestBytes);
                            stepProgress(1, 1, MTUI.text('Writing MTGate request', 'Запись запроса MTGate'), iniFile.fsName, true);
                            nextPhase('launch');
                            stepProgress(0, 1, MTUI.text('Launching MTGate', 'Запуск MTGate'), exe.fsName, true);
                            audit('BEGIN', 'LAUNCH', exe.fsName, 'items=' + rows.length);
                            closeProgress();
                            if (!exe.execute()) throw MTUI.prefix(Error(tr('Cannot start MTGateCC.exe: ',
                                'Не удалось запустить MTGateCC.exe: ') + exe.error), 'Cannot start MTGateCC.exe: ', 'Не удалось запустить MTGateCC.exe: ');
                            launched = true;
                            audit('OK', 'LAUNCH', exe.fsName, 'items=' + rows.length);
                            watchCancellation(state, id);
                            // Finish immediately. MTGateCC delivers its final callback; JSX never polls MathType.
                        } catch (e) {
                            stopTiming();
                            if (e === cancelPreparation && !written && !launched) {
                                cancelled = true;
                                if (stageInputs) stageInputs.finish(id, true);
                                MTJournal.write('CANCEL', 'CONVERT_PREPARE', id, folder ? folder.fsName : '');
                                return;
                            }
                            MTJournal.error('CONVERT_PREPARE', e);
                            closeProgress();
                            failure = errorText(e);
                            summary = tr('Conversion was not launched.\n', 'Преобразование не запущено.\n') + failure;
                            if (launched) summary = tr('MTGateCC is already running; the request remains active.\n',
                                'MTGateCC уже запущен; запрос остаётся активным.\n') + failure;
                            if (folder) summary += '\n' + tr('Files retained: ', 'Файлы сохранены: ') + folder.fsName;
                            summary = unembedReport(automatic ? automatic.summary : null) + summary;
                            if (written && !launched) {
                                var receipt = {
                                    report: summary,
                                    iniPath: iniFile.fsName,
                                    values: {
                                        Status: 'LaunchFailed',
                                        Requested: rows.length,
                                        Updated: '0',
                                        LayoutApplied: '0',
                                        Failed: rows.length,
                                        Message: oneLine(summary),
                                        DetailCount: '0',
                                        CompletedUTC: utcNow()
                                    }
                                };
                                rememberCompleted(state, id, receipt);
                                try {
                                    processingWrite(id, receipt.values);
                                } catch (writeError) {
                                    MTJournal.error('WRITE_PROCESSING', writeError);
                                    summary += '\n' + errorText(writeError) + '\n' + tr(
                                        'Retry MT-ConvertProcess to deliver LaunchFailed.',
                                        'Повторите MT-ConvertProcess для записи LaunchFailed.');
                                }
                            }

                            if (log) {
                                var logError = log.attempt('ERROR', 'LAUNCH', iniFile.fsName, 'RequestId=' + id + '; ' + failure);
                                if (logError) summary += '\n' + logError;
                            }
                            message(summary, true);
                        } finally {
                            stopTiming();
                            preparedCount = prepared ? prepared.length : rows.length;
                            reportTiming(launched, !!failure, !!opts && !cancelled);
                            closeProgress();
                            if (ownsLock && !launched) try {
                                releaseRequestLock(id);
                            } catch (lockError) {
                                MTJournal.error('RELEASE_REQUEST_LOCK', lockError);
                                message(errorText(lockError), true);
                            }
                            if (log) {
                                var endError = log.attempt('END', 'LAUNCH', iniFile.fsName, 'RequestId=' + id + '; launched=' + (
                                    launched ? '1' : '0'));
                                if (endError && !failure) message(endError, true);
                            }
                        }
                    }

                    main();
                })(typeof arguments !== "undefined" ? arguments : []);
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            try { MTJournal.finish(); }
            finally { MTConvertProgress.close(); }
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

