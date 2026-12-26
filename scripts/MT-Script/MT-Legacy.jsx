// MT-Script · совместимость с InDesign CS4–CS6.
// Файл вычисляется в функцию. Основной скрипт вызывает её через $.evalFile.
(function (moduleFile) {

    // Имена файлов Windows сравниваются без учёта регистра. На других
    // системах сохраняем регистр, в том числе на чувствительных к нему томах.
    var windows = File.fs === 'Windows';


    function pathKey(path) {
        var value = String(path);
        return windows ? value.toLowerCase() : value;
    }


    var sessionFolderPattern = /^mt-script-cs4-(?:[0-9]+-){2}[0-9]+$/i;
    var markerPattern = /^document-([1-9][0-9]*)[.]jsx$/i;
    var cleanupName = 'cleanup.jsx';
    var cleanupToolsName = 'cleanup-tools.jsx';
    var markerSource = '// MT-Script CS4 document marker.\n';


    function fileHandler(listener, eventType) {
        if (listener.eventType !== eventType) return null;
        var handler = listener.handler;
        return handler && typeof handler !== 'function' && handler.fsName ? handler : null;
    }


    function sessionCleanupListener() {
        var listeners = app.eventListeners, i, handler, folder;
        for (i = 0; i < listeners.length; i++) {
            handler = fileHandler(listeners.item(i), 'afterClose');
            if (!handler || pathKey(handler.name) !== cleanupName) continue;
            folder = handler.parent;
            if (!folder.alias && sessionFolderPattern.test(folder.name) &&
                    pathKey(folder.parent.fsName) === pathKey(Folder.temp.fsName)) return listeners.item(i);
        }
        return null;
    }


    function writeScript(file, body) {
        file.encoding = 'UTF-8';
        if (!file.open('w')) {
            throw Error('CS4: не удалось создать временный JSX / Cannot create temporary JSX: ' + file.fsName);
        }

        var written, closed;
        try {
            written = file.write(body);
        } finally {
            closed = file.close();
        }
        if (!written || !closed) {
            throw Error('CS4: не удалось записать временный JSX / Cannot write temporary JSX: ' + file.fsName);
        }
    }


    /**
     * Файловый afterClose определяет выделенную папку именно активного сеанса.
     * В CS4 обработчики событий существуют до завершения InDesign, на диск
     * документа не сохраняются. Метки приложения могут пережить перезапуск,
     * поэтому каталог сеанса узнаём по живому обработчику, а не по метке.
     */
    function createSessionFolder() {
        var id = new Date().getTime() + '-' + Math.floor(Math.random() * 2147483647);
        var counter = 0, folder;
        do {
            folder = new Folder(Folder.temp.fullName + '/mt-script-cs4-' + id + '-' + (++counter));
        } while (folder.exists);
        if (!folder.create()) {
            throw Error('CS4: не удалось создать временную папку / Cannot create temporary folder: ' + folder.fsName);
        }

        var cleanup = new File(folder.fullName + '/' + cleanupName);
        var toolsCopy = new File(folder.fullName + '/' + cleanupToolsName);
        var copyStarted = false;
        try {
            // Уборка работает после переноса установки даже без исходного JSX.
            // Храним копию модуля рядом с собственным обработчиком afterClose.
            if (toolsCopy.exists) throw Error('CS4: файл уборки уже существует / Cleanup tools already exist: ' + toolsCopy.fsName);
            copyStarted = true;
            if (!moduleFile.copy(toolsCopy)) {
                throw Error('CS4: не удалось скопировать модуль уборки / Cannot copy cleanup tools: ' + toolsCopy.fsName);
            }
            // Используем отдельный реальный JSX, чтобы обработчик работал и в
            // основном, и в именованных движках. Ошибка уборки не мешает закрытию.
            // Полное имя в URI хранит буквальный % как %25. Это сохраняет
            // пути с именами вроде «папка%20формул» при новом вызове File.
            var cleanupPath = stringLiteral(cleanup.fullName).replace(/[\x80-\uffff]/g, unicodeEscape);
            var modulePath = stringLiteral(toolsCopy.fullName).replace(/[\x80-\uffff]/g, unicodeEscape);
            writeScript(cleanup,
                '(function () {\n' +
                '    try {\n' +
                '        var cleanupFile = new File(' + cleanupPath + ');\n' +
                '        var moduleFile = new File(' + modulePath + ');\n' +
                '        var createTools = $.evalFile(moduleFile);\n' +
                '        createTools(moduleFile).cleanupClosedDocuments(cleanupFile);\n' +
                '    } catch (ignoredCleanupError) {}\n' +
                '})();\n');
            app.addEventListener('afterClose', cleanup, false);
        } catch (err) {
            // При неудачной установке не оставляем файл, если обработчик
            // достоверно не зарегистрирован. Живой обработчик сохраняет файл.
            try {
                var registered = sessionCleanupListener();
                if (!registered || pathKey(registered.handler.fsName) !== pathKey(cleanup.fsName)) {
                    if (cleanup.exists) cleanup.remove();
                    if (copyStarted && toolsCopy.exists && !toolsCopy.alias) toolsCopy.remove();
                    folder.remove();
                }
            } catch (ignoredCleanupError) {}
            throw err;
        }
        return folder;
    }


    function documentMarker(doc, folder) {
        var listeners = doc.eventListeners, i, handler;
        for (i = 0; i < listeners.length; i++) {
            handler = fileHandler(listeners.item(i), 'beforeClose');
            if (handler && pathKey(handler.parent.fsName) === pathKey(folder.fsName) &&
                    markerPattern.test(handler.name)) return handler;
        }
        return null;
    }


    function hasMarkerContents(file) {
        // Проверяем и точное содержимое. Другой файл с похожим именем
        // остаётся на месте даже внутри служебной временной папки.
        if (file.length > markerSource.length + 4) return false;
        file.encoding = 'UTF-8';
        if (!file.open('r')) return false;
        try {
            return file.read(markerSource.length + 2).replace(/\r\n/g, '\n') === markerSource;
        } finally {
            file.close();
        }
    }


    /**
     * Удаляем только файлы закрытых документов из выделенной папки сеанса.
     * При ошибке чтения списка документов или их событий удаление не начнётся.
     * beforeClose сам ничего не удаляет: запрос на закрытие ещё может отмениться.
     */
    function cleanupClosedDocuments(cleanupFile) {
        var registered = sessionCleanupListener();
        if (!registered || pathKey(registered.handler.fsName) !== pathKey(cleanupFile.fsName)) return;

        var folder = cleanupFile.parent;
        var liveMarkers = {}, openNames = {}, liveCount = 0, i, doc, name, marker;
        for (i = 0; i < app.documents.length; i++) {
            doc = app.documents.item(i);
            name = '$' + pathKey(doc.name);
            // По имени может разрешиться другой экземпляр. Пока в CS4
            // открыты одноимённые документы, уборку откладываем целиком.
            if (openNames[name]) return;
            openNames[name] = true;
            marker = documentMarker(doc, folder);
            if (marker) {
                liveMarkers[pathKey(marker.name)] = true;
                liveCount++;
            }
        }

        var entries = folder.getFiles(), entry;
        for (i = 0; i < entries.length; i++) {
            entry = entries[i];
            if (entry instanceof File && !entry.alias && markerPattern.test(entry.name) &&
                    !liveMarkers[pathKey(entry.name)] && hasMarkerContents(entry)) entry.remove();
        }

        // Без открытых документов обработчик больше не нужен. Сначала убираем
        // регистрацию. Если ОС удерживает исполняемый файл, оставляем его в
        // выделенной временной папке и не трогаем файлы других сеансов.
        if (!liveCount) {
            registered.remove();
            cleanupFile.remove();
            // Старый afterClose при обновлении на месте загружает установленный
            // модуль. Удаляем только копию, из которой запущена текущая уборка.
            var toolsCopy = new File(folder.fullName + '/' + cleanupToolsName);
            if (!toolsCopy.alias && pathKey(moduleFile.fsName) === pathKey(toolsCopy.fsName)) {
                toolsCopy.remove();
            }
            folder.remove();
        }
    }


    function reserveDocumentNumber() {
        var numberKey = 'MT-Script.CS4.DocumentNumber.v2';
        var stored = app.extractLabel(numberKey);
        var last = stored ? Number(stored) :
            Number(app.extractLabel('MT-Script.CS4.DocumentInstances.v1').split('\n')[0]);

        if (!isFinite(last) || last < 0 || last !== Math.floor(last) || last >= 2147483647) {
            throw Error('CS4: недопустимый номер публикации / Invalid document number.');
        }

        // Резервируем номер до записи файла и добавления события. При ошибке
        // возможен пропуск номера, но прежний номер никогда не выдаётся снова.
        app.insertLabel(numberKey, String(last + 1));
        return last + 1;
    }


    /**
     * Номер экземпляра записан в имени файла, прикреплённого к самому
     * открытому документу. Имя INDD и native EventListener.id не участвуют
     * в вычислении номера, поэтому Save As и повторное использование ID
     * события не связывают документ с запросом другого экземпляра.
     *
     * onlyExisting используется при обратном вызове и ничего не создаёт.
     */
    function documentId(doc, onlyExisting) {
        if (!doc || !doc.isValid) {
            if (onlyExisting) return null;
            throw Error('CS4: документ закрыт / Document is closed.');
        }

        // В CS4 app.activeDocument может разрешаться по имени. Два открытых
        // одноимённых INDD не позволяют доказать принадлежность ссылки.
        var name = pathKey(doc.name), matching = 0, i;
        for (i = 0; i < app.documents.length; i++) {
            if (pathKey(app.documents.item(i).name) === name) matching++;
        }
        if (matching !== 1) {
            if (onlyExisting) return null;
            throw Error('CS4: невозможно однозначно определить публикацию / ' +
                'Cannot uniquely identify the open document: ' + doc.name);
        }

        var registered = sessionCleanupListener();
        var folder = registered ? registered.handler.parent : null;
        var marker = folder ? documentMarker(doc, folder) : null;
        if (marker) return Number(markerPattern.exec(marker.name)[1]);
        if (onlyExisting) return null;

        var number = reserveDocumentNumber();
        if (!folder) folder = createSessionFolder();
        marker = new File(folder.fullName + '/document-' + number + '.jsx');
        if (marker.exists) {
            throw Error('CS4: временная метка уже существует / Document marker already exists: ' + marker.fsName);
        }

        // В этом обработчике нет действий с документом или файлами.
        try {
            writeScript(marker, markerSource);
        } catch (writeError) {
            try {
                if (marker.exists) marker.remove();
            } catch (ignoredCleanupError) {}
            throw writeError;
        }

        try {
            doc.addEventListener('beforeClose', marker, false);
        } catch (listenerError) {
            try {
                // При сбое регистрации проверяем, осталась ли живая ссылка
                // на файл. Ошибка чтения DOM сохраняет файл до afterClose.
                var attached = documentMarker(doc, folder);
                if (!attached || pathKey(attached.fsName) !== pathKey(marker.fsName)) marker.remove();
            } catch (ignoredCleanupError) {}
            throw listenerError;
        }
        return number;
    }


    /**
     * До CS5 объект страницы может быть непосредственным родителем фрейма.
     * Для группы поднимаемся по parent, для символа привязки переходим к
     * содержащему его текстовому фрейму. У вытесненного текста фрейма нет.
     * На монтажном столе цепочка заканчивается разворотом, а не страницей.
     */
    function parentPage(item) {
        var current = item, kind, frames;
        while (current && current.isValid) {
            kind = current.constructor.name;
            if (kind === 'Page') return current;
            if (kind === 'Spread' || kind === 'MasterSpread' ||
                    kind === 'Document' || kind === 'Application') {
                return null;
            }

            if (kind === 'Character' || kind === 'InsertionPoint') {
                frames = current.parentTextFrames;
                if (!frames || !frames.length) return null;
                current = frames[0];
            } else {
                current = current.parent;
            }
        }
        return null;
    }


    /**
     * Подготавливает строковый литерал JavaScript для пути и для одного
     * аргумента. Передаём текст как данные, включая кавычки, обратную косую
     * черту, переводы строк и разделители Unicode U+2028/U+2029.
     */
    function stringLiteral(value) {
        return '"' + String(value).replace(/["\\\x00-\x1f\u2028\u2029]/g, unicodeEscape) + '"';
    }


    function unicodeEscape(ch) {
        var digits = ch.charCodeAt(0).toString(16);
        return '\\u' + ('0000' + digits).slice(-4);
    }


    /**
     * В руководстве Adobe для CS4–CS6 позиционные аргументы doScript
     * документированы для вызова верхнего уровня. Выполняем такой вызов
     * отдельной короткой программой, сохраняя File, язык и массив строк.
     * Целевой JSX сам выбирает свой #targetengine. Внешние scriptArgs,
     * включая идентификаторы запроса и блокировки, не перезаписываются.
     */
    function doFileWithArguments(file, args) {
        var values = [], i;
        for (i = 0; i < args.length; i++) {
            values.push(stringLiteral(args[i]));
        }
        // Конструктору File передаём URI, чтобы сохранить буквальные проценты в пути.
        var command = 'app.doScript(new File(' + stringLiteral(file.fullName) +
            '), ScriptLanguage.JAVASCRIPT, [' + values.join(',') + ']);';
        return app.doScript(command, ScriptLanguage.JAVASCRIPT);
    }


    return {
        documentId: documentId,
        cleanupClosedDocuments: cleanupClosedDocuments,
        parentPage: parentPage,
        doFileWithArguments: doFileWithArguments
    };
});
