/* Place in InDesign's Scripts/Startup Scripts. Run MTFileTools.exe once first.
 * Starts the resident EXE and exits; it does not hold an InDesign script engine.
 */
#target "InDesign"

(function () {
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
    var MTUI = MTCreateUI(null);
    var scriptFolder = new File($.fileName).parent, kit = scriptFolder, kitError = null;
    if (/^Startup Scripts$/i.test(File.decode(scriptFolder.name))) {
        var scripts = scriptFolder.parent;
        try {
            var current = app.scriptPreferences.scriptsFolder;
            if (current && current.fullName) scripts = current;
        } catch (unavailable) {}
        if (/^Scripts Panel$/i.test(File.decode(scripts.name))) scripts = scripts.parent;
        kit = new Folder(scripts.fullName + '/Scripts Panel/MT-Script');
        MTUI.loadFolder(kit);
        var pointer = new File(scripts.fullName + '/mt-start.ini');
        if (pointer.exists) {
            try { kit = readKit(pointer); }
            catch (error) { kitError = error; }
        }
    }
    MTUI.loadFolder(kit);

    function MTStartPathKey(folder) {
        var path = String(folder.fsName).replace(/\\/g, '/').replace(/\/+$/, '');
        return Folder.fs === 'Windows' ? path.toLowerCase() : path;
    }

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

    function readKit(pointer) {
        var sizeLimit = 128 * 1024, value;
        if (pointer.length > sizeLimit)
            throw Error(MTUI.text('mt-start.ini is too large.', 'Слишком большой файл mt-start.ini.'));
        pointer.encoding = 'UTF-8';
        if (!pointer.open('r')) throw Error(pointer.error || pointer.fsName);
        try {
            pointer.encoding = 'UTF-8';
            if (!pointer.seek(0, 0)) throw Error(pointer.error || pointer.fsName);
            value = pointer.read(sizeLimit + 1);
            if (pointer.error || !pointer.eof || value.length > sizeLimit)
                throw Error(pointer.error || pointer.fsName);
        } finally { if (!pointer.close()) throw Error(pointer.error || pointer.fsName); }
        value = MTParseStartIni(value);
        if (!/^(?:[A-Za-z]:[\\\/]|[\\\/]{2}[^\\\/]+[\\\/][^\\\/]+|\/)/.test(value))
            throw Error(MTUI.text('Invalid script folder in mt-start.ini.', 'Некорректный путь к папке скриптов в mt-start.ini.'));
        var folder = new Folder(value.replace(/%/g, '%25'));
        if (!folder.exists)
            throw Error(MTUI.text('Script folder not found: ', 'Папка скриптов не найдена: ') + value);
        var root = new Folder(Folder.userData.fullName + '/Adobe/InDesign');
        var locale = scripts.parent, version = locale;
        if (/^Version [0-9]+\.[0-9]+$/i.test(File.decode(locale.name))) locale = null;
        else version = locale.parent;
        var rootKey = MTStartPathKey(root);
        MTCheckStartPackage(folder, {
            rootPrefix: rootKey + '/',
            version: MTStartPathKey(version).substring(rootKey.length + 1),
            locale: locale ? MTStartPathKey(locale).substring(MTStartPathKey(version).length + 1) : ''
        });
        return folder;
    }
    function MTParseStartIni(content) {
        var lines = content.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
        var section = '', value = null, i, line, match, pos, key;
        if (/\x00/.test(content))
            throw Error(MTUI.localize({en: 'mt-start.ini contains a NUL character.', ru: 'Файл mt-start.ini содержит нулевой символ.'}));
        for (i = 0; i < lines.length; i++) {
            line = lines[i].replace(/^[ \t]+|[ \t]+$/g, '');
            if (!line || /^[;#]/.test(line)) continue;
            match = /^\[([^\]]+)\][ \t]*(?:[;#].*)?$/.exec(line);
            if (match) { section = match[1].replace(/^[ \t]+|[ \t]+$/g, '').toLowerCase(); continue; }
            pos = line.indexOf('=');
            if (!section || line.charAt(0) === '[' || pos <= 0)
                throw Error(MTUI.localize({en: 'Invalid INI line in mt-start.ini: ', ru: 'Некорректная строка INI в mt-start.ini: '}) + (i + 1));
            key = line.substring(0, pos).replace(/^[ \t]+|[ \t]+$/g, '').toLowerCase();
            if (section !== 'mt-script' || key !== 'scriptspath') continue;
            if (value !== null)
                throw Error(MTUI.localize({en: 'Duplicate ScriptsPath in [MT-Script].', ru: 'Ключ ScriptsPath в секции [MT-Script] указан более одного раза.'}));
            value = line.substring(pos + 1).replace(/^[ \t]+|[ \t]+$/g, '');
        }
        if (value === null || value === '')
            throw Error(MTUI.localize({en: 'mt-start.ini must contain a nonempty ScriptsPath in [MT-Script].', ru: 'В mt-start.ini необходим непустой ScriptsPath в секции [MT-Script].'}));
        return value;
    }

    var appdata = $.getenv('APPDATA');
    var base = appdata ? appdata.replace(/%/g, '%25') : Folder.userData.fullName;
    var ini = new File(base + '/MTFileTools/MTFileTools.ini'), exePath, opened = false;
    try {
        if (!ini.exists) {
            var legacyIni = new File(base + '/MTGateCC/MTFileTools.ini');
            if (!legacyIni.exists) throw MTUI.prefix(new Error('Сначала запустите MTFileTools.exe один раз для создания настроек.'), 'Run MTFileTools.exe once first to create its settings.', 'Сначала запустите MTFileTools.exe один раз для создания настроек.');
            ini = legacyIni;
        }
        if (!ini.open('r')) throw MTUI.prefix(new Error(ini.error || 'Не удалось открыть настройки.'), 'Unable to open the settings.', 'Не удалось открыть настройки.');
        opened = true;
        // File.open may choose the system encoding for a UTF-8 INI without a BOM.
        if (!/^(?:UCS-?[24]|UTF-?(?:16|32))/i.test(ini.encoding)) ini.encoding = 'UTF-8';
        var text = ini.read(), readError = ini.error, closed = ini.close();
        opened = false;
        if (readError || !closed) throw MTUI.prefix(new Error(readError || 'Ошибка закрытия настроек.'), 'Unable to close the settings.', 'Ошибка закрытия настроек.');
        var lines = text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/), section = '', i, m;
        for (i = 0; i < lines.length; i++) {
            m = /^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(lines[i]);
            if (m) { section = m[1].replace(/^\s+|\s+$/g, '').toLowerCase(); continue; }
            if (section === 'client') {
                m = /^\s*ExePath\s*=\s*(.*?)\s*$/i.exec(lines[i]);
                if (m) {
                    exePath = m[1];
                    var quote = exePath.charAt(0);
                    if (exePath.length > 1 && (quote === '"' || quote === "'") &&
                        exePath.charAt(exePath.length - 1) === quote)
                        exePath = exePath.substring(1, exePath.length - 1).replace(/^\s+|\s+$/g, '');
                    break;
                }
            }
        }
        var exe = exePath ? new File(exePath.replace(/%/g, '%25')) : null;
        if (!exe || !exe.exists) {
            if (kitError) throw kitError;
            var bundled = new File(kit.fullName + '/MTGateCC/MTFileTools.exe');
            if (bundled.exists) exe = bundled;
        }
        if (!exe) throw MTUI.prefix(new Error('Нет [Client] ExePath в ' + ini.fsName), 'Missing [Client] ExePath in ', 'Нет [Client] ExePath в ');
        if (new File(exe.parent.parent.fullName + '/mtscript.ini').exists)
            MTUI.loadFolder(exe.parent.parent);
        if (!exe.exists || !exe.execute()) throw MTUI.prefix(new Error('Не удалось запустить ' + exe.fsName), 'Unable to start ', 'Не удалось запустить ');
    } catch (e) {
        if (opened) { try { ini.close(); } catch (ignored) {} }
        MTUI.alert('MTFileTools: ' + MTUI.errorText(e) + MTUI.text('\nSettings: ', '\nНастройки: ') + ini.fsName, 'MT-Script', true);
    }
})();
