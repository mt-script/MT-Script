/*
Единая модель INI, 3 октября 2026. Глобальный файл сохраняет только MT-Dialog.
MT-RemoveScriptMenu.jsx — документированный полный комплект, 20 сентября 2026.
Актуальная автономная версия комплекта на основе 111.zip. Комментарии описывают входные данные,
результат, изменения состояния и обработку ошибок каждой функции. Исполняемые функции из MT-Common
не загружаются.
*/
#target "InDesign"

(
/**
 * локальное замыкание().
 * Удаляет собственное меню и помеченные действия MT-Script, затем при обнаружении проверенной
 * собственной копии удаляет MT-Start.jsx из соседней Startup Scripts. Не удаляет рабочую папку
 * целиком; сообщает итог и проблемы. Для загрузки настроек требуется сохранённая публикация.
 */
function(){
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

var MTUI = MTCreateUI(new File($.fileName).parent);

var MessageCC = '';
var MessageVer = '';
var Message1 = {en: "\nUnable to load the main script file.\nThe script cannot run.", ru: "\nНе удается загрузить файл с основным кодом.\nСкрипт работать не будет!"}
var Message2 = {en: "Resolved duplication for ", ru: "Убрано дублирование "}
var Message3 = {en: " equations", ru: " формул"}
var Message4 = {en: "Nothing is selected. Process the entire document?", ru: "Ничего не выделено. Обрабатываем вcю публикацию сразу?"}
var Message5 = {en: "Unable to copy file ", ru: "Не удалось скопировать файл "}
var Message6 = {en: "\rto file ", ru: "\rв файл "}
var Message7 = {en: "File ", ru: "Файл "}
var Message8 = {en: " does not exist", ru: " не существует"}
var Message9 = {en: "Invalid format in MTEF-Export.txt", ru: "Неправильный формат файла MTEF-Export.txt"}
var Message10 = {en: " could not be opened", ru: " не открывается"}
var Message11 = {en: "\nUnable to load MT-TreatEq.\nProcessing cannot continue.", ru: "\nНе удается загрузить файл MT-TreatEq.\nОбработка невозможна!"}
var Message12 = {en: "Error in MTEF-Export.txt", ru: "Ошибка файла MTEF-Export.txt"}
var Message13 = {en: "MT-Script error"+MessageCC, ru: "Ошибка MT-Script"+MessageCC}
var Message14 = {en: "Selected object: ", ru: "Выбран "}
var Message15 = {en: ". This is not an equation.\nPlease select an equation.", ru: ". Это не формула.\nПожалуйста, выберите правильно формулу."}
var Message16 = {en: "\nNothing is selected.\nPlease select an equation.", ru: "\nНичего не выбрано!\nПожалуйста, выберите правильно формулу."}
var Message17 = {en: "Unable to run MT-EditEq\nto edit the selected equation.", ru: "Не удалось запустить скрипт MT-EditEq\nдля редактирования выбранной формулы"}
var Message18 = {en: "If you have entered the equation, continue.", ru: "Если Вы набрали формулу, продолжаем"}
var Message19 = {en: "You have not entered an equation.", ru: "Формулу Вы не набрали!"}
var Message20 = {en: "\nUnable to write the INI file.", ru: "\nНе удалось записать ini-файл"}
var Message21 = {en: "Nothing is selected. Processing everything.", ru: "Ничего не выделено. Обрабатываем все"}
var Message22 = {en: ". Processing", ru: ". Обрабатываем"}
var Message23 = {en: "There were ", ru: "Всего было формул для размещения "}
var Message24 = {en: " equations to place.\nProblems occurred with ", ru: " формул.\nПроблемы возникли с "}
var Message25 = {en: " equations.", ru: " формулами"}
var Message26 = {en: "\nSuccessfully placed ", ru: "\nУспешно размещено "}
var Message27 = {en: "This is your first time running MT-Script.\nThe preferences dialog will open.\nChoose your settings and click OK.\nThis message and dialog will not appear automatically again.", 
	ru: "Вы впервые запускаете MT-Script.\nЗапустится диалог параметров скрипта,\nвыберите нужные Вам и нажмите Ok.\nВ дальнейшем это сообщение и диалог появляться не будут."}
var Message28 = {en: "Unable to load MT-Dialog.\nTo configure the settings, try running it\nfrom the Scripts panel.", ru: "Не удается загрузить MT-Dialog.\nДля установки параметров попробуйте\nзапустить его через палитру Скрипты."}
var Message29 = {en: "MathType was not found on your computer.\nMT-EditEq and MT-NewEq cannot run.", ru: "MathType не найден в вашей системе.\nСкрипты MT-EditEq и MT-NewEq\nработать не будут"}
var Message30 = {en: "Please copy the script to the folder\n", ru: "Пожалуйста скопируйте скрипт в папку\n"}
var Message31 = {en: "\nOtherwise, the script cannot run.", ru: "\nиначе скрипт работать не будет!"}
var Message32 = {en: "\nUnable to open file ", ru: "\nНе удалось открыть файл "}
var Message33 = {en: "Checking for duplicate equations", ru: "Проверяю все дублированные формулы"}
var Message34 = {en: "This equation has no duplicates.", ru: "Эта формула не дублировалась"}
var Message35 = {en: "If you have edited the equation, continue.", ru: "Если Вы исправили формулу, продолжаем"}
var Message36 = {en: "The equation has been edited. Continuing...", ru: "Формула исправлена. Работаю дальше"}
var Message37 = {en: "The equation has not been edited.", ru: "Формула не исправлялась"}
var Message38 = {en: "An equation with a missing link cannot be edited.", ru: "Формула с несуществующей связью нередактируема"}
var Message39 = {en: "\nUnable to start MathType.", ru: "\nНе удалось запустить MathType"}
var Message40 = {en: "If you have entered the equation, continue.", ru: "Если Вы набрали формулу, продолжаем"}
var Message41 = {en: "You have not entered an equation.", ru: "Формулу Вы не набрали!"}
var Message42 = {en: "The file named ", ru: "Файл с именем "}
var Message43 = {en: " does not exist.\nMathType will now open. Create a blank equation template,\nsave the file, and run the script again.",
	ru: " не существует.\nСейчас запустится MathType. Сделайте пустой шаблон,\nсохраните файл и запустите макрос еще раз."}
var Message0 = '"20@';
var Message44 = {en: "If you have created the blank equation, continue.", ru: "Если создали пустую формулу, продолжаем"}
var Message45 = {en: "You have not created a blank equation.", ru: "Пустую формулу Вы не создали!"}
var Message46 = {en: "Select the folder containing the equation files", ru: "Выберите путь к файлам с формулами"}
var Message47 = {en: "No eqn*.* files were found in the selected folder. The script cannot run.", ru: "В указанной папке файлов eqn*.* нет. Скрипт работать не будет!"}
var Message48 = {en: "CONTINUE...", ru: "ПРОДОЛЖИТЬ..."}
var Message49 = {en: " is not a MathType file>>", ru: " не является файлом MathType>>"}
var Message50 = {en: " could not be opened>>", ru: " не удалось открыть>>"}
var Message51 = {en: " does not exist>>", ru: " не существует>>"}
var Message52 = {en: " has a MathType version that could not be identified>>", ru: " не удается идентифицировать версию MathType>>"}
var Message53 = {en: "<<The file ", ru: "<<Извините! Файл "}
var Message54 = {en: "No MathType 6.* entry was found in the Windows registry.\nThe equation export folder and the required MathType settings\ncould not be configured automatically.",
	ru: "В сестемном реестре нет записи о MathType 6.*,\n поэтому автоматически установить\nпуть для экспорта формул, а также сделать необходимые\nустановки MathType не удалось."}
var Message55 = {en: "\nUnable to start Microsoft Word.", ru: "\nНе удалось запустить Microsoft Word"}
var Message56 = {en: "If Microsoft Word is closed, continue.", ru: "Если MS Word закрыт, продолжаем"}
var Message57 = {en: "Select the folder containing the equation files", ru: "Выберите путь к файлам с формулами"}
var Message58 = {en: "Unable to run MT-Dialog.", ru: "Не удается запустить скрипт MT-Dialog"}
var Message59 = {en: "\nUnable to open the web browser.", ru: "\nНе удалось запустить Web Brouser"}
var Message60 = {en: "This feature is currently available only in the extended version of MT-Script.\nPlease contact the developer.", ru: "Извините, но сейчас этот функционал доступен\nтолько в расширенной версии MT-Script.\nПожалуйста, обратитесь к разработчику"}
var Message61 = {en: "No document is open.\nOpen a document to continue.", ru: "Нет ни одного открытого документа.\nНет, я так работать не буду."}
var Message62 = {en: "Unsaved documents cannot be processed.", ru: "Несохраненные документы не могут быть обработаны."}
var Message63 = {en: "Select a MathType preferences file...", ru: "Выберите Preference файл..."}

var Message64 = {en: "Unembedded ", ru: "Всего было экспортировано "}
var Message65 = {en: " links.\nOf these, ", ru: " встроенных связей.\nИз них было "}
var Message66 = {en: " were MathType equations.", ru: " формул MathType"}

var Message67 = {en: "MT-Script has been removed from the menu.", ru: "MT-Script успешно удален из меню."}
var Message68 = {en: "MT-Start.jsx has been removed from the Startup Scripts folder.", ru: "Файл MT-Start успешно удален из папки Startup Scripts."}
var Message69 = {en: "MT-Start.jsx was not found in the Startup Scripts folder.", ru: "Файл MT-Start в папке Startup Scripts не найден."}

// Text used by MT-Dialog.
var MTDialogText = {
    platform: {en: "Platform", ru: "Платформа"},
    language: {en: "Interface language", ru: "Язык интерфейса"},
    pcTip: {en: "The current MathType integration supports Windows.", ru: "Текущая интеграция с MathType рассчитана на Windows."},
    basic: {en: "Equation layout", ru: "Размещение формул"},
    additional: {en: "Additional settings", ru: "Дополнительные параметры"},
    conversion: {en: "MathType preferences and file format", ru: "Настройки MathType и формат файлов"},
    baseline: {en: "Additional baseline shift:", ru: "Дополнительный сдвиг базовой линии:"},
    baselineTip: {en: "Adds a correction to the baseline shift read from the equation.", ru: "Добавляет поправку к сдвигу базовой линии, считываемому из формулы."},
    above: {en: "Additional space above the equation:", ru: "Дополнительный интервал над формулой:"},
    aboveTip: {en: "Sets the distance from the top of the equation to the baseline of the preceding line. Enter -100 to use auto leading.", ru: "Задает расстояние от верхнего края формулы до базовой линии предыдущей строки. Значение -100 включает автоинтерлиньяж."},
    below: {en: "Space below: multiline paragraph", ru: "Интервал снизу: многострочный абзац"},
    belowTip: {en: "Sets the bottom text wrap offset for an equation in a multiline paragraph.", ru: "Задает нижний отступ обтекания формулы в многострочном абзаце."},
    single: {en: "Separate spacing for single-line paragraphs", ru: "Отдельный интервал для однострочных абзацев"},
    singleTip: {en: "Uses a separate bottom text wrap offset when the equation is in a single-line paragraph.", ru: "Задает отдельный нижний отступ обтекания формулы в однострочном абзаце."},
    scale: {en: "Scale equations in the selection", ru: "Изменять масштаб формул в выбранной области"},
    scaleTip: {en: "Sets the equation scale. When unchecked, the existing scale is preserved.", ru: "Устанавливает масштаб формул. Если отключено, сохраняется текущий масштаб."},
    noWrap: {en: "Disable text wrap", ru: "Не делать обтекание текста"},
    noWrapTip: {en: "Turns off text wrap for equations when they are placed or processed. Existing equations change when processed, not when this dialog is saved.", ru: "Отключает обтекание при размещении и обработке формул. Для существующих формул настройка применяется при их обработке, а не при сохранении этого диалога."},
    leading: {en: "Apply equation leading (all scripts)", ru: "Устанавливать интерлиньяж формул (все скрипты)"},
    leadingTip: {en: "Sets the leading for equations. When unchecked, the existing leading is preserved.", ru: "Устанавливает интерлиньяж формул. Если отключено, текущий интерлиньяж сохраняется."},
    duplicates: {en: "Check for duplicate equations before editing (MT-Edit)", ru: "Проверять дублирование перед редактированием (MT-Edit)"},
    duplicatesTip: {en: "Checks for duplicate equations before editing. When unchecked, editing an equation also changes all copies linked to the same file.", ru: "Проверяет дублирование формул перед редактированием. Если отключено, изменение формулы затрагивает все ее копии, связанные с тем же файлом."},
    transitions: {en: "Check for single-line/multiline transitions (MT-Edit, MT-New)", ru: "Проверять переход между типами абзацев (MT-Edit, MT-New)"},
    transitionsTip: {en: "Updates the bottom text wrap offset when a paragraph changes between a single line and multiple lines.", ru: "Обновляет нижний отступ обтекания при переходе между однострочным и многострочным абзацем."},
    gate: {en: "Show messages", ru: "Показывать сообщения"},
    gateTip: {en: "Duplicates script messages in popup notifications (success, information, warnings and errors).", ru: "Дублирует сообщения скриптов во всплывающих уведомлениях: успех, информация, предупреждения и ошибки."},
    progress: {en: "Show a progress bar (all scripts)", ru: "Показывать индикатор выполнения (все скрипты)"},
    progressTip: {en: "Displays the progress of script operations.", ru: "Отображает ход выполнения операций скриптов."},
    pt: {en: "pt", ru: "пт"},
    autoPt: {en: "pt (-100 = Auto)", ru: "пт (-100 = авто)"},
    percent: {en: "%", ru: "%"},
    pref: {en: "Preferences file: ", ru: "Файл настроек: "},
    none: {en: "not selected", ru: "не выбран"},
    prefTip: {en: "Select a MathType preferences file (.eqp) for batch conversion.", ru: "Выберите файл настроек MathType (.eqp) для пакетного преобразования."},
    clearPref: {en: "Clear", ru: "Убрать"},
    clearPrefTip: {en: "Clears the file selection. The preferences stored in the equations will be preserved.", ru: "Убирает выбранный файл. Настройки, сохраненные в формулах, останутся без изменений."},
    choosePref: {en: "Select a MathType preferences file", ru: "Выберите файл настроек MathType"},
    format: {en: "Equation format:", ru: "Формат формул:"},
    aboutTip: {en: "About MT-Script", ru: "О программе MT-Script"},
    ok: {en: "OK", ru: "OK"},
    cancel: {en: "Cancel", ru: "Отмена"},
    numberError: {en: "Enter a valid number. Use a decimal point or comma.", ru: "Введите корректное число. Разделитель дробной части — точка или запятая."},
    scaleError: {en: "The scale must be greater than zero.", ru: "Масштаб должен быть больше нуля."},
    fileError: {en: "Unable to save the settings.\n", ru: "Не удалось сохранить настройки.\n"},
    versionError: {en: "This version of InDesign is outside the supported range.", ru: "Эта версия InDesign находится вне поддерживаемого диапазона."}
};
/* MT-Script settings. ExtendScript / ECMAScript 3.
   Standalone settings helpers; runtime entry points embed their own copy.
   Reads the original 18-line format and INI; writes INI only.
   Original setting names and defaults follow the source package 111.zip. */

var MTSettings = (function(){
var OWNER="RemoveScriptMenu";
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
var serial=0;
function text(en,ru){return String($.locale).toLowerCase().indexOf("ru")===0?ru:en;}

    // trim: внутренний помощник единого формата настроек.
function trim(value) { return String(value).replace(/^\s+|\s+$/g, ""); }

    // fail: внутренний помощник единого формата настроек.
function fail(en, ru, detail) { throw MTUI.attach(new Error(text(en, ru) + (detail ? "\n" + detail : "")), en + (detail ? "\n" + detail : ""), ru + (detail ? "\n" + detail : "")); }

    // copy: внутренний помощник единого формата настроек.
function copy(source) {
        var result = {}, i;
        for (i = 0; i < schema.length; i++) result[schema[i][2]] = source[schema[i][2]];
        return result;
    }

    // defaults: внутренний помощник единого формата настроек.
function defaults() {
        var result = {}, i;
        for (i = 0; i < schema.length; i++) result[schema[i][2]] = schema[i][4];
        result.myCompType = File.fs === "Macintosh" ? "Mac" : "PC";
        result.myLanguage = String($.locale).toLowerCase().indexOf("ru") === 0 ? "Russian" : "English";
        return result;
    }

    // number: внутренний помощник единого формата настроек.
function number(value) {
        var s = trim(value).replace(",", ".");
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
        var n = Number(s);
        return isFinite(n) ? n : null;
    }

    // convert: внутренний помощник единого формата настроек.
function convert(entry, value) {
        var s = trim(value), lower = s.toLowerCase(), n;
        switch (entry[3]) {
        case "string": return String(value);
        case "number": case "scale":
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
        fail("Invalid setting", "Некорректное значение настройки", entry[0] + "/" + entry[1] + " = " + value);
    }

    // readBytes: внутренний помощник единого формата настроек.
function readBytes(file) {
        var f = new File(file.fullName), result, error;
        f.encoding = "BINARY";
        if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
        try {
            f.encoding = "BINARY";
            if (!f.seek(0, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
            result = f.read();
            error = f.error;
            if (error || typeof result !== "string" || result.length !== f.length)
                fail("Unable to read the complete file", "Не удалось прочитать файл полностью", f.fsName + (error ? "\n" + error : ""));
        } finally { f.close(); }
        return result;
    }

    // utf16LEBytes: внутренний помощник единого формата настроек.
function utf16LEBytes(source) {
        var bytes = ["\xFF\xFE"], i, code;
        source = String(source);
        for (i = 0; i < source.length; i++) {
            code = source.charCodeAt(i);
            bytes.push(String.fromCharCode(code & 255, code >>> 8));
        }
        return bytes.join("");
    }

    // readText: внутренний помощник единого формата настроек.
function readText(file) {
        var raw = readBytes(file), f, result, encoding = "CP1251", skip = 0, error, chars, i, little;
        if (raw.substr(0, 2) === "\xFF\xFE") { encoding = "UTF-16LE"; skip = 2; }
        else if (raw.substr(0, 2) === "\xFE\xFF") { encoding = "UTF-16BE"; skip = 2; }
        else if (raw.substr(0, 3) === "\xEF\xBB\xBF") { encoding = "UTF-8"; skip = 3; }
        else if (raw.length > 1 && raw.charCodeAt(1) === 0) encoding = "UTF-16LE";
        else if (raw.length > 1 && raw.charCodeAt(0) === 0) encoding = "UTF-16BE";
        if (encoding === "UTF-16LE" || encoding === "UTF-16BE") {
            if ((raw.length - skip) % 2 !== 0)
                fail("Incomplete UTF-16 settings file", "Неполный файл настроек UTF-16", file.fsName);
            little = encoding === "UTF-16LE";
            chars = [];
            for (i = skip; i < raw.length; i += 2) {
                chars.push(String.fromCharCode(little ? raw.charCodeAt(i) + (raw.charCodeAt(i + 1) << 8) :
                    (raw.charCodeAt(i) << 8) + raw.charCodeAt(i + 1)));
            }
            return chars.join("").replace(/^\uFEFF/, "");
        }
        if (!File.isEncodingAvailable(encoding)) fail("Unsupported text encoding", "Не поддерживается кодировка", encoding);
        f = new File(file.fullName);
        f.encoding = encoding;
        if (!f.open("r")) fail("Unable to read file", "Не удалось прочитать файл", f.fsName + "\n" + f.error);
        try {
            f.encoding = encoding;
            if (!f.seek(skip, 0)) fail("Unable to read file", "Не удалось прочитать файл", f.fsName);
            result = f.read();
            error = f.error;
            if (error || typeof result !== "string") fail("Unable to read file", "Не удалось прочитать файл", f.fsName + (error ? "\n" + error : ""));
        } finally { f.close(); }
        return result.replace(/^\uFEFF/, "");
    }

    // parse: внутренний помощник единого формата настроек.
function parse(source) {
        var lines = String(source).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
        var result = {lines: lines, values: {}, isIni: false}, section = "", m, i, s, k, v;
        for (i = 0; i < lines.length; i++) {
            s = trim(lines[i]);
            if (!s || /^[;#]/.test(s)) continue;
            m = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
            if (m) { section = trim(m[1]).toLowerCase(); result.isIni = true; continue; }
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

    // get: внутренний помощник единого формата настроек.
function get(doc, section, key) { return doc.values["$" + section.toLowerCase() + "\n" + key.toLowerCase()]; }

    // read: внутренний помощник единого формата настроек.
function read(file) { return file && file.exists ? parse(readText(file)) : null; }

    // merge: внутренний помощник единого формата настроек.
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
                try { settings[e[2]] = convert(e, value); }
                catch (error) { throw new Error(String(error) + "\n" + file.fsName); }
            }
        }
        return settings;
    }

    // set: внутренний помощник единого формата настроек.
function set(lines, sectionName, keyName, value) {
        var section = "", match, i, first = -1, insertAt = -1, keyPos, s;
        for (i = 0; i < lines.length; i++) {
            s = trim(lines[i]);
            match = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(s);
            if (match) section = trim(match[1]).toLowerCase();
            if (section !== sectionName.toLowerCase()) continue;
            insertAt = i + 1;
            if (match || !s || /^[;#]/.test(s)) continue;
            keyPos = lines[i].indexOf("=");
            if (keyPos < 0 || trim(lines[i].substring(0, keyPos)).toLowerCase() !== keyName.toLowerCase()) continue;
            if (first < 0) { lines[i] = keyName + "=" + value; first = i; }
            else { lines.splice(i, 1); i--; insertAt--; }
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

    // finish: внутренний помощник единого формата настроек.
function finish(lines) {
        while (lines.length && trim(lines[lines.length - 1]) === "") lines.pop();
        return lines.join("\r\n") + "\r\n";
    }

    // format: внутренний помощник единого формата настроек.
function format(settings, previous) {
        var lines = previous && previous.isIni ? previous.lines.slice(0) : [], i, e, value;
        // Stable, readable section order in newly created files.
        if (!lines.length) lines = ["[General]", "", "[Equations]", "", "[Conversion]"];
        for (i = 0; i < schema.length; i++) {
            e = schema[i]; value = convert(e, settings[e[2]]);
            if (e[3] === "bool") value = value ? "1" : "0";
            else value = String(value);
            if (/[\r\n\x00]/.test(value)) fail("A setting contains a line break or NUL", "Настройка содержит перевод строки или NUL", e[1]);
            set(lines, e[0], e[1], value);
        }
        return finish(lines);
    }

    // sameFile: внутренний помощник единого формата настроек.
function sameFile(a, b) {
        var x = a.fullName, y = b.fullName;
        if (File.fs === "Windows") { x = x.toLowerCase(); y = y.toLowerCase(); }
        return x === y;
    }

    // iniIn: внутренний помощник единого формата настроек.
function iniIn(folder) {
        return new File(folder.fullName + "/mtscript.ini");
    }

    // writeBatch: проверенная запись с восстановлением при ошибке.
function writeBatch(items) {
        var staged = [], stamp = String(new Date().getTime()) + "-" + (++serial), i, j, item, f, temp, state, err, bytes;
        try {
            for (i = 0; i < items.length; i++) {
                item = items[i]; f = new File(item.file.fullName);
                for (j = 0; j < staged.length; j++) if (sameFile(staged[j].file, f)) fail("Duplicate save target", "Повторная запись в один файл", f.fsName);
                if (!f.parent.exists) fail("Settings folder does not exist", "Папка настроек не существует", f.parent.fsName);
                temp = new File(f.fullName + ".mt-tmp-" + stamp);
                state = {file: f, temp: temp, rollback: new File(f.fullName + ".mt-rollback-" + stamp), existed: f.exists, moved: false, installed: false};
                if (temp.exists || state.rollback.exists) fail("Temporary file already exists", "Временный файл уже существует", temp.fsName);
                staged.push(state);
                bytes = utf16LEBytes(item.text);
                temp.encoding = "BINARY";
                if (!temp.open("w")) fail("Unable to create temporary file", "Не удалось создать временный файл", temp.fsName + "\n" + temp.error);
                try {
                    temp.encoding = "BINARY";
                    if (!temp.write(bytes) || temp.error) fail("Unable to write settings", "Не удалось записать настройки", temp.fsName + "\n" + temp.error);
                } finally {
                    if (!temp.close()) fail("Unable to close settings file", "Не удалось закрыть файл настроек", temp.fsName);
                }
                if (readBytes(temp) !== bytes) fail("Settings verification failed", "Не прошла проверка записанных настроек", temp.fsName);
                if (state.existed && !f.copy(f.fullName + ".bak")) fail("Unable to create backup", "Не удалось создать резервную копию", f.fsName + ".bak");
            }
            for (i = 0; i < staged.length; i++) {
                state = staged[i];
                // Use fresh objects: File.rename() changes the path of the File object itself.
                if (state.existed) {
                    f = new File(state.file.fullName);
                    if (!f.rename(state.rollback.name)) fail("Unable to replace settings file", "Не удалось заменить файл настроек", state.file.fsName + "\n" + f.error);
                    state.moved = true;
                }
                temp = new File(state.temp.fullName);
                if (!temp.rename(state.file.name)) fail("Unable to install settings file", "Не удалось установить файл настроек", state.file.fsName + "\n" + temp.error);
                state.installed = true;
            }
        } catch (error) {
            err = error && error.message ? error.message : String(error);
            for (i = staged.length - 1; i >= 0; i--) {
                state = staged[i];
                if (state.installed && !new File(state.file.fullName).remove()) err += "\n" + text("Unable to roll back: ", "Не удалось откатить: ") + state.file.fsName;
                if (state.moved && !new File(state.rollback.fullName).rename(state.file.name)) err += "\n" + text("Restore from backup: ", "Восстановите из резервной копии: ") + state.file.fsName + ".bak";
                if (state.temp.exists) state.temp.remove();
            }
            throw new Error(err);
        }
        for (i = 0; i < staged.length; i++) if (staged[i].moved) new File(staged[i].rollback.fullName).remove();
    }
    /* Общая модель: глобальный INI обязателен; локальный создаётся один раз.
       Только Dialog меняет общие настройки. Операции сохраняют свои локальные ключи. */
    var current = null, kitFolder = new File($.fileName).parent;

    function documentFolder(target) {
        if (!target || target.isValid === false || !target.saved)
            fail('Open and save the active InDesign document first.', 'Сначала откройте и сохраните активную публикацию InDesign.');
        var folder;
        try { folder = new Folder(target.filePath.fullName); }
        catch (_) { fail('Save the InDesign document first.', 'Сначала сохраните публикацию InDesign.'); }
        if (!folder.exists) fail('Document folder is unavailable', 'Папка публикации недоступна', folder.fsName);
        return folder;
    }

    // Только дополнительные поля текущей операции. Общие параметры сюда не входят.
    function ownDefaults(target, values) {
        var folder = documentFolder(target), equations = folder.fullName + '/Equations';
        if (OWNER === 'RenameEqn' || OWNER === 'UnembedEq') return {Folder:equations, FirstNumber:'1', Mask:'####'};
        if (OWNER === 'PasteEq') return {Folder:folder.fullName};
        if (OWNER === 'NewEq') return {Folder:equations};
        if (OWNER === 'Convert') return {Format:values.myEPS_WMF, PreferencesFile:values.mySetPrefFile};
        if (OWNER === 'WordExport') return {MergeTextFrames:'0', IncludeFigureText:'0', PlaceImagesInText:'0', MinimumCharacters:'10'};
        if (OWNER === 'FindChange') return {ReturnCode:'Cancel', WindowX:'30', WindowY:'50', GreekWindowX:'0',
            FindCharCodes:'', FindStyle:'0', FindSize:'0', FindTemplate:'0', ReplaceCharCodes:'', ReplaceStyle:'1',
            ReplaceSize:'0', ReplaceTemplate:'0', OtherSize:'0', ResetNudge:'0', UseGrep:'0', ClearEmbellishments:'0',
            ResetSmallLarge:'0', ClearOtherSize:'0', MathTypePath:'', Format:values.myEPS_WMF, PreferencesFile:values.mySetPrefFile,
            UserFunctionCount:'7', UserFunction1:'tg', UserFunction2:'\\(', UserFunction3:')', UserFunction4:'\\[',
            UserFunction5:']', UserFunction6:'{', UserFunction7:'}'};
        return {};
    }

    function localNotice(level, action, file) {
        // Используем уже открытый журнал операции, если он предусмотрен скриптом.
        if (typeof log !== 'undefined' && log && log.write) log.write(level, action, file.fsName, 'mtscript.ini');
        else if (typeof operationLog !== 'undefined' && operationLog && operationLog.write) operationLog.write(level, action, file.fsName);
    }

    function load(folder, target) {
        folder = new Folder(folder); kitFolder = folder;
        if (!target) target = app.documents.length ? app.activeDocument : null;
        var localFolder = documentFolder(target), globalFile = iniIn(folder), localFile = iniIn(localFolder);
        if (sameFile(globalFile, localFile)) fail('The document and scripts must be in different folders.',
            'Публикация и скрипты должны находиться в разных папках: глобальный и локальный INI не могут быть одним файлом.');
        if (!globalFile.exists && OWNER !== 'Dialog') fail('Global settings are missing. Run MT-Dialog first.',
            'Глобальный mtscript.ini отсутствует. Установите параметры через MT-Dialog и повторите запуск.', globalFile.fsName);
        var globalDoc = read(globalFile), localDoc = read(localFile), values = defaults(), lines, extras, k, changed = false, v;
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
        for (k in extras) if (extras.hasOwnProperty(k)) {
            v = localDoc && localDoc.isIni ? get(localDoc, OWNER, k) : undefined;
            if (v === undefined || (k === 'Folder' && !trim(v))) { set(lines, OWNER, k, extras[k]); changed = true; }
        }
        if (globalFile.exists && (!localDoc || changed || !localDoc.isIni)) {
            writeBatch([{file:localFile, text:finish(lines)}]);
            localNotice('OK', localDoc ? 'LOCAL_SETTINGS_INIT' : 'LOCAL_SETTINGS_CREATE', localFile);
            localDoc = read(localFile);
        }
        var context = {folder:folder, globalFile:globalFile, documentFile:localFile, document:target, values:values};
        current = context;
        MTUI.configureNotifications(values, folder, target);
        values.myPath = localValue(context, OWNER, 'Folder', localFolder.fullName + '/Equations');
        if (OWNER === 'Convert' || OWNER === 'FindChange') {
            v = localValue(context, OWNER, 'Format', values.myEPS_WMF);
            if (!/^\.(eps|wmf|gif)$/i.test(v)) fail('Invalid equation format', 'Неверный формат формулы', OWNER + '/Format=' + v);
            values.myEPS_WMF = v.toLowerCase();
            values.mySetPrefFile = localValue(context, OWNER, 'PreferencesFile', values.mySetPrefFile);
        }
        localNotice('OK', 'LOAD_SETTINGS', localFile);
        return context;
    }

    function localValue(context, section, key, fallback) {
        var parsed = read(context.documentFile), value = parsed ? get(parsed, section, key) : undefined;
        return value === undefined ? fallback : value;
    }

    function saveLocal(context, changes) {
        if (!context) context = current;
        if (!context) fail('Settings have not been loaded', 'Настройки ещё не загружены');
        var expected = iniIn(documentFolder(context.document)), allowed = ownDefaults(context.document, context.values), k, value, changed = false;
        if (!sameFile(expected, context.documentFile) || sameFile(expected, context.globalFile))
            fail('Invalid local settings destination', 'Неверный путь локальных настроек');
        var previous = read(expected);
        if (!previous) { context = load(context.folder, context.document); previous = read(expected); }
        var lines = previous.isIni ? previous.lines.slice(0) : parse(format(context.values, previous)).lines;
        for (k in changes) if (changes.hasOwnProperty(k)) {
            if (!allowed.hasOwnProperty(k) || (OWNER === 'RenameEqn' && k !== 'Folder'))
                fail('The script cannot change this setting', 'Скрипту запрещено менять этот параметр', OWNER + '/' + k);
            value = String(changes[k]);
            if (/[\r\n\x00]/.test(value)) fail('Invalid setting value', 'Значение настройки содержит перевод строки или NUL', OWNER + '/' + k);
            if (get(previous, OWNER, k) !== value) { set(lines, OWNER, k, value); changed = true; }
        }
        if (!changed) return;
        var output = finish(lines);
        if (output !== readText(expected)) writeBatch([{file:expected, text:output}]);
        localNotice('OK', 'LOCAL_SETTINGS_SAVE', expected);
    }

    // Удаляет из глобального файла только известные параметры отдельных публикаций.
    function globalLines(parsed) {
        var lines = parsed && parsed.isIni ? parsed.lines : [], out = [], section = '', m, i, key;
        for (i = 0; i < lines.length; i++) {
            m = /^\s*\[([^\]]+)\]/.exec(lines[i]);
            if (m) section = trim(m[1]).toLowerCase();
            if (/^(renameeqn|unembedeq|pasteeq|neweq|convert|wordexport|findchange)$/.test(section)) continue;
            key = /^\s*([^=]+)=/.exec(lines[i]);
            if (section === 'equations' && key && trim(key[1]).toLowerCase() === 'folder') continue;
            out.push(lines[i]);
        }
        return parse(finish(out));
    }

    function save(context, values) {
        if (OWNER !== 'Dialog') fail('Only MT-Dialog can save common settings', 'Общие настройки сохраняет только MT-Dialog');
        var localFile = iniIn(documentFolder(context.document));
        if (!sameFile(localFile, context.documentFile) || sameFile(localFile, context.globalFile))
            fail('Invalid settings destination', 'Неверный путь настроек');
        var globalDoc = read(context.globalFile), localDoc = read(localFile);
        merge(globalDoc, defaults(), context.globalFile); merge(localDoc, defaults(), localFile);
        writeBatch([{file:context.globalFile, text:format(values, globalLines(globalDoc))},
            {file:localFile, text:format(values, localDoc)}]);
        context.values = copy(values);
        localNotice('OK', 'DIALOG_SETTINGS_SAVE', localFile);
    }

    // Публичная запись разрешена только для протокола EXE, никогда для настроек.
    function writeProtocol(items) {
        var gate = new File(kitFolder.fullName + '/MTGate/MTGate.ini'), i;
        for (i = 0; i < items.length; i++) if (!sameFile(items[i].file, gate))
            fail('Only MTGate protocol can be written here', 'Здесь разрешена запись только протокола MTGate', items[i].file.fsName);
        writeBatch(items);
    }
    return {load:load, save:save, saveLocal:saveLocal, localValue:localValue, context:function(){return current;},
        defaults:defaults, copy:copy, number:number, parse:parse, get:get, merge:merge, read:read, readText:readText,
        readBytes:readBytes, utf16LEBytes:utf16LEBytes, writeBatch:writeProtocol};

})();

try {
    // Версия запущенного InDesign: CS4 = 6.0, CS5 = 7.0, CS5.5 = 7.5, CS6 = 8.0.
    var mtHostVersion = parseFloat(app.version);
    var mtIsCS4 = mtHostVersion >= 6 && mtHostVersion < 7;


    var skipCS4PublicationSettings = false;
    if (mtIsCS4 && app.documents.length > 1) {
        // Удаление меню работает на уровне приложения. При неоднозначном
        // имени пропускаем загрузку, которая могла бы создать локальный INI
        // в папке другой публикации. Подписи берутся из глобальных настроек.
        var name = String(app.activeDocument.name), count = 0;
        var windows = File.fs === 'Windows', n, openName;
        if (windows) name = name.toLowerCase();
        for (n = 0; n < app.documents.length; n++) {
            openName = String(app.documents.item(n).name);
            if (windows) openName = openName.toLowerCase();
            if (openName === name) count++;
        }
        skipCS4PublicationSettings = count !== 1;
    }
    if (mtIsCS4 && skipCS4PublicationSettings) {
        var folder = new File($.fileName).parent, ru = MTUI.ru;
        MTUI.configureNotifications(null, folder, null);
    } else {
        var folder=new File($.fileName).parent,values=MTSettings.load(folder).values,ru=MTUI.ru;
    }
    var scriptMenus = app.menus.item('$ID/Main').submenus;
    for (var menuIndex = scriptMenus.length - 1; menuIndex >= 0; menuIndex--) {
        var scriptMenu = scriptMenus.item(menuIndex);
        if (/^MT-Script(?:\s+(?:CC|CS|СС)\d*(?:\s+\([^)]*\))?)?$/.test(String(scriptMenu.name))) scriptMenu.remove();
    }
    for(var i=app.scriptMenuActions.length-1;i>=0;i--){var action=app.scriptMenuActions.item(i);if(action.label==='MT-Script/menu'||action.label==='MT-Script/CC12/menu')action.remove();}
    var parent=folder,found=false;
    while(parent&&parent.parent&&parent.fullName!==parent.parent.fullName){if(File.decode(parent.name)==='Scripts Panel'){found=true;break;}parent=parent.parent;}
    var note='';
    if(found){var startup=new File(parent.parent.fullName+'/Startup Scripts/MT-Start.jsx');if(startup.exists){var content=MTSettings.readText(startup);if(content.indexOf('MT-Script/menu')>=0||content.indexOf('MT-Script/CC12/menu')>=0){if(!startup.remove())note='\n'+startup.fsName;}}}
    MTUI.alert((ru?'Меню MT-Script удалено. Для полного удаления удалите папку комплекта из панели «Скрипты».':'The MT-Script menu has been removed. To uninstall the package, remove its folder from the Scripts panel.')+note,'MT-Script', false, note ? 'warning' : 'success');
}catch(e){MTUI.alert(MTUI.errorText(e),'MT-Script',true);}
})();
