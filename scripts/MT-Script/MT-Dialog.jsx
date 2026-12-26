/**
 * MT-Dialog.jsx — автономный диалог общих и локальных параметров MT-Script.
 * Читает mtscript.ini рядом со скриптом и публикацией; локальные значения имеют приоритет.
 * Только подтверждение OK сохраняет общие/локальные параметры и, если доступен список,
 * выбранную запись [ActiveVersion] в MTGateCC/IDVersions.ini. Отмена не сохраняет эти изменения.
 * При каждом запуске регистрирует свою папку в [MT-Script] ScriptsPath файла mt-start.ini текущего профиля InDesign.
 * Скрипт настраивает будущие операции комплекта; не обрабатывает графику и не запускает EXE.
 * Назначение каждой функции описано перед ней; последовательный алгоритм и примеры INI — в конце.
 */
#target "InDesign"
#include "MT-PublicationLog.jsxinc"
#include "MT-GateProfile.jsxinc"

(
    
    function(arguments) {
        // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
        var mtHostVersion = parseFloat(app.version);
        var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;


        // CS4 разрешает активную публикацию по имени. Проверяем, что
        // локальные настройки и журнал относятся к однозначно выбранному INDD.
        function cs4DialogHasUniqueDocumentName(document) {
            var name = String(document.name), count = 0;
            var windows = File.fs === 'Windows', i, openName;
            if (windows) name = name.toLowerCase();
            for (i = 0; i < app.documents.length; i++) {
                openName = String(app.documents.item(i).name);
                if (windows) openName = openName.toLowerCase();
                if (openName === name) count++;
            }
            return count === 1;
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
            parent = new Folder(parent.fullName || String(parent));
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
        if (scriptFolder) notificationScript = scriptFolder.fullName + '/' + new File(notificationScript).name;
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
            var scriptName = 'MT-Dialog.jsx';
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
                reloadPolicy: function() { logAllows = MTCreatePublicationLogFilter(String($.fileName)); },
                error: protect(error),
                errorInfo: protect(errorInfo),
                path: protect(path),
                finish: protect(finish)
            };
            try {
                runId = string(new Date().getTime()) + '-' + string(Math.floor(Math.random() * 2147483647));
            } catch (ignoredRunId) {}
            try {
                if (mtIsCS4) {
                    var active = app.documents.length ? app.activeDocument : null;
                    api.bind(active && cs4DialogHasUniqueDocumentName(active) ? active : null);
                } else {
                    api.bind((function() { var doc = null; try { if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
                }
            } catch (ignoredInitialDocument) {}
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
            return api;
        })();
        try {
            (
                
                function() {
                    // Регистрируем папку в текущем профиле до проверки документа и выбора ОК/Отмена.
                    var MTDialogScriptFolder, externalGateKit;
                    try {
                        MTDialogScriptFolder = myGetScriptPath();
                        externalGateKit = !MTRequireGateProfile(new File($.fileName), app.version, MTUI.text, true);
                        MTWriteStartPath(MTDialogScriptFolder);
                    } catch (startPathError) {
                        MTJournal.error('START_PATH_WRITE', startPathError);
                        MTUI.alert('Не удалось записать путь к скриптам в mt-start.ini.\n' +
                            'Unable to register the script folder.\n' + errorInfo(startPathError), 'MT-Script', true);
                        return;
                    }

                    var dialogDocument = null;
                    try {
                        if (app.documents.length === 0) {
                            MTJournal.write('CANCEL', 'DIALOG_DOCUMENT_GUARD', '', 'No open document');
                            MTUI.alert('Откройте и сохраните публикацию InDesign перед запуском MT-Dialog.\n' +
                                'Open and save an InDesign document before running MT-Dialog.', 'MT-Script');
                            return;
                        }
                        dialogDocument = app.activeDocument;
                        if (mtIsCS4 && !cs4DialogHasUniqueDocumentName(dialogDocument)) {
                            // Сообщение об отказе использует только глобальный INI.
                            MTUI.configureNotifications(null, null, null);
                            throw Error(MTUI.text(
                                'Close the other open publication with the same name and retry.',
                                'Закройте другую открытую публикацию с тем же именем и повторите операцию.'));
                        }
                        MTJournal.bind(dialogDocument);
                        
                        if (dialogDocument.saved !== true) {
                            MTJournal.write('CANCEL', 'DIALOG_DOCUMENT_GUARD', '', 'Document has not been saved');
                            MTUI.alert('Сначала сохраните активную публикацию InDesign, затем запустите MT-Dialog.\n' +
                                'Save the active InDesign document, then run MT-Dialog again.', 'MT-Script');
                            return;
                        }
                    } catch (documentError) {
                        MTJournal.error('DIALOG_DOCUMENT_GUARD', documentError);
                        MTUI.alert(MTUI.text('Unable to check the active InDesign document.\n', 'Не удалось проверить активную публикацию InDesign.\n') +
                            errorInfo(documentError), 'MT-Script', true);
                        return;
                    }

                    var AlfaFormula, BetaFormula, DopShifting, ScaleFormula, dopBaseShift, myAlfaFormula, myBLS, myBetaFormula,
                        myCP, myCP1, myCompType, myContinueFlag, myContinueFlag1, myDisableTextWrap, myDopShifting,
                        myDopShiftingFlag, myDopShiftingFlag1, myDoubleFlag, myDoubleFlag1, myEPS_WMF, myIniFile, myIniFileWork,
                        myLanguage, myLeadingFlag, myLeadingFlag1, myOldSetPrefFile, myPath, myScaleFlag, myScaleFlag1,
                        myScaleFormula, mySetPrefFile, myTransactionFlag, myTransactionFlag1;
                    var MessageCC = '';
                    var MessageVer = '';
                    var Message1 = {
                        en: "\nUnable to load the main script file.\nThe script cannot run.",
                        ru: "\nНе удается загрузить файл с основным кодом.\nСкрипт работать не будет!"
                    }
                    var Message2 = {
                        en: "Resolved duplication for ",
                        ru: "Убрано дублирование "
                    }
                    var Message3 = {
                        en: " equations",
                        ru: " формул"
                    }
                    var Message4 = {
                        en: "Nothing is selected. Process the entire document?",
                        ru: "Ничего не выделено. Обрабатываем вcю публикацию сразу?"
                    }
                    var Message5 = {
                        en: "Unable to copy file ",
                        ru: "Не удалось скопировать файл "
                    }
                    var Message6 = {
                        en: "\rto file ",
                        ru: "\rв файл "
                    }
                    var Message7 = {
                        en: "File ",
                        ru: "Файл "
                    }
                    var Message8 = {
                        en: " does not exist",
                        ru: " не существует"
                    }
                    var Message9 = {
                        en: "Invalid format in MTEF-Export.txt",
                        ru: "Неправильный формат файла MTEF-Export.txt"
                    }
                    var Message10 = {
                        en: " could not be opened",
                        ru: " не открывается"
                    }
                    var Message11 = {
                        en: "\nUnable to load MT-TreatEq.\nProcessing cannot continue.",
                        ru: "\nНе удается загрузить файл MT-TreatEq.\nОбработка невозможна!"
                    }
                    var Message12 = {
                        en: "Error in MTEF-Export.txt",
                        ru: "Ошибка файла MTEF-Export.txt"
                    }
                    var Message13 = {
                        en: "MT-Script error" + MessageCC,
                        ru: "Ошибка MT-Script" + MessageCC
                    }
                    var Message14 = {
                        en: "Selected object: ",
                        ru: "Выбран "
                    }
                    var Message15 = {
                        en: ". This is not an equation.\nPlease select an equation.",
                        ru: ". Это не формула.\nПожалуйста, выберите правильно формулу."
                    }
                    var Message16 = {
                        en: "\nNothing is selected.\nPlease select an equation.",
                        ru: "\nНичего не выбрано!\nПожалуйста, выберите правильно формулу."
                    }
                    var Message17 = {
                        en: "Unable to run MT-EditEq\nto edit the selected equation.",
                        ru: "Не удалось запустить скрипт MT-EditEq\nдля редактирования выбранной формулы"
                    }
                    var Message18 = {
                        en: "If you have entered the equation, continue.",
                        ru: "Если Вы набрали формулу, продолжаем"
                    }
                    var Message19 = {
                        en: "You have not entered an equation.",
                        ru: "Формулу Вы не набрали!"
                    }
                    var Message20 = {
                        en: "\nUnable to write the INI file.",
                        ru: "\nНе удалось записать ini-файл"
                    }
                    var Message21 = {
                        en: "Nothing is selected. Processing everything.",
                        ru: "Ничего не выделено. Обрабатываем все"
                    }
                    var Message22 = {
                        en: ". Processing",
                        ru: ". Обрабатываем"
                    }
                    var Message23 = {
                        en: "There were ",
                        ru: "Всего было формул для размещения "
                    }
                    var Message24 = {
                        en: " equations to place.\nProblems occurred with ",
                        ru: " формул.\nПроблемы возникли с "
                    }
                    var Message25 = {
                        en: " equations.",
                        ru: " формулами"
                    }
                    var Message26 = {
                        en: "\nSuccessfully placed ",
                        ru: "\nУспешно размещено "
                    }
                    var Message27 = {
                        en: "This is your first time running MT-Script.\nThe preferences dialog will open.\nChoose your settings and click OK.\nThis message and dialog will not appear automatically again.",
                        ru: "Вы впервые запускаете MT-Script.\nЗапустится диалог параметров скрипта,\nвыберите нужные Вам и нажмите Ok.\nВ дальнейшем это сообщение и диалог появляться не будут."
                    }
                    var Message28 = {
                        en: "Unable to load MT-Dialog.\nTo configure the settings, try running it\nfrom the Scripts panel.",
                        ru: "Не удается загрузить MT-Dialog.\nДля установки параметров попробуйте\nзапустить его через палитру Скрипты."
                    }
                    var Message29 = {
                        en: "MathType was not found on your computer.\nMT-EditEq and MT-NewEq cannot run.",
                        ru: "MathType не найден в вашей системе.\nСкрипты MT-EditEq и MT-NewEq\nработать не будут"
                    }
                    var Message30 = {
                        en: "Please copy the script to the folder\n",
                        ru: "Пожалуйста скопируйте скрипт в папку\n"
                    }
                    var Message31 = {
                        en: "\nOtherwise, the script cannot run.",
                        ru: "\nиначе скрипт работать не будет!"
                    }
                    var Message32 = {
                        en: "\nUnable to open file ",
                        ru: "\nНе удалось открыть файл "
                    }
                    var Message33 = {
                        en: "Checking for duplicate equations",
                        ru: "Проверяю все дублированные формулы"
                    }
                    var Message34 = {
                        en: "This equation has no duplicates.",
                        ru: "Эта формула не дублировалась"
                    }
                    var Message35 = {
                        en: "If you have edited the equation, continue.",
                        ru: "Если Вы исправили формулу, продолжаем"
                    }
                    var Message36 = {
                        en: "The equation has been edited. Continuing...",
                        ru: "Формула исправлена. Работаю дальше"
                    }
                    var Message37 = {
                        en: "The equation has not been edited.",
                        ru: "Формула не исправлялась"
                    }
                    var Message38 = {
                        en: "An equation with a missing link cannot be edited.",
                        ru: "Формула с несуществующей связью нередактируема"
                    }
                    var Message39 = {
                        en: "\nUnable to start MathType.",
                        ru: "\nНе удалось запустить MathType"
                    }
                    var Message40 = {
                        en: "If you have entered the equation, continue.",
                        ru: "Если Вы набрали формулу, продолжаем"
                    }
                    var Message41 = {
                        en: "You have not entered an equation.",
                        ru: "Формулу Вы не набрали!"
                    }
                    var Message42 = {
                        en: "The file named ",
                        ru: "Файл с именем "
                    }
                    var Message43 = {
                        en: " does not exist.\nMathType will now open. Create a blank equation template,\nsave the file, and run the script again.",
                        ru: " не существует.\nСейчас запустится MathType. Сделайте пустой шаблон,\nсохраните файл и запустите макрос еще раз."
                    }
                    var Message0 = '"20@';
                    var Message44 = {
                        en: "If you have created the blank equation, continue.",
                        ru: "Если создали пустую формулу, продолжаем"
                    }
                    var Message45 = {
                        en: "You have not created a blank equation.",
                        ru: "Пустую формулу Вы не создали!"
                    }
                    var Message46 = {
                        en: "Select the folder containing the equation files",
                        ru: "Выберите путь к файлам с формулами"
                    }
                    var Message47 = {
                        en: "No eqn*.* files were found in the selected folder. The script cannot run.",
                        ru: "В указанной папке файлов eqn*.* нет. Скрипт работать не будет!"
                    }
                    var Message48 = {
                        en: "CONTINUE...",
                        ru: "ПРОДОЛЖИТЬ..."
                    }
                    var Message49 = {
                        en: " is not a MathType file>>",
                        ru: " не является файлом MathType>>"
                    }
                    var Message50 = {
                        en: " could not be opened>>",
                        ru: " не удалось открыть>>"
                    }
                    var Message51 = {
                        en: " does not exist>>",
                        ru: " не существует>>"
                    }
                    var Message52 = {
                        en: " has a MathType version that could not be identified>>",
                        ru: " не удается идентифицировать версию MathType>>"
                    }
                    var Message53 = {
                        en: "<<The file ",
                        ru: "<<Извините! Файл "
                    }
                    var Message54 = {
                        en: "No MathType 6.* entry was found in the Windows registry.\nThe equation export folder and the required MathType settings\ncould not be configured automatically.",
                        ru: "В сестемном реестре нет записи о MathType 6.*,\n поэтому автоматически установить\nпуть для экспорта формул, а также сделать необходимые\nустановки MathType не удалось."
                    }
                    var Message55 = {
                        en: "\nUnable to start Microsoft Word.",
                        ru: "\nНе удалось запустить Microsoft Word"
                    }
                    var Message56 = {
                        en: "If Microsoft Word is closed, continue.",
                        ru: "Если MS Word закрыт, продолжаем"
                    }
                    var Message57 = {
                        en: "Select the folder containing the equation files",
                        ru: "Выберите путь к файлам с формулами"
                    }
                    var Message58 = {
                        en: "Unable to run MT-Dialog.",
                        ru: "Не удается запустить скрипт MT-Dialog"
                    }
                    var Message59 = {
                        en: "\nUnable to open the web browser.",
                        ru: "\nНе удалось запустить Web Brouser"
                    }
                    var Message60 = {
                        en: "This feature is currently available only in the extended version of MT-Script.\nPlease contact the developer.",
                        ru: "Извините, но сейчас этот функционал доступен\nтолько в расширенной версии MT-Script.\nПожалуйста, обратитесь к разработчику"
                    }
                    var Message61 = {
                        en: "No document is open.\nOpen a document to continue.",
                        ru: "Нет ни одного открытого документа.\nНет, я так работать не буду."
                    }
                    var Message62 = {
                        en: "Unsaved documents cannot be processed.",
                        ru: "Несохраненные документы не могут быть обработаны."
                    }
                    var Message63 = {
                        en: "Select a MathType preferences file...",
                        ru: "Выберите Preference файл..."
                    }

                    var Message64 = {
                        en: "Unembedded ",
                        ru: "Всего было экспортировано "
                    }
                    var Message65 = {
                        en: " links.\nOf these, ",
                        ru: " встроенных связей.\nИз них было "
                    }
                    var Message66 = {
                        en: " were MathType equations.",
                        ru: " формул MathType"
                    }

                    var Message67 = {
                        en: "MT-Script has been removed from the menu.",
                        ru: "MT-Script успешно удален из меню."
                    }
                    var Message68 = {
                        en: "MT-Start.jsx has been removed from the Startup Scripts folder.",
                        ru: "Файл MT-Start успешно удален из папки Startup Scripts."
                    }
                    var Message69 = {
                        en: "MT-Start.jsx was not found in the Startup Scripts folder.",
                        ru: "Файл MT-Start в папке Startup Scripts не найден."
                    }

                    // Text used by MT-Dialog.
                    var MTDialogText = {
                        idVersion: {
                            en: "InDesign version for MTGateCC:",
                            ru: "Версия InDesign для MTGateCC:"
                        },
                        idChoose: {
                            en: "Select an InDesign version.",
                            ru: "Выберите версию InDesign."
                        },
                        idUnavailable: {
                            en: "IDVersions.ini unavailable (see tooltip)",
                            ru: "IDVersions.ini недоступен (см. подсказку)"
                        },
                        idTip: {
                            en: "Choices come from [Versions]. OK saves [ActiveVersion]; Cancel keeps the file unchanged.",
                            ru: "Список берётся из [Versions]. OK сохраняет [ActiveVersion]; Отмена не изменяет файл."
                        },
                        language: {
                            en: "Interface language",
                            ru: "Язык интерфейса"
                        },
                        basic: {
                            en: "Equation layout",
                            ru: "Размещение формул"
                        },
                        additional: {
                            en: "Additional settings",
                            ru: "Дополнительные параметры"
                        },
                        conversion: {
                            en: "MathType preferences and file format",
                            ru: "Настройки MathType и формат файлов"
                        },
                        baseline: {
                            en: "Additional baseline shift:",
                            ru: "Дополнительный сдвиг базовой линии:"
                        },
                        baselineTip: {
                            en: "Adds a correction to the baseline shift read from the equation.",
                            ru: "Добавляет поправку к сдвигу базовой линии, считываемому из формулы."
                        },
                        above: {
                            en: "Additional space above the equation:",
                            ru: "Дополнительный интервал над формулой:"
                        },
                        aboveTip: {
                            en: "Sets the distance from the top of the equation to the baseline of the preceding line. Enter -100 to use auto leading.",
                            ru: "Задает расстояние от верхнего края формулы до базовой линии предыдущей строки. Значение -100 включает автоинтерлиньяж."
                        },
                        below: {
                            en: "Space below: multiline paragraph",
                            ru: "Интервал снизу: многострочный абзац"
                        },
                        belowTip: {
                            en: "Sets the bottom text wrap offset for an equation in a multiline paragraph.",
                            ru: "Задает нижний отступ обтекания формулы в многострочном абзаце."
                        },
                        single: {
                            en: "Separate spacing for single-line paragraphs",
                            ru: "Отдельный интервал для однострочных абзацев"
                        },
                        singleTip: {
                            en: "Uses a separate bottom text wrap offset when the equation is in a single-line paragraph.",
                            ru: "Задает отдельный нижний отступ обтекания формулы в однострочном абзаце."
                        },
                        scale: {
                            en: "Scale equations in the selection",
                            ru: "Изменять масштаб формул в выбранной области"
                        },
                        scaleTip: {
                            en: "Sets the equation scale. When unchecked, the existing scale is preserved.",
                            ru: "Устанавливает масштаб формул. Если отключено, сохраняется текущий масштаб."
                        },
                        noWrap: {
                            en: "Disable text wrap",
                            ru: "Не делать обтекание текста"
                        },
                        noWrapTip: {
                            en: "Turns off text wrap for equations when they are placed or processed. Existing equations change when processed, not when this dialog is saved.",
                            ru: "Отключает обтекание при размещении и обработке формул. Для существующих формул настройка применяется при их обработке, а не при сохранении этого диалога."
                        },
                        leading: {
                            en: "Apply equation leading (all scripts)",
                            ru: "Устанавливать интерлиньяж формул (все скрипты)"
                        },
                        leadingTip: {
                            en: "Sets the leading for equations. When unchecked, the existing leading is preserved.",
                            ru: "Устанавливает интерлиньяж формул. Если отключено, текущий интерлиньяж сохраняется."
                        },
                        duplicates: {
                            en: "Check for duplicate equations before editing (MT-Edit)",
                            ru: "Проверять дублирование перед редактированием (MT-Edit)"
                        },
                        duplicatesTip: {
                            en: "Checks for duplicate equations before editing. When unchecked, editing an equation also changes all copies linked to the same file.",
                            ru: "Проверяет дублирование формул перед редактированием. Если отключено, изменение формулы затрагивает все ее копии, связанные с тем же файлом."
                        },
                        transitions: {
                            en: "Check for single-line/multiline transitions (MT-Edit, MT-New)",
                            ru: "Проверять переход между типами абзацев (MT-Edit, MT-New)"
                        },
                        transitionsTip: {
                            en: "Updates the bottom text wrap offset when a paragraph changes between a single line and multiple lines.",
                            ru: "Обновляет нижний отступ обтекания при переходе между однострочным и многострочным абзацем."
                        },
                        gate: {
                            en: "Show messages",
                            ru: "Показывать сообщения"
                        },
                        gateTip: {
                            en: "Duplicates script messages in popup notifications (success, information, warnings and errors).",
                            ru: "Дублирует сообщения скриптов во всплывающих уведомлениях: успех, информация, предупреждения и ошибки."
                        },
                        progress: {
                            en: "Show a progress bar (all scripts)",
                            ru: "Показывать индикатор выполнения (все скрипты)"
                        },
                        progressTip: {
                            en: "Displays the progress of script operations.",
                            ru: "Отображает ход выполнения операций скриптов."
                        },
                        publicationLog: {
                            en: "Publication log (mt-script.log):",
                            ru: "Журнал публикации (mt-script.log):"
                        },
                        publicationLogTip: {
                            en: "Applies to mt-script.log in all publication folders. WARNINGS includes errors.",
                            ru: "Действует для mt-script.log в папках всех публикаций. WARNINGS включает ошибки."
                        },
                        publicationLogChoices: {
                            DEBUG: {en: "DEBUG — All entries", ru: "DEBUG — Все записи"},
                            PERF: {en: "PERF — Timings only", ru: "PERF — Только замеры времени"},
                            WARNINGS: {en: "WARNINGS — Warnings and errors", ru: "WARNINGS — Предупреждения и ошибки"},
                            ERRORS: {en: "ERRORS — Errors only", ru: "ERRORS — Только ошибки"},
                            OFF: {en: "OFF — Disabled", ru: "OFF — Отключено"}
                        },
                        pt: {
                            en: "pt",
                            ru: "пт"
                        },
                        autoPt: {
                            en: "pt (-100 = Auto)",
                            ru: "пт (-100 = авто)"
                        },
                        percent: {
                            en: "%",
                            ru: "%"
                        },
                        pref: {
                            en: "Preferences file: ",
                            ru: "Файл настроек: "
                        },
                        none: {
                            en: "not selected",
                            ru: "не выбран"
                        },
                        prefTip: {
                            en: "Select a MathType preferences file (.eqp) for batch conversion.",
                            ru: "Выберите файл настроек MathType (.eqp) для пакетного преобразования."
                        },
                        clearPref: {
                            en: "Clear",
                            ru: "Убрать"
                        },
                        clearPrefTip: {
                            en: "Clears the file selection. The preferences stored in the equations will be preserved.",
                            ru: "Убирает выбранный файл. Настройки, сохраненные в формулах, останутся без изменений."
                        },
                        choosePref: {
                            en: "Select a MathType preferences file",
                            ru: "Выберите файл настроек MathType"
                        },
                        format: {
                            en: "Equation format:",
                            ru: "Формат формул:"
                        },
                        latexStyle: {
                            en: "Character style for MathType → LaTeX",
                            ru: "Символьный стиль для MathType → LaTeX"
                        },
                        latexStyleAutomatic: {
                            en: "Automatic (MT-LaTex)",
                            ru: "Автоматически (MT-LaTex)"
                        },
                        latexStyleTip: {
                            en: "Saved with this publication. The automatic option uses MT-LaTex.",
                            ru: "Сохраняется в настройках этой публикации. Автоматический выбор использует MT-LaTex."
                        },
                        latexDelimiter: {
                            en: "LaTeX formula delimiters",
                            ru: "Разделители формул LaTeX"
                        },
                        latexDelimiterTip: {
                            en: "Used in both directions and saved with this publication.",
                            ru: "Действуют в обоих направлениях и сохраняются для этой публикации."
                        },
                        aboutTip: {
                            en: "About MT-Script",
                            ru: "О программе MT-Script"
                        },
                        ok: {
                            en: "OK",
                            ru: "OK"
                        },
                        cancel: {
                            en: "Cancel",
                            ru: "Отмена"
                        },
                        numberError: {
                            en: "Enter a valid number. Use a decimal point or comma.",
                            ru: "Введите корректное число. Разделитель дробной части — точка или запятая."
                        },
                        scaleError: {
                            en: "The scale must be greater than zero.",
                            ru: "Масштаб должен быть больше нуля."
                        },
                        fileError: {
                            en: "Unable to save the settings.\n",
                            ru: "Не удалось сохранить настройки.\n"
                        },
                        versionError: {
                            en: "This version of InDesign is outside the supported range.",
                            ru: "Эта версия InDesign находится вне поддерживаемого диапазона."
                        }
                    };

                    function errorInfo(error) {
                        return MTUI.errorText(error);
                    }

                    /**
                     * Запоминает первые фактически прочитанные байты каждого файла настроек. Текущие байты также
                     * передаёт MTJournal; служебная запись не меняет файл и не может прервать основную операцию.
                     */

                    try {
                        myMainDialog();
                    } catch (dialogError) {
                        
                        MTJournal.error('DIALOG_RUN', dialogError);
                        MTUI.alert(errorInfo(dialogError), 'MT-Script', true);
                    }

                    // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                    /**
                     * Загружает общие и локальные настройки сохранённой публикации, строит окно MT-Dialog и подключает его
                     * обработчики. По OK проверяет введённые значения и сохраняет настройки и выбранную версию InDesign; после
                     * закрытия окна восстанавливает прежние $.locale и $.localize.
                     */
                    function myMainDialog() {
                        var originalLocale = $.locale,
                            originalLocalize = $.localize;
                        // UI edits stay local until OK. The other scripts continue to use the legacy variables.
                        var mySetPrefFile, myOldSetPrefFile, myEPS_WMF;
                        /* MT-Script settings. ExtendScript / ECMAScript 3.
               Standalone settings helpers; runtime entry points embed their own copy.
               Reads the original 18-line format and INI; writes INI only.
               Original setting names and defaults follow the source package 111.zip. */

                        var MTSettings = (
                            /**
                             * Создаёт автономный модуль MTSettings с OWNER=Dialog: чтение старого формата/INI, проверку и сохранение
                             * настроек, а также чтение и изменение IDVersions.ini. Возвращает публичные методы, сохраняя schema и current
                             * внутри замыкания.
                             */
                            function() {
                                var OWNER = "Dialog";
                                var schema = [
                                    ["Equations", "BaselineShift", "myBLS", "number", 0.7, 1],
                                    ["Equations", "SpaceAbove", "myAlfaFormula", "number", 0, 2],
                                    ["Equations", "SpaceBelow", "myBetaFormula", "number", 0, 3],
                                    ["Equations", "ApplyLeading", "myLeadingFlag", "bool", false, 4],
                                    ["Equations", "ScalePercent", "myScaleFormula", "scale", 100, 5],
                                    ["Equations", "ApplyScale", "myScaleFlag", "bool", false, 6],
                                    ["General", "ShowProgress", "myCP", "bool", true, 7],
                                    ["General", "PublicationLogMode", "myPublicationLogMode", "publicationLogMode", "DEBUG", -1],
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
                                    throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")), en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : ""));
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
                                    result.myLanguage = String($.locale).toLowerCase().indexOf("ru") === 0 ? "Russian" :
                                        "English";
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
                                        case "publicationLogMode":
                                            var mode = s.toUpperCase();
                                            return /^(DEBUG|PERF|WARNINGS|ERRORS|OFF)$/.test(mode) ? mode : entry[4];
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
                                 * Кодирует строку как последовательность байтов UTF-16LE с начальным BOM FF FE. Возвращает двоичную строку для
                                 * проверенной записи INI.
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
                                 * Определяет кодировку по BOM либо расположению нулевых байтов: UTF-16LE, UTF-16BE или UTF-8; без этих
                                 * признаков использует CP1251. Проверяет целостность UTF-16, читает текст и убирает начальный BOM.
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
                                    if (!file || !file.exists) return null;
                                    var raw = readBytes(file), parsed = parse(readText(file, raw));
                                    parsed.raw = raw;
                                    return parsed;
                                }

                                /**
                                 * Накладывает только известные schema параметры разобранного файла на объект settings. Поддерживает секционный
                                 * INI и прежний построчный формат, проверяя его признаки; каждое найденное значение проходит convert.
                                 */
                                function merge(doc, settings, file, local) {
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
                                        if (local && e[3] === "publicationLogMode") continue;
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
                                 * ключ или секция отсутствует, вставляет их, сохраняя остальные строки. Значение undefined удаляет все записи ключа.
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
                                        if (first < 0 && value !== undefined) {
                                            lines[i] = keyName + "=" + value;
                                            first = i;
                                        } else {
                                            lines.splice(i, 1);
                                            i--;
                                            insertAt--;
                                        }
                                    }
                                    if (first >= 0 || value === undefined) return;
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
                                 * значения записывает как 1/0. Режим журнала хранится в глобальном INI комплекта. Запрещает перевод строки
                                 * и NUL внутри значения и возвращает текст через finish.
                                 */
                                function format(settings, previous, local, latexCharacterStyle, latexDelimiter) {
                                    var lines = previous && previous.isIni ? previous.lines.slice(0) : [],
                                        i, e, value;
                                    // Stable, readable section order in newly created files.
                                    if (!lines.length) lines = ["[General]", "", "[Equations]", "", "[Conversion]"];
                                    for (i = 0; i < schema.length; i++) {
                                        e = schema[i];
                                        if (local && e[3] === "publicationLogMode") {
                                            set(lines, e[0], e[1], undefined);
                                            continue;
                                        }
                                        value = convert(e, settings[e[2]]);
                                        if (e[3] === "bool") value = value ? "1" : "0";
                                        else value = String(value);
                                        if (/[\r\n\x00]/.test(value)) fail("A setting contains a line break or NUL",
                                            "Настройка содержит перевод строки или NUL", e[1]);
                                        set(lines, e[0], e[1], value);
                                    }
                                    // The first local INI can inherit global lines. Keep only this document's choice.
                                    if (local) {
                                        set(lines, 'MathType2Latex', 'CharacterStyle', latexCharacterStyle || undefined);
                                        set(lines, 'Latex2MathType', 'Delimiter', latexDelimiter);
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

                                function requireSeparateLocalSettings(folder, localFolder, globalFile, localFile) {
                                    var kit = folder.alias ? folder.resolve() : folder,
                                        publication = localFolder.alias ? localFolder.resolve() : localFolder,
                                        globalTarget = globalFile.alias ? globalFile.resolve() : globalFile,
                                        localTarget = publication && localFolder.alias ? iniIn(publication) : localFile;
                                    if (!kit || !publication || !globalTarget || localFile.alias || localTarget.alias ||
                                            sameFile(kit, publication) || sameFile(globalTarget, localTarget))
                                        fail('A separate local settings file is required.',
                                            'Требуется отдельный локальный файл настроек.', localFile.fsName);
                                }

                                function requireDirectSettingsFile(file) {
                                    if (file.alias) fail("Cannot overwrite a settings shortcut",
                                        "Нельзя перезаписать ярлык файла настроек", file.fsName);
                                }

                                function requireUnchangedSettings(file, expected) {
                                    if ((file.exists ? readBytes(file) : null) !== expected)
                                        fail('Settings changed. Reopen MT-Dialog.',
                                            'Настройки изменились. Откройте MT-Dialog заново.', file.fsName);
                                }

                                function writeBatch(items) {
                                    var staged = [],
                                        stamp = String(new Date().getTime()) + "-" + (++serial),
                                        i, j, item, f, temp, state, err, before, bytes, backup;
                                    for (i = 0; i < items.length; i++)
                                        requireDirectSettingsFile(new File(items[i].file.fullName));
                                    try {
                                        for (i = 0; i < items.length; i++) {
                                            item = items[i];
                                            f = new File(item.file.fullName);
                                            for (j = 0; j < staged.length; j++)
                                                if (sameFile(staged[j].file, f)) fail("Duplicate save target",
                                                    "Повторная запись в один файл", f.fsName);
                                            if (!f.parent.exists) fail("Settings folder does not exist",
                                                "Папка настроек не существует", f.parent.fsName);
                                            before = item.before;
                                            if (before === undefined) before = f.exists ? readBytes(f) : null;
                                            else requireUnchangedSettings(f, before);
                                            temp = new File(f.fullName + ".mt-tmp-" + stamp);
                                            bytes = utf16LEBytes(item.text);
                                            state = {
                                                file: f,
                                                temp: temp,
                                                rollback: new File(f.fullName + ".mt-rollback-" + stamp),
                                                before: before,
                                                output: bytes,
                                                tempOpened: false,
                                                tempWritten: false,
                                                moved: false,
                                                installed: false
                                            };
                                            if (temp.exists || temp.alias || state.rollback.exists || state.rollback.alias)
                                                fail("Temporary file already exists", "Временный файл уже существует", temp.fsName);
                                            staged.push(state);
                                            
                                            temp.encoding = "BINARY";
                                            if (!temp.open("w")) fail("Unable to create temporary file",
                                                "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                                            state.tempOpened = true;
                                            try {
                                                temp.encoding = "BINARY";
                                                if (!temp.write(bytes) || temp.error) fail("Unable to write settings",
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
                                            if (readBytes(temp) !== bytes) fail("Settings verification failed",
                                                "Не прошла проверка записанных настроек", temp.fsName);
                                            if (before !== null) {
                                                backup = new File(f.fullName + ".bak");
                                                requireDirectSettingsFile(backup);
                                                if (!f.copy(backup.fullName)) fail("Unable to create backup",
                                                    "Не удалось создать резервную копию", backup.fsName);
                                            }
                                        }
                                        for (i = 0; i < staged.length; i++) {
                                            state = staged[i];
                                            // Use fresh objects: File.rename() changes the path of the File object itself.
                                            f = new File(state.file.fullName);
                                            requireDirectSettingsFile(f);
                                            requireUnchangedSettings(f, state.before);
                                            if (state.before !== null) {
                                                if (!f.rename(state.rollback.name)) fail("Unable to replace settings file",
                                                    "Не удалось заменить файл настроек", state.file.fsName + "\n" + f.error);
                                                state.moved = true;
                                                // Revalidate the file that was actually moved, not the old path.
                                                requireDirectSettingsFile(state.rollback);
                                                requireUnchangedSettings(state.rollback, state.before);
                                            }
                                            temp = new File(state.temp.fullName);
                                            requireDirectSettingsFile(temp);
                                            requireUnchangedSettings(temp, state.output);
                                            f = new File(state.file.fullName);
                                            requireDirectSettingsFile(f);
                                            requireUnchangedSettings(f, null);
                                            if (!temp.rename(state.file.name)) fail("Unable to install settings file",
                                                "Не удалось установить файл настроек", state.file.fsName + "\n" + temp.error
                                                );
                                            state.installed = true;
                                            f = new File(state.file.fullName);
                                            requireDirectSettingsFile(f);
                                            requireUnchangedSettings(f, state.output);
                                        }
                                    } catch (error) {
                                        
                                        try {
                                            MTJournal.error('SETTINGS_WRITE', error);
                                        } catch (ignoredLogError) {}
                                        err = error && error.message ? error.message : String(error);
                                        for (i = staged.length - 1; i >= 0; i--) {
                                            state = staged[i];
                                            try {
                                                if (state.installed || state.moved) {
                                                    f = new File(state.file.fullName);
                                                    requireDirectSettingsFile(f);
                                                    if (state.installed) {
                                                        requireUnchangedSettings(f, state.output);
                                                        if (!f.remove()) fail("Unable to roll back", "Не удалось откатить", f.fsName);
                                                    }
                                                    if (state.moved) {
                                                        f = new File(state.file.fullName);
                                                        requireDirectSettingsFile(f);
                                                        requireUnchangedSettings(f, null);
                                                        if (!new File(state.rollback.fullName).rename(state.file.name))
                                                            fail("Unable to roll back", "Не удалось откатить", f.fsName);
                                                    }
                                                }
                                            } catch (rollbackError) {
                                                err += "\n" + (rollbackError.message || String(rollbackError));
                                                if (state.moved) err += "\n" + text("Restore from backup: ",
                                                    "Восстановите из резервной копии: ") + state.rollback.fsName;
                                            }
                                            temp = new File(state.temp.fullName);
                                            try {
                                                if (state.tempOpened && !temp.alias && temp.exists && (!state.tempWritten || readBytes(temp) === state.output)) temp.remove();
                                            } catch (unavailableTemporaryFile) {}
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
                                    if (!folder.exists) fail('Document folder is unavailable', 'Папка публикации недоступна',
                                        folder.fsName);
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

                                function localNotice(level, action, file) {
                                    try {
                                        MTJournal.write(level, action, file.fsName, 'mtscript.ini');
                                    } catch (LogError) {
                                        
                                    }
                                }

                                /**
                                 * Читает глобальный INI рядом со скриптом и локальный INI публикации, накладывая локальные значения поверх
                                 * глобальных и значений по умолчанию. Для OWNER=Dialog допускает отсутствие глобального файла и не записывает
                                 * настройки при загрузке; возвращает и запоминает context.
                                 */
                                function load(folder, target) {
                                    folder = new Folder(folder);
                                    kitFolder = folder;
                                    if (!target) target = app.documents.length ? app.activeDocument : null;
                                    var localFolder = documentFolder(target),
                                        globalFile = iniIn(folder),
                                        localFile = iniIn(localFolder);
                                    requireSeparateLocalSettings(folder, localFolder, globalFile, localFile);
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
                                    merge(localDoc, values, localFile, true);
                                    // Новый локальный INI наследует в том числе неизвестные ключи, кроме глобального режима журнала.
                                    lines = localDoc ? (localDoc.isIni ? localDoc.lines.slice(0) : parse(format(values,
                                            localDoc, true)).lines) :
                                        parse(format(values, globalDoc, true)).lines;
                                    extras = ownDefaults(target, values);
                                    for (k in extras)
                                        if (extras.hasOwnProperty(k)) {
                                            v = localDoc && localDoc.isIni ? get(localDoc, OWNER, k) : undefined;
                                            if (v === undefined || (k === 'Folder' && !trim(v))) {
                                                set(lines, OWNER, k, extras[k]);
                                                changed = true;
                                            }
                                        }
                                    if (OWNER !== 'Dialog' && globalFile.exists && (!localDoc || changed || !localDoc.isIni)) {
                                        writeBatch([{
                                            file: localFile,
                                            text: finish(lines)
                                        }]);
                                        localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE',
                                        localFile);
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
                                    values.myPath = localValue(context, OWNER, 'Folder', localFolder.fullName + '/Equations');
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
                                    var lines = previous.isIni ? previous.lines.slice(0) : parse(format(context.values,
                                        previous)).lines;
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
                                        m, i, key, name;
                                    for (i = 0; i < lines.length; i++) {
                                        m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
                                        if (m) section = trim(m[1]).toLowerCase();
                                        if (/^(renameeqn|unembedeq|pasteeq|neweq|convert|wordexport|findchange)$/.test(section))
                                            continue;
                                        key = /^\s*([^=]+)=/.exec(lines[i]);
                                        if (key) {
                                            name = trim(key[1]).toLowerCase();
                                            if ((section === 'equations' && name === 'folder') ||
                                                (section === 'mathtype2latex' && name === 'characterstyle') ||
                                                (section === 'latex2mathtype' && name === 'delimiter')) continue;
                                        }
                                        out.push(lines[i]);
                                    }
                                    return parse(finish(out));
                                }

                                /**
                                 * Читает MTGateCC/IDVersions.ini, собирает проверенный список {name, progID} из [Versions] и записи
                                 * [ActiveVersion]. Определяет выбранную позицию по ProgID с уточнением подписи; возвращает также исходный
                                 * текст для последующей проверки изменения файла.
                                 */
                                function loadVersions(context) {
                                    var file = new File(context.folder.fullName + '/MTGateCC/IDVersions.ini');
                                    var source = readText(file),
                                        parsed = parse(source),
                                        entries = [],
                                        active = [],
                                        seen = {};
                                    var section = '',
                                        i, m, line, pos, name, value, selected = null;
                                    for (i = 0; i < parsed.lines.length; i++) {
                                        line = trim(parsed.lines[i]);
                                        if (!line || /^[;#]/.test(line)) continue;
                                        m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(line);
                                        if (m) {
                                            section = trim(m[1]).toLowerCase();
                                            continue;
                                        }
                                        if (section !== 'versions' && section !== 'activeversion') continue;
                                        pos = line.indexOf('=');
                                        name = pos < 0 ? '' : trim(line.substring(0, pos));
                                        value = name ? get(parsed, section, name) : '';
                                        if (section === 'versions') {
                                            if (!name || !value || /[\x00\r\n]/.test(name + value) || seen['$' + name.toLowerCase()])
                                                fail('Invalid or duplicate entry in [Versions]',
                                                    'Неверная или повторная запись в [Versions]', file.fsName + '\n' + line);
                                            seen['$' + name.toLowerCase()] = true;
                                            entries.push({
                                                name: name,
                                                progID: value
                                            });
                                        } else active.push({
                                            name: name,
                                            progID: value
                                        });
                                    }
                                    if (!entries.length) fail('[Versions] is empty', 'Раздел [Versions] пуст', file.fsName);
                                    // При несовпадении подписи и ProgID определяющим является ProgID, как в EXE.
                                    if (active.length === 1 && active[0].progID) {
                                        for (i = 0; i < entries.length; i++) {
                                            if (entries[i].progID.toLowerCase() !== active[0].progID.toLowerCase()) continue;
                                            if (selected === null) selected = i;
                                            if (entries[i].name.toLowerCase() === active[0].name.toLowerCase()) {
                                                selected = i;
                                                break;
                                            }
                                        }
                                    }
                                    return {
                                        file: file,
                                        source: source,
                                        entries: entries,
                                        active: active,
                                        selected: selected
                                    };
                                }

                                /**
                                 * Подготавливает замену только [ActiveVersion] выбранной записью списка, сохраняя другие секции и комментарии.
                                 * Требует действующий индекс и неизменность IDVersions.ini с момента чтения; возвращает {file, text} либо
                                 * null, если выбранная запись уже установлена.
                                 */
                                function versionChange(versions, index) {
                                    if (index === null || index < 0 || index >= versions.entries.length)
                                        fail('Select an InDesign version.', 'Выберите версию InDesign.');
                                    var before = readBytes(versions.file);
                                    if (readText(versions.file, before) !== versions.source)
                                        fail('IDVersions.ini changed. Reopen MT-Dialog.',
                                            'IDVersions.ini изменён. Откройте MT-Dialog заново.');
                                    var entry = versions.entries[index],
                                        active = versions.active;
                                    if (active.length === 1 && active[0].name === entry.name && active[0].progID === entry.progID) return null;
                                    var source = versions.source,
                                        eol = /\r\n|\n|\r/.exec(source);
                                    eol = eol ? eol[0] : '\r\n';
                                    var lines = source.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g),
                                        out = [],
                                        section = '',
                                        inserted = false,
                                        i, line, m;
                                    for (i = 0; i < lines.length; i++) {
                                        line = lines[i];
                                        m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(trim(line));
                                        if (m) {
                                            section = trim(m[1]).toLowerCase();
                                            out.push(line);
                                            if (section === 'activeversion' && !inserted) {
                                                if (!/[\r\n]$/.test(line)) out.push(eol);
                                                out.push(entry.name + '=' + entry.progID + eol);
                                                inserted = true;
                                            }
                                        } else if (section !== 'activeversion' || !trim(line) || /^[;#]/.test(trim(line))) out.push(line);
                                    }
                                    if (!inserted) {
                                        if (source && !/[\r\n]$/.test(source)) out.push(eol);
                                        out.push('[ActiveVersion]' + eol + entry.name + '=' + entry.progID + eol);
                                    }
                                    return {
                                        file: versions.file,
                                        before: before,
                                        text: out.join('')
                                    };
                                }

                                /**
                                 * Проверяет принадлежность контекста текущей публикации и готовит глобальный и локальный INI из values. Если
                                 * доступен список версий, добавляет изменение [ActiveVersion] и записывает все подготовленные файлы одним
                                 * writeBatch; после успеха обновляет context.values.
                                 */
                                function save(context, values, versions, versionIndex, latexCharacterStyle, latexDelimiter) {
                                    if (OWNER !== 'Dialog') fail('Only MT-Dialog can save common settings',
                                        'Общие настройки сохраняет только MT-Dialog');
                                    var localFolder = documentFolder(context.document), localFile = iniIn(localFolder);
                                    requireSeparateLocalSettings(context.folder, localFolder, context.globalFile, localFile);
                                    if (!sameFile(localFile, context.documentFile))
                                        fail('Invalid settings destination', 'Неверный путь настроек');
                                    var globalDoc = read(context.globalFile),
                                        localDoc = read(localFile);
                                    merge(globalDoc, defaults(), context.globalFile);
                                    merge(localDoc, defaults(), localFile, true);
                                    // Первый локальный INI наследует также неизвестные ключи глобального файла.
                                    var items = [{
                                        file: context.globalFile,
                                        before: globalDoc ? globalDoc.raw : null,
                                        text: format(values, globalLines(globalDoc))
                                    }, {
                                        file: localFile,
                                        before: localDoc ? localDoc.raw : null,
                                        text: format(values, localDoc || globalDoc, true, latexCharacterStyle, latexDelimiter)
                                    }];
                                    var changedVersion = versions ? versionChange(versions, versionIndex) : null;
                                    if (changedVersion) items.push(changedVersion);
                                    writeBatch(items);
                                    context.values = copy(values);
                                    MTJournal.reloadPolicy();
                                    MTUI.configureNotifications(context.values, context.folder, context.document);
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
                                    loadVersions: loadVersions,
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

                        $.localize = true;
                        var myParentFolder = MTDialogScriptFolder.fullName;
                        var MTSettingsContext = MTSettings.load(myParentFolder, dialogDocument);

                        var idVersions = null,
                            idVersionsError = '';
                        try {
                            idVersions = MTSettings.loadVersions(MTSettingsContext);
                        } catch (versionReadError) {
                            
                            MTJournal.error('DIALOG_READ_VERSIONS', versionReadError);
                            idVersionsError = errorInfo(versionReadError);
                        }
                        myIniFile = MTSettingsContext.globalFile;
                        myIniFileWork = MTSettingsContext.documentFile;
                        myPath = MTSettingsContext.values.myPath;
                        myBLS = String(MTSettingsContext.values.myBLS);
                        myAlfaFormula = String(MTSettingsContext.values.myAlfaFormula);
                        myBetaFormula = String(MTSettingsContext.values.myBetaFormula);
                        myLeadingFlag = MTSettingsContext.values.myLeadingFlag;
                        myScaleFormula = String(MTSettingsContext.values.myScaleFormula);
                        myScaleFlag = MTSettingsContext.values.myScaleFlag;
                        myCP = MTSettingsContext.values.myCP;
                        myDoubleFlag = MTSettingsContext.values.myDoubleFlag;
                        myContinueFlag = MTSettingsContext.values.myContinueFlag;
                        myDopShiftingFlag = MTSettingsContext.values.myDopShiftingFlag;
                        myDopShifting = String(MTSettingsContext.values.myDopShifting);
                        myTransactionFlag = MTSettingsContext.values.myTransactionFlag;
                        myCompType = MTSettingsContext.values.myCompType;
                        myLanguage = MTUI.language;
                        mySetPrefFile = MTSettingsContext.values.mySetPrefFile;
                        myEPS_WMF = MTSettingsContext.values.myEPS_WMF;
                        myOldSetPrefFile = MTSettingsContext.values.myOldSetPrefFile;
                        myDisableTextWrap = MTSettingsContext.values.myDisableTextWrap;
                        myLeadingFlag1 = String(myLeadingFlag);
                        myScaleFlag1 = String(myScaleFlag);
                        myCP1 = String(myCP);
                        myDoubleFlag1 = String(myDoubleFlag);
                        myContinueFlag1 = String(myContinueFlag);
                        myDopShiftingFlag1 = String(myDopShiftingFlag);
                        myTransactionFlag1 = String(myTransactionFlag);
                        dopBaseShift = Number(myBLS);
                        AlfaFormula = Number(myAlfaFormula);
                        BetaFormula = Number(myBetaFormula);
                        ScaleFormula = Number(myScaleFormula);
                        DopShifting = Number(myDopShifting);
                        $.locale = myLanguage === "Russian" ? "ru" : "en";

                        //AutoCheckUpdate(howDays);

                        // Подписи этого автономного окна берутся из локального MTDialogText.
                        var S_DopShift = MTDialogText.baseline;
                        var S_DopShift_Tip = MTDialogText.baselineTip;
                        var S_Unit = MTDialogText.pt;
                        var S_Unit1 = MTDialogText.autoPt;
                        var S_Unit2 = MTDialogText.percent;
                        var S_DopUp = MTDialogText.above;
                        var S_DopUp_Tip = MTDialogText.aboveTip;
                        var S_DopDown1 = MTDialogText.below;
                        var S_DopDown1_Tip = MTDialogText.belowTip;
                        var S_DopDown2 = MTDialogText.single;
                        var S_DopDown2_Tip = MTDialogText.singleTip;
                        var S_DopScale = MTDialogText.scale;
                        var S_DopScale_Tip = MTDialogText.scaleTip;
                        var S_BaseParam = MTDialogText.basic;
                        var S_AdditionalParam = MTDialogText.additional;
                        var S_Leading = MTDialogText.leading;
                        var S_Leading_Tip = MTDialogText.leadingTip;
                        var S_Doubling = MTDialogText.duplicates;
                        var S_Doubling_Tip = MTDialogText.duplicatesTip;
                        var S_Trans = MTDialogText.transitions;
                        var S_Trans_Tip = MTDialogText.transitionsTip;
                        var S_Continue = MTDialogText.gate;
                        var S_Continue_Tip = MTDialogText.gateTip;
                        var S_Progress = MTDialogText.progress;
                        var S_Progress_Tip = MTDialogText.progressTip;
                        var S_Info_Tip = MTDialogText.aboutTip;
                        var S_Pref_Tip = MTDialogText.prefTip;
                        var S_ClearPref_Tip = MTDialogText.clearPrefTip;

                        var logModes = ["DEBUG", "PERF", "WARNINGS", "ERRORS", "OFF"];
                        var win = new Window("dialog", 'MT-Script', [150, 115, 840, 820]);

                        win.engrusPanel = win.add("panel", [10, 5, 680, 40]);
                        win.engrusPanel.rdRus = win.engrusPanel.add("radiobutton", [20, 5, 150, 25], "Русский")
                        win.engrusPanel.rdEng = win.engrusPanel.add("radiobutton", [160, 5, 330, 25], "English")
                        if (myLanguage == "Russian") {
                            win.engrusPanel.rdRus.value = true;
                            $.locale = "ru"
                                    MTUI.setLanguage("Russian");
                        } else {
                            win.engrusPanel.rdEng.value = true;
                            $.locale = "en"
                                    MTUI.setLanguage("English");
                        }

                        win.bsPanel = win.add("panel", [10, 50, 680, 265], MTUI.localize(S_BaseParam));

                        win.bsPanel.stDopShift = win.bsPanel.add('statictext', [15, 15, 455, 40], MTUI.localize(S_DopShift))
                        win.bsPanel.stDopShift.helpTip = MTUI.localize(S_DopShift_Tip)
                        win.bsPanel.etDopShift = win.bsPanel.add('edittext', [460, 15, 515, 40], myBLS)
                        win.bsPanel.stDopShiftInf = win.bsPanel.add('statictext', [520, 15, 660, 40], MTUI.localize(S_Unit))

                        win.bsPanel.stDopUp = win.bsPanel.add('statictext', [15, 45, 455, 70], MTUI.localize(S_DopUp))
                        win.bsPanel.stDopUp.helpTip = MTUI.localize(S_DopUp_Tip)
                        win.bsPanel.etDopUp = win.bsPanel.add('edittext', [460, 45, 515, 70], myAlfaFormula)
                        win.bsPanel.stDopUpInf = win.bsPanel.add('statictext', [520, 45, 660, 70], MTUI.localize(S_Unit1))

                        win.bsPanel.stDopDown1 = win.bsPanel.add('statictext', [15, 75, 455, 100], MTUI.localize(S_DopDown1))
                        win.bsPanel.stDopDown1.helpTip = MTUI.localize(S_DopDown1_Tip)
                        win.bsPanel.etDopDown1 = win.bsPanel.add('edittext', [460, 75, 515, 100], myBetaFormula)
                        win.bsPanel.stDopDown1Inf = win.bsPanel.add('statictext', [520, 75, 660, 100], MTUI.localize(S_Unit))

                        win.bsPanel.chDopDown2 = win.bsPanel.add('checkbox', [15, 105, 455, 130], MTUI.localize(S_DopDown2))
                        win.bsPanel.chDopDown2.helpTip = MTUI.localize(S_DopDown2_Tip)
                        win.bsPanel.etDopDown2 = win.bsPanel.add('edittext', [460, 105, 515, 130], myDopShifting)
                        win.bsPanel.stDopDown2Inf = win.bsPanel.add('statictext', [520, 105, 660, 130], MTUI.localize(S_Unit))
                        win.bsPanel.chDopDown2.value = myDopShiftingFlag;

                        win.bsPanel.chDopScale = win.bsPanel.add('checkbox', [15, 135, 455, 160], MTUI.localize(S_DopScale))
                        win.bsPanel.chDopScale.helpTip = MTUI.localize(S_DopScale_Tip)
                        win.bsPanel.etDopScale = win.bsPanel.add('edittext', [460, 135, 515, 160], myScaleFormula)
                        win.bsPanel.stDopScaleInf = win.bsPanel.add('statictext', [520, 135, 660, 160], MTUI.localize(S_Unit2))
                        win.bsPanel.chDopScale.value = myScaleFlag;
                        win.bsPanel.chNoWrap = win.bsPanel.add('checkbox', [15, 170, 660, 195], MTUI.localize(MTDialogText.noWrap));
                        win.bsPanel.chNoWrap.helpTip = MTUI.localize(MTDialogText.noWrapTip);
                        win.bsPanel.chNoWrap.value = myDisableTextWrap;

                        win.adPanel = win.add("panel", [10, 275, 680, 525], MTUI.localize(S_AdditionalParam));

                        win.adPanel.chLeading = win.adPanel.add('checkbox', [15, 15, 660, 40], MTUI.localize(S_Leading))
                        win.adPanel.chLeading.helpTip = MTUI.localize(S_Leading_Tip)
                        win.adPanel.chLeading.value = myLeadingFlag
                        if (myLeadingFlag) {
                            win.bsPanel.stDopUp.enabled = true
                            win.bsPanel.etDopUp.enabled = true
                            win.bsPanel.stDopUpInf.enabled = true
                        } else {
                            win.bsPanel.stDopUp.enabled = false
                            win.bsPanel.etDopUp.enabled = false
                            win.bsPanel.stDopUpInf.enabled = false
                        }

                        win.adPanel.chDoubling = win.adPanel.add('checkbox', [15, 45, 660, 70], MTUI.localize(S_Doubling))
                        win.adPanel.chDoubling.helpTip = MTUI.localize(S_Doubling_Tip)
                        win.adPanel.chDoubling.value = myDoubleFlag

                        win.adPanel.chTrans = win.adPanel.add('checkbox', [15, 75, 660, 100], MTUI.localize(S_Trans))
                        win.adPanel.chTrans.helpTip = MTUI.localize(S_Trans_Tip)
                        win.adPanel.chTrans.value = myTransactionFlag
                        if (myDopShiftingFlag) {
                            win.adPanel.chTrans.enabled = true
                        } else {
                            win.adPanel.chTrans.enabled = false
                        }

                        win.adPanel.chContinue = win.adPanel.add('checkbox', [15, 105, 660, 130], MTUI.localize(S_Continue))
                        win.adPanel.chContinue.helpTip = MTUI.localize(S_Continue_Tip)
                        win.adPanel.chContinue.value = myContinueFlag

                        win.adPanel.chProgress = win.adPanel.add('checkbox', [15, 135, 500, 160], MTUI.localize(S_Progress));
                        win.adPanel.chProgress.helpTip = MTUI.localize(S_Progress_Tip);
                        win.adPanel.chProgress.value = myCP;

                        win.adPanel.logLabel = win.adPanel.add('statictext', [15, 170, 330, 195], '');
                        win.adPanel.logMode = win.adPanel.add('dropdownlist', [335, 170, 655, 195], []);

                        function refreshPublicationLogChoice(mode) {
                            var list = win.adPanel.logMode;
                            if (!mode) mode = list.selection ? logModes[list.selection.index] : logModes[0];
                            win.adPanel.logLabel.text = MTUI.localize(MTDialogText.publicationLog);
                            win.adPanel.logLabel.helpTip = list.helpTip = MTUI.localize(MTDialogText.publicationLogTip);
                            list.removeAll();
                            var index = 0;
                            for (var i = 0; i < logModes.length; i++) {
                                list.add('item', MTUI.localize(MTDialogText.publicationLogChoices[logModes[i]]));
                                if (logModes[i] === mode) index = i;
                            }
                            list.selection = index;
                        }
                        refreshPublicationLogChoice(MTSettingsContext.values.myPublicationLogMode);

                        if (mySetPrefFile == '') {
                            var dopName = MTUI.localize(MTDialogText.none)
                        } else {
                            var dopName = File.decode(File(mySetPrefFile).name)
                        }
                        win.adPanel.PrefBtn = win.adPanel.add("button", [90, 205, 400, 230], MTUI.localize(MTDialogText.pref) + dopName);
                        win.adPanel.PrefBtn.helpTip = MTUI.localize(S_Pref_Tip)

                        win.adPanel.ClearPrefBtn = win.adPanel.add("button", [15, 205, 85, 230], MTUI.localize(MTDialogText.clearPref));
                        win.adPanel.ClearPrefBtn.helpTip = MTUI.localize(S_ClearPref_Tip)

                        win.adPanel.rdEPS = win.adPanel.add("radiobutton", [420, 210, 480, 235], "EPS");
                        win.adPanel.rdWMF = win.adPanel.add("radiobutton", [490, 210, 560, 235], "WMF");
                        win.adPanel.rdGIF = win.adPanel.add("radiobutton", [570, 210, 640, 235], "GIF");
                        if (myEPS_WMF == '.eps') {
                            win.adPanel.rdEPS.value = true;
                            win.adPanel.rdWMF.value = false;
                            win.adPanel.rdGIF.value = false;
                        } else if (myEPS_WMF == '.wmf') {
                            win.adPanel.rdEPS.value = false;
                            win.adPanel.rdWMF.value = true;;
                            win.adPanel.rdGIF.value = false;
                        } else if (myEPS_WMF == '.gif') {
                            win.adPanel.rdEPS.value = false;
                            win.adPanel.rdWMF.value = false;
                            win.adPanel.rdGIF.value = true;
                        }

                        win.idPanel = win.add('panel', [10, 535, 680, 595]);
                        win.idPanel.label = win.idPanel.add('statictext', [15, 5, 330, 27], MTUI.localize(MTDialogText.idVersion));
                        win.idPanel.versions = win.idPanel.add('dropdownlist', [335, 3, 655, 28], []);
                        win.idPanel.progID = win.idPanel.add('statictext', [15, 30, 655, 50], '');
                        if (idVersions) {
                            for (var versionIndex = 0; versionIndex < idVersions.entries.length; versionIndex++)
                                win.idPanel.versions.add('item', idVersions.entries[versionIndex].name);
                            if (idVersions.selected !== null) win.idPanel.versions.selection = idVersions.selected;
                        } else win.idPanel.versions.enabled = false;

                        /**
                         * Обновляет подпись выбора InDesign, показ ProgID и подсказки по текущему элементу выпадающего списка. При
                         * недоступном IDVersions.ini показывает причину через подсказку вместо записи или создания файла.
                         */
                        function RefreshVersionChoice() {
                            var selected = win.idPanel.versions.selection;
                            win.idPanel.label.text = MTUI.localize(MTDialogText.idVersion);
                            win.idPanel.progID.text = !idVersions ? MTUI.localize(MTDialogText.idUnavailable) :
                                (selected ? idVersions.entries[selected.index].progID : MTUI.localize(MTDialogText.idChoose));
                            win.idPanel.versions.helpTip = MTUI.localize(MTDialogText.idTip);
                            win.idPanel.progID.helpTip = idVersions ? idVersions.file.fsName : idVersionsError;
                        }
                        win.idPanel.versions.onChange = RefreshVersionChoice;
                        RefreshVersionChoice();

                        // Store each group and style name separately so names containing "/" remain unambiguous.
                        function collectLatexStyles(document) {
                            var styles = document.allCharacterStyles, noneId = document.characterStyles.item(0).id,
                                choices = [], i, j, style, parent, path, labels, tokens, name;
                            for (i = 0; i < styles.length; i++) {
                                style = styles[i];
                                if (style.isValid === false || style.id === noneId) continue;
                                path = [String(style.name)];
                                parent = style.parent;
                                while (parent && parent.constructor.name === 'CharacterStyleGroup') {
                                    path.unshift(String(parent.name));
                                    parent = parent.parent;
                                }
                                labels = [];
                                tokens = [];
                                for (j = 0; j < path.length; j++) {
                                    name = path[j];
                                    labels.push(/["›]|^\s|\s$/.test(name) ? '"' + name.replace(/"/g, '""') + '"' : name);
                                    tokens.push(encodeLatexStyleName(name));
                                }
                                choices.push({title: labels.join(' › '), token: tokens.join('/')});
                            }
                            return choices;
                        }

                        function encodeLatexStyleName(name) {
                            return encodeURIComponent(name).replace(/'/g, '%27');
                        }

                        function canonicalLatexStyleToken(value) {
                            var parts = value.split('/'), i;
                            try {
                                for (i = 0; i < parts.length; i++)
                                    parts[i] = encodeLatexStyleName(decodeURIComponent(parts[i]));
                                return parts.join('/');
                            } catch (invalidEncoding) { return ''; }
                        }

                        var latexStyles = collectLatexStyles(MTSettingsContext.document);
                        var savedLatexStyle = canonicalLatexStyleToken(
                            MTSettings.localValue(MTSettingsContext, 'MathType2Latex', 'CharacterStyle', ''));
                        var latexSelection = 0;
                        win.latexStyleLabel = win.add('statictext', [25, 605, 340, 630], '');
                        win.latexStyle = win.add('dropdownlist', [345, 600, 665, 625], []);
                        win.latexStyle.add('item', MTUI.localize(MTDialogText.latexStyleAutomatic));
                        for (var styleIndex = 0; styleIndex < latexStyles.length; styleIndex++) {
                            win.latexStyle.add('item', latexStyles[styleIndex].title);
                            if (latexStyles[styleIndex].token === savedLatexStyle) latexSelection = styleIndex + 1;
                        }
                        win.latexStyle.selection = latexSelection;

                        function refreshLatexStyleChoice() {
                            win.latexStyleLabel.text = MTUI.localize(MTDialogText.latexStyle);
                            win.latexStyle.items[0].text = MTUI.localize(MTDialogText.latexStyleAutomatic);
                            win.latexStyle.helpTip = MTUI.localize(MTDialogText.latexStyleTip);
                        }
                        refreshLatexStyleChoice();

                        var latexDelimiterOptions = [
                            ['Brackets', '\\[  \\]'],
                            ['Parentheses', '\\(  \\)'],
                            ['SingleDollar', '$  $']
                        ];
                        var savedLatexDelimiter = MTSettings.localValue(MTSettingsContext, 'Latex2MathType',
                            'Delimiter', '').replace(/^\s+|\s+$/g, '').toLowerCase();
                        var delimiterSelection = 0;
                        win.latexDelimiterLabel = win.add('statictext', [25, 632, 340, 655], '');
                        win.latexDelimiter = win.add('dropdownlist', [345, 630, 665, 655], []);
                        for (var delimiterIndex = 0; delimiterIndex < latexDelimiterOptions.length; delimiterIndex++) {
                            win.latexDelimiter.add('item', latexDelimiterOptions[delimiterIndex][1]);
                            if (latexDelimiterOptions[delimiterIndex][0].toLowerCase() === savedLatexDelimiter)
                                delimiterSelection = delimiterIndex;
                        }
                        win.latexDelimiter.selection = delimiterSelection;

                        function refreshLatexDelimiterChoice() {
                            win.latexDelimiterLabel.text = MTUI.localize(MTDialogText.latexDelimiter);
                            win.latexDelimiter.helpTip = MTUI.localize(MTDialogText.latexDelimiterTip);
                        }
                        refreshLatexDelimiterChoice();

                        var theYear = new Date().getFullYear();
                        win.InfoBtn = win.add("button", [20, 660, 180, 690], "\u00A9 V.Mikizil, " + theYear);
                        win.InfoBtn.helpTip = MTUI.localize(S_Info_Tip);

                        win.OkBtn = win.add("button", [380, 660, 520, 690], MTUI.localize(MTDialogText.ok), {
                            name: "ok"
                        });
                        win.CancelBtn = win.add("button", [540, 660, 680, 690], MTUI.localize(MTDialogText.cancel), {
                            name: "cancel"
                        });

                        // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                        win.engrusPanel.rdRus.onClick = win.engrusPanel.rdEng.onClick =
                            /**
                             * Общий обработчик переключателей русского и английского языка. Временно меняет $.locale, обновляет
                             * подписи/подсказки всех соответствующих элементов и кнопку preferences. Настройки на диск не пишет до OK;
                             * исходная локаль восстанавливается после закрытия Dialog.
                             */
                            function() {
                                if (win.engrusPanel.rdRus.value) {
                                    $.locale = "ru"
                                    MTUI.setLanguage("Russian");
                                }
                                if (win.engrusPanel.rdEng.value) {
                                    $.locale = "en"
                                    MTUI.setLanguage("English");
                                }

                                win.InfoBtn.helpTip = MTUI.localize(S_Info_Tip)

                                win.bsPanel.text = MTUI.localize(S_BaseParam)
                                win.adPanel.text = MTUI.localize(S_AdditionalParam)

                                win.bsPanel.stDopShift.text = MTUI.localize(S_DopShift)
                                win.bsPanel.stDopShift.helpTip = MTUI.localize(S_DopShift_Tip)
                                win.bsPanel.stDopShiftInf.text = MTUI.localize(S_Unit)

                                win.bsPanel.stDopUp.text = MTUI.localize(S_DopUp)
                                win.bsPanel.stDopUp.helpTip = MTUI.localize(S_DopUp_Tip)
                                win.bsPanel.stDopUpInf.text = MTUI.localize(S_Unit1)

                                win.bsPanel.stDopDown1.text = MTUI.localize(S_DopDown1)
                                win.bsPanel.stDopDown1.helpTip = MTUI.localize(S_DopDown1_Tip)
                                win.bsPanel.stDopDown1Inf.text = MTUI.localize(S_Unit)

                                win.bsPanel.chDopDown2.text = MTUI.localize(S_DopDown2)
                                win.bsPanel.chDopDown2.helpTip = MTUI.localize(S_DopDown2_Tip)
                                win.bsPanel.stDopDown2Inf.text = MTUI.localize(S_Unit)

                                win.bsPanel.chDopScale.text = MTUI.localize(S_DopScale)
                                win.bsPanel.chDopScale.helpTip = MTUI.localize(S_DopScale_Tip)
                                win.bsPanel.stDopScaleInf.text = MTUI.localize(S_Unit2)

                                win.adPanel.chLeading.text = MTUI.localize(S_Leading)
                                win.adPanel.chLeading.helpTip = MTUI.localize(S_Leading_Tip)

                                win.adPanel.chDoubling.text = MTUI.localize(S_Doubling)
                                win.adPanel.chDoubling.helpTip = MTUI.localize(S_Doubling_Tip)

                                win.adPanel.chTrans.text = MTUI.localize(S_Trans)
                                win.adPanel.chTrans.helpTip = MTUI.localize(S_Trans_Tip)

                                win.adPanel.chContinue.text = MTUI.localize(S_Continue)
                                win.adPanel.chContinue.helpTip = MTUI.localize(S_Continue_Tip)

                                win.adPanel.chProgress.text = MTUI.localize(S_Progress)
                                win.adPanel.chProgress.helpTip = MTUI.localize(S_Progress_Tip)

                                win.bsPanel.chNoWrap.text = MTUI.localize(MTDialogText.noWrap);
                                win.bsPanel.chNoWrap.helpTip = MTUI.localize(MTDialogText.noWrapTip);
                                win.adPanel.ClearPrefBtn.text = MTUI.localize(MTDialogText.clearPref);
                                win.adPanel.ClearPrefBtn.helpTip = MTUI.localize(S_ClearPref_Tip);
                                win.OkBtn.text = MTUI.localize(MTDialogText.ok);
                                win.CancelBtn.text = MTUI.localize(MTDialogText.cancel);
                                RefreshVersionChoice();
                                RefreshPreferenceButton();
                                refreshPublicationLogChoice();
                                refreshLatexStyleChoice();
                                refreshLatexDelimiterChoice();

                            }

                        // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                        /**
                         * Обновляет enabled полей Dialog согласно флажкам интерлиньяжа, масштаба и обтекания. При DisableTextWrap
                         * отключает зависимые нижние интервалы, сохраняя введённые значения для возможного обратного включения. Меняет
                         * доступность UI, а не настройки документа.
                         */
                        function RefreshEnabledControls() {
                            var wrap = !win.bsPanel.chNoWrap.value;
                            win.bsPanel.stDopUp.enabled = win.bsPanel.etDopUp.enabled = win.bsPanel.stDopUpInf.enabled = win.adPanel.chLeading.value;
                            win.bsPanel.stDopDown1.enabled = win.bsPanel.etDopDown1.enabled = win.bsPanel.stDopDown1Inf.enabled =
                                wrap;
                            win.bsPanel.chDopDown2.enabled = wrap;
                            win.bsPanel.etDopDown2.enabled = win.bsPanel.stDopDown2Inf.enabled = wrap && win.bsPanel.chDopDown2.value;
                            win.adPanel.chTrans.enabled = wrap && win.bsPanel.chDopDown2.value;
                            win.bsPanel.etDopScale.enabled = win.bsPanel.stDopScaleInf.enabled = win.bsPanel.chDopScale.value;
                        }
                        win.bsPanel.chNoWrap.onClick = win.bsPanel.chDopDown2.onClick =
                            win.bsPanel.chDopScale.onClick = win.adPanel.chLeading.onClick = RefreshEnabledControls;

                        win.adPanel.rdEPS.onClick = win.adPanel.rdWMF.onClick = win.adPanel.rdGIF.onClick =
                            /**
                             * Общий обработчик переключателей EPS, WMF и GIF: записывает расширение выбранного формата в myEPS_WMF.
                             * Сохранение и последующее преобразование выполняются отдельно; текущее нажатие не меняет файлов формул.
                             */
                            function() {
                                if (win.adPanel.rdEPS.value) {
                                    myEPS_WMF = '.eps'
                                }
                                if (win.adPanel.rdWMF.value) {
                                    myEPS_WMF = '.wmf'
                                }
                                if (win.adPanel.rdGIF.value) {
                                    myEPS_WMF = '.gif'
                                }
                            }

                        // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                        win.CancelBtn.onClick =
                            /**
                             * Закрывает окно настроек без кода успешного подтверждения. Содержимое полей не сохраняется; завершающая часть
                             * myMainDialog сообщает об отмене.
                             */
                            function() {
                                win.close();
                            }

                        // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                        win.OkBtn.onClick =
                            /**
                             * Собирает новую копию настроек из включённых полей Dialog, проверяя числа и положительный масштаб. Переносит
                             * флаги, язык, формат и preferences, затем сохраняет глобальный и локальный INI вместе с выбранной версией в
                             * IDVersions.ini одной процедурой MTSettings.save. При ошибке оставляет окно открытым и показывает причину;
                             * при успехе закрывает его с кодом 1.
                             */
                            function() {

                                var next = MTSettings.copy(MTSettingsContext.values);
                                var fields = [
                                    [win.bsPanel.etDopShift, "myBLS", S_DopShift],
                                    [win.bsPanel.etDopUp, "myAlfaFormula", S_DopUp],
                                    [win.bsPanel.etDopDown1, "myBetaFormula", S_DopDown1],
                                    [win.bsPanel.etDopDown2, "myDopShifting", S_DopDown2],
                                    [win.bsPanel.etDopScale, "myScaleFormula", S_DopScale]
                                ];
                                for (var i = 0; i < fields.length; i++) {
                                    if (!fields[i][0].enabled) continue;
                                    var value = MTSettings.number(fields[i][0].text);
                                    if (value === null || (fields[i][1] === "myScaleFormula" && value <= 0)) {
                                        
                                        MTJournal.write('WARN', 'DIALOG_VALIDATION', fields[i][1], 'Invalid numeric value');
                                        MTUI.alert(MTUI.localize(value !== null && value <= 0 && fields[i][1] === "myScaleFormula" ?
                                                MTDialogText.scaleError : MTDialogText.numberError) +
                                            "\n" + MTUI.localize(fields[i][2]), 'MT-Script', true);
                                        fields[i][0].active = true;
                                        return;
                                    }
                                    next[fields[i][1]] = value;
                                }
                                next.myLeadingFlag = win.adPanel.chLeading.value;
                                next.myScaleFlag = win.bsPanel.chDopScale.value;
                                next.myCP = win.adPanel.chProgress.value;
                                var selectedLogMode = win.adPanel.logMode.selection;
                                if (selectedLogMode) next.myPublicationLogMode = logModes[selectedLogMode.index];
                                next.myDoubleFlag = win.adPanel.chDoubling.value;
                                next.myContinueFlag = win.adPanel.chContinue.value;
                                next.myDopShiftingFlag = win.bsPanel.chDopDown2.value;
                                next.myTransactionFlag = win.adPanel.chTrans.value;
                                next.myDisableTextWrap = win.bsPanel.chNoWrap.value;
                                // Платформа определяется по хосту; ключ Platform сохранён для совместимости INI.
                                next.myCompType = File.fs === "Macintosh" ? "Mac" : "PC";
                                next.myLanguage = win.engrusPanel.rdRus.value ? "Russian" : "English";
                                next.mySetPrefFile = mySetPrefFile;
                                next.myOldSetPrefFile = myOldSetPrefFile;
                                next.myEPS_WMF = myEPS_WMF;
                                
                                try {
                                    var selectedVersion = win.idPanel.versions.selection;
                                    // Активный ProgID направляет обратный вызов MTGateCC.
                                    // Из настроек этого профиля нельзя переназначить его другой версии.
                                    if (idVersions && selectedVersion) {
                                        var selectedProgID = idVersions.entries[selectedVersion.index].progID;
                                        var matchesHost = MTGateProgIDMatches(selectedProgID, app.version);
                                        if (matchesHost === false || (externalGateKit && matchesHost !== true)) {
                                            throw Error(MTUI.text(
                                                'Select the InDesign version in which this dialog is open.',
                                                'Выберите версию InDesign, в которой открыто это окно.'));
                                        }
                                    }
                                    var selectedStyle = win.latexStyle.selection;
                                    var latexCharacterStyle = selectedStyle && selectedStyle.index > 0 ?
                                        latexStyles[selectedStyle.index - 1].token : '';
                                    var selectedDelimiter = win.latexDelimiter.selection;
                                    var latexDelimiter = latexDelimiterOptions[selectedDelimiter ? selectedDelimiter.index : 0][0];
                                    MTSettings.save(MTSettingsContext, next, idVersions, selectedVersion ? selectedVersion.index :
                                        null, latexCharacterStyle, latexDelimiter);
                                } catch (saveError) {
                                    
                                    MTJournal.error('DIALOG_SAVE', saveError);
                                    MTUI.alert(MTUI.localize(MTDialogText.fileError) + errorInfo(saveError), 'MT-Script', true);
                                    return;
                                }
                                win.close(1);
                            };

                        // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                        win.InfoBtn.onClick =
                            /**
                             * Показывает сведения об авторе и текущем годе в окне информации MT-Script. Не запускает регистрацию, EXE или
                             * сетевой запрос и не изменяет параметры.
                             */
                            function() {
                                MTUI.alert("MT-Script" + MessageCC + "\n\u00A9 V.Mikizil, " + new Date().getFullYear(), 'MT-Script');
                            }

                        // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //	

                        /**
                         * Обновляет подпись кнопки выбранного .eqp: длинное имя сокращает для отображения, полный путь сохраняет в
                         * подсказке. При отсутствии выбора показывает локализованное «не выбран»; реальное значение mySetPrefFile не
                         * сокращает.
                         */
                        function RefreshPreferenceButton() {
                            var name = mySetPrefFile ? File.decode(new File(mySetPrefFile).name) : MTUI.localize(MTDialogText.none);
                            win.adPanel.PrefBtn.text = MTUI.localize(MTDialogText.pref) + (name.length > 34 ? name.substr(0, 31) +
                                "..." : name);
                            win.adPanel.PrefBtn.helpTip = MTUI.localize(S_Pref_Tip) + (mySetPrefFile ? "\n" + mySetPrefFile : "");
                        }
                        win.adPanel.PrefBtn.onClick =
                            /**
                             * Открывает выбор .eqp с подходящим фильтром платформы, начиная с текущего либо последнего существующего
                             * файла. Подтверждённый путь записывает в mySetPrefFile и myOldSetPrefFile и обновляет кнопку. Отмена
                             * оставляет значения прежними; настройки сохраняются только при OK основного Dialog.
                             */
                            function() {
                                var current = mySetPrefFile ? new File(mySetPrefFile) : null;
                                var old = myOldSetPrefFile ? new File(myOldSetPrefFile) : null;
                                var prompt = MTUI.localize(MTDialogText.choosePref);
                                var filter = File.fs === "Windows" ? "MathType preferences:*.eqp" :
                                    /**
                                     * Фильтр выбора preferences на macOS: для объекта f разрешает папки и файлы с расширением .eqp без учёта
                                     * регистра. Возвращает Boolean для системного диалога, ничего не открывает и не изменяет.
                                     */
                                    function(f) {
                                        return f instanceof Folder || /\.eqp$/i.test(f.name);
                                    };
                                var selected;
                                if (current && current.exists) selected = current.openDlg(prompt, filter, false);
                                else if (old && old.exists) selected = old.openDlg(prompt, filter, false);
                                else selected = File.openDialog(prompt, filter, false);
                                if (selected) {
                                    mySetPrefFile = myOldSetPrefFile = selected.fsName;
                                    RefreshPreferenceButton();
                                }
                            };
                        win.adPanel.ClearPrefBtn.onClick =
                            /**
                             * Сбрасывает текущую настройку mySetPrefFile в пустую строку и обновляет кнопку preferences. Последний
                             * выбранный файл остаётся запомненным для повторного выбора; сам файл не удаляется.
                             */
                            function() {
                                mySetPrefFile = "";
                                RefreshPreferenceButton();
                            };

                        function logDialogHandler(name, handler) {
                            /**
                             * Выполняет исходный callback с прежними this/arguments и записывает его ошибку перед rethrow.
                             */
                            return function() {

                                try {
                                    return handler.apply(this, arguments);
                                } catch (handlerError) {
                                    
                                    MTJournal.error('DIALOG_UI_' + name, handlerError);
                                    throw handlerError;
                                }
                            };
                        }

                        function logDialogCallbacks() {
                            try {
                                var callbacks = [
                                    [win.idPanel.versions, 'onChange', 'Version'],
                                    [win.engrusPanel.rdRus, 'onClick', 'Russian'],
                                    [win.engrusPanel.rdEng, 'onClick', 'English'],
                                    [win.bsPanel.chNoWrap, 'onClick', 'DisableTextWrap'],
                                    [win.bsPanel.chDopDown2, 'onClick', 'SingleLineSpace'],
                                    [win.bsPanel.chDopScale, 'onClick', 'Scale'],
                                    [win.adPanel.chLeading, 'onClick', 'Leading'],
                                    [win.adPanel.rdEPS, 'onClick', 'EPS'],
                                    [win.adPanel.rdWMF, 'onClick', 'WMF'],
                                    [win.adPanel.rdGIF, 'onClick', 'GIF'],
                                    [win.CancelBtn, 'onClick', 'Cancel'],
                                    [win.OkBtn, 'onClick', 'OK'],
                                    [win.InfoBtn, 'onClick', 'About'],
                                    [win.adPanel.PrefBtn, 'onClick', 'Preferences'],
                                    [win.adPanel.ClearPrefBtn, 'onClick', 'ClearPreferences']
                                ];
                                for (var i = 0; i < callbacks.length; i++) {
                                    var entry = callbacks[i];
                                    entry[0][entry[1]] = logDialogHandler(entry[2], entry[0][entry[1]]);
                                }
                            } catch (LogError) {
                                
                            }
                        }

                        logDialogCallbacks();
                        win.defaultElement = win.OkBtn;
                        win.cancelElement = win.CancelBtn;
                        RefreshPreferenceButton();
                        RefreshEnabledControls();
                        try {
                            win.center();
                            var result = win.show();
                            MTJournal.write(result === 1 ? 'OK' : 'CANCEL', 'DIALOG_RESULT', '', result);
                            MTUI.alert(result === 1 ? MTUI.localize({
                                en: 'Global and local preferences saved.',
                                ru: 'Глобальные и локальные настройки сохранены.'
                            }) : MTUI.localize({
                                en: 'Cancelled. Preferences were not saved.',
                                ru: 'Отменено. Настройки не сохранены.'
                            }), 'MT-Script', false, result === 1 ? 'success' : 'info');
                        } finally {
                            $.locale = originalLocale;
                            $.localize = originalLocalize;
                        }

                    }

                    // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                    /** Берёт полную папку выполняемого MT-Dialog, включая имя папки комплекта. */
                    function myGetScriptPath() {
                        var scriptPath = String($.fileName || '');
                        if (!scriptPath)
                            throw MTUI.prefix(Error('Не удалось определить файл MT-Dialog. Запустите его из палитры Скрипты.'), 'Unable to determine the MT-Dialog file. Run it from the Scripts panel.', 'Не удалось определить файл MT-Dialog. Запустите его из палитры Скрипты.');
                        var scriptFile = new File(scriptPath);
                        if (!scriptFile.exists || !scriptFile.parent.exists)
                            throw MTUI.prefix(Error('Файл или папка MT-Dialog не существует: ' + scriptFile.fsName), 'The MT-Dialog file or folder does not exist: ', 'Файл или папка MT-Dialog не существует: ');
                        return scriptFile.parent;
                    }

                    // Оба автономных входа, MT-Start и MT-Dialog, получают один путь к INI.
                    // Файлы хранятся в профиле InDesign, включая локаль, а не в общем APPDATA.
                    function MTStartPathKey(folder) {
                        var path = String(folder.fsName).replace(/\\/g, '/').replace(/\/+$/, '');
                        return Folder.fs === 'Windows' ? path.toLowerCase() : path;
                    }


                    function MTStartProfile(roaming) {
                        var adobeRoot;
                        if (Folder.fs === 'Windows') {
                            if (!roaming || !roaming.exists) {
                                throw Error(MTUI.text('The user roaming-data folder is unavailable.',
                                    'Папка данных пользователя Roaming недоступна.'));
                            }
                            adobeRoot = new Folder(roaming.fullName + '/Adobe/InDesign');
                        } else {
                            adobeRoot = new Folder('~/Library/Preferences/Adobe InDesign');
                        }

                        var location = app.scriptPreferences.scriptsFolder;
                        if (!location || !location.fullName) {
                            throw Error(MTUI.text('InDesign did not return a user Scripts folder.',
                                'InDesign не вернул пользовательскую папку Scripts.'));
                        }
                        var scripts = new Folder(location.fullName);
                        if (/^Scripts Panel$/i.test(Folder.decode(scripts.name))) scripts = scripts.parent;

                        // Стандартные профили содержат каталог локали. Допускается и профиль,
                        // в котором InDesign вернул Scripts непосредственно внутри Version X.Y.
                        var locale = scripts && scripts.parent;
                        var version = locale;
                        var versionPattern = /^Version [0-9]+\.[0-9]+$/i;
                        if (version && versionPattern.test(Folder.decode(version.name))) locale = null;
                        else version = locale && locale.parent;

                        var rootKey = MTStartPathKey(adobeRoot);
                        if (!scripts || !scripts.exists || !/^Scripts$/i.test(Folder.decode(scripts.name)) ||
                                !version || !version.parent || !versionPattern.test(Folder.decode(version.name)) ||
                                (locale && !/^[a-z]{2,3}_[a-z]{2,3}$/i.test(Folder.decode(locale.name))) ||
                                MTStartPathKey(version.parent) !== rootKey) {
                            throw Error(MTUI.text('InDesign did not return its user profile Scripts folder: ',
                                'InDesign не вернул папку Scripts своего пользовательского профиля: ') + location.fullName);
                        }
                        return {
                            scripts: scripts,
                            rootPrefix: rootKey + '/',
                            version: MTStartPathKey(version).substring(rootKey.length + 1),
                            locale: locale ? MTStartPathKey(locale).substring(MTStartPathKey(version).length + 1) : ''
                        };
                    }


                    /** Внешние папки разрешены. Если путь проходит через другой профиль Adobe, останавливаем запуск. */
                    function MTCheckStartPackage(folder, profile) {
                        var path = MTStartPathKey(folder);
                        var foreignProfile;
                        if (path.indexOf(profile.rootPrefix) === 0) {
                            var parts = path.substring(profile.rootPrefix.length).split('/');
                            if (!/^Version [0-9]+\.[0-9]+$/i.test(parts[0])) return;
                            var anotherLocale = parts.length > 1 && /^[a-z]{2,3}_[a-z]{2,3}$/i.test(parts[1]) &&
                                parts[1] !== profile.locale;
                            foreignProfile = parts[0] !== profile.version || anotherLocale;
                        } else {
                            // Узнаваемый профиль другого пользователя тоже нельзя привязать к текущему.
                            foreignProfile = /\/AppData\/Roaming\/Adobe\/InDesign\/Version [0-9]+\.[0-9]+(?:\/|$)/i.test(path) ||
                                /\/Users\/[^\/]+\/Library\/Preferences\/Adobe InDesign\/Version [0-9]+\.[0-9]+(?:\/|$)/i.test(path);
                        }
                        if (foreignProfile) {
                            throw Error(MTUI.text('The script folder belongs to a different InDesign profile: ',
                                'Папка скриптов принадлежит другому профилю InDesign: ') + folder.fsName);
                        }
                    }

                    /** Регистрирует путь в UTF-8, сохраняя прежний INI до проверки записи. */
                    function MTWriteStartPath(scriptFolder) {
                        var profile = MTStartProfile(Folder.userData);
                        var scriptPath = scriptFolder && scriptFolder.fsName;
                        if (!scriptPath || /[\r\n\x00]/.test(scriptPath) || !scriptFolder.exists)
                            throw MTUI.prefix(Error('Недопустимый путь папки MT-Dialog: ' + scriptPath),
                                'Invalid MT-Dialog folder path: ', 'Недопустимый путь папки MT-Dialog: ');
                        MTCheckStartPackage(scriptFolder, profile);
                        var file = new File(profile.scripts.fullName + '/mt-start.ini');
                        var bytes = '\xEF\xBB\xBF' + unescape(encodeURIComponent(
                            '[MT-Script]\r\nScriptsPath=' + scriptPath + '\r\n'));
                        if (bytes.length > 128 * 1024) throw Error('mt-start.ini exceeds 128 KiB');
                        MTInstallStartIni(file, bytes);
                        MTJournal.write('OK', 'START_PATH_WRITE', file.fsName, scriptPath);
                    }

                    function MTInstallStartIni(file, bytes) {
                        var path = file.fullName, temporary, previous, suffix, attempt;
                        var temporaryPath, previousPath, moved = false;
                        var existing = new File(path);
                        if (existing.exists && existing.length === bytes.length) {
                            try { if (MTReadStartIniBytes(existing, bytes.length) === bytes) return; }
                            catch (ignoredRead) {}
                        }
                        for (attempt = 0; attempt < 8; attempt++) {
                            suffix = '-' + new Date().getTime() + '-' +
                                Math.floor(Math.random() * 2147483647) + '-' + attempt;
                            temporaryPath = path + '.mt-start-tmp' + suffix;
                            previousPath = path + '.mt-start-backup' + suffix;
                            temporary = new File(temporaryPath);
                            previous = new File(previousPath);
                            if (!temporary.exists && !previous.exists &&
                                    !new Folder(temporaryPath).exists && !new Folder(previousPath).exists) break;
                        }
                        if (attempt === 8) throw Error('Cannot reserve a temporary mt-start.ini path: ' + file.fsName);
                        try {
                            temporary.encoding = 'BINARY';
                            if (!temporary.open('w')) throw Error(temporary.fsName + ': ' + temporary.error);
                            try {
                                temporary.encoding = 'BINARY';
                                if (!temporary.write(bytes) || temporary.error)
                                    throw Error(temporary.fsName + ': ' + (temporary.error || 'write failed'));
                            } finally {
                                if (!temporary.close()) throw Error(temporary.fsName + ': ' + (temporary.error || 'close failed'));
                            }
                            if (MTReadStartIniBytes(new File(temporaryPath), bytes.length) !== bytes)
                                throw Error('mt-start.ini staging verification failed: ' + temporary.fsName);
                            existing = new File(path);
                            if (existing.exists) {
                                if (!existing.rename(File.decode(previous.name)))
                                    throw Error(file.fsName + ': ' + (existing.error || 'backup rename failed'));
                                moved = true;
                            }
                            if (new File(path).exists || !new File(temporaryPath).rename(File.decode(file.name)))
                                throw Error('Unable to install mt-start.ini: ' + file.fsName);
                        } catch (error) {
                            if (moved) {
                                var restored = false;
                                try {
                                    restored = !new File(path).exists && new File(previousPath).rename(File.decode(file.name));
                                } catch (ignoredRestore) {}
                                if (!restored)
                                    throw Error(String(error) + '\n' + MTUI.text('Previous INI retained: ',
                                        'Прежний INI сохранён: ') + new File(previousPath).fsName);
                            }
                            throw error;
                        } finally {
                            try {
                                var leftover = new File(temporaryPath);
                                if (leftover.exists && !leftover.remove())
                                    MTJournal.write('WARN', 'START_PATH_STAGE_CLEANUP', leftover.fsName, leftover.error);
                            } catch (ignoredCleanup) {}
                        }
                        if (moved) {
                            try {
                                var saved = new File(previousPath);
                                if (!saved.remove())
                                    MTJournal.write('WARN', 'START_PATH_BACKUP_RETAINED', new File(previousPath).fsName, '');
                            } catch (backupError) {
                                MTJournal.write('WARN', 'START_PATH_BACKUP_RETAINED', new File(previousPath).fsName, String(backupError));
                            }
                        }
                    }

                    function MTReadStartIniBytes(file, length) {
                        file.encoding = 'BINARY';
                        if (!file.open('r')) throw Error(file.fsName + ': ' + file.error);
                        try {
                            file.encoding = 'BINARY';
                            if (!file.seek(0, 0)) throw Error(file.fsName + ': ' + file.error);
                            var content = file.read(length + 1);
                            if (file.error || content.length !== length || file.length !== length)
                                throw Error(file.fsName + ': ' + (file.error || 'incomplete read'));
                            return content;
                        } finally {
                            if (!file.close()) throw Error(file.fsName + ': ' + (file.error || 'close failed'));
                        }
                    }

                    // +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ //

                })();
        } catch (LogUnhandled) {
            MTJournal.error('UNHANDLED_SCRIPT', LogUnhandled);
            throw LogUnhandled;
        } finally {
            MTJournal.finish();
        }
    }).call(this, typeof arguments !== 'undefined' ? arguments : []);

