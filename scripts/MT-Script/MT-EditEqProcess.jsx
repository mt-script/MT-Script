/**
 * MT-EditEqProcess — получение результата редактирования формулы MathType.
 * InDesign / ExtendScript ES3 / постоянный движок MTEditEqAsync / протокол 1.
 * Читает MTGateCC/MTGate.ini и исходный session.pending, сохранённый MT-EditEq.jsx.
 * При Result.Succeeded и Changed=1 проверяет MTEF, обновляет связь, заново получает
 * графику из фрейма и применяет текущие настройки оформления.
 * При Changed=0 связь и оформление оставляет без изменений.
 * Записывает только Processing и сохраняет квитанцию для повторной доставки статуса.
 * Внутренний запуск MathType и подготовка Result принадлежат реализации EXE.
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
    var notificationScript = String($.fileName), notificationAdapter = null;
    var notificationEnabled, notificationDocument = null, notificationUnavailable = false;
    // До чтения DocumentPath активное окно CS4 может относиться к чужому INDD.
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
                ["The request belongs to another InDesign session. The equation was not updated. Run the handler in the original InDesign instance; after restarting InDesign, check the saved equation file manually.", "Запрос относится к другому сеансу InDesign. Формула не обновлена. Запустите обработчик в исходном экземпляре InDesign; после перезапуска InDesign проверьте сохранённый файл формулы вручную."],
                ["Unable to record the final status. Resolve the INI write error and retry the handler in the same InDesign session; only the saved status will be written.", "Не удалось записать итоговый статус. Устраните ошибку записи INI и повторите обработчик в том же сеансе InDesign: будет записан только сохранённый результат."],
                ["Above-line/custom anchor: existing position, Space After and text leading were preserved; inline baseline alignment was skipped.", "Размещение над строкой/произвольная привязка: положение, интервал после объекта и интерлиньяж сохранены; строчное выравнивание базовой линии не применялось."],
                ["The equation has no text anchor. Scale, frame fit and text wrap were applied; baseline and text leading do not apply.", "У формулы нет привязки к тексту. Применены масштаб, подгонка фрейма и обтекание; базовая линия и интерлиньяж текста неприменимы."],
                ["MTGateCC.exe has not written a final result yet. The equation was not updated. Run this handler after MTGate finishes.", "MTGateCC.exe ещё не записал окончательный результат. Формула не обновлена. Запустите обработчик после завершения MTGate."],
                ["The document was already processed; final status delivery failed. Retry after resolving the write error.", "Документ уже обработан; повторная запись итогового статуса не удалась. Устраните ошибку записи и повторите обработчик."],
                ["Scale and wrap were applied. A group containing several graphics cannot be aligned as one equation.", "Масштаб и обтекание применены. Группу с несколькими изображениями нельзя выровнять как единую формулу."],
                ["MTGate reported successful editing, but InDesign processing failed.", "MTGate сообщил об успешном редактировании, но обработка в InDesign завершилась ошибкой."],
                ["More than one graphic shares this frame; individual alignment is ambiguous.", "В одном фрейме несколько изображений: индивидуальное выравнивание неоднозначно."],
                ["Baseline metadata is unavailable; the existing anchor offset was preserved.", "Данные базовой линии недоступны; существующий сдвиг привязки сохранён."],
                ["This request has already been processed. No document changes were repeated.", "Этот запрос уже обработан. Изменения документа не повторялись."],
                ["The equation is now inside a multi-graphic anchored group.", "Формула теперь находится в привязанной группе с несколькими изображениями."],
                ["MTGate did not complete editing. The equation in InDesign was not updated.", "MTGate не завершил редактирование. Формула в InDesign не обновлена."],
                ["The equation file did not change. Link and layout were left unchanged.", "Файл формулы не изменился. Связь и оформление оставлены без изменений."],
                ["This result is already being processed; a repeated call was ignored.", "Этот результат уже обрабатывается; повторный вызов пропущен."],
                ["The equation link was replaced or embedded during editing.", "За время редактирования связь формулы заменена либо объект встроен."],
                ["The original equation context is unavailable. Nothing was updated.", "Контекст исходной формулы недоступен. Ничего не обновлено."],
                ["This callback belongs to an older request. Nothing was processed.", "Этот вызов относится к другому запросу. Ничего не обработано."],
                ["The equation was relinked while the editor was open.", "Пока редактор был открыт, формулу перепривязали к другому файлу."],
                ["Baseline metadata could not be read; it was ignored. ", "Не удалось прочитать метаданные базовой линии; они пропущены. "],
                ["The original document or equation has been closed or removed.", "Исходная публикация закрыта либо формула удалена."],
                ["This request is already complete. No changes were repeated.", "Этот запрос уже завершён. Изменения не повторялись."],
                ["No valid MTEF data after editing: ", "После редактирования отсутствуют корректные данные MTEF: "],
                ["The graphic has been replaced or moved to another frame.", "Изображение заменено или перенесено в другой фрейм."],
                ["The callback belongs to a different script installation.", "Обработчик запущен из другой установки скриптов."],
                ["MTGate did not supply an explanation in Result.Message.", "MTGate не передал объяснение в Result.Message."],
                ["Equation content and file extension differ.", "Содержимое формулы не соответствует расширению файла."],
                ["The request changed; its result was not overwritten.", "Запрос изменился; его результат не перезаписан."],
                ["The result identifiers do not match the request.", "Идентификаторы результата не соответствуют запросу."],
                ["Pending document/path mismatch", "Публикация или путь ожидающего запроса не совпадает"],
                ["Cannot determine GIF vertical resolution.", "Не удалось определить вертикальное разрешение GIF."],
                ["MTGate reports that the equation was edited.", "MTGate сообщил об успешном редактировании формулы."],
                ["Run the handler from the original script folder.", "Запустите обработчик из исходной папки скриптов."],
                ["The target object identifiers do not match.", "Идентификаторы исходного объекта не совпадают."],
                ["An INI value contains a line break or NUL.", "Значение INI содержит перевод строки или NUL."],
                ["The equation was moved to another document.", "Формула перенесена в другую публикацию."],
                ["Unsupported MTGate protocol.", "Не поддерживается версия протокола MTGate."],
                ["Unable to determine the equation document.", "Не удалось определить публикацию формулы."],
                ["The source document is no longer open.", "Исходная публикация больше не открыта."],
                ["The INI contains a different command.", "INI содержит другую команду."],
                ["Unable to measure equation height.", "Не удалось определить высоту формулы."],
                ["Result.Changed must be 0 or 1.", "Result.Changed должно быть 0 или 1."],
                ["The object is no longer available.", "Объект больше недоступен."],
                ["Invalid MTFileTools client: ", "Некорректный клиент MTFileTools: "],
                ["Receipt INI path mismatch", "Путь INI в квитанции не совпадает"],
                ["MTGate.ini is not an INI file.", "MTGate.ini не имеет формата INI."],
                ["Invalid Result.DetailCount.", "Некорректное Result.DetailCount."],
                ["The command context was changed.", "Контекст команды изменён."],
                ["The equation has no text anchor.", "У формулы нет привязки к тексту."],
                ["The equation file is missing: ", "Не найден файл формулы: "],
                ["MTFileTools client not found: ", "Клиент MTFileTools не найден: "],
                ["Invalid equation scale.", "Некорректный масштаб формулы."],
                ["Dialog settings applied: ", "Настройки Dialog применены: "],
                ["Unknown Result.Status: ", "Неизвестное Result.Status: "],
                ["Text wrap was disabled.", "Обтекание текста отключено."],
                ["The result was not applied.", "Результат не применён."],
                ["Independent copy retained: ", "Отдельная копия сохранена: "],
                ["Duplicate INI section: ", "Повторяющийся раздел INI: "],
                ["Unable to open file: ", "Не удалось открыть файл: "],
                ["partially or not applied", "частично или не применены"],
                ["Cannot close: ", "Не удалось закрыть файл: "],
                ["Request file not found: ", "Не найден файл запроса: "],
                ["Duplicate INI key: ", "Повторяющийся ключ INI: "],
                ["Missing INI value: ", "Не задано значение INI: "],
                ["Unable to restore ", "Не удалось восстановить "],
                ["Final spacing: ", "Итоговый интервал: "],
                ["Link updated: ", "Связь обновлена: "],
                ["Recomposition: ", "Перекомпоновка: "],
                ["Error code: ", "Код ошибки: "],
                ["fileName: ", "Файл: "],
                ["number: ", "Номер: "],
                ["line: ", "Строка: "],
                ["name: ", "Тип: "]
            ];
            var states = [
                ["Link updated: yes", "Связь обновлена: да"],
                ["Link updated: no", "Связь обновлена: нет"],
                ["Dialog settings applied: yes", "Настройки Dialog применены: да"],
                ["Dialog settings applied: partially or not applied", "Настройки Dialog применены: частично или не применены"]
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
            var scriptName = 'MT-EditEqProcess.jsx';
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
            // В CS4 выбранный по имени DOM-объект ещё не проверен. До чтения
            // DocumentPath используем запасной журнал приложения.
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
                 * Создаёт локальное окружение MT-EditEqProcess в постоянном движке MTEditEqAsync и вызывает main с доступными
                 * аргументами callback. Получает исходную цель из общего состояния, а результат редактора — из MTGate.ini.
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

                            function open(doc, name, scriptPath) {
                                MTJournal.bind(doc);
                                
                                MTJournal.write('START', 'RUN', name, scriptPath);
                                return {
                                    write: write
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

                    var STATE_KEY = MTGateSessionKey($.fileName);
                    var title = 'MT-EditEqProcess';
                    var ru = String($.locale).toLowerCase().indexOf('ru') === 0;
                    var scriptFolder = new File($.fileName).parent;
                    var gateFolder = new Folder(scriptFolder.fullName + '/MTGateCC');
                    var iniFile = new File(gateFolder.fullName + '/MTGate.ini');
                    var requestState = $.evalFile(new File(scriptFolder.fullName + '/MT-GateRequestState.jsxinc'));
                    var doc, settings, restored = [],
                        notes = [];
                    var log = null;

                    /**
                     * Передаёт этап операции в открытый журнал. Если сеанс журнала ещё не создан, запись не выполняет.
                     */
                    function audit(level, action, subject, detail) {
                        if (log) log.write(level, action, subject, detail);
                    }

                    /**
                     * Выбирает русский или английский вариант строки по текущему флагу ru. Этот флаг сначала зависит от локали,
                     * затем может быть переопределён настройками операции.
                     */
                    function tr(en, russian) {
                        var original = ru ? russian : en;
                        return en.length < 8 || russian.length < 8 ? original : MTUI.record(original, en, russian);
                    }

                    function message(s, bad, type) {
                        var level = bad ? 'ERROR' : type === 'warning' ? 'WARNING' : 'INFO';
                        MTJournal.write(level, 'CALLBACK_REPORT', '', s);
                        var lastReport = String(s);
                        if (log) {
                            log.write(bad ? 'ERROR' : 'END', 'REPORT', iniFile.fsName, lastReport);
                        }
                        MTUI.notify(MTUIMessage(lastReport), type || (bad ? 'error' : 'info'));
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
                     * Собирает пояснение EXE из Result.Message, ErrorCode и Detail1…DetailN. Проверяет целый DetailCount от 0 до
                     * 1000 и наличие требуемых подробностей.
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
                     * Сопоставляет сохранённый pending с документом, фреймом, графикой, связью и путями текущего запроса.
                     * Отклоняет закрытую публикацию, замену или перенос объекта, перепривязку файла и другую установку скриптов до
                     * изменения документа.
                     */
                    function validateTarget(p, pending) {
                        if (!valid(pending.document) || !valid(pending.frame) || !valid(pending.graphic)) throw Error(tr(
                            'The original document or equation has been closed or removed.',
                            'Исходная публикация закрыта либо формула удалена.'));
                        // В CS4 ссылка на DOM-объект может разрешаться по имени.
                        // Сверяем отдельный снимок из pending и с текущим экземпляром, и с INI.
                        if ((mtIsCS4
                                ? !sameText(MTCS4DocumentId(pending.document, true), pending.documentId) ||
                                    !sameText(pending.documentId, get(p, 'Context', 'DocumentId', true))
                                : !sameText(pending.document.id, get(p, 'Context', 'DocumentId', true))) || !sameText(pending.frame.id,
                                get(p, 'Context', 'FrameId', true)) || !sameText(pending.graphic.id, get(p, 'Context', 'GraphicId',
                                true)))
                            throw Error(tr('The target object identifiers do not match.',
                                'Идентификаторы исходного объекта не совпадают.'));
                        var currentDocs = list(app.documents),
                            found = false;
                        for (var i = 0; i < currentDocs.length; i++)
                            if (mtIsCS4
                                    ? MTCS4DocumentId(currentDocs[i], true) === pending.documentId
                                    : currentDocs[i].id === pending.document.id) found = true;
                        if (!found) throw Error(tr('The source document is no longer open.',
                            'Исходная публикация больше не открыта.'));
                        var frame = concrete(pending.frame),
                            g = concrete(pending.graphic),
                            link = g.itemLink;
                        if (mtIsCS4
                                ? MTCS4DocumentId(documentOf(frame), true) !== pending.documentId
                                : !sameText(documentOf(frame).id, pending.document.id)) throw Error(tr(
                            'The equation was moved to another document.', 'Формула перенесена в другую публикацию.'));
                        if (frame.graphics.length !== 1 || frame.graphics.item(0).id !== g.id || g.parent.id !== frame.id)
                        throw Error(tr('The graphic has been replaced or moved to another frame.',
                                'Изображение заменено или перенесено в другой фрейм.'));
                        if (!valid(link) || link.status === LinkStatus.LINK_EMBEDDED || !sameText(link.id, pending.linkId) || !
                            sameText(link.id, get(p, 'Context', 'LinkId', true))) throw Error(tr(
                            'The equation link was replaced or embedded during editing.',
                            'За время редактирования связь формулы заменена либо объект встроен.'));
                        if (FSO.path(new File(link.filePath)) !== FSO.path(new File(pending.sourcePath))) throw Error(tr(
                            'The equation was relinked while the editor was open.',
                            'Пока редактор был открыт, формулу перепривязали к другому файлу.'));
                        if (FSO.path(new File(get(p, 'Context', 'OriginalEquationPath', true))) !== FSO.path(new File(pending.sourcePath)) || FSO.path(new File(get(p, 'Context', 'EquationPath', true))) !== FSO.path(new File(
                                pending.editPath)))
                            throw Error(tr('The command context was changed.', 'Контекст команды изменён.'));
                        if (FSO.path(new Folder(get(p, 'Context', 'ScriptsFolder', true))) !== FSO.path(scriptFolder)) throw Error(
                            tr('The callback belongs to a different script installation.',
                                'Обработчик запущен из другой установки скриптов.'));
                        var anchor = anchorOf(frame);
                        if (anchor && anchor.root.allGraphics.length !== 1) throw Error(tr(
                            'The equation is now inside a multi-graphic anchored group.',
                            'Формула теперь находится в привязанной группе с несколькими изображениями.'));
                        return {
                            frame: frame,
                            graphic: g,
                            link: link
                        };
                    }

                    var MTSettings = (
                        /**
                         * Создаёт автономный модуль настроек с владельцем EditEq. Предоставляет загрузку глобального/локального INI,
                         * чтение протокола и ограниченную запись только в MTGate.ini.
                         */
                        function() {
                            var OWNER = "EditEq";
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
                             * Кодирует строку в байтовое представление UTF-16LE с BOM FF FE. Возвращает данные для бинарной записи
                             * служебного INI.
                             */
                            function utf16LEBytes(source) {
                                var bytes = [],
                                    blocks = ["\xFF\xFE"],
                                    i, code, result;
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
                                source = null;
                                result = blocks.join("");
                                blocks = null;
                                return result;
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
                                        if (chars.length === 4096) {
                                            blocks.push(chars.join(""));
                                            chars.length = 0;
                                        }
                                    }
                                    if (chars.length) blocks.push(chars.join(""));
                                    chars = null;
                                    raw = null;
                                    result = blocks.join("");
                                    blocks = null;
                                    return result.replace(/^\uFEFF/, "");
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
                             * Сравнивает полные пути двух файлов настроек; в Windows игнорирует регистр. Используется для предотвращения
                             * повторного назначения и смешения локального и глобального INI.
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
                                        bytes = null;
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
                             * Требует действительный сохранённый документ и доступную папку публикации. Возвращает эту папку либо
                             * прекращает загрузку настроек с понятным сообщением.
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
                                    values = defaults(),
                                    lines;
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
                                if (!localDoc || !localDoc.isIni)
                                    lines = parse(format(values, localDoc || globalDoc)).lines;
                                documentFolder(target);
                                if (globalFile.exists && (!localDoc || !localDoc.isIni)) {
                                    writeBatch([{
                                        file: localFile,
                                        text: finish(lines)
                                    }]);
                                    localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE', localFile);
                                }
                                globalDoc = null;
                                localDoc = null;
                                lines = null;
                                var context = {
                                    folder: folder,
                                    globalFile: globalFile,
                                    documentFile: localFile,
                                    document: target,
                                    values: values
                                };
                                values.myPath = localValue(context, OWNER, 'Folder', localFolder.fullName + '/Equations');
                                localNotice('OK', 'LOAD_SETTINGS', localFile);

                                MTUI.configureNotifications(values, folder, target);
                                return context;
                            }

                            /**
                             * Повторно читает локальный файл и получает указанное поле. При отсутствии поля возвращает переданное
                             * резервное значение.
                             */
                            function localValue(context, section, key, fallback) {
                                var parsed = read(context.documentFile),
                                    value = parsed ? get(parsed, section, key) : undefined;
                                return value === undefined ? fallback : value;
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
                                writeBatch: writeProtocol
                            };

                        })();

                    var FSO = {
                        name:
                            /**
                             * Декодирует имя File через File.decode и возвращает только имя без папки. Используется в проверках шаблона и
                             * пользовательских отчётах.
                             */
                            function(f) {
                                return File.decode(f.name);
                            },
                        path:
                            /**
                             * Нормализует полный путь для сравнения: по возможности разрешает alias, в Windows переводит регистр в нижний.
                             * Ошибка разрешения alias оставляет исходный путь.
                             */
                            function(f) {
                                var s = f.fullName;
                                try {
                                    if (f.alias) {
                                        var r = f.resolve();
                                        if (r) s = r.fullName;
                                    }
                                } catch (_) {}
                                return File.fs === 'Windows' ? s.toLowerCase() : s;
                            }
                    };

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
                     * Формирует ключ DOM-объекта из типа и id, а при отсутствии id — из toSpecifier(). Недоступный объект
                     * отклоняет; ключ используется для сравнения контейнеров.
                     */
                    function key(o) {
                        if (!valid(o)) throw new Error(tr('The object is no longer available.', 'Объект больше недоступен.'));
                        var id = optional(o, 'id');
                        if (id !== null && id !== undefined) return kind(o) + ':' + id;
                        return o.toSpecifier();
                    }

                    /**
                     * Создаёт обычный массив из коллекции InDesign, сохраняя её порядок и разрешая каждый элемент через concrete.
                     * Пустая коллекция даёт пустой массив.
                     */
                    function list(c) {
                        if (!c) return [];
                        var a = [],
                            i;
                        for (i = 0; i < c.length; i++) a.push(concrete(c.item ? c.item(i) : c[i]));
                        return a;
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

                    /**
                     * Добавляет пояснение в row.warnings. Само предупреждение не превращает частично оформленную формулу в ошибку.
                     */
                    function warn(row, s) {
                        row.warnings.push(s);
                    }

                    /**
                     * Прерывает текущий шаг обработки исключением Error с переданным текстом. Отчёт и итоговый статус формирует
                     * главный обработчик.
                     */
                    function fail(s) {
                        throw new Error(s);
                    }

                    /**
                     * Сохраняет прежнее значение указанного свойства в restored и устанавливает временное. Используется для единиц
                     * измерения и отключения перерисовки при обработке.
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
                        restored.length = 0;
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
                            if (f.error || typeof data !== 'string' || data.length !== expectedLength || f.length !== expectedLength)
                                fail(f.error || 'Incomplete binary read: ' + f.fsName);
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
                     * Получает исходную базовую линию из уже проверенного двоичного снимка файла по его распознанному расширению.
                     * Возвращает число либо null без повторного чтения и без применения масштаба.
                     */
                    function baselineFromData(data, extension) {
                        return mtFileTools().baseline(data, extension);
                    }

                    /**
                     * Применяет обтекание по настройкам: отключает его у графики, фрейма и родительских групп либо задаёт
                     * JUMP_OBJECT_TEXT_WRAP с выбранным нижним отступом. Отмечает row.wrapDisabled при успешном отключении.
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
                     * Оформляет привязанную формулу: задаёт обтекание, выбранный масштаб, подгонку фрейма и для строчной привязки
                     * базовую линию и интерлиньяж. Для произвольной/надстрочной привязки сохраняет текстовое положение с
                     * предупреждением; отсутствие метаданных baseline сохраняет существующий сдвиг.
                     * Запоминает состояние цели и вычисленные числовые параметры до их изменения для последующего разбора ошибки.
                     */
                    function applyEquation(row, knownBaseline) {
                        
                        var frame = row.frame,
                            g,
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
                     * Перекомпоновывает документ и уточняет нижний отступ оформленной формулы по фактическому числу строк
                     * абзаца. Учитывает приоритет отключения обтекания; ошибки перекомпоновки и итогового интервала добавляет в
                     * строку результата.
                     * Ошибки перекомпоновки и интервалов сохраняет с текущей строкой и доступными входными значениями.
                     */
                    function finishSpacing(row) {
                        
                        var anchor, single, paragraph;
                        try {
                            doc.recompose();
                        } catch (e) {
                            MTJournal.error('RECOMPOSE_OR_SPACING', e);
                            if (row.layoutApplied) row.errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                                errorText(e));
                            return;
                        }
                        if (row.layoutApplied && !row.errors.length) {
                            try {
                                
                                single = false;
                                if (!settings.myDisableTextWrap && settings.myDopShiftingFlag) {
                                    anchor = anchorOf(row.frame);
                                    paragraph = anchor.character.paragraphs.item(0);
                                    single = paragraph.lines.length === 1;
                                }
                                setWrap(row, single);
                            } catch (e) {
                                MTJournal.error('RECOMPOSE_OR_SPACING', e);
                                row.errors.push(tr('Final spacing: ', 'Итоговый интервал: ') + errorText(e));
                            }
                        }
                        try {
                            doc.recompose();
                        } catch (e) {
                            MTJournal.error('RECOMPOSE_OR_SPACING', e);
                            if (row.layoutApplied) row.errors.push(tr('Recomposition: ', 'Перекомпоновка: ') +
                                errorText(e));
                        }
                    }

                    /**
                     * Выбирает оформление в зависимости от текстовой привязки. Для привязанной формулы вызывает applyEquation и
                     * finishSpacing, для объекта страницы применяет масштаб, подгонку и обтекание с пояснением о неприменимости
                     * текстовой базовой линии.
                     */
                    function layout(row, knownBaseline) {
                        if (anchorOf(row.frame)) {
                            applyEquation(row, knownBaseline);
                            finishSpacing(row);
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
                        doc.recompose();
                        warn(row, tr(
                            'The equation has no text anchor. Scale, frame fit and text wrap were applied; baseline and text leading do not apply.',
                            'У формулы нет привязки к тексту. Применены масштаб, подгонка фрейма и обтекание; базовая линия и интерлиньяж текста неприменимы.'
                            ));
                    }

                    function main() {

                        var state, pending, p, id = '',
                            claimed = false,
                            redelivering = false,
                            updated = false,
                            layoutOK = false,
                            row = null,
                            finalStatus = 'Failed',
                            report = '',
                            external = '',
                            target, result, changed, error = '';

                        function applyResult() {
                            
                            try {
                                remember(app.scriptPreferences, 'enableRedraw', false);
                                // CS4 читает координаты в единицах линеек документа.
                                // Обе линейки ниже переключаются в пункты. restoreAll()
                                // восстанавливает каждую настройку даже при ошибке обработки.
                                if (!mtIsCS4) {
                                    remember(app.scriptPreferences, 'measurementUnit', MeasurementUnits.POINTS);
                                }
                                remember(doc.viewPreferences, 'horizontalMeasurementUnits', MeasurementUnits.POINTS);
                                remember(doc.viewPreferences, 'verticalMeasurementUnits', MeasurementUnits.POINTS);
                                audit('BEGIN', 'UPDATE_LINK', effective.fsName, 'RequestId=' + id);
                                target.link.update();
                                updated = true;
                                audit('OK', 'UPDATE_LINK', effective.fsName, 'RequestId=' + id);
                                row = {
                                    frame: target.frame,
                                    graphic: concrete(target.frame.graphics.item(0)),
                                    name: FSO.name(effective),
                                    warnings: [],
                                    errors: []
                                };
                                audit('BEGIN', 'LAYOUT', effective.fsName, 'RequestId=' + id);
                                try {
                                    layout(row, knownBaseline);
                                } catch (e) {
                                    MTJournal.error('LAYOUT', e);
                                    row.errors.push(errorText(e));
                                }
                                layoutOK = !!row.layoutApplied && !row.errors.length;
                                audit(layoutOK ? 'OK' : 'ERROR', 'LAYOUT', effective.fsName, row.errors.join('\n'));
                            } finally {
                                restoreAll();
                            }
                        }
                        try {
                            p = readProtocol();
                            id = protocolId(p);
                            // DocumentPath содержит fsName. Сохраняем буквальный % в пути журнала CS4.
                            var logDocFile = new File(mtIsCS4
                                ? get(p, 'Context', 'DocumentPath', true).replace(/%/g, '%25')
                                : get(p, 'Context', 'DocumentPath', true));
                            MTUI.configureNotifications(null, scriptFolder, logDocFile.parent);
                            try {
                                MTJournal.bind({filePath: logDocFile.parent, name: logDocFile.name});
                            } catch (LogReadError) {
                                
                            }
                            log = MTLog.open({
                                filePath: logDocFile.parent,
                                name: logDocFile.name
                            }, 'MT-EditEqProcess.jsx', String($.fileName));
                            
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
                            if (get(p, 'Result', 'RequestId', true) !== id || get(p, 'Processing', 'RequestId', true) !== id)
                            throw Error(tr('The result identifiers do not match the request.',
                                    'Идентификаторы результата не соответствуют запросу.'));
                            ru = get(p, 'Context', 'Language', false) === 'Russian';
                            state = $.global[STATE_KEY];
                            
                            if (!state || state.id !== get(p, 'Context', 'SessionId', true)) throw Error(tr(
                                'The request belongs to another InDesign session. The equation was not updated. Run the handler in the original InDesign instance; after restarting InDesign, check the saved equation file manually.',
                                'Запрос относится к другому сеансу InDesign. Формула не обновлена. Запустите обработчик в исходном экземпляре InDesign; после перезапуска InDesign проверьте сохранённый файл формулы вручную.'
                                ));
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
                                report = tr('This request is already complete. No changes were repeated.\n',
                                    'Этот запрос уже завершён. Изменения не повторялись.\n') + get(p, 'Processing',
                                    'Message', false);
                                var completedStatus = get(p, 'Processing', 'Status', true);
                                p = null;
                                message(report, false, MTUI.notificationType(completedStatus));
                                return;
                            }
                            pending = state.pending;

                            if (!pending || pending.id !== id) throw Error(tr(
                                'The original equation context is unavailable. Nothing was updated.',
                                'Контекст исходной формулы недоступен. Ничего не обновлено.'));
                            if (FSO.path(new Folder(get(p, 'Context', 'ScriptsFolder', true))) !== FSO.path(scriptFolder))
                            throw Error(tr('Run the handler from the original script folder.',
                                    'Запустите обработчик из исходной папки скриптов.'));
                            if (pending.stage === 'processing' || get(p, 'Processing', 'Status', true) === 'Running') throw Error(
                                tr('This result is already being processed; a repeated call was ignored.',
                                    'Этот результат уже обрабатывается; повторный вызов пропущен.'));
                            result = get(p, 'Result', 'Status', true);
                            if (/^(Pending|Running)$/i.test(result)) {
                                p = null;
                                message(tr('MTGateCC.exe has not written a final result yet. The equation was not updated. Run this handler after MTGate finishes.',
                                    'MTGateCC.exe ещё не записал окончательный результат. Формула не обновлена. Запустите обработчик после завершения MTGate.'
                                    ), false);
                                return;
                            }
                            if (!/^(Succeeded|Failed|Cancelled)$/i.test(result)) throw Error(tr('Unknown Result.Status: ',
                                'Неизвестное Result.Status: ') + result);
                            external = resultText(p);
                            if (/^Succeeded$/i.test(result)) {
                                changed = get(p, 'Result', 'Changed', true);
                                if (changed !== '0' && changed !== '1') throw Error(tr('Result.Changed must be 0 or 1.',
                                    'Result.Changed должно быть 0 или 1.'));
                            }
                            // Claim before touching the document. A failed INI write leaves this request retryable.
                            processingWrite(id, {
                                Status: 'Running',
                                LinkUpdated: '0',
                                LayoutApplied: '0',
                                Message: '',
                                CompletedUTC: ''
                            });
                            claimed = true;
                            pending.stage = 'processing';
                            if (!/^Succeeded$/i.test(result)) {
                                finalStatus = /^Cancelled$/i.test(result) ? 'Cancelled' : 'Failed';
                                report = tr('MTGate did not complete editing. The equation in InDesign was not updated.\n',
                                        'MTGate не завершил редактирование. Формула в InDesign не обновлена.\n') +
                                    (external || tr('MTGate did not supply an explanation in Result.Message.',
                                        'MTGate не передал объяснение в Result.Message.'));
                            } else if (changed === '0') {
                                finalStatus = 'Succeeded';
                                report = tr('The equation file did not change. Link and layout were left unchanged.',
                                    'Файл формулы не изменился. Связь и оформление оставлены без изменений.');
                                audit('SKIP', 'UNCHANGED', pending.editPath, 'RequestId=' + id);
                            } else {
                                target = validateTarget(p, pending);
                                p = null;

                                doc = pending.document;
                                MTJournal.bind(doc);
                                settings = loadSettings(doc);
                                ru = settings.myLanguage === 'Russian';
                                var effective = new File(pending.editPath);
                                
                                if (!effective.exists) throw Error(tr('The equation file is missing: ',
                                    'Не найден файл формулы: ') + effective.fsName);
                                audit('BEGIN', 'CHECK_MTEF', effective.fsName, 'RequestId=' + id);
                                var equationData = binary(effective),
                                    mtef = mtFileTools().inspect(equationData, false, effective.fsName);
                                if (!mtef.extension) throw Error(tr('No valid MTEF data after editing: ',
                                    'После редактирования отсутствуют корректные данные MTEF: ') + mtef.reason);
                                if (mtef.extension !== effective.name.split('.').pop().toLowerCase()) throw Error(tr(
                                    'Equation content and file extension differ.',
                                    'Содержимое формулы не соответствует расширению файла.'));
                                var knownBaseline = null;
                                try {
                                    knownBaseline = baselineFromData(equationData, mtef.extension);
                                } catch (baselineError) {
                                    MTJournal.error('BASELINE_METADATA_IGNORED', baselineError);
                                    notes.push(tr('Baseline metadata could not be read; it was ignored. ',
                                        'Не удалось прочитать метаданные базовой линии; они пропущены. ') + errorText(
                                        baselineError));
                                }
                                audit('OK', 'CHECK_MTEF', effective.fsName, mtef.reason);
                                equationData = mtef = mtNativeAdapter = null;
                                applyResult();
                                report = tr('MTGate reports that the equation was edited.',
                                    'MTGate сообщил об успешном редактировании формулы.');
                                if (external) report += '\n' + external;
                                report += '\n' + tr('Link updated: ', 'Связь обновлена: ') + (updated ? tr('yes', 'да') : tr('no',
                                    'нет'));
                                report += '\n' + tr('Dialog settings applied: ', 'Настройки Dialog применены: ') + (layoutOK ? tr(
                                    'yes', 'да') : tr('partially or not applied', 'частично или не применены'));
                                if (row && row.wrapDisabled) report += '\n' + tr('Text wrap was disabled.',
                                    'Обтекание текста отключено.');
                                if (row) {
                                    if (row.warnings.length) report += '\n' + row.warnings.join('\n');
                                    if (row.errors.length) report += '\n' + row.errors.join('\n');
                                }
                                if (notes.length) report += '\n' + notes.join('\n');
                                finalStatus = layoutOK ? (row.warnings.length || notes.length ? 'Warning' : 'Succeeded') : 'Failed';
                            }
                        } catch (e) {
                            MTJournal.error('EDIT_PROCESS', e);
                            error = errorText(e);
                            if (redelivering) report = receipt.report + '\n' + tr(
                                'The document was already processed; final status delivery failed. Retry after resolving the write error.\n',
                                'Документ уже обработан; повторная запись итогового статуса не удалась. Устраните ошибку записи и повторите обработчик.\n'
                                ) + error;
                            else if (claimed && /^Succeeded$/i.test(result || '')) report = tr(
                                    'MTGate reported successful editing, but InDesign processing failed.\n',
                                    'MTGate сообщил об успешном редактировании, но обработка в InDesign завершилась ошибкой.\n') +
                                (external ? external + '\n' : '') + tr('Link updated: ', 'Связь обновлена: ') + (updated ? tr('yes',
                                    'да') : tr('no', 'нет')) + '\n' + error;
                            else report = tr('The result was not applied.\n', 'Результат не применён.\n') + error;
                            if (notes.length) report += '\n' + notes.join('\n');
                            finalStatus = 'Failed';
                        }
                        if (pending && pending.separated && new File(pending.editPath).exists) report += '\n' + tr(
                            'Independent copy retained: ', 'Отдельная копия сохранена: ') + pending.editPath;
                        if (claimed) {
                            // Keep a session receipt even if the final INI write fails: never apply the same edit twice.
                            var receipt = {
                                report: report,
                                iniPath: iniFile.fsName,
                                values: {
                                    Status: finalStatus,
                                    LinkUpdated: updated ? '1' : '0',
                                    LayoutApplied: layoutOK ? '1' : '0',
                                    Message: oneLine(report),
                                    CompletedUTC: utcNow()
                                }
                            };
                            rememberCompleted(state, id, receipt);
                            try {
                                processingWrite(id, receipt.values);
                            } catch (e) {
                                MTJournal.error('WRITE_PROCESSING', e);
                                report += '\n' + tr(
                                    'Unable to record the final status. Resolve the INI write error and retry the handler in the same InDesign session; only the saved status will be written.\n',
                                    'Не удалось записать итоговый статус. Устраните ошибку записи INI и повторите обработчик в том же сеансе InDesign: будет записан только сохранённый результат.\n'
                                    ) + errorText(e);
                                finalStatus = 'Failed';
                            }
                        }
                        p = pending = target = row = equationData = mtef = mtNativeAdapter = null;
                        notes.length = 0;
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

