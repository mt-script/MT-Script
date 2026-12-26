/**
 * MT-NewEqProcess — приём и применение результата NewEquation, протокол 1.
 * Сопоставляет MTGate.ini с сохранённым контекстом движка MTEditEqAsync,
 * проверяет файл MathType и резервное место, размещает и оформляет формулу.
 * Замена исходного текста начинается после первичного оформления.
 * Квитанция в памяти исключает повторное размещение при повторном callback.
 * Подробный порядок действий и структура обмена описаны в конце файла.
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
    function notificationType(status) {
        if (status === 'Failed' || status === 'LaunchFailed') return 'error';
        if (status === 'Warning' || status === 'Partial') return 'warning';
        if (status === 'Succeeded') return 'success';
        return 'info';
    }
    api.configureNotifications = configureNotifications;
    api.notify = notify; api.notificationType = notificationType;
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
            // Cached receipts may have been assembled while another UI language was selected.
            // Register complete displayed lines; cached/protocol/log text remains untouched.
            var summaries = [
                ["The request belongs to another InDesign session. Run the handler in the original instance. After restarting InDesign, retain the equation file and place it manually; remove the empty placeholders.", "Запрос относится к другому сеансу InDesign. Запустите обработчик в исходном экземпляре. После перезапуска InDesign сохраните файл формулы и разместите его вручную; удалите пустые служебные фреймы."],
                ["Above-line/custom anchor: existing position, Space After and text leading were preserved; inline baseline alignment was skipped.", "Размещение над строкой/произвольная привязка: положение, интервал после объекта и интерлиньяж сохранены; строчное выравнивание базовой линии не применялось."],
                ["MTGate has not written a final result. The insertion location remains reserved; no equation was placed.", "MTGate ещё не записал окончательный результат. Место вставки остаётся зарезервированным; формула не размещена."],
                ["Scale and wrap were applied. A group containing several graphics cannot be aligned as one equation.", "Масштаб и обтекание применены. Группу с несколькими изображениями нельзя выровнять как единую формулу."],
                ["MTGate did not complete creation. No equation was placed; the original text was preserved.", "MTGate не завершил создание. Формула не размещена; исходный текст сохранён."],
                ["The selected text or its objects changed while MathType was open. The text was preserved.", "Пока MathType был открыт, выделенный текст или его объекты изменились. Текст сохранён."],
                ["No text anchor: baseline and text leading do not apply to a page equation.", "У формулы нет привязки к тексту: базовая линия и интерлиньяж текста к ней неприменимы."],
                ["Resolve the INI write error and retry this handler; no placement will be repeated.", "Устраните ошибку записи INI и повторите обработчик; повторного размещения не будет."],
                ["The original document is unavailable or the frame was moved to another document.", "Исходная публикация недоступна либо фрейм перенесён в другую публикацию."],
                ["More than one graphic shares this frame; individual alignment is ambiguous.", "В одном фрейме несколько изображений: индивидуальное выравнивание неоднозначно."],
                ["Baseline metadata is unavailable; the existing anchor offset was preserved.", "Данные базовой линии недоступны; существующий сдвиг привязки сохранён."],
                ["This request has already been processed. No document changes were repeated.", "Этот запрос уже обработан. Изменения документа не повторялись."],
                ["Result.EquationPath differs from the requested file. Nothing was placed.", "Result.EquationPath отличается от запрошенного файла. Ничего не размещено."],
                ["The placed equation was retained. Check it before making further changes.", "Размещённая формула сохранена. Проверьте её перед дальнейшими изменениями."],
                ["The equation was placed, but some layout operations failed.", "Формула размещена, но часть операций выравнивания завершилась ошибкой."],
                ["The created file is not a MathType equation in the requested format. ", "Созданный файл не является формулой MathType запрошенного формата. "],
                ["MTGate created the equation, but InDesign processing failed.", "MTGate создал формулу, но обработка в InDesign завершилась ошибкой."],
                ["The partial placement was removed; the original text was preserved.", "Незавершённое размещение удалено; исходный текст сохранён."],
                ["The original insertion context is unavailable. Nothing was placed.", "Контекст исходного места вставки недоступен. Ничего не размещено."],
                ["MTGate reported success without Created=1. No equation was placed.", "MTGate сообщил об успехе без Created=1. Формула не размещена."],
                ["This callback belongs to an older request. Nothing was processed.", "Этот вызов относится к другому запросу. Ничего не обработано."],
                ["The selected structure is too large to track safely.", "Выделенная структура слишком велика для надёжного отслеживания."],
                ["The original document or reserved frame was closed or removed.", "Исходная публикация закрыта либо резервный фрейм удалён."],
                ["Baseline metadata could not be read; it was ignored. ", "Не удалось прочитать метаданные базовой линии; они пропущены. "],
                ["The frame contains user content; it was retained.", "Во фрейме есть пользовательское содержимое; фрейм сохранён."],
                ["Final status delivery failed; retry the handler.", "Не удалось повторить запись статуса; повторите обработчик."],
                ["The new equation was placed and formatted successfully.", "Новая формула успешно размещена и выровнена."],
                ["The selected text was removed or the boundaries moved.", "Выделенный текст удалён либо его границы перемещены."],
                ["The placed link does not match the requested file.", "Размещённая связь не соответствует запрошенному файлу."],
                ["The request is already complete. Nothing was repeated.", "Запрос уже завершён. Действия не повторялись."],
                ["The request changed; its result was not overwritten.", "Запрос изменился; его результат не перезаписан."],
                ["The anchored group now contains other graphics.", "В привязанной группе теперь есть другие изображения."],
                ["The result identifiers do not match the request.", "Идентификаторы результата не соответствуют запросу."],
                ["Pending document/path mismatch", "Публикация или путь ожидающего запроса не совпадает"],
                ["Cannot determine GIF vertical resolution.", "Не удалось определить вертикальное разрешение GIF."],
                ["Placement did not produce exactly one graphic.", "При размещении не получено ровно одно изображение."],
                ["MTGate supplied no explanation in Result.Message.", "MTGate не передал объяснение в Result.Message."],
                ["Run the handler from the original script folder.", "Запустите обработчик из исходной папки скриптов."],
                ["The frame was moved to another text container.", "Фрейм перенесён в другой текстовый контейнер."],
                ["An INI value contains a line break or NUL.", "Значение INI содержит перевод строки или NUL."],
                ["The frame type has changed; it was retained.", "Тип фрейма изменён; фрейм сохранён."],
                ["Initial equation layout did not complete.", "Первичное выравнивание формулы не завершено."],
                ["The recorded insertion context was changed.", "Записанный контекст вставки изменён."],
                ["The original text container is unavailable.", "Исходный текстовый контейнер недоступен."],
                ["The start marker changed before cleanup.", "Начальный маркер изменился перед удалением."],
                ["Unsupported MTGate protocol.", "Не поддерживается версия протокола MTGate."],
                ["Unable to determine the equation document.", "Не удалось определить публикацию формулы."],
                ["Invalid text selection boundaries.", "Некорректные границы выделенного текста."],
                ["The start marker was removed or changed.", "Начальный маркер удалён или изменён."],
                ["Unable to restore frame property ", "Не удалось восстановить свойство фрейма "],
                ["Unable to determine the text container.", "Не удалось определить контейнер текста."],
                ["This result is already being processed.", "Этот результат уже обрабатывается."],
                ["Start placeholder retained, ID ", "Начальный служебный фрейм сохранён, ID "],
                ["Unable to remove the new graphic: ", "Не удалось удалить новое изображение: "],
                ["The requested output path was changed.", "Путь создаваемого файла изменён."],
                ["The created file is missing or empty: ", "Созданный файл отсутствует или пуст: "],
                ["The INI contains a different command.", "INI содержит другую команду."],
                ["Unable to measure equation height.", "Не удалось определить высоту формулы."],
                ["The reserved frame label was changed.", "Метка резервного фрейма изменена."],
                ["Temporary placeholders were removed.", "Временные служебные фреймы удалены."],
                ["The object is no longer available.", "Объект больше недоступен."],
                ["The placeholder label was changed.", "Метка служебного фрейма изменена."],
                ["The frame is no longer available.", "Фрейм больше недоступен."],
                ["The placed graphic has changed.", "Размещённое изображение изменено."],
                ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
                ["Receipt INI path mismatch", "Путь INI в квитанции не совпадает"],
                ["MTGate.ini is not an INI file.", "MTGate.ini не имеет формата INI."],
                ["Invalid Result.DetailCount.", "Некорректное Result.DetailCount."],
                ["The equation has no text anchor.", "У формулы нет привязки к тексту."],
                ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
                ["Invalid equation scale.", "Некорректный масштаб формулы."],
                ["Placeholder retained, ID ", "Служебный фрейм сохранён, ID "],
                ["Dialog settings applied: ", "Настройки Dialog применены: "],
                ["The start marker was moved.", "Начальный маркер перемещён."],
                ["Unknown Result.Status: ", "Неизвестное Result.Status: "],
                ["The result was not applied.", "Результат не применён."],
                ["Text wrap was disabled.", "Обтекание текста отключено."],
                ["Duplicate INI section: ", "Повторяющийся раздел INI: "],
                ["Selected text replaced: ", "Выделенный текст заменён: "],
                ["Unable to open file: ", "Не удалось открыть файл: "],
                ["Cannot close: ", "Не удалось закрыть файл: "],
                ["Request file not found: ", "Не найден файл запроса: "],
                ["Duplicate INI key: ", "Повторяющийся ключ INI: "],
                ["Missing INI value: ", "Не задано значение INI: "],
                ["Unable to restore ", "Не удалось восстановить "],
                ["Equation file retained: ", "Файл формулы сохранён: "],
                ["Final spacing: ", "Итоговый интервал: "],
                ["Equations placed: ", "Размещено формул: "],
                ["no or only partly", "нет или частично"],
                ["Recomposition: ", "Перекомпоновка: "],
                ["Error code: ", "Код ошибки: "],
                ["fileName: ", "Файл: "],
                ["number: ", "Номер: "],
                ["line: ", "Строка: "],
                ["name: ", "Тип: "]
            ];
            var states = [
                ["Dialog settings applied: yes", "Настройки Dialog применены: да"],
                ["Dialog settings applied: no or only partly", "Настройки Dialog применены: нет или частично"],
                ["Selected text replaced: yes", "Выделенный текст заменён: да"],
                ["Selected text replaced: no", "Выделенный текст заменён: нет"]
            ];
            function partText(part, russian) {
                var k, pair, tail;
                for (k = 0; k < states.length; k++) {
                    pair = states[k];
                    if (part === pair[0] || part === pair[1]) return pair[russian ? 1 : 0];
                }
                for (k = 0; k < summaries.length; k++) {
                    pair = summaries[k];
                    if (part === pair[0] || part === pair[1]) return pair[russian ? 1 : 0];
                    // Only existing message prefixes with a separated data tail are accepted.
                    if (/\s$/.test(pair[0]) && part.indexOf(pair[0]) === 0) tail = part.substring(pair[0].length);
                    else if (/\s$/.test(pair[1]) && part.indexOf(pair[1]) === 0) tail = part.substring(pair[1].length);
                    else continue;
                    return pair[russian ? 1 : 0] + tail;
                }
                return part;
            }
            for (i = 0; i < lines.length; i++) {
                var parts = lines[i].split(' | '), enParts = [], ruParts = [], k, part;
                for (k = 0; k < parts.length; k++) {
                    part = parts[k];
                    // These own file/name labels finish the report; a pipe inside a name is data.
                    if (/^(?:Independent copy retained: |Отдельная копия сохранена: |Equation file retained: |Файл формулы сохранён: |Recovery copy: |Копия для восстановления: |fileName: |Файл: )/.test(part)) {
                        part = parts.slice(k).join(' | ');
                        k = parts.length;
                    }
                    enParts.push(partText(part, false));
                    ruParts.push(partText(part, true));
                }
                var enLine = enParts.join(' | '), ruLine = ruParts.join(' | ');
                if (enLine !== lines[i] || ruLine !== lines[i]) MTUI.record(lines[i], enLine, ruLine);
            }
            return MTUI.display(raw);
        }

        var MTJournal = (function() {
            var scriptName = 'MT-NewEqProcess.jsx';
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
            // До чтения INI в CS4 спецификатор может указывать на другое открытие.
            if (!mtIsCS4) {
                try {
                    api.bind((function() { var doc = null; try { var state = $.global[MTGateSessionKey($.fileName)]; if (state && state.pending) doc = state.pending.document; if (!doc && app.documents.length) doc = app.activeDocument; } catch (ignoredDocument) {} return doc; })());
                } catch (ignoredInitialDocument) {}
            }
            api.write('START', 'SCRIPT_ENTRY', scriptName, 'scope=' + scope + '; HostVersion=' + app.version);
            return api;
        })();
        try {
            MTRequireGateProfile(new File($.fileName), app.version, MTUI.text);
            (
                /**
                 * Изолирует переменные MT-NewEqProcess и запускает обработчик результата main в движке MTEditEqAsync. Получает
                 * аргументы callback, а исходные DOM-ссылки и квитанции берёт из сохранённого состояния
                 * $.global[MTGateSessionKey($.fileName)].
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

                    var MODE = "process";
                    var STATE_KEY = MTGateSessionKey($.fileName);
                    var title = MODE === 'launch' ? 'MT-NewEq' : 'MT-NewEqProcess';
                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                    var scriptFolder = new File($.fileName).parent;
                    var gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
                    var iniFile = new File(gateFolder.fullName + '/MTGate.ini');
                    var requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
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

                    function message(s, bad, type) {
                        var level = bad ? 'ERROR' : type === 'warning' ? 'WARNING' : 'INFO';
                        MTJournal.write(level, 'CALLBACK_REPORT', '', s);
                        MTUI.notify(MTUIMessage(String(s)), type || (bad ? 'error' : 'info'));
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
                     * Собирает пояснение внешней программы из Result.Message, ErrorCode и нумерованных Detail1…DetailN.
                     * DetailCount проверяет как неотрицательное целое не больше 1000, каждую указанную подробность требует
                     * непустой; файл и документ не изменяет.
                     */
                    function resultText(p) {
                        var out = [],
                            v = get(p, 'Result', 'Message', false),
                            code = get(p, 'Result', 'ErrorCode', false),
                            n = get(p, 'Result', 'DetailCount', false),
                            i;
                        if (v) out.push(v);
                        if (code) out.push(tr('Error code: ', 'Код ошибки: ') + code);
                        if (n !== '') {
                            if (!/^\d+$/.test(n) || Number(n) > 1000) throw Error(tr('Invalid Result.DetailCount.',
                                'Некорректное Result.DetailCount.'));
                            for (i = 1; i <= Number(n); i++) out.push(get(p, 'Result', 'Detail' + i, true));
                        }
                        return out.join('\n');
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


                    // В MTGate.ini и Link.filePath хранятся нативные пути.
                    // Экранируем буквальный процент перед передачей пути в File или Folder.
                    function newEqNativePath(path) {
                        return path && path.fullName ? path.fullName : String(path).replace(/%/g, '%25');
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
                             * Кодирует строку в последовательность байтов UTF-16LE с BOM FF FE. Возвращает двоичную строку для записи без
                             * зависимости от текстовой кодировки File.
                             */
                            function utf16LEBytes(source) {
                                var bytes = [], blocks = ["\xFF\xFE"],
                                    i, code;
                                source = String(source);
                                for (i = 0; i < source.length; i++) {
                                    code = source.charCodeAt(i);
                                    bytes.push(String.fromCharCode(code & 255, code >>> 8));
                                    if (bytes.length === 4096) {
                                        blocks.push(bytes.join(""));
                                        bytes = [];
                                    }
                                }
                                if (bytes.length) blocks.push(bytes.join(""));
                                return blocks.join("");
                            }

                            /**
                             * Определяет кодировку по BOM или нулевым байтам и возвращает текст без начального BOM. UTF-16 разбирает
                             * вручную, UTF-8 либо CP1251 читает через File; нечётную длину UTF-16 и ошибки чтения отвергает.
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
                                        if (chars.length === 4096) {
                                            blocks.push(chars.join(""));
                                            chars = [];
                                        }
                                    }
                                    if (chars.length) blocks.push(chars.join(""));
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

                            /**
                             * Возвращает дополнительные локальные параметры, допустимые для текущего OWNER. При OWNER=NewEq это Folder с
                             * папкой Equations рядом с публикацией; ветви других операций остаются частью общего модуля.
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
                             * Сообщает об инициализации, чтении или сохранении локальных настроек в уже существующий журнал операции. Если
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
                                    localDoc = read(localFile);
                                }
                                var context = {
                                    folder: folder,
                                    globalFile: globalFile,
                                    documentFile: localFile,
                                    document: target,
                                    values: values
                                };
                                v = localDoc ? get(localDoc, OWNER, 'Folder') : undefined;
                                values.myPath = v === undefined ? localFolder.fullName + '/Equations' : v;
                                if (OWNER === 'Convert' || OWNER === 'FindChange') {
                                    v = localValue(context, OWNER, 'Format', values.myEPS_WMF);
                                    if (!/^\.(eps|wmf|gif)$/i.test(v)) fail('Invalid equation format',
                                        'Неверный формат формулы', OWNER + '/Format=' + v);
                                    values.myEPS_WMF = v.toLowerCase();
                                    values.mySetPrefFile = localValue(context, OWNER, 'PreferencesFile', values.mySetPrefFile);
                                }
                                localNotice('OK', 'LOAD_SETTINGS', localFile);

                                MTUI.configureNotifications(values, folder, target);
                                return context;
                            }

                            /**
                             * Повторно читает локальный INI из сохранённого контекста и получает конкретный дополнительный параметр
                             * операции. Если ключ отсутствует, возвращает переданное значение fallback.
                             */
                            function localValue(context, section, key, fallback) {
                                var parsed = read(context.documentFile),
                                    value = parsed ? get(parsed, section, key) : undefined;
                                return value === undefined ? fallback : value;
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
                                parse: parse,
                                get: get,
                                readText: readText,
                                utf16LEBytes: utf16LEBytes,
                                writeBatch: writeProtocol
                            };

                        })();

                    var FSO = (
                        /**
                         * Создаёт модуль FSO обработчика с декодированием имён, нормализацией путей и проверкой Eqn-имени. Модуль
                         * используется для проверки файла результата и сопоставления исходного контекста.
                         */
                        function() {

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

                            return {
                                name: name,
                                path: path,
                                eq: eq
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

                    /**
                     * Добавляет пояснение в row.warnings, не превращая его автоматически в ошибку оформления. Итоговый отчёт
                     * выводит предупреждения отдельно от row.errors.
                     */
                    function warn(row, s) {
                        row.warnings.push(s);
                    }

                    function fail(s) {
                        throw new Error(s);
                    }

                    function binary(file) {
                        var expectedLength, readFailure = null;
                        
                        var f = new File(file.fullName),
                            data;
                        if (!f.open('r')) fail(tr('Unable to open file: ', 'Не удалось открыть файл: ') + f.fsName + '\n' + f.error);
                        try {
                            f.encoding = 'BINARY';
                            expectedLength = f.length;
                            if (expectedLength > 16 * 1024 * 1024) {
                                var sizeError = new Error('MTFileTools [FILE_LIMIT]: Снимок формулы превышает 16 MiB: ' + f.fsName);
                                sizeError.mtftCode = 'FILE_LIMIT';
                                throw sizeError;
                            }
                            if (!f.seek(0, 0)) fail(f.error);
                            data = (expectedLength > 0 ? f.read(expectedLength) : '');
                            try {
                                if (f.error || typeof data !== 'string' || data.length !== expectedLength || f.length !== expectedLength)
                                    fail(f.error || 'Incomplete binary read: ' + f.fsName);
                            } finally {
                                
                            }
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
                        return data;
                    }

                    /**
                     * Берёт базовую линию из отчёта текущей проверки того же снимка. Сохраняет прежние ошибки
                     * BASELINE_FORMAT/BASELINE; вызывающий код обрабатывает их как предупреждения.
                     */
                    function baselineFromReport(inspected, extension) {
                        if (!/^(eps|wmf|gif)$/.test(extension)) return null;
                        var error, err;
                        if (inspected.extension && inspected.extension !== extension) {
                            error = new Error('MTFileTools [BASELINE_FORMAT]: Формат baseline не совпадает с контейнером.');
                            error.mtftCode = 'BASELINE_FORMAT';
                            error.mtftUncertain = false;
                            throw error;
                        }
                        err = inspected.baselineError;
                        if (err !== null && err !== undefined && err !== '') {
                            error = new Error('MTFileTools [BASELINE]: ' + String(err));
                            error.mtftCode = 'BASELINE';
                            error.mtftUncertain = false;
                            throw error;
                        }
                        return inspected.baseline;
                    }

                    /**
                     * Настраивает обтекание фрейма по settings. При DisableTextWrap выключает его у графики, фрейма и родительских
                     * групп; иначе задаёт JUMP_OBJECT_TEXT_WRAP с нижним отступом для обычного или однострочного абзаца.
                     * Перед обращением к DOM запоминает объект, режим интервала и действующие настройки обтекания.
                     */
                    function setWrap(row, singleLine) {
                        
                        var w = row.frame.textWrapPreferences,
                            parent;
                        if (settings.myDisableTextWrap) {
                            row.wrapDisabled = false;
                            row.graphic.textWrapPreferences.textWrapMode = TextWrapModes.NONE;
                            w.textWrapMode = TextWrapModes.NONE;
                            parent = row.frame.parent;
                            while (kind(parent) === 'Group') {
                                parent.textWrapPreferences.textWrapMode = TextWrapModes.NONE;
                                parent = parent.parent;
                            }
                            row.wrapDisabled = true;
                        } else {
                            w.inverse = false;
                            w.textWrapMode = TextWrapModes.JUMP_OBJECT_TEXT_WRAP;
                            // CS4 отклоняет пару [верх, низ] в этом режиме (ошибка 30477).
                            // Для CS4 используем полный массив [верх, лево, низ, право].
                            if (mtHostVersion >= 7 && mtHostVersion < 9) {
                                w.textWrapOffset = [0, singleLine ? settings.myDopShifting : settings.myBetaFormula];
                            } else {
                                w.textWrapOffset = [0, 0, singleLine ? settings.myDopShifting : settings.myBetaFormula, 0];
                            }
                        }
                    }

                    /**
                     * Оформляет текстовую формулу: обтекание, заданный масштаб, подгонку фрейма и строчное выравнивание по
                     * переданному knownBaseline. Для надстрочной или произвольной привязки сохраняет положение и интерлиньяж; для
                     * GIF переводит baseline в пункты по DPI, а при null сохраняет прежний сдвиг с предупреждением.
                     * Запоминает состояние цели и вычисленные числовые параметры до их изменения для последующего разбора ошибки.
                     */
                    function applyEquation(row, knownBaseline) {
                        
                        var frame = row.frame,
                            g = row.graphic,
                            anchor, raw, scale, baseline, height, anchorFrame, groupCorrection = 0;
                        // Removing wrap must also work for embedded/missing links without baseline metadata.
                        setWrap(row, false);
                        if (frame.graphics.length !== 1) fail(tr(
                            'More than one graphic shares this frame; individual alignment is ambiguous.',
                            'В одном фрейме несколько изображений: индивидуальное выравнивание неоднозначно.'));
                        raw = knownBaseline; // Required: the same snapshot that passed the MTEF check.
                        g = row.graphic;
                        if (settings.myScaleFlag) {
                            if (typeof g.absoluteVerticalScale === 'number' && typeof g.absoluteHorizontalScale === 'number') {
                                g.absoluteHorizontalScale = settings.myScaleFormula;
                                g.absoluteVerticalScale = settings.myScaleFormula;
                            } else {
                                g.horizontalScale = settings.myScaleFormula;
                                g.verticalScale = settings.myScaleFormula;
                            }
                        }
                        scale = Number(typeof g.absoluteVerticalScale === 'number' ? g.absoluteVerticalScale : g.verticalScale);
                        
                        if (!isFinite(scale) || scale === 0) fail(tr('Invalid equation scale.', 'Некорректный масштаб формулы.'));
                        frame.fit(FitOptions.FRAME_TO_CONTENT);
                        anchor = anchorOf(frame);
                        if (!anchor) fail(tr('The equation has no text anchor.', 'У формулы нет привязки к тексту.'));
                        anchorFrame = anchor.root;
                        if (Number(anchorFrame.anchoredObjectSettings.anchoredPosition) !== Number(AnchorPosition.INLINE_POSITION)) {
                            row.layoutApplied = true;
                            warn(row, tr(
                                'Above-line/custom anchor: existing position, Space After and text leading were preserved; inline baseline alignment was skipped.',
                                'Размещение над строкой/произвольная привязка: положение, интервал после объекта и интерлиньяж сохранены; строчное выравнивание базовой линии не применялось.'
                                ));
                            return;
                        }
                        if (key(anchorFrame) !== key(frame)) {
                            // A single equation can be aligned via its group's anchor. Never move a
                            // whole multi-graphic group repeatedly for its different equations.
                            if (anchorFrame.allGraphics.length !== 1)
                                fail(tr('Scale and wrap were applied. A group containing several graphics cannot be aligned as one equation.',
                                    'Масштаб и обтекание применены. Группу с несколькими изображениями нельзя выровнять как единую формулу.'
                                    ));
                            groupCorrection = Number(anchorFrame.geometricBounds[2]) - Number(frame.geometricBounds[2]);
                        }
                        if (raw !== null && /\.gif$/i.test(row.name)) {
                            var ppi = g.actualPpi,
                                dpi = typeof ppi === 'number' ? ppi : Number(ppi && ppi[1]);
                            if (!isFinite(dpi) || dpi <= 0)
                                fail(tr('Cannot determine GIF vertical resolution.',
                                    'Не удалось определить вертикальное разрешение GIF.'));
                            raw = raw * 72 / dpi;
                        }
                        if (raw !== null) {
                            baseline = (raw - settings.myBLS) * Math.abs(scale) / 100;
                            
                            anchorFrame.anchoredObjectSettings.anchorYoffset = -(baseline + groupCorrection);
                            anchor.character.baselineShift = 0;
                            anchor.character.position = Position.NORMAL;
                        } else {
                            baseline = -Number(anchorFrame.anchoredObjectSettings.anchorYoffset) - groupCorrection;
                            if (!isFinite(baseline)) baseline = 0;
                            warn(row, tr('Baseline metadata is unavailable; the existing anchor offset was preserved.',
                                'Данные базовой линии недоступны; существующий сдвиг привязки сохранён.'));
                        }
                        if (settings.myLeadingFlag) {
                            if (settings.myAlfaFormula === -100) anchor.character.leading = Leading.AUTO;
                            else {
                                height = Number(frame.geometricBounds[2]) - Number(frame.geometricBounds[0]);
                                if (!isFinite(height)) fail(tr('Unable to measure equation height.',
                                    'Не удалось определить высоту формулы.'));
                                anchor.character.leading = Math.max(1, height - baseline + settings.myAlfaFormula);
                            }
                        }
                        row.layoutApplied = true;
                    }

                    /**
                     * Перекомпоновывает документ и уточняет нижнее обтекание успешно оформленных формул по фактическому числу
                     * строк абзаца. Затем снова перекомпоновывает документ; ошибки сохраняет в соответствующих row.errors.
                     * Ошибки перекомпоновки и интервалов сохраняет с текущей строкой и доступными входными значениями.
                     */
                    function finishSpacing(rows) {
                        
                        var i, anchor, single, paragraph;
                        if (!rows.length) return;
                        try {
                            doc.recompose();
                        } catch (e) {
                            MTJournal.error('RECOMPOSE_OR_SPACING', e);
                            for (i = 0; i < rows.length; i++)
                                if (rows[i].layoutApplied) rows[i].errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                                    errorText(e));
                            return;
                        }
                        for (i = 0; i < rows.length; i++) {
                            if (!rows[i].layoutApplied || rows[i].errors.length) continue;
                            try {
                                
                                single = false;
                                if (!settings.myDisableTextWrap && settings.myDopShiftingFlag) {
                                    anchor = anchorOf(rows[i].frame);
                                    paragraph = anchor.character.paragraphs.item(0);
                                    single = paragraph.lines.length === 1;
                                }
                                setWrap(rows[i], single);
                            } catch (e) {
                                MTJournal.error('RECOMPOSE_OR_SPACING', e);
                                rows[i].errors.push(tr('Final spacing: ', 'Итоговый интервал: ') + errorText(e));
                            }
                        }
                        try {
                            doc.recompose();
                        } catch (e) {
                            MTJournal.error('RECOMPOSE_OR_SPACING', e);
                            for (i = 0; i < rows.length; i++)
                                if (rows[i].layoutApplied) rows[i].errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                                    errorText(e));
                        }
                    }

                    var LABEL = 'MT.NewEq.Request',
                        ROLE = 'MT.NewEq.Role';
                    // Capture concrete page items, not a text index that can drift during external editing.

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
                     * Проверяет доступность фрейма и совпадение его меток MT.NewEq.Request и MT.NewEq.Role с запросом и ожидаемой
                     * ролью. Используется перед очисткой принадлежащих операции объектов.
                     */
                    function isOwned(frame, pending, role) {
                        return valid(frame) && frame.extractLabel(LABEL) === pending.id && frame.extractLabel(ROLE) === role;
                    }

                    function cleanupTarget(pending, rollbackGraphic) {
                        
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
                        if (rollbackGraphic && (mtIsCS4 || valid(frame)) && pending.placedGraphic) {
                            try {
                                var g = concrete(pending.placedGraphic);
                                // Идентификатор графики уникален в пределах документа.
                                // До отката сверяем открытие и для неё, и для ожидаемого фрейма.
                                if (mtIsCS4 && (!valid(g) || !valid(frame) ||
                                        !sameText(MTCS4DocumentId(documentOf(g), true), pending.documentId) ||
                                        !sameText(MTCS4DocumentId(documentOf(frame), true), pending.documentId))) {
                                    throw Error(tr('The original document was closed or replaced.',
                                        'Исходная публикация закрыта или заменена.'));
                                }
                                if (!valid(g) || g.parent.id !== frame.id) throw Error(tr('The placed graphic has changed.',
                                    'Размещённое изображение изменено.'));
                                g.remove();
                                // Appearance was restored in placeResult while point units were active.
                            } catch (e) {
                                MTJournal.error('REMOVE_PARTIAL_GRAPHIC', e);
                                errors.push(tr('Unable to remove the new graphic: ', 'Не удалось удалить новое изображение: ') +
                                    errorText(e));
                            }
                        }
                        if (pending.owned) removeOwned(frame, 'Target');
                        removeOwned(marker, 'Start');
                        pending.cleanupErrors = errors;
                        return errors;
                    }

                    function validateNewTarget(p, pending) {
                        if (!valid(pending.document) || !valid(pending.frame)) throw Error(tr(
                            'The original document or reserved frame was closed or removed.',
                            'Исходная публикация закрыта либо резервный фрейм удалён.'));
                        var documents = list(app.documents),
                            found = false,
                            i, frame = pending.frame,
                            reason, anchor, r = null;
                        if (mtIsCS4) {
                            // В CS4 спецификатор может разрешиться повторно после открытия файла
                            // с тем же именем. Сверяем сохранённый ключ именно этого сеанса.
                            found = sameText(MTCS4DocumentId(pending.document, true), pending.documentId);
                        } else {
                            for (i = 0; i < documents.length; i++)
                                if (sameText(documents[i].id, pending.document.id)) found = true;
                        }
                        if (!found || (mtIsCS4 ?
                                !sameText(MTCS4DocumentId(documentOf(frame), true), pending.documentId) :
                                !sameText(documentOf(frame).id, pending.document.id))) throw Error(tr(
                            'The original document is unavailable or the frame was moved to another document.',
                            'Исходная публикация недоступна либо фрейм перенесён в другую публикацию.'));
                        if (!sameText(mtIsCS4 ? pending.documentId : pending.document.id, get(p, 'Context', 'DocumentId', true)) || !sameText(frame.id, get(p,
                                'Context', 'FrameId', true)) ||
                            !sameText(pending.markerId, get(p, 'Context', 'StartMarkerId', false)) || pending.mode !== get(p,
                                'Context', 'PlacementMode', true) ||
                            pending.ownerKey !== get(p, 'Context', 'TextOwner', false)) throw Error(tr(
                            'The recorded insertion context was changed.', 'Записанный контекст вставки изменён.'));
                        if (!pending.document.saved || FSO.path(pending.document.fullName) !==
                                FSO.path(new File(newEqNativePath(get(p, 'Context', 'DocumentPath', true)))) ||
                            get(p, 'Context', 'Format', true).replace(/^\./, '').toLowerCase() !== pending.format ||
                            get(p, 'Context', 'OwnsFrame', true) !== (pending.owned ? '1' : '0')) throw Error(
                            'Original document/format/ownership context changed');
                        if (FSO.path(new File(newEqNativePath(get(p, 'Context', 'EquationPath', true)))) !==
                                FSO.path(new File(newEqNativePath(pending.outputPath))))
                            throw Error(tr('The requested output path was changed.', 'Путь создаваемого файла изменён.'));
                        requireEmptyGraphicFrame(frame);
                        if (pending.owned && !isOwned(frame, pending, 'Target')) throw Error(tr(
                            'The reserved frame label was changed.', 'Метка резервного фрейма изменена.'));

                        anchor = anchorOf(frame);
                        if (anchor && anchor.root.allGraphics.length) throw Error(tr(
                            'The anchored group now contains other graphics.',
                            'В привязанной группе теперь есть другие изображения.'));
                        if ((anchor ? key(ownerOf(anchor.character)) : '') !== pending.anchorOwnerKey) throw Error(tr(
                            'The frame was moved to another text container.',
                            'Фрейм перенесён в другой текстовый контейнер.'));
                        if (pending.owner) {
                            if (!valid(pending.owner) || !anchor) throw Error(tr('The original text container is unavailable.',
                                'Исходный текстовый контейнер недоступен.'));
                            if (mtIsCS4 &&
                                    !sameText(MTCS4DocumentId(documentOf(pending.owner), true), pending.documentId)) {
                                throw Error(tr('The original text container belongs to another document.',
                                    'Исходный текстовый контейнер относится к другой публикации.'));
                            }
                            if (pending.mode === 'ReplaceText') {
                                if (!isOwned(pending.marker, pending, 'Start')) throw Error(tr(
                                    'The start marker was removed or changed.', 'Начальный маркер удалён или изменён.'));
                                // Оба служебных объекта и исходный текст должны остаться в одном открытии INDD.
                                // Идентификаторы Story и фрейма могут совпасть в документе, сохранённом как копия.
                                if (mtIsCS4 &&
                                        !sameText(MTCS4DocumentId(documentOf(pending.marker), true), pending.documentId)) {
                                    throw Error(tr('The start marker belongs to another document.',
                                        'Начальный маркер относится к другой публикации.'));
                                }
                                requireEmptyGraphicFrame(pending.marker);
                                var start = anchorOf(pending.marker);
                                if (!start || key(ownerOf(start.character)) !== pending.ownerKey) throw Error(tr(
                                    'The start marker was moved.', 'Начальный маркер перемещён.'));
                                var first = offset(start.character, pending.owner) + 1,
                                    last = offset(anchor.character, pending.owner);
                                if (last <= first) throw Error(tr('The selected text was removed or the boundaries moved.',
                                    'Выделенный текст удалён либо его границы перемещены.'));
                                r = {
                                    owner: pending.owner,
                                    ownerKey: pending.ownerKey,
                                    start: first,
                                    end: last
                                };

                                var currentSignature = signature(rangeText(r));
                                
                                if (currentSignature !== pending.fingerprint) throw Error(tr(
                                    'The selected text or its objects changed while MathType was open. The text was preserved.',
                                    'Пока MathType был открыт, выделенный текст или его объекты изменились. Текст сохранён.'
                                    ));

                            }
                        }
                        return {
                            frame: frame,
                            range: r
                        };
                    }

                    /**
                     * Оформляет новую формулу после размещения: для текстовой привязки вызывает applyEquation с уже прочитанной
                     * базовой линией. Для объекта страницы применяет обтекание, масштаб и подгонку фрейма, помечает оформление
                     * выполненным и сообщает неприменимость текстовой базовой линии и интерлиньяжа.
                     */
                    function layoutInitial(row, knownBaseline) {
                        // Use the same anchored layout as MT-EditEqProcess.
                        if (anchorOf(row.frame)) {
                            applyEquation(row, knownBaseline);
                            return;
                        }
                        setWrap(row, false);
                        if (settings.myScaleFlag) {
                            if (typeof row.graphic.absoluteHorizontalScale === 'number' && typeof row.graphic.absoluteVerticalScale === 'number') {
                                row.graphic.absoluteHorizontalScale = settings.myScaleFormula;
                                row.graphic.absoluteVerticalScale = settings.myScaleFormula;
                            } else {
                                row.graphic.horizontalScale = settings.myScaleFormula;
                                row.graphic.verticalScale = settings.myScaleFormula;
                            }
                        }
                        row.frame.fit(FitOptions.FRAME_TO_CONTENT);
                        row.layoutApplied = true;
                        warn(row, tr('No text anchor: baseline and text leading do not apply to a page equation.',
                            'У формулы нет привязки к тексту: базовая линия и интерлиньяж текста к ней неприменимы.'));
                    }

                    function main() {

                        var state, pending, p, id = '',
                            claimed = false,
                            placementAttempted = false,
                            placed = false,
                            layoutOK = false,
                            replaced = false,
                            committing = false,
                            cleanup = [],
                            row = null,
                            result = '',
                            external = '',
                            report = '',
                            finalStatus = 'Failed';
                        var target, output, knownBaseline = null,
                            redelivering = false,
                            data = null, inspected = null, equationName = null;

                        function placeResult() {
                            
                            var original = [];

                            /**
                             * Сохраняет свойство объекта в массив original перед размещением, копируя массивы через slice. Снимок
                             * позволяет откатить геометрию, обтекание и параметры привязки до перехода операции в committing.
                             */
                            function keep(o, name) {
                                var value = o[name];
                                if (value instanceof Array) value = value.slice(0);
                                original.push({
                                    object: o,
                                    name: name,
                                    value: value
                                });
                            }

                            /**
                             * Сохраняет textWrapMode, textWrapOffset и inverse указанного объекта через keep. Используется для возврата
                             * обтекания фрейма и родительских групп при ранней ошибке размещения.
                             */
                            function keepWrap(o) {
                                var w = o.textWrapPreferences;
                                if (mtHostVersion >= 6 && mtHostVersion < 9) {
                                    // Откат обходит снимок с конца: сначала вернётся исходный режим,
                                    // который определяет формат отступов, затем отступы и inverse.
                                    keep(w, 'inverse');
                                    if (w.textWrapMode !== TextWrapModes.NONE) keep(w, 'textWrapOffset');
                                    keep(w, 'textWrapMode');
                                } else {
                                    keep(w, 'textWrapMode');
                                    keep(w, 'textWrapOffset');
                                    keep(w, 'inverse');
                                }
                            }
                            try {
                                remember(app.scriptPreferences, 'enableRedraw', false);
                                // В CS4 единицы скрипта берутся из настроек документа. Обе его линейки
                                // переключаются в пункты ниже и восстанавливаются имеющимся механизмом.
                                if (!mtIsCS4) {
                                    remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
                                }
                                remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
                                remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
                                // Snapshot layout immediately before placement, in points. A user may
                                // have moved an empty frame while MathType was open; preserve that state.
                                keep(target.frame, 'geometricBounds');
                                keep(target.frame, 'nonprinting');
                                // В CS4 автоподгонка при изменении размеров отсутствует; сохранять
                                // в снимке и восстанавливать этот параметр нужно только начиная с CS5.
                                if (!mtIsCS4) {
                                    keep(target.frame.frameFittingOptions, 'autoFit');
                                }
                                keepWrap(target.frame);
                                var parent = target.frame.parent;
                                while (kind(parent) === 'Group') {
                                    keepWrap(parent);
                                    parent = parent.parent;
                                }
                                var anchored = anchorOf(target.frame);
                                if (anchored) {
                                    keep(anchored.root.anchoredObjectSettings, 'anchorYoffset');
                                    keep(anchored.character, 'baselineShift');
                                    keep(anchored.character, 'position');
                                    keep(anchored.character, 'leading');
                                }
                                
                                audit('BEGIN', 'PLACE', output.fsName, 'RequestId=' + id + '; frame=' + target.frame.id);
                                // В CS4 параметра autoFit нет. Размещение и последующая подгонка
                                // фрейма по содержимому выполняются во всех версиях.
                                if (!mtIsCS4) {
                                    target.frame.frameFittingOptions.autoFit = false;
                                }
                                placementAttempted = true;
                                target.frame.place(output, false);
                                if (target.frame.graphics.length !== 1) throw Error(tr(
                                    'Placement did not produce exactly one graphic.',
                                    'При размещении не получено ровно одно изображение.'));
                                var g = concrete(target.frame.graphics.item(0));
                                pending.placedGraphic = g;
                                if (!valid(g.itemLink) || FSO.path(new File(newEqNativePath(g.itemLink.filePath))) !== FSO.path(output))
                                    throw Error(
                                    tr('The placed link does not match the requested file.',
                                        'Размещённая связь не соответствует запрошенному файлу.'));
                                placed = true;
                                target.frame.nonprinting = false;
                                audit('OK', 'PLACE', output.fsName, 'RequestId=' + id);
                                // Clear any import scale inherited from an earlier placement. TreatEq then
                                // applies the current Dialog scale if ApplyScale is enabled.
                                g.horizontalScale = 100;
                                g.verticalScale = 100;
                                row = {
                                    frame: target.frame,
                                    graphic: g,
                                    name: FSO.name(output),
                                    warnings: [],
                                    errors: [],
                                    done: true
                                };
                                audit('BEGIN', 'LAYOUT', output.fsName, 'RequestId=' + id);
                                layoutInitial(row, knownBaseline);
                                if (!row.layoutApplied) throw Error(tr('Initial equation layout did not complete.',
                                    'Первичное выравнивание формулы не завершено.'));
                                // From this point the graphic is retained on errors. Never remove it after
                                // deleting the selected text: that would lose both the text and its replacement.
                                committing = true;
                                if (target.range) {

                                    rangeText(target.range).remove();
                                    replaced = true;
                                    audit('OK', 'REPLACE_TEXT', output.fsName, 'RequestId=' + id);
                                }
                                if (valid(pending.marker)) {
                                    if (!isOwned(pending.marker, pending, 'Start')) throw Error(tr(
                                        'The start marker changed before cleanup.',
                                        'Начальный маркер изменился перед удалением.'));
                                    requireEmptyGraphicFrame(pending.marker);
                                    pending.marker.remove();
                                }
                                if (pending.owned) {
                                    target.frame.insertLabel(LABEL, '');
                                    target.frame.insertLabel(ROLE, '');
                                }
                                // Paragraph line count must be evaluated AFTER text replacement and marker removal.
                                if (anchorOf(target.frame)) finishSpacing([row]);
                                else doc.recompose();
                                layoutOK = !!row.layoutApplied && !row.errors.length;
                                audit(layoutOK ? 'OK' : 'ERROR', 'LAYOUT', output.fsName, row.errors.join('\n'));
                            } catch (placementError) {
                                MTJournal.error('PLACE_OR_LAYOUT', placementError);
                                if (!committing) {
                                    for (var i = original.length - 1; i >= 0; i--) try {
                                        original[i].object[original[i].name] = original[i].value;
                                    } catch (restoreError) {
                                        MTJournal.error('RESTORE_FRAME_PROPERTY', restoreError);
                                        notes.push(tr('Unable to restore frame property ',
                                                'Не удалось восстановить свойство фрейма ') + original[i].name + ': ' +
                                            errorText(restoreError));
                                    }
                                }
                                throw placementError;
                            } finally {
                                restoreAll();
                                restored = [];
                            }
                        }
                        try {
                            p = readProtocol();
                            id = protocolId(p);
                            var logDocFile = new File(newEqNativePath(get(p, 'Context', 'DocumentPath', true)));
                            MTUI.configureNotifications(null, scriptFolder, logDocFile.parent);
                            try {
                                MTJournal.bind({filePath: logDocFile.parent, name: logDocFile.name});
                            } catch (LogReadError) {
                                
                            }
                            log = MTLog.open({
                                filePath: logDocFile.parent,
                                name: logDocFile.name
                            }, 'MT-NewEqProcess.jsx', String($.fileName));
                            
                            audit('BEGIN', 'CALLBACK', logDocFile.fsName, 'RequestId=' + id);
                            // app.scriptArgs belongs to the application, not a particular JS engine.
                            // A named ID avoids interpreting the host's outer arguments as RequestId.
                            var callbackId = '',
                                callbackSource = 'manual';
                            if (app.scriptArgs && app.scriptArgs.isDefined('MTGateCC.RequestId')) {
                                callbackId = String(app.scriptArgs.getValue('MTGateCC.RequestId'));
                                callbackSource = 'named';
                            } else if (callbackArgs && callbackArgs.length) {
                                callbackId = String(callbackArgs[0]);
                                callbackSource = 'positional';
                            }
                            audit('INFO', 'CALLBACK_ID', iniFile.fsName, 'source=' + callbackSource + '; expected=' + id +
                                '; received=' + oneLine(callbackId).substr(0, 160));
                            if (callbackSource !== 'manual' && callbackId !== id) throw Error(tr(
                                'This callback belongs to an older request. Nothing was processed.',
                                'Этот вызов относится к другому запросу. Ничего не обработано.'));
                            ru = get(p, 'Context', 'Language', false) === 'Russian';
                            if (get(p, 'Result', 'RequestId', true) !== id || get(p, 'Processing', 'RequestId', true) !== id)
                            throw Error(tr('The result identifiers do not match the request.',
                                    'Идентификаторы результата не соответствуют запросу.'));
                            state = $.global[STATE_KEY];
                            
                            if (!state || state.id !== get(p, 'Context', 'SessionId', true)) throw Error(tr(
                                'The request belongs to another InDesign session. Run the handler in the original instance. After restarting InDesign, retain the equation file and place it manually; remove the empty placeholders.',
                                'Запрос относится к другому сеансу InDesign. Запустите обработчик в исходном экземпляре. После перезапуска InDesign сохраните файл формулы и разместите его вручную; удалите пустые служебные фреймы.'
                                ));
                            if (FSO.path(new Folder(newEqNativePath(get(p, 'Context', 'ScriptsFolder', true)))) !==
                                    FSO.path(scriptFolder))
                            throw Error(tr('Run the handler from the original script folder.',
                                    'Запустите обработчик из исходной папки скриптов.'));
                            if (state.completed['$' + id]) {
                                var receipt = state.completed['$' + id];
                                if (receipt.values && !terminal(get(p, 'Processing', 'Status', true))) {
                                    if (receipt.iniPath !== iniFile.fsName) throw MTUI.prefix(Error('Receipt INI path mismatch'), 'Receipt INI path mismatch', 'Путь INI в квитанции не совпадает');
                                    redelivering = true;
                                    processingWrite(id, receipt.values);
                                    audit('OK', 'REDELIVER_PROCESSING', iniFile.fsName, 'RequestId=' + id);
                                }
                                p = null;
                                message(tr('This request has already been processed. No document changes were repeated.\n',
                                        'Этот запрос уже обработан. Изменения документа не повторялись.\n') +
                                    (receipt.report || receipt), !!receipt.values && /^(Failed|LaunchFailed)$/.test(receipt.values.Status),
                                    MTUI.notificationType(receipt.values ? receipt.values.Status : ''));
                                return;
                            }
                            if (terminal(get(p, 'Processing', 'Status', true))) {
                                report = tr('The request is already complete. Nothing was repeated.\n',
                                    'Запрос уже завершён. Действия не повторялись.\n') + get(p, 'Processing', 'Message', false);
                                var completedStatus = get(p, 'Processing', 'Status', true);
                                p = null;
                                message(report, false, MTUI.notificationType(completedStatus));
                                return;
                            }
                            pending = state.pending;

                            if (!pending || pending.id !== id || pending.type !== 'NewEquation' || pending.iniPath !== iniFile.fsName) throw Error(tr('The original insertion context is unavailable. Nothing was placed.',
                                'Контекст исходного места вставки недоступен. Ничего не размещено.'));
                            if (pending.stage === 'processing' || get(p, 'Processing', 'Status', true) === 'Running') throw Error(
                                tr('This result is already being processed.', 'Этот результат уже обрабатывается.'));
                            if (FSO.path(new File(newEqNativePath(get(p, 'Context', 'EquationPath', true)))) !==
                                    FSO.path(new File(newEqNativePath(pending.outputPath))) ||
                                !sameText(pending.documentId, get(p, 'Context', 'DocumentId', true)))
                                throw MTUI.prefix(Error('Pending document/path mismatch'), 'Pending document/path mismatch', 'Публикация или путь ожидающего запроса не совпадает');
                            result = get(p, 'Result', 'Status', true);
                            if (/^(Pending|Running)$/i.test(result)) {
                                p = pending = null;
                                message(tr('MTGate has not written a final result. The insertion location remains reserved; no equation was placed.',
                                    'MTGate ещё не записал окончательный результат. Место вставки остаётся зарезервированным; формула не размещена.'
                                    ), false);
                                return;
                            }
                            if (!/^(Succeeded|Failed|Cancelled)$/i.test(result)) throw Error(tr('Unknown Result.Status: ',
                                'Неизвестное Result.Status: ') + result);
                            external = resultText(p);
                            processingWrite(id, {
                                Status: 'Running',
                                Placed: '0',
                                LayoutApplied: '0',
                                TextReplaced: '0',
                                CleanupRequired: '0',
                                Message: '',
                                CompletedUTC: ''
                            });
                            claimed = true;
                            pending.stage = 'processing';
                            if (!/^Succeeded$/i.test(result)) {
                                finalStatus = /^Cancelled$/i.test(result) ? 'Cancelled' : 'Failed';
                                cleanup = cleanupTarget(pending, false);
                                report = tr(
                                        'MTGate did not complete creation. No equation was placed; the original text was preserved.\n',
                                        'MTGate не завершил создание. Формула не размещена; исходный текст сохранён.\n') +
                                    (external || tr('MTGate supplied no explanation in Result.Message.',
                                        'MTGate не передал объяснение в Result.Message.'));
                                if (!cleanup.length) report += '\n' + tr('Temporary placeholders were removed.',
                                    'Временные служебные фреймы удалены.');
                            } else {
                                if (get(p, 'Result', 'Created', true) !== '1') throw Error(tr(
                                    'MTGate reported success without Created=1. No equation was placed.',
                                    'MTGate сообщил об успехе без Created=1. Формула не размещена.'));
                                if (FSO.path(new File(newEqNativePath(get(p, 'Result', 'EquationPath', true)))) !==
                                        FSO.path(new File(newEqNativePath(pending.outputPath)))) throw Error(tr(
                                    'Result.EquationPath differs from the requested file. Nothing was placed.',
                                    'Result.EquationPath отличается от запрошенного файла. Ничего не размещено.'));
                                target = validateNewTarget(p, pending);
                                p = null;

                                doc = pending.document;
                                MTJournal.bind(doc);
                                settings = loadSettings(doc);
                                ru = settings.myLanguage === 'Russian';
                                output = new File(newEqNativePath(pending.outputPath));
                                
                                if (!output.exists || output.length === 0) throw Error(tr('The created file is missing or empty: ',
                                    'Созданный файл отсутствует или пуст: ') + output.fsName);
                                audit('BEGIN', 'CHECK_MTEF', output.fsName, 'RequestId=' + id);
                                try {
                                    data = binary(output);
                                    inspected = mtFileTools().inspect(data, false, output.fsName);
                                    if (!inspected.extension || inspected.extension !== pending.format || !(equationName = FSO.eq(output)) ||
                                        equationName[2].toLowerCase() !== inspected.extension)
                                        throw Error(tr('The created file is not a MathType equation in the requested format. ',
                                                'Созданный файл не является формулой MathType запрошенного формата. ') + inspected.reason);
                                    audit('OK', 'CHECK_MTEF', output.fsName, inspected.reason);
                                    try {
                                        knownBaseline = baselineFromReport(inspected, inspected.extension);
                                    } catch (baselineError) {
                                        MTJournal.error('BASELINE_METADATA_IGNORED', baselineError);
                                        notes.push(tr('Baseline metadata could not be read; it was ignored. ',
                                            'Не удалось прочитать метаданные базовой линии; они пропущены. ') + errorText(
                                            baselineError));
                                    }
                                } finally {
                                    data = inspected = equationName = null;
                                    mtNativeAdapter = null;
                                }
                                placeResult();
                                report = layoutOK ? tr('The new equation was placed and formatted successfully.',
                                        'Новая формула успешно размещена и выровнена.') :
                                    tr('The equation was placed, but some layout operations failed.',
                                        'Формула размещена, но часть операций выравнивания завершилась ошибкой.');
                                if (external) report += '\n' + external;
                                finalStatus = layoutOK ? (row.warnings.length || notes.length ? 'Warning' : 'Succeeded') : 'Failed';
                            }
                        } catch (e) {
                            MTJournal.error('NEW_EQUATION_PROCESS', e);
                            if (redelivering) report = tr('Final status delivery failed; retry the handler.\n',
                                'Не удалось повторить запись статуса; повторите обработчик.\n') + errorText(e);
                            else report = (claimed && /^Succeeded$/i.test(result) ? tr(
                                    'MTGate created the equation, but InDesign processing failed.\n',
                                    'MTGate создал формулу, но обработка в InDesign завершилась ошибкой.\n') :
                                tr('The result was not applied.\n', 'Результат не применён.\n')) + errorText(e);
                            if (external) report += '\n' + external;
                            if (claimed && !committing) {
                                // An exception from place() can leave a graphic behind. Adopt only the
                                // exact requested link before trying to remove that partial placement.
                                try {
                                    if (placementAttempted && !pending.placedGraphic && valid(pending.frame) && pending.frame.graphics.length === 1) {
                                        var partial = concrete(pending.frame.graphics.item(0));
                                        if (valid(partial.itemLink) && FSO.path(new File(newEqNativePath(partial.itemLink.filePath))) ===
                                                FSO.path(new File(newEqNativePath(pending.outputPath))))
                                            pending.placedGraphic = partial;
                                    }
                                } catch (ignore) {
                                    MTJournal.error('INSPECT_PARTIAL_PLACEMENT', ignore);
                                }
                                cleanup = cleanupTarget(pending, !!pending.placedGraphic);
                                if (mtIsCS4) {
                                    // После отката проверяем только графику исходного документа.
                                    // Ошибка чтения спецификатора не блокирует итоговую квитанцию.
                                    try {
                                        placed = valid(pending.placedGraphic) &&
                                            sameText(MTCS4DocumentId(documentOf(pending.placedGraphic), true), pending.documentId);
                                    } catch (placementCheckError) {
                                        MTJournal.error('VERIFY_PARTIAL_PLACEMENT', placementCheckError);
                                        placed = false;
                                    }
                                } else {
                                    placed = !!(pending.placedGraphic && valid(pending.placedGraphic));
                                }
                                if (!cleanup.length) report += '\n' + tr(
                                    'The partial placement was removed; the original text was preserved.',
                                    'Незавершённое размещение удалено; исходный текст сохранён.');
                            } else if (claimed && committing) {
                                // Keep a placed equation after text replacement even on a spacing error.
                                if (mtIsCS4) {
                                    var markerNeedsCheck = false;
                                    if (pending.marker) {
                                        try {
                                            markerNeedsCheck = !sameText(MTCS4DocumentId(pending.document, true), pending.documentId) ||
                                                valid(pending.marker);
                                        } catch (markerCheckError) {
                                            MTJournal.error('VERIFY_START_PLACEHOLDER', markerCheckError);
                                            markerNeedsCheck = true;
                                        }
                                    }
                                    if (markerNeedsCheck) cleanup.push(tr('Start placeholder removal not verified, ID ',
                                        'Удаление начального служебного фрейма не подтверждено, ID ') + (pending.markerId || '?'));
                                } else {
                                    if (valid(pending.marker)) cleanup.push(tr('Start placeholder retained, ID ',
                                        'Начальный служебный фрейм сохранён, ID ') + pending.marker.id);
                                }
                                report += '\n' + tr('The placed equation was retained. Check it before making further changes.',
                                    'Размещённая формула сохранена. Проверьте её перед дальнейшими изменениями.');
                            }
                            finalStatus = 'Failed';
                        } finally {
                            p = null;
                        }
                        report += '\n' + tr('Equations placed: ', 'Размещено формул: ') + (placed ? '1' : '0');
                        report += '\n' + tr('Dialog settings applied: ', 'Настройки Dialog применены: ') + (layoutOK ? tr('yes',
                            'да') : tr('no or only partly', 'нет или частично'));
                        if (pending && pending.mode === 'ReplaceText') report += '\n' + tr('Selected text replaced: ',
                            'Выделенный текст заменён: ') + (replaced ? tr('yes', 'да') : tr('no', 'нет'));
                        if (row) {
                            if (row.wrapDisabled && placed) report += '\n' + tr('Text wrap was disabled.',
                                'Обтекание текста отключено.');
                            if (row.warnings.length) report += '\n' + row.warnings.join('\n');
                            if (row.errors.length) report += '\n' + row.errors.join('\n');
                        }
                        if (cleanup.length) report += '\n' + cleanup.join('\n');
                        if (notes.length) report += '\n' + notes.join('\n');
                        if (pending && new File(newEqNativePath(pending.outputPath)).exists)
                            report += '\n' + tr('Equation file retained: ', 'Файл формулы сохранён: ') + pending.outputPath;
                        if (claimed) {
                            var receipt = {
                                report: report,
                                iniPath: iniFile.fsName,
                                values: {
                                    Status: finalStatus,
                                    Placed: placed ? '1' : '0',
                                    LayoutApplied: layoutOK ? '1' : '0',
                                    TextReplaced: replaced ? '1' : '0',
                                    CleanupRequired: cleanup.length ? '1' : '0',
                                    Message: oneLine(report),
                                    CompletedUTC: utcNow()
                                }
                            };
                            rememberCompleted(state, id, receipt);
                            try {
                                processingWrite(id, receipt.values);
                            } catch (writeError) {
                                MTJournal.error('WRITE_PROCESSING', writeError);
                                report += '\n' + tr(
                                        'Resolve the INI write error and retry this handler; no placement will be repeated.\n',
                                        'Устраните ошибку записи INI и повторите обработчик; повторного размещения не будет.\n') +
                                    errorText(writeError);
                                finalStatus = 'Failed';
                            }
                        }
                        if (log) {
                            var logError = log.attempt(finalStatus === 'Failed' ? 'ERROR' : 'END', 'PROCESSING', iniFile.fsName,
                                'RequestId=' + id + '; ' + report);
                            if (logError) {
                                report += '\n' + logError;
                                finalStatus = 'Failed';
                            }
                        }
                        pending = target = row = null;
                        cleanup = null;
                        message(report, finalStatus === 'Failed', MTUI.notificationType(finalStatus));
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

