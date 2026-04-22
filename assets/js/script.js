// Класс читалки книг
class BookReader {
    constructor() {
        this.bookContent = '';
        this.bookTitle = '';
        this.chapters = [];
        this.currentChapter = 0;
        this.currentPage = 0;
        this.totalPages = 0;
        this.bookmarks = [];
        this.currentBook = null; // Для EPUB и PDF объектов
        this.bookFormat = null; // 'txt', 'epub', 'pdf', 'fb2'
        this.settings = {
            // Чтение
            fontSize: 16,
            lineHeight: 1.6,
            letterSpacing: 0,
            wordSpacing: 0,
            fontFamily: "'Segoe UI', sans-serif",
            textAlignment: 'justify',
            textIndent: 20,

            // Отображение
            theme: 'light',
            marginWidth: 20,
            maxWidth: 800,
            brightness: 1.0,
            contrast: 1.0,
            smooth_scrolling: true,
            hyphenation: false,
            ligatures: false,

            // Навигация
            auto_scroll: false,
            scroll_speed: 50,
            page_turn_animations: true,
            page_turn_effect: 'none',
            show_progress_bar: true,
            show_chapter_progress: true,
            scroll_behavior: 'smooth',

            // Интерфейс
            show_tooltips: true,
            animate_buttons: false,
            show_animations: true,
            panel_position: 'right',
            button_size: 'medium',
            compact_mode: false,
            fullscreen_mode: false,

            // Горячие клавиши
            enable_shortcuts: true,
            show_shortcut_hints: false,

            // Производительность
            auto_save: true,
            preload_pages: false,
            cache_size: 100,

            // Уведомления
            enable_notifications: false,
            sound_effects: false,

            // Экспорт
            export_format: 'json',
            backup_on_export: true,

            // Язык
            language: 'ru'
        };

        // Статистика чтения
        this.readingStats = {
            sessionStartTime: null,
            sessionPagesRead: 0,
            totalReadingTime: 0, // в секундах
            totalBooksRead: 0,
            totalPagesRead: 0,
            lastPageChange: Date.now(),
            achievements: {
                firstBook: false,
                oneHourReading: false,
                fiftyPagesDay: false,
                tenBooksRead: false,
                speedReader: false
            }
        };

        // Озвучка текста
        this.tts = {
            isSupported: 'speechSynthesis' in window,
            isPlaying: false,
            isPaused: false,
            currentUtterance: null,
            voices: [],
            settings: {
                voice: null,
                rate: 1,
                pitch: 1,
                volume: 1,
                sentencePause: 0.5,
                sentenceMode: true
            },
            currentText: '',
            selectedText: '',
            textChunks: [],
            currentChunkIndex: 0,
            startTime: null,
            estimatedDuration: 0,
            currentSentence: 0,
            totalSentences: 0,
            progressInterval: null,
            sentenceUtterances: [],
            currentSentenceIndex: 0,
            isSentenceMode: false,
            currentHighlightedElement: null,
            savedPosition: null
        };

        // Выделения и заметки
        this.highlights = [];
        this.notes = [];
        this.currentSelection = null;

        // Словарь
        this.dictionary = [];

        // Библиотека книг
        this.library = [];
        this.currentBookId = null;

        // История чтения
        this.readingHistory = [];

        // Коллекции книг
        this.collections = [];
        this.currentCollectionFilter = null; // Текущий фильтр по коллекции

        // Автопрокрутка
        this.autoScrollInterval = null;

        this.init();
        this.loadSettings();
    }

    init() {
        this.bindEvents();
        this.updateUI();
        this.updateStatsDisplay();
    }

    bindEvents() {
        // Загрузка книги
        document.getElementById('load-book-btn').addEventListener('click', () => {
            document.getElementById('book-file-input').click();
        });

        document.getElementById('book-file-input').addEventListener('change', (e) => {
            this.loadBook(e.target.files[0]);
        });

        // Панели
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.togglePanel('settings-panel');
        });

        document.getElementById('search-btn').addEventListener('click', () => {
            this.togglePanel('search-panel');
        });

        const bookmarksBtn = document.getElementById('bookmarks-btn');
        if (bookmarksBtn) {
            bookmarksBtn.addEventListener('click', () => {
                this.togglePanel('bookmarks-panel');
                this.displayChapters();
                this.displayBookmarks();
            });
        }

        document.getElementById('stats-btn').addEventListener('click', () => {
            this.togglePanel('stats-panel');
            this.updateStatsDisplay();
        });

        document.getElementById('tts-btn').addEventListener('click', () => {
            if (this.tts.isSupported) {
                this.togglePanel('tts-panel');
                this.initTTS();
            } else {
                alert('Ваш браузер не поддерживает озвучку текста.');
            }
        });

        document.getElementById('highlight-btn').addEventListener('click', () => {
            this.addHighlight();
        });

        document.getElementById('notes-btn').addEventListener('click', () => {
            this.togglePanel('notes-panel');
            const searchTerm = document.getElementById('highlights-search-input')?.value || '';
            const sortBy = document.getElementById('highlights-sort')?.value || 'newest';
            const colorFilter = document.getElementById('highlights-color-filter')?.value || 'all';
            this.displayHighlights(searchTerm, sortBy, colorFilter);
            
            const notesSearchTerm = document.getElementById('notes-search-input')?.value || '';
            const notesSortBy = document.getElementById('notes-sort')?.value || 'newest';
            this.displayNotes(notesSearchTerm, notesSortBy);
        });

        document.getElementById('history-btn').addEventListener('click', () => {
            this.togglePanel('history-panel');
            this.displayReadingHistory();
        });

        document.getElementById('close-history-btn').addEventListener('click', () => {
            this.closePanel('history-panel');
        });

        document.getElementById('history-period').addEventListener('change', (e) => {
            this.displayReadingHistory(e.target.value);
        });

        document.getElementById('history-grouping').addEventListener('change', (e) => {
            this.displayReadingHistory(document.getElementById('history-period').value, e.target.value);
        });

        document.getElementById('history-search').addEventListener('input', (e) => {
            this.searchReadingHistory(e.target.value);
        });

        document.getElementById('clear-history-search').addEventListener('click', () => {
            document.getElementById('history-search').value = '';
            this.searchReadingHistory('');
        });

        document.getElementById('clear-history-btn').addEventListener('click', () => {
            this.clearReadingHistory();
        });

        document.getElementById('library-btn').addEventListener('click', () => {
            this.togglePanel('library-panel');
            this.displayLibrary();
        });

        document.getElementById('manage-collections-btn').addEventListener('click', () => {
            this.togglePanel('collections-panel');
            this.displayCollections();
        });

        // Обработчики для панели коллекций
        document.getElementById('close-collections-btn').addEventListener('click', () => {
            this.closePanel('collections-panel');
        });

        document.getElementById('create-collection-btn').addEventListener('click', () => {
            this.createCollection();
        });

        document.getElementById('export-import-btn').addEventListener('click', () => {
            this.togglePanel('export-import-panel');
            this.updateExportInfo();
        });

        document.getElementById('close-export-import-btn').addEventListener('click', () => {
            this.closePanel('export-import-panel');
        });

        // Переключение вкладок экспорт/импорт
        document.querySelectorAll('.export-import-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                document.querySelectorAll('.export-import-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.export-import-tab-content').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                document.getElementById(`${tabName}-tab`).classList.add('active');
            });
        });

        // Выбор файла для импорта
        document.getElementById('select-import-file-btn').addEventListener('click', () => {
            document.getElementById('import-file-input-new').click();
        });

        document.getElementById('import-file-input-new').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.previewImportFile(e.target.files[0]);
            }
        });

        document.getElementById('clear-import-file-btn').addEventListener('click', () => {
            document.getElementById('import-file-input-new').value = '';
            document.getElementById('import-file-name').style.display = 'none';
            document.getElementById('import-preview-section').style.display = 'none';
            document.getElementById('execute-import-btn').disabled = true;
        });

        // Выполнение экспорта
        document.getElementById('execute-export-btn').addEventListener('click', () => {
            this.executeExport();
        });

        // Выполнение импорта
        document.getElementById('execute-import-btn').addEventListener('click', () => {
            const file = document.getElementById('import-file-input-new').files[0];
            if (file) {
                this.executeImport(file);
            }
        });

        // Закрытие панелей
        document.getElementById('close-settings-btn').addEventListener('click', () => {
            this.closePanel('settings-panel');
        });

        document.getElementById('close-search-btn').addEventListener('click', () => {
            this.closePanel('search-panel');
        });

        const closeBookmarksBtn = document.getElementById('close-bookmarks-btn');
        if (closeBookmarksBtn) {
            closeBookmarksBtn.addEventListener('click', () => {
                this.closePanel('bookmarks-panel');
            });
        }

        document.getElementById('close-stats-btn').addEventListener('click', () => {
            this.closePanel('stats-panel');
        });

        document.getElementById('close-tts-btn').addEventListener('click', () => {
            this.closePanel('tts-panel');
        });

        document.getElementById('close-notes-btn').addEventListener('click', () => {
            this.closePanel('notes-panel');
        });

        document.getElementById('close-library-btn').addEventListener('click', () => {
            this.closePanel('library-panel');
        });

        document.getElementById('reset-stats-btn').addEventListener('click', () => {
            if (confirm('Вы уверены, что хотите сбросить всю статистику чтения?')) {
                this.resetStats();
            }
        });

        // Элементы управления озвучкой
        document.getElementById('tts-play-btn').addEventListener('click', () => {
            this.ttsPlay();
        });

        document.getElementById('tts-pause-btn').addEventListener('click', () => {
            this.ttsPause();
        });

        document.getElementById('tts-stop-btn').addEventListener('click', () => {
            this.ttsStop();
        });

        document.getElementById('tts-play-selected-btn').addEventListener('click', () => {
            this.ttsPlaySelected();
        });

        document.getElementById('tts-resume-btn').addEventListener('click', () => {
            this.resumeFromSavedPosition();
        });

        // Настройки озвучки
        document.getElementById('tts-voice').addEventListener('change', (e) => {
            this.tts.settings.voice = e.target.value;
            this.saveSettings();
        });

        document.getElementById('tts-rate').addEventListener('input', (e) => {
            this.tts.settings.rate = parseFloat(e.target.value);
            document.getElementById('tts-rate-value').textContent = e.target.value + 'x';
            this.saveSettings();
        });

        document.getElementById('tts-pitch').addEventListener('input', (e) => {
            this.tts.settings.pitch = parseFloat(e.target.value);
            document.getElementById('tts-pitch-value').textContent = e.target.value;
            this.saveSettings();
        });

        document.getElementById('tts-volume').addEventListener('input', (e) => {
            this.tts.settings.volume = parseFloat(e.target.value);
            document.getElementById('tts-volume-value').textContent = Math.round(e.target.value * 100) + '%';
            this.saveSettings();
        });

        document.getElementById('tts-sentence-pause').addEventListener('input', (e) => {
            this.tts.settings.sentencePause = parseFloat(e.target.value);
            document.getElementById('tts-sentence-pause-value').textContent = e.target.value + ' сек';
            this.saveSettings();
        });

        document.getElementById('tts-sentence-mode').addEventListener('change', (e) => {
            this.tts.settings.sentenceMode = e.target.checked;
            this.saveSettings();
        });

        document.getElementById('tts-voice-preview-btn').addEventListener('click', () => {
            this.previewVoice();
        });

        document.getElementById('tts-voice').addEventListener('change', (e) => {
            this.tts.settings.voice = e.target.value;
            this.updateVoicePreviewButton();
            this.saveSettings();
        });

        // Вкладки заметок
        document.querySelectorAll('.notes-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchNotesTab(tab.dataset.tab);
            });
        });

        // Добавление заметки
        document.getElementById('add-note-btn').addEventListener('click', () => {
            this.addNote();
        });

        document.getElementById('clear-notes-btn').addEventListener('click', () => {
            this.clearNotesForCurrentBook();
        });

        // Обработчики для панели заметок
        document.getElementById('notes-search-input').addEventListener('input', (e) => {
            this.searchNotes(e.target.value);
        });

        document.getElementById('notes-sort').addEventListener('change', (e) => {
            this.sortNotes(e.target.value);
        });

        document.getElementById('export-notes-btn').addEventListener('click', () => {
            this.exportNotes();
        });

        document.getElementById('clear-highlights-btn').addEventListener('click', () => {
            this.clearHighlightsForCurrentBook();
        });

        // Обработчики для словаря
        document.getElementById('add-word-btn').addEventListener('click', () => {
            this.addWordToDictionary();
        });

        document.getElementById('add-word-from-selection-btn').addEventListener('click', () => {
            this.addWordFromSelection();
        });

        document.getElementById('dictionary-search-input').addEventListener('input', (e) => {
            this.searchDictionary(e.target.value);
        });

        document.getElementById('dictionary-sort').addEventListener('change', (e) => {
            this.sortDictionary(e.target.value);
        });

        document.getElementById('dictionary-category-filter').addEventListener('change', (e) => {
            this.filterDictionaryByCategory(e.target.value);
        });

        document.getElementById('export-dictionary-btn').addEventListener('click', () => {
            this.exportDictionary();
        });

        document.getElementById('import-dictionary-btn').addEventListener('click', () => {
            document.getElementById('import-dictionary-file-input').click();
        });

        document.getElementById('import-dictionary-file-input').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.importDictionary(e.target.files[0]);
            }
        });

        document.getElementById('clear-dictionary-btn').addEventListener('click', () => {
            this.clearDictionary();
        });

        // Обработчики для панели выделений
        document.getElementById('highlights-search-input').addEventListener('input', (e) => {
            this.searchHighlights(e.target.value);
        });

        document.getElementById('highlights-sort').addEventListener('change', (e) => {
            this.sortHighlights(e.target.value);
        });

        document.getElementById('highlights-color-filter').addEventListener('change', (e) => {
            this.filterHighlightsByColor(e.target.value);
        });

        document.getElementById('export-highlights-btn').addEventListener('click', () => {
            this.exportHighlights();
        });

        // Отслеживание выделения текста
        document.getElementById('book-content').addEventListener('mouseup', () => {
            this.handleTextSelection();
        });

        document.getElementById('book-content').addEventListener('keyup', () => {
            this.handleTextSelection();
        });

        // Отслеживание изменений выделения (для TTS)
        document.addEventListener('selectionchange', () => {
            this.updateTTSControls();
        });

        // Клавиатурные shortcuts для TTS
        document.addEventListener('keydown', (e) => {
            // Проверяем, что фокус не в поле ввода
            const activeElement = document.activeElement;
            const isInputFocused = activeElement && (
                activeElement.tagName === 'INPUT' ||
                activeElement.tagName === 'TEXTAREA' ||
                activeElement.contentEditable === 'true'
            );

            if (isInputFocused) return;

            // Space - play/pause
            if (e.code === 'Space' && this.tts.isSupported) {
                e.preventDefault();
                if (this.tts.isPlaying && !this.tts.isPaused) {
                    this.ttsPause();
                } else if (this.tts.currentText) {
                    this.ttsPlay();
                }
            }

            // Escape - stop
            if (e.code === 'Escape' && this.tts.isSupported) {
                e.preventDefault();
                this.ttsStop();
            }

            // Alt+P - play selected text
            if (e.altKey && e.code === 'KeyP' && this.tts.isSupported) {
                e.preventDefault();
                const selection = window.getSelection();
                if (selection.toString().trim().length > 0) {
                    this.ttsPlaySelected();
                }
            }
        });

        // Библиотека
        document.getElementById('add-book-to-library-btn').addEventListener('click', () => {
            this.addBookToLibrary();
        });

        document.getElementById('library-search').addEventListener('input', (e) => {
            this.searchLibrary(e.target.value);
        });

        document.getElementById('clear-collection-filter').addEventListener('click', () => {
            this.clearCollectionFilter();
        });

        // Настройки
        document.getElementById('font-size').addEventListener('input', (e) => {
            this.settings.fontSize = e.target.value;
            document.getElementById('font-size-value').textContent = e.target.value + 'px';
            this.applySettings();
        });

        document.getElementById('line-height').addEventListener('input', (e) => {
            this.settings.lineHeight = e.target.value;
            document.getElementById('line-height-value').textContent = e.target.value;
            this.applySettings();
        });

        document.getElementById('font-family').addEventListener('change', (e) => {
            this.settings.fontFamily = e.target.value;
            this.applySettings();
        });

        document.getElementById('margin-width').addEventListener('input', (e) => {
            this.settings.marginWidth = e.target.value;
            document.getElementById('margin-width-value').textContent = e.target.value + '%';
            this.applySettings();
        });

        // Вкладки настроек
        document.getElementById('settings-tab-select').addEventListener('change', (e) => {
            this.switchSettingsTab(e.target.value);
        });

        // Расширенные настройки чтения
        document.getElementById('letter-spacing').addEventListener('input', (e) => {
            this.settings.letterSpacing = e.target.value;
            document.getElementById('letter-spacing-value').textContent = e.target.value + 'px';
            this.applySettings();
        });

        document.getElementById('word-spacing').addEventListener('input', (e) => {
            this.settings.wordSpacing = e.target.value;
            document.getElementById('word-spacing-value').textContent = e.target.value + 'px';
            this.applySettings();
        });

        // Выравнивание текста
        document.getElementById('text-alignment').addEventListener('change', (e) => {
            this.setTextAlignment(e.target.value);
        });

        document.getElementById('text-indent').addEventListener('input', (e) => {
            this.settings.textIndent = e.target.value;
            document.getElementById('text-indent-value').textContent = e.target.value + 'px';
            this.applySettings();
        });

        // Настройки отображения
        document.getElementById('max-width').addEventListener('input', (e) => {
            this.settings.maxWidth = e.target.value;
            document.getElementById('max-width-value').textContent = e.target.value + 'px';
            this.applySettings();
        });

        document.getElementById('brightness').addEventListener('input', (e) => {
            this.settings.brightness = e.target.value;
            document.getElementById('brightness-value').textContent = Math.round(e.target.value * 100) + '%';
            this.applySettings();
        });

        document.getElementById('contrast').addEventListener('input', (e) => {
            this.settings.contrast = e.target.value;
            document.getElementById('contrast-value').textContent = Math.round(e.target.value * 100) + '%';
            this.applySettings();
        });

        // Чекбоксы настроек
        ['smooth-scrolling', 'hyphenation', 'ligatures', 'auto-scroll', 'page-turn-animations',
         'show-progress-bar', 'show-chapter-progress', 'show-tooltips', 'animate-buttons',
         'show-animations', 'compact-mode', 'fullscreen-mode', 'enable-shortcuts',
         'show-shortcut-hints', 'auto-save', 'preload-pages', 'enable-notifications',
         'sound-effects', 'backup-on-export'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', (e) => {
                    this.settings[id.replace(/-/g, '_')] = e.target.checked;
                    this.applySettings();
                    this.saveSettings();
                });
            }
        });

        // Выпадающие списки
        ['page-turn-effect', 'panel-position', 'button-size', 'scroll-behavior', 'language', 'export-format'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', (e) => {
                    this.settings[id.replace(/-/g, '_')] = e.target.value;
                    this.applySettings();
                    this.saveSettings();
                });
            }
        });

        // Числовые настройки
        document.getElementById('scroll-speed').addEventListener('input', (e) => {
            this.settings.scrollSpeed = e.target.value;
            document.getElementById('scroll-speed-value').textContent = e.target.value + ' px/сек';
            this.applySettings();
        });

        document.getElementById('cache-size').addEventListener('input', (e) => {
            this.settings.cacheSize = e.target.value;
            document.getElementById('cache-size-value').textContent = e.target.value + ' МБ';
            this.applySettings();
        });

        // Кнопки действий
        document.getElementById('reset-settings-btn').addEventListener('click', () => {
            if (confirm('Вы уверены, что хотите сбросить все настройки?')) {
                this.resetSettings();
            }
        });

        document.getElementById('export-settings-btn').addEventListener('click', () => {
            this.togglePanel('export-import-panel');
            this.updateExportInfo();
            // Переключаемся на вкладку экспорта и выбираем только настройки
            document.querySelectorAll('.export-import-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.export-import-tab-content').forEach(c => c.classList.remove('active'));
            document.querySelector('.export-import-tab[data-tab="export"]').classList.add('active');
            document.getElementById('export-tab').classList.add('active');
            // Снимаем все чекбоксы кроме настроек
            document.getElementById('export-settings').checked = true;
            document.getElementById('export-bookmarks').checked = false;
            document.getElementById('export-library').checked = false;
            document.getElementById('export-notes').checked = false;
            document.getElementById('export-highlights').checked = false;
            document.getElementById('export-statistics').checked = false;
            document.getElementById('export-history').checked = false;
            document.getElementById('export-collections').checked = false;
            document.getElementById('export-current-position').checked = false;
        });

        document.getElementById('import-settings-btn').addEventListener('click', () => {
            this.togglePanel('export-import-panel');
            this.updateExportInfo();
            // Переключаемся на вкладку импорта и выбираем только настройки
            document.querySelectorAll('.export-import-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.export-import-tab-content').forEach(c => c.classList.remove('active'));
            document.querySelector('.export-import-tab[data-tab="import"]').classList.add('active');
            document.getElementById('import-tab').classList.add('active');
            // Снимаем все чекбоксы кроме настроек
            document.getElementById('import-settings').checked = true;
            document.getElementById('import-bookmarks').checked = false;
            document.getElementById('import-library').checked = false;
            document.getElementById('import-notes').checked = false;
            document.getElementById('import-highlights').checked = false;
            document.getElementById('import-statistics').checked = false;
            document.getElementById('import-history').checked = false;
            document.getElementById('import-collections').checked = false;
            document.getElementById('import-current-position').checked = false;
        });

        // Темы
        document.getElementById('theme-select').addEventListener('change', (e) => {
            this.setTheme(e.target.value);
        });

        // Навигация
        document.getElementById('prev-chapter-btn').addEventListener('click', () => {
            this.previousChapter();
        });

        document.getElementById('next-chapter-btn').addEventListener('click', () => {
            this.nextChapter();
        });

        // Выбор главы из списка
        document.getElementById('chapter-select').addEventListener('change', (e) => {
            const chapterIndex = parseInt(e.target.value);
            if (!isNaN(chapterIndex)) {
                this.goToChapter(chapterIndex);
            }
        });

        document.getElementById('prev-page-btn').addEventListener('click', () => {
            this.previousPage();
        });

        document.getElementById('next-page-btn').addEventListener('click', () => {
            this.nextPage();
        });

        // Поиск
        document.getElementById('search-submit-btn').addEventListener('click', () => {
            this.searchInBook();
        });

        document.getElementById('search-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchInBook();
            }
        });

        // Закладки
        const addBookmarkBtn = document.getElementById('add-bookmark-btn');
        if (addBookmarkBtn) {
            addBookmarkBtn.addEventListener('click', () => {
                this.addBookmark();
            });
        }

        const addTextBookmarkBtn = document.getElementById('add-text-bookmark-btn');
        if (addTextBookmarkBtn) {
            addTextBookmarkBtn.addEventListener('click', () => {
                this.addTextBookmark();
            });
        }

        const bookmarksSearchEl = document.getElementById('bookmarks-search');
        if (bookmarksSearchEl) {
            bookmarksSearchEl.addEventListener('input', (e) => {
                this.searchBookmarks(e.target.value);
            });
        }

        const clearBookmarksSearchEl = document.getElementById('clear-bookmarks-search');
        if (clearBookmarksSearchEl) {
            clearBookmarksSearchEl.addEventListener('click', () => {
                if (bookmarksSearchEl) {
                    bookmarksSearchEl.value = '';
                    this.searchBookmarks('');
                }
            });
        }

        const bookmarksSortEl = document.getElementById('bookmarks-sort');
        if (bookmarksSortEl) {
            bookmarksSortEl.addEventListener('change', (e) => {
                this.sortBookmarks(e.target.value);
            });
        }

        const clearBookmarksBtn = document.getElementById('clear-bookmarks-btn');
        if (clearBookmarksBtn) {
            clearBookmarksBtn.addEventListener('click', () => {
                this.clearAllBookmarks();
            });
        }

        const clearBookmarksCurrentBtn = document.getElementById('clear-bookmarks-current-btn');
        if (clearBookmarksCurrentBtn) {
            clearBookmarksCurrentBtn.addEventListener('click', () => {
                this.clearBookmarksForCurrentBook();
            });
        }

        // Переключение вкладок в панели закладок
        const bookmarksTabs = document.querySelectorAll('.bookmarks-tab');
        if (bookmarksTabs.length > 0) {
            bookmarksTabs.forEach(tab => {
                tab.addEventListener('click', (e) => {
                    const tabName = e.target.dataset.tab;
                    if (!tabName) return;
                    
                    document.querySelectorAll('.bookmarks-tab').forEach(t => {
                        t.classList.remove('active');
                        t.style.borderBottomColor = 'transparent';
                        t.style.color = 'var(--text-light)';
                    });
                    document.querySelectorAll('.bookmarks-tab-content').forEach(c => c.classList.remove('active'));
                    
                    e.target.classList.add('active');
                    e.target.style.borderBottomColor = 'var(--primary-color)';
                    e.target.style.color = 'var(--primary-color)';
                    
                    const tabContent = document.getElementById(`${tabName}-tab`);
                    if (tabContent) {
                        tabContent.classList.add('active');
                    }
                });
            });
        }

        // Клавиатурные shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.previousPage();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.nextPage();
            } else if (e.key === 's' && e.ctrlKey) {
                e.preventDefault();
                this.togglePanel('search-panel');
            } else if (e.key === 'b' && e.ctrlKey) {
                e.preventDefault();
                this.togglePanel('bookmarks-panel');
            }
        });

        // Прокрутка для обновления прогресса
        document.getElementById('book-content').addEventListener('scroll', () => {
            this.updateProgress();
        });

        // Завершение сессии при уходе со страницы
        window.addEventListener('beforeunload', () => {
            this.endReadingSession();
        });

        // Обновление статистики каждую минуту
        setInterval(() => {
            if (this.readingStats.sessionStartTime) {
                this.updateStatsDisplay();
            }
        }, 60000);
    }

    loadBook(file) {
        if (!file) return;

        // Очищаем сообщение о восстановлении книги
        const contentElement = document.getElementById('book-content');
        if (contentElement.querySelector('.book-restore-message')) {
            contentElement.innerHTML = '';
        }

        // Завершаем предыдущую сессию чтения перед загрузкой новой книги
        this.endReadingSession();

        const fileName = file.name.toLowerCase();
        const fileExtension = fileName.split('.').pop();

        this.bookTitle = fileName.replace('.' + fileExtension, '');
        this.bookFormat = fileExtension;

        // Увеличиваем счетчик прочитанных книг
        this.readingStats.totalBooksRead++;

        switch (fileExtension) {
            case 'txt':
                this.loadTXTBook(file);
                break;
            case 'epub':
                this.loadEPUBBook(file);
                break;
            case 'pdf':
                this.loadPDFBook(file);
                break;
            case 'fb2':
                this.loadFB2Book(file);
                break;
            case 'zip':
                // Предполагаем, что ZIP может содержать EPUB
                this.loadEPUBBook(file);
                break;
            case 'rtf':
                this.loadRTFBook(file);
                break;
            case 'mobi':
                alert('Формат MOBI пока не поддерживается. Попробуйте конвертировать в EPUB.');
                break;
            default:
                alert('Неподдерживаемый формат файла. Поддерживаемые форматы: TXT, EPUB, PDF, FB2, RTF, ZIP');
        }
    }

    loadTXTBook(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.bookContent = e.target.result;
            this.parseTXTBook();
            this.displayBook();
            this.saveSettings();
        };
        reader.readAsText(file, 'UTF-8');
    }

    loadEPUBBook(file) {
        console.log('Начинаем загрузку EPUB файла:', file.name, 'размер:', file.size, 'байт');

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                console.log('Файл прочитан, начинаем распаковку...');

                // EPUB это ZIP архив, распакуем его с помощью JSZip
                const zip = await JSZip.loadAsync(e.target.result);
                console.log('ZIP архив распакован, файлы:', Object.keys(zip.files));

                this.currentBook = zip;
                await this.parseEPUBBook();
                console.log('EPUB успешно обработан, глав:', this.chapters.length);
            } catch (error) {
                console.error('Ошибка загрузки EPUB:', error);
                alert(`Ошибка при загрузке EPUB файла: ${error.message}\n\nПроверьте консоль браузера (F12) для подробностей.`);
            }
        };

        reader.onerror = (e) => {
            console.error('Ошибка чтения файла:', e);
            alert('Ошибка чтения файла. Возможно, файл поврежден.');
        };

        reader.readAsArrayBuffer(file);
    }

    loadPDFBook(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const pdfData = new Uint8Array(e.target.result);
                this.currentBook = pdfjsLib.getDocument({ data: pdfData });
                this.parsePDFBook();
            } catch (error) {
                console.error('Ошибка загрузки PDF:', error);
                alert('Ошибка при загрузке PDF файла.');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    loadRTFBook(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                // Простая обработка RTF - извлекаем текст между скобками
                let rtfContent = e.target.result;
                // Удаляем RTF управляющие последовательности и оставляем только текст
                rtfContent = rtfContent.replace(/\\[a-z]+\d*|\{[^}]*\}|\\par|\\tab/g, '');
                rtfContent = rtfContent.replace(/\s+/g, ' ').trim();

                this.bookContent = rtfContent;
                this.parseTXTBook();
                this.displayBook();
                this.saveSettings();
            } catch (error) {
                console.error('Ошибка загрузки RTF:', error);
                alert('Ошибка при загрузке RTF файла.');
            }
        };
        reader.readAsText(file, 'UTF-8');
    }

    loadFB2Book(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                this.bookContent = e.target.result;
                this.parseFB2Book();
                this.displayBook();
                this.saveSettings();
            } catch (error) {
                console.error('Ошибка загрузки FB2:', error);
                alert('Ошибка при загрузке FB2 файла.');
            }
        };
        reader.readAsText(file, 'UTF-8');
    }

    parseTXTBook() {
        // Разделение книги на главы (по заголовкам или пустым строкам)
        const lines = this.bookContent.split('\n');
        let currentChapter = [];
        this.chapters = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // Если строка выглядит как заголовок главы
            if (line.match(/^Глава\s+\d+/i) ||
                line.match(/^Chapter\s+\d+/i) ||
                line.match(/^Часть\s+\d+/i) ||
                line.match(/^Part\s+\d+/i) ||
                (line.length > 0 && line.length < 100 && !line.includes('.') && i > 0)) {

                if (currentChapter.length > 0) {
                    this.chapters.push(currentChapter.join('\n'));
                    currentChapter = [];
                }
            }

            currentChapter.push(lines[i]);
        }

        // Добавляем последнюю главу
        if (currentChapter.length > 0) {
            this.chapters.push(currentChapter.join('\n'));
        }

        // Если главы не найдены, делаем всю книгу одной главой
        if (this.chapters.length === 0) {
            this.chapters = [this.bookContent];
        }

        this.currentChapter = 0;
        this.currentPage = 0;
        this.totalPages = this.chapters.length;
    }

    async parseEPUBBook() {
        try {
            const zip = this.currentBook;
            this.chapters = [];

            console.log('Начинаем парсинг EPUB структуры...');

            // EPUB структура: META-INF/container.xml -> content.opf -> spine -> itemrefs -> HTML файлы

            // 1. Читаем container.xml для поиска OPF файла
            let containerXml;
            try {
                containerXml = await zip.file('META-INF/container.xml').async('text');
                console.log('Найден container.xml');
            } catch (e) {
                throw new Error('Не найден container.xml - файл не является корректным EPUB');
            }

            // 2. Парсим container.xml для получения пути к OPF файлу
            const parser = new DOMParser();
            const containerDoc = parser.parseFromString(containerXml, 'text/xml');
            const rootfile = containerDoc.querySelector('rootfile');
            if (!rootfile) {
                throw new Error('Неверная структура container.xml');
            }

            const opfPath = rootfile.getAttribute('full-path');
            const opfDir = opfPath.substring(0, opfPath.lastIndexOf('/') + 1);
            console.log('OPF файл найден:', opfPath, 'директория:', opfDir);

            // 3. Читаем OPF файл
            let opfXml;
            try {
                opfXml = await zip.file(opfPath).async('text');
                console.log('OPF файл прочитан, размер:', opfXml.length, 'символов');
            } catch (e) {
                throw new Error('Не найден OPF файл');
            }

            const opfDoc = parser.parseFromString(opfXml, 'text/xml');

            // 4. Получаем список всех элементов (HTML файлов)
            const manifest = opfDoc.querySelector('manifest');
            const items = manifest.querySelectorAll('item');
            const itemMap = {};

            items.forEach(item => {
                const id = item.getAttribute('id');
                const href = item.getAttribute('href');
                const mediaType = item.getAttribute('media-type');
                itemMap[id] = {
                    href: opfDir + href,
                    mediaType: mediaType
                };
            });

            // 5. Получаем порядок файлов из spine
            const spine = opfDoc.querySelector('spine');
            const itemrefs = spine.querySelectorAll('itemref');

            // 6. Обрабатываем каждый HTML/XHTML файл в порядке spine
            for (let itemref of itemrefs) {
                const idref = itemref.getAttribute('idref');
                const item = itemMap[idref];

                if (item && (item.mediaType === 'application/xhtml+xml' || item.mediaType === 'text/html')) {
                    try {
                        const htmlContent = await zip.file(item.href).async('text');
                        const htmlDoc = parser.parseFromString(htmlContent, 'text/html');

                        // Извлекаем текстовое содержимое
                        let chapterContent = '';
                        const body = htmlDoc.querySelector('body');

                        if (body) {
                            // Ищем заголовки
                            const headings = body.querySelectorAll('h1, h2, h3, h4, h5, h6, title');
                            headings.forEach(h => {
                                if (h.textContent.trim()) {
                                    chapterContent += `<h2>${h.textContent.trim()}</h2>`;
                                }
                            });

                            // Ищем параграфы
                            const paragraphs = body.querySelectorAll('p');
                            paragraphs.forEach(p => {
                                if (p.textContent.trim()) {
                                    chapterContent += `<p>${p.textContent.trim()}</p>`;
                                }
                            });

                            // Если есть контент, добавляем главу
                            if (chapterContent.trim()) {
                                this.chapters.push(chapterContent);
                            }
                        }
                    } catch (fileError) {
                        console.warn('Ошибка чтения файла:', item.href, fileError);
                        // Продолжаем с другими файлами
                    }
                }
            }

            // Если не удалось извлечь главы стандартным способом, пробуем найти все HTML файлы
            if (this.chapters.length === 0) {
                console.log('Пробуем альтернативный метод извлечения контента...');

                // Ищем все HTML/XHTML файлы в архиве
                const allFiles = [];
                zip.forEach((relativePath, zipEntry) => {
                    if (!zipEntry.dir && (relativePath.endsWith('.html') || relativePath.endsWith('.xhtml'))) {
                        allFiles.push(relativePath);
                    }
                });

                // Сортируем по имени для более-менее логичного порядка
                allFiles.sort();

                for (let filePath of allFiles) {
                    try {
                        const htmlContent = await zip.file(filePath).async('text');
                        const htmlDoc = parser.parseFromString(htmlContent, 'text/html');
                        const body = htmlDoc.querySelector('body');

                        if (body) {
                            let chapterContent = '';

                            // Извлекаем весь текст
                            const textElements = body.querySelectorAll('h1, h2, h3, h4, h5, h6, p, div');
                            textElements.forEach(el => {
                                const text = el.textContent.trim();
                                if (text) {
                                    if (el.tagName.match(/^H[1-6]$/i)) {
                                        chapterContent += `<h2>${text}</h2>`;
                                    } else {
                                        chapterContent += `<p>${text}</p>`;
                                    }
                                }
                            });

                            if (chapterContent.trim()) {
                                this.chapters.push(chapterContent);
                            }
                        }
                    } catch (fileError) {
                        console.warn('Ошибка обработки файла:', filePath, fileError);
                    }
                }
            }

            // Финальная проверка
            if (this.chapters.length === 0) {
                throw new Error('Не удалось извлечь содержимое из EPUB файла');
            }

            console.log('EPUB успешно обработан! Найдено глав:', this.chapters.length);

            this.currentChapter = 0;
            this.currentPage = 0;
            this.totalPages = this.chapters.length;
            this.displayBook();
            this.saveSettings();

        } catch (error) {
            console.error('Ошибка парсинга EPUB:', error);
            alert(`Ошибка при обработке EPUB файла: ${error.message}`);
        }
    }

    async parsePDFBook() {
        try {
            const pdf = await this.currentBook.promise;
            this.chapters = [];
            this.totalPages = pdf.numPages;

            // Обрабатываем каждую страницу PDF
            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const scale = 1.5;
                const viewport = page.getViewport({ scale });

                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                await page.render({
                    canvasContext: context,
                    viewport: viewport
                }).promise;

                // Конвертируем canvas в изображение
                const imgData = canvas.toDataURL('image/png');
                this.chapters.push(`<div class="pdf-page"><img src="${imgData}" alt="Страница ${pageNum}" style="max-width: 100%; height: auto;"></div>`);
            }

            this.currentChapter = 0;
            this.currentPage = 0;
            this.displayBook();
            this.saveSettings();
        } catch (error) {
            console.error('Ошибка парсинга PDF:', error);
            alert('Ошибка при обработке PDF файла.');
        }
    }

    parseFB2Book() {
        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(this.bookContent, 'text/xml');

            // Извлекаем текст из FB2
            const body = xmlDoc.querySelector('body');
            if (!body) {
                throw new Error('Неверный формат FB2 файла');
            }

            const sections = body.querySelectorAll('section');
            this.chapters = [];

            if (sections.length > 0) {
                sections.forEach(section => {
                    let chapterContent = '';

                    // Добавляем заголовок раздела
                    const title = section.querySelector('title');
                    if (title) {
                        chapterContent += `<h2>${title.textContent.trim()}</h2>`;
                    }

                    // Добавляем содержимое раздела
                    const paragraphs = section.querySelectorAll('p');
                    paragraphs.forEach(p => {
                        chapterContent += `<p>${p.textContent.trim()}</p>`;
                    });

                    if (chapterContent) {
                        this.chapters.push(chapterContent);
                    }
                });
            } else {
                // Если разделов нет, обрабатываем как обычный текст
                const paragraphs = body.querySelectorAll('p');
                let chapterContent = '';
                paragraphs.forEach(p => {
                    chapterContent += `<p>${p.textContent.trim()}</p>`;
                });
                this.chapters = [chapterContent];
            }

            this.currentChapter = 0;
            this.currentPage = 0;
            this.totalPages = this.chapters.length;
        } catch (error) {
            console.error('Ошибка парсинга FB2:', error);
            alert('Ошибка при обработке FB2 файла. Проверьте корректность формата.');
        }
    }

    displayBook() {
        const contentElement = document.getElementById('book-content');
        const titleElement = document.getElementById('book-title');

        // Не перезаписываем сообщение о восстановлении книги, только если книга не загружена
        if (contentElement.querySelector('.book-restore-message') && this.chapters.length === 0) {
            return;
        }

        if (this.chapters.length > 0) {
            // Начинаем отслеживание чтения
            this.startReadingSession();
            let content = '';

            if (this.bookFormat === 'pdf') {
                // Для PDF отображаем страницу как изображение
                content = this.chapters[this.currentPage] || '';
            } else {
                // Для текстовых форматов (TXT, EPUB, FB2)
                content = this.chapters[this.currentChapter] || '';

                // Для EPUB и FB2 контент уже отформатирован в HTML
                if (this.bookFormat === 'txt') {
                    // Форматируем текст главы для TXT
                    content = this.chapters[this.currentChapter]
                        .split('\n')
                        .map(line => {
                            line = line.trim();
                            if (line === '') return '<br>';
                            // Проверяем, является ли строка заголовком
                            if (line.match(/^Глава\s+\d+/i) ||
                                line.match(/^Chapter\s+\d+/i) ||
                                line.match(/^Часть\s+\d+/i) ||
                                line.match(/^Part\s+\d+/i) ||
                                (line.length > 0 && line.length < 100 && !line.includes('.'))) {
                                return `<h2>${line}</h2>`;
                            }
                            return `<p>${line}</p>`;
                        })
                        .join('');
                }
            }

            contentElement.innerHTML = content;
            titleElement.textContent = this.bookTitle;
        } else {
            contentElement.innerHTML = '<div class="welcome-message"><h1>Добро пожаловать в читалку книг!</h1><p>Нажмите "Загрузить книгу", чтобы начать чтение.</p><p>Поддерживаемые форматы: TXT, EPUB, PDF, FB2, MOBI</p></div>';
            titleElement.textContent = 'Книга не загружена';
        }

        this.updateUI();
        this.updateChapterSelect();
        this.applySettings();

        // Обновляем текст для озвучки
        if (this.tts.isSupported) {
            this.prepareTTSText();
        }

        // Перерисовываем выделения
        setTimeout(() => {
            this.renderAllHighlights();
        }, 100);
    }

    updateUI() {
        const pageInfo = document.getElementById('page-info');
        const progressFill = document.getElementById('reading-progress');
        const progressText = document.getElementById('progress-text');

        pageInfo.textContent = `Стр. ${this.currentPage + 1} из ${this.totalPages}`;
        progressFill.style.width = `${((this.currentPage + 1) / this.totalPages) * 100}%`;
        progressText.textContent = `${Math.round(((this.currentPage + 1) / this.totalPages) * 100)}%`;

        // Обновляем состояние кнопок
        document.getElementById('prev-chapter-btn').disabled = this.currentChapter === 0;
        document.getElementById('next-chapter-btn').disabled = this.currentChapter >= this.chapters.length - 1;
        document.getElementById('prev-page-btn').disabled = this.currentPage === 0;
        document.getElementById('next-page-btn').disabled = this.currentPage >= this.totalPages - 1;
    }

    updateChapterSelect() {
        const chapterSelect = document.getElementById('chapter-select');
        chapterSelect.innerHTML = '<option value="">Выберите главу</option>';

        if (this.chapters.length > 0) {
            this.chapters.forEach((chapter, index) => {
                const option = document.createElement('option');
                option.value = index;

                // Пытаемся извлечь заголовок главы
                let chapterTitle = `Глава ${index + 1}`;
                if (this.bookFormat === 'txt') {
                    // Для TXT ищем заголовок в начале главы
                    const lines = chapter.split('\n');
                    for (let line of lines.slice(0, 3)) { // Проверяем первые 3 строки
                        line = line.trim();
                        if (line.match(/^Глава\s+\d+/i) ||
                            line.match(/^Chapter\s+\d+/i) ||
                            line.match(/^Часть\s+\d+/i) ||
                            line.match(/^Part\s+\d+/i)) {
                            chapterTitle = line;
                            break;
                        }
                    }
                } else if (this.bookFormat === 'epub' || this.bookFormat === 'fb2') {
                    // Для EPUB и FB2 ищем h1, h2, h3 теги
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = chapter;
                    const heading = tempDiv.querySelector('h1, h2, h3');
                    if (heading) {
                        chapterTitle = heading.textContent.trim();
                    }
                } else if (this.bookFormat === 'pdf') {
                    chapterTitle = `Страница ${index + 1}`;
                }

                option.textContent = chapterTitle;
                chapterSelect.appendChild(option);
            });

            chapterSelect.disabled = false;
            chapterSelect.value = this.currentChapter;
        } else {
            chapterSelect.disabled = true;
        }
    }

    updateProgress() {
        const content = document.getElementById('book-content');
        const scrollTop = content.scrollTop;
        const scrollHeight = content.scrollHeight - content.clientHeight;
        const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;

        // Можно добавить дополнительную логику для отслеживания прогресса чтения
    }

    nextPage() {
        if (this.bookFormat === 'pdf') {
            // Для PDF переключаемся по страницам
            if (this.currentPage < this.totalPages - 1) {
                this.currentPage++;
                this.trackPageChange();
                this.displayBook();
            }
        } else {
            // Для текстовых форматов переключаемся по главам
            if (this.currentChapter < this.chapters.length - 1) {
                this.currentChapter++;
                this.currentPage = this.currentChapter;
                this.trackPageChange();
                this.displayBook();
            }
        }
    }

    previousPage() {
        if (this.bookFormat === 'pdf') {
            // Для PDF переключаемся по страницам
            if (this.currentPage > 0) {
                this.currentPage--;
                this.trackPageChange();
                this.displayBook();
            }
        } else {
            // Для текстовых форматов переключаемся по главам
            if (this.currentChapter > 0) {
                this.currentChapter--;
                this.currentPage = this.currentChapter;
                this.trackPageChange();
                this.displayBook();
            }
        }
    }

    nextChapter() {
        if (this.bookFormat === 'pdf') {
            // Для PDF главы = страницы
            this.nextPage();
        } else {
            // Для текстовых форматов переключаемся по главам
            if (this.currentChapter < this.chapters.length - 1) {
                this.currentChapter++;
                this.currentPage = this.currentChapter;
                this.displayBook();
            }
        }
    }

    previousChapter() {
        if (this.bookFormat === 'pdf') {
            // Для PDF главы = страницы
            this.previousPage();
        } else {
            // Для текстовых форматов переключаемся по главам
            if (this.currentChapter > 0) {
                this.currentChapter--;
                this.currentPage = this.currentChapter;
                this.displayBook();
            }
        }
    }

    setTheme(theme) {
        this.settings.theme = theme;
        document.body.className = `theme-${theme}`;

        // Обновляем значение в выпадающем списке
        document.getElementById('theme-select').value = theme;

        this.applySettings();
        this.saveSettings();
    }

    switchSettingsTab(tabName) {
        // Обновляем значение в выпадающем списке
        document.getElementById('settings-tab-select').value = tabName;

        // Скрываем все содержимое вкладок
        document.querySelectorAll('.settings-tab-content').forEach(content => {
            content.classList.remove('active');
        });

        // Показываем содержимое выбранной вкладки
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    setTextAlignment(alignment) {
        this.settings.textAlignment = alignment;

        // Обновляем значение в выпадающем списке
        document.getElementById('text-alignment').value = alignment;

        this.applySettings();
        this.saveSettings();
    }

    resetSettings() {
        // Сбрасываем настройки к значениям по умолчанию
        this.settings = {
            fontSize: 16,
            lineHeight: 1.6,
            letterSpacing: 0,
            wordSpacing: 0,
            fontFamily: "'Segoe UI', sans-serif",
            textAlignment: 'justify',
            textIndent: 20,
            theme: 'light',
            marginWidth: 20,
            maxWidth: 800,
            brightness: 1.0,
            contrast: 1.0,
            smooth_scrolling: true,
            hyphenation: false,
            ligatures: false,
            auto_scroll: false,
            scroll_speed: 50,
            page_turn_animations: true,
            page_turn_effect: 'none',
            show_progress_bar: true,
            show_chapter_progress: true,
            scroll_behavior: 'smooth',
            show_tooltips: true,
            animate_buttons: false,
            show_animations: true,
            panel_position: 'right',
            button_size: 'medium',
            compact_mode: false,
            fullscreen_mode: false,
            enable_shortcuts: true,
            show_shortcut_hints: false,
            auto_save: true,
            preload_pages: false,
            cache_size: 100,
            enable_notifications: false,
            sound_effects: false,
            export_format: 'json',
            backup_on_export: true,
            language: 'ru'
        };

        this.applySettings();
        this.updateSettingsUI();
        this.saveSettings();
        this.showNotification('Настройки сброшены к значениям по умолчанию');
    }

    exportSettings() {
        const settingsData = {
            settings: this.settings,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        const dataStr = JSON.stringify(settingsData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `reader-settings-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.showNotification('Настройки экспортированы');
    }

    importSettings() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const data = JSON.parse(event.target.result);
                        if (data.settings) {
                            this.settings = { ...this.settings, ...data.settings };
                            this.applySettings();
                            this.updateSettingsUI();
                            this.saveSettings();
                            this.showNotification('Настройки импортированы');
                        } else {
                            throw new Error('Неверный формат файла');
                        }
                    } catch (error) {
                        this.showNotification('Ошибка импорта настроек: ' + error.message, 'error');
                    }
                };
                reader.readAsText(file);
            }
        };
        input.click();
    }

    updateSettingsUI() {
        // Обновляем все элементы управления настройками
        document.getElementById('font-size').value = this.settings.fontSize;
        document.getElementById('font-size-value').textContent = this.settings.fontSize + 'px';

        document.getElementById('line-height').value = this.settings.lineHeight;
        document.getElementById('line-height-value').textContent = this.settings.lineHeight;

        document.getElementById('letter-spacing').value = this.settings.letterSpacing;
        document.getElementById('letter-spacing-value').textContent = this.settings.letterSpacing + 'px';

        document.getElementById('word-spacing').value = this.settings.wordSpacing;
        document.getElementById('word-spacing-value').textContent = this.settings.wordSpacing + 'px';

        document.getElementById('font-family').value = this.settings.fontFamily;

        // Обновляем выравнивание текста
        document.getElementById('text-alignment').value = this.settings.textAlignment;

        document.getElementById('text-indent').value = this.settings.textIndent;
        document.getElementById('text-indent-value').textContent = this.settings.textIndent + 'px';

        // Темы
        document.getElementById('theme-select').value = this.settings.theme;

        document.getElementById('margin-width').value = this.settings.marginWidth;
        document.getElementById('margin-width-value').textContent = this.settings.marginWidth + '%';

        document.getElementById('max-width').value = this.settings.maxWidth;
        document.getElementById('max-width-value').textContent = this.settings.maxWidth + 'px';

        document.getElementById('brightness').value = this.settings.brightness;
        document.getElementById('brightness-value').textContent = Math.round(this.settings.brightness * 100) + '%';

        document.getElementById('contrast').value = this.settings.contrast;
        document.getElementById('contrast-value').textContent = Math.round(this.settings.contrast * 100) + '%';

        // Чекбоксы
        ['smooth-scrolling', 'hyphenation', 'ligatures', 'auto-scroll', 'page-turn-animations',
         'show-progress-bar', 'show-chapter-progress', 'show-tooltips', 'animate-buttons',
         'show-animations', 'compact-mode', 'fullscreen-mode', 'enable-shortcuts',
         'show-shortcut-hints', 'auto-save', 'preload-pages', 'enable-notifications',
         'sound-effects', 'backup-on-export'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.checked = this.settings[id.replace(/-/g, '_')];
            }
        });

        // Выпадающие списки
        ['page-turn-effect', 'panel-position', 'button-size', 'scroll-behavior', 'language', 'export-format'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.value = this.settings[id.replace(/-/g, '_')];
            }
        });

        document.getElementById('scroll-speed').value = this.settings.scroll_speed;
        document.getElementById('scroll-speed-value').textContent = this.settings.scroll_speed + ' px/сек';

        document.getElementById('cache-size').value = this.settings.cache_size;
        document.getElementById('cache-size-value').textContent = this.settings.cache_size + ' МБ';
    }

    showNotification(message, type = 'info') {
        if (!this.settings.enable_notifications) return;

        // Создаем уведомление
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button class="notification-close" onclick="this.parentElement.remove()">×</button>
        `;

        document.body.appendChild(notification);

        // Показываем уведомление
        requestAnimationFrame(() => {
            notification.classList.add('show');
        });

        // Автоматически скрываем через 3 секунды
        setTimeout(() => {
            if (notification.parentElement) {
                notification.classList.remove('show');
                setTimeout(() => {
                    if (notification.parentElement) {
                        notification.remove();
                    }
                }, 300);
            }
        }, 3000);
    }

    applySettings() {
        const content = document.getElementById('book-content');
        const body = document.body;

        // Настройки чтения
        content.style.fontSize = `${this.settings.fontSize}px`;
        content.style.lineHeight = this.settings.lineHeight;
        content.style.letterSpacing = `${this.settings.letterSpacing}px`;
        content.style.wordSpacing = `${this.settings.wordSpacing}px`;
        content.style.fontFamily = this.settings.fontFamily;
        content.style.textAlign = this.settings.textAlignment;
        content.style.textIndent = `${this.settings.textIndent}px`;

        // Настройки отображения
        content.style.maxWidth = `${this.settings.maxWidth}px`;
        content.style.margin = `0 ${this.settings.marginWidth}%`;
        content.style.filter = `brightness(${this.settings.brightness}) contrast(${this.settings.contrast})`;

        // Плавная прокрутка
        body.style.scrollBehavior = this.settings.smooth_scrolling ? 'smooth' : 'auto';

        // Автопрокрутка
        if (this.settings.auto_scroll) {
            this.startAutoScroll();
        } else {
            this.stopAutoScroll();
        }

        // Размер кнопок
        this.updateButtonSize();

        // Компактный режим
        body.classList.toggle('compact-mode', this.settings.compact_mode);

        // Полноэкранный режим
        this.toggleFullscreen(this.settings.fullscreen_mode);

        // Анимации
        body.classList.toggle('no-animations', !this.settings.show_animations);

        // Применяем тему
        body.className = `theme-${this.settings.theme}`;
        if (this.settings.compact_mode) body.classList.add('compact-mode');
        if (!this.settings.show_animations) body.classList.add('no-animations');
    }

    startAutoScroll() {
        if (this.autoScrollInterval) return;

        this.autoScrollInterval = setInterval(() => {
            if (this.settings.auto_scroll) {
                window.scrollBy(0, this.settings.scroll_speed / 10); // Делим на 10 для плавности
            }
        }, 100);
    }

    stopAutoScroll() {
        if (this.autoScrollInterval) {
            clearInterval(this.autoScrollInterval);
            this.autoScrollInterval = null;
        }
    }

    updateButtonSize() {
        const buttons = document.querySelectorAll('.btn-icon, .btn-secondary');
        buttons.forEach(btn => {
            btn.classList.remove('btn-small', 'btn-medium', 'btn-large');
            btn.classList.add(`btn-${this.settings.button_size}`);
        });
    }

    toggleFullscreen(enable) {
        if (enable && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log('Ошибка включения полноэкранного режима:', err);
            });
        } else if (!enable && document.fullscreenElement) {
            document.exitFullscreen();
        }
    }

    togglePanel(panelId) {
        const panel = document.getElementById(panelId);
        const isOpen = panel.classList.contains('open');

        // Закрываем все панели
        document.querySelectorAll('.settings-panel, .search-panel, .bookmarks-panel, .stats-panel, .tts-panel, .notes-panel, .library-panel, .collections-panel, .history-panel, .export-import-panel').forEach(p => {
            p.classList.remove('open');
        });

        // Открываем нужную панель, если она была закрыта
        if (!isOpen) {
            panel.classList.add('open');
        }
    }

    closePanel(panelId) {
        document.getElementById(panelId).classList.remove('open');
    }

    // Методы статистики чтения
    startReadingSession() {
        if (!this.readingStats.sessionStartTime) {
            this.readingStats.sessionStartTime = Date.now();
            this.readingStats.sessionPagesRead = 0;
            console.log('Начата сессия чтения');
        }
    }

    endReadingSession() {
        if (this.readingStats.sessionStartTime) {
            const sessionDuration = Math.floor((Date.now() - this.readingStats.sessionStartTime) / 1000);
            const pagesRead = this.readingStats.sessionPagesRead;

            this.readingStats.totalReadingTime += sessionDuration;
            this.readingStats.sessionStartTime = null;

            // Добавляем запись в историю чтения, если была активность
            if (this.bookTitle && (pagesRead > 0 || sessionDuration > 30)) { // Уменьшили порог до 30 секунд
                this.addReadingSession(this.bookTitle, this.bookFormat, pagesRead, sessionDuration);
            }

            console.log('Завершена сессия чтения, длительность:', sessionDuration, 'секунд, страниц:', pagesRead);
            this.checkAchievements();
            this.saveSettings();

            // НЕ очищаем книгу после завершения сессии!
            // this.bookTitle = '';
            // this.chapters = [];
            // this.displayBook();
        }
    }

    trackPageChange() {
        if (this.readingStats.sessionStartTime) {
            this.readingStats.sessionPagesRead++;
            this.readingStats.totalPagesRead++;
            this.readingStats.lastPageChange = Date.now();
        }
        this.updateStatsDisplay();
    }

    updateStatsDisplay() {
        // Текущая сессия
        const sessionTime = this.readingStats.sessionStartTime
            ? Math.floor((Date.now() - this.readingStats.sessionStartTime) / 1000)
            : 0;

        document.getElementById('session-time').textContent = this.formatTime(sessionTime);
        document.getElementById('session-pages').textContent = this.readingStats.sessionPagesRead;

        // Расчет скорости чтения (страниц в час)
        const sessionHours = sessionTime / 3600;
        const readingSpeed = sessionHours > 0 ? Math.round(this.readingStats.sessionPagesRead / sessionHours) : 0;
        document.getElementById('reading-speed').textContent = readingSpeed + ' стр/час';

        // Общая статистика
        document.getElementById('total-time').textContent = this.formatTime(this.readingStats.totalReadingTime);
        document.getElementById('total-books').textContent = this.readingStats.totalBooksRead;

        // Средняя скорость
        const totalHours = this.readingStats.totalReadingTime / 3600;
        const avgSpeed = totalHours > 0 ? Math.round(this.readingStats.totalPagesRead / totalHours) : 0;
        document.getElementById('avg-speed').textContent = avgSpeed + ' стр/час';

        // Достижения
        this.updateAchievementsDisplay();
    }

    formatTime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    checkAchievements() {
        // Первая книга
        if (this.readingStats.totalBooksRead >= 1 && !this.readingStats.achievements.firstBook) {
            this.readingStats.achievements.firstBook = true;
        }

        // 1 час чтения
        if (this.readingStats.totalReadingTime >= 3600 && !this.readingStats.achievements.oneHourReading) {
            this.readingStats.achievements.oneHourReading = true;
        }

        // 50 страниц в день (упрощенная проверка)
        if (this.readingStats.totalPagesRead >= 50 && !this.readingStats.achievements.fiftyPagesDay) {
            this.readingStats.achievements.fiftyPagesDay = true;
        }

        // 10 книг прочитано
        if (this.readingStats.totalBooksRead >= 10 && !this.readingStats.achievements.tenBooksRead) {
            this.readingStats.achievements.tenBooksRead = true;
        }

        // Скорость чтения > 100 стр/час
        const totalHours = this.readingStats.totalReadingTime / 3600;
        const avgSpeed = totalHours > 0 ? this.readingStats.totalPagesRead / totalHours : 0;
        if (avgSpeed >= 100 && !this.readingStats.achievements.speedReader) {
            this.readingStats.achievements.speedReader = true;
        }
    }

    updateAchievementsDisplay() {
        const achievements = [
            { key: 'firstBook', icon: '📖', text: 'Первая книга', unlocked: this.readingStats.achievements.firstBook },
            { key: 'oneHourReading', icon: '⏱️', text: '1 час чтения', unlocked: this.readingStats.achievements.oneHourReading },
            { key: 'fiftyPagesDay', icon: '🏃‍♂️', text: '20 страниц в день', unlocked: this.readingStats.achievements.fiftyPagesDay },
            { key: 'tenBooksRead', icon: '📚', text: '10 книг прочитано', unlocked: this.readingStats.achievements.tenBooksRead },
            { key: 'speedReader', icon: '⚡', text: 'Скорочтение', unlocked: this.readingStats.achievements.speedReader }
        ];

        const achievementsList = document.getElementById('achievements-list');
        achievementsList.innerHTML = achievements.map(achievement => `
            <div class="achievement-item ${achievement.unlocked ? '' : 'locked'}">
                <span class="achievement-icon">${achievement.icon}</span>
                <span class="achievement-text">${achievement.text}</span>
            </div>
        `).join('');
    }

    resetStats() {
        this.readingStats = {
            sessionStartTime: null,
            sessionPagesRead: 0,
            totalReadingTime: 0,
            totalBooksRead: 0,
            totalPagesRead: 0,
            lastPageChange: Date.now(),
            achievements: {
                firstBook: false,
                oneHourReading: false,
                fiftyPagesDay: false,
                tenBooksRead: false,
                speedReader: false
            }
        };
        this.updateStatsDisplay();
        this.saveSettings();
    }

    // Методы озвучки текста
    initTTS() {
        if (!this.tts.isSupported) return;

        // Загружаем доступные голоса
        this.tts.voices = speechSynthesis.getVoices();
        this.populateVoices();

        // Если голоса еще не загрузились, ждем события
        if (this.tts.voices.length === 0) {
            speechSynthesis.addEventListener('voiceschanged', () => {
                this.tts.voices = speechSynthesis.getVoices();
                this.populateVoices();
            });
        }

        // Подготавливаем текст для озвучки
        this.prepareTTSText();

        // Загружаем сохраненную позицию
        this.loadTTSPosition();

        // Обновляем UI
        this.updateTTSControls();
    }

    populateVoices() {
        const voiceSelect = document.getElementById('tts-voice');
        voiceSelect.innerHTML = '<option value="">Выберите голос</option>';

        // Группируем голоса по языкам
        const voicesByLang = {};
        this.tts.voices.forEach((voice, index) => {
            const lang = voice.lang || 'unknown';
            if (!voicesByLang[lang]) {
                voicesByLang[lang] = [];
            }
            voicesByLang[lang].push({ voice, index });
        });

        // Сортируем языки
        const sortedLangs = Object.keys(voicesByLang).sort();

        sortedLangs.forEach(lang => {
            // Добавляем группу для языка (если больше одного языка)
            if (sortedLangs.length > 1) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = this.getLanguageName(lang);
                voiceSelect.appendChild(optgroup);

                voicesByLang[lang].forEach(({ voice, index }) => {
                    const option = document.createElement('option');
                    option.value = index;
                    option.textContent = voice.name;
                    optgroup.appendChild(option);
                });
            } else {
                // Если только один язык, добавляем без группы
                voicesByLang[lang].forEach(({ voice, index }) => {
                    const option = document.createElement('option');
                    option.value = index;
                    option.textContent = `${voice.name} (${voice.lang})`;
                    voiceSelect.appendChild(option);
                });
            }
        });

        // Восстанавливаем выбранный голос
        if (this.tts.settings.voice !== null) {
            voiceSelect.value = this.tts.settings.voice;
        }

        // Обновляем состояние кнопки превью
        this.updateVoicePreviewButton();
    }

    getLanguageName(langCode) {
        const langNames = {
            'ru-RU': 'Русский',
            'en-US': 'English (US)',
            'en-GB': 'English (UK)',
            'de-DE': 'Deutsch',
            'fr-FR': 'Français',
            'es-ES': 'Español',
            'it-IT': 'Italiano',
            'pt-BR': 'Português (Brasil)',
            'ja-JP': '日本語',
            'ko-KR': '한국어',
            'zh-CN': '中文 (简体)',
            'zh-TW': '中文 (繁體)',
            'ar-SA': 'العربية',
            'hi-IN': 'हिन्दी',
            'unknown': 'Неизвестный язык'
        };

        return langNames[langCode] || langCode;
    }

    prepareTTSText() {
        // Получаем текущий текст книги
        const contentElement = document.getElementById('book-content');
        const textContent = contentElement.textContent || contentElement.innerText;

        // Разбиваем текст на предложения для лучшего контроля
        this.tts.textChunks = textContent.split(/[.!?]+/).filter(chunk => chunk.trim().length > 0);
        this.tts.currentChunkIndex = 0;
        this.tts.currentText = textContent;
        this.tts.totalSentences = this.tts.textChunks.length;

        // Оцениваем длительность (примерно 150 слов в минуту, или 2.5 слова в секунду)
        const wordCount = textContent.split(/\s+/).length;
        this.tts.estimatedDuration = (wordCount / 2.5) * 1000; // в миллисекундах
    }

    ttsPlay() {
        if (!this.tts.isSupported || !this.tts.currentText) return;

        // Выбираем режим воспроизведения
        if (this.tts.settings.sentenceMode && this.tts.textChunks.length > 0) {
            this.ttsPlaySentences();
            return;
        }

        if (this.tts.isPaused) {
            // Продолжаем воспроизведение
            speechSynthesis.resume();
            this.tts.isPaused = false;
        } else {
            // Начинаем новое воспроизведение
            this.ttsStop(); // Останавливаем предыдущее

            // Инициализируем прогресс
            this.tts.startTime = Date.now();
            this.tts.currentSentence = 0;

            const utterance = new SpeechSynthesisUtterance(this.tts.currentText);

            // Настраиваем голос
            if (this.tts.settings.voice !== null && this.tts.voices[this.tts.settings.voice]) {
                utterance.voice = this.tts.voices[this.tts.settings.voice];
            }

            // Настраиваем параметры
            utterance.rate = this.tts.settings.rate;
            utterance.pitch = this.tts.settings.pitch;
            utterance.volume = this.tts.settings.volume;

            // Обработчики событий
            utterance.onstart = () => {
                this.tts.isPlaying = true;
                this.tts.isPaused = false;
                this.updateTTSControls();
                this.startProgressUpdate();
            };

            utterance.onend = () => {
                this.tts.isPlaying = false;
                this.tts.isPaused = false;
                this.updateTTSControls();
                this.stopProgressUpdate();
                this.updateTTSProgress(100);
            };

            utterance.onpause = () => {
                this.tts.isPaused = true;
                this.stopProgressUpdate();
                this.updateTTSControls();
            };

            utterance.onresume = () => {
                this.tts.isPaused = false;
                this.updateTTSControls();
            };

            utterance.onerror = (e) => {
                console.error('TTS error:', e);
                this.tts.isPlaying = false;
                this.tts.isPaused = false;
                this.updateTTSControls();
            };

            // Начинаем воспроизведение
            this.tts.currentUtterance = utterance;
            speechSynthesis.speak(utterance);
        }
    }

    ttsPlaySelected() {
        if (!this.tts.isSupported) return;

        // Получаем выделенный текст
        const selection = window.getSelection();
        const selectedText = selection.toString().trim();

        if (selectedText.length === 0) {
            alert('Выделите текст для озвучки');
            return;
        }

        // Сохраняем выделенный текст
        this.tts.selectedText = selectedText;

        if (this.tts.isPaused) {
            // Продолжаем воспроизведение выделенного текста
            speechSynthesis.resume();
            this.tts.isPaused = false;
        } else {
            // Начинаем новое воспроизведение выделенного текста
            this.ttsStop(); // Останавливаем предыдущее

            // Инициализируем прогресс для выделенного текста
            this.tts.startTime = Date.now();
            this.tts.currentSentence = 1;
            this.tts.totalSentences = 1;
            const wordCount = selectedText.split(/\s+/).length;
            this.tts.estimatedDuration = (wordCount / 2.5) * 1000;

            const utterance = new SpeechSynthesisUtterance(selectedText);

            // Настраиваем голос
            if (this.tts.settings.voice !== null && this.tts.voices[this.tts.settings.voice]) {
                utterance.voice = this.tts.voices[this.tts.settings.voice];
            }

            // Настраиваем параметры
            utterance.rate = this.tts.settings.rate;
            utterance.pitch = this.tts.settings.pitch;
            utterance.volume = this.tts.settings.volume;

            // Обработчики событий
            utterance.onstart = () => {
                this.tts.isPlaying = true;
                this.tts.isPaused = false;
                this.updateTTSControls();
                this.startProgressUpdate();
            };

            utterance.onend = () => {
                this.tts.isPlaying = false;
                this.tts.isPaused = false;
                this.updateTTSControls();
                this.stopProgressUpdate();
                this.updateTTSProgress(100);
            };

            utterance.onpause = () => {
                this.tts.isPaused = true;
                this.stopProgressUpdate();
                this.updateTTSControls();
            };

            utterance.onresume = () => {
                this.tts.isPaused = false;
                this.updateTTSControls();
            };

            utterance.onerror = (e) => {
                console.error('TTS error:', e);
                this.tts.isPlaying = false;
                this.tts.isPaused = false;
                this.updateTTSControls();
            };

            // Начинаем воспроизведение
            this.tts.currentUtterance = utterance;
            speechSynthesis.speak(utterance);
        }
    }

    ttsPlaySentences() {
        if (!this.tts.isSupported || this.tts.textChunks.length === 0) return;

        this.tts.isSentenceMode = true;
        this.tts.currentSentenceIndex = 0;
        this.tts.sentenceUtterances = [];

        if (this.tts.isPaused) {
            // Продолжаем воспроизведение предложений
            speechSynthesis.resume();
            this.tts.isPaused = false;
        } else {
            // Начинаем новое воспроизведение
            this.ttsStop();

            // Инициализируем прогресс
            this.tts.startTime = Date.now();
            this.tts.currentSentence = 0;

            this.playNextSentence();
        }
    }

    playNextSentence() {
        if (this.tts.currentSentenceIndex >= this.tts.textChunks.length) {
            // Все предложения воспроизведены
            this.tts.isPlaying = false;
            this.tts.isPaused = false;
            this.tts.isSentenceMode = false;
            this.clearSentenceHighlight();
            this.clearTTSPosition(); // Очищаем сохраненную позицию
            this.updateTTSControls();
            this.stopProgressUpdate();
            this.updateTTSProgress(100);
            return;
        }

        const sentence = this.tts.textChunks[this.tts.currentSentenceIndex].trim();
        if (sentence.length === 0) {
            this.tts.currentSentenceIndex++;
            this.playNextSentence();
            return;
        }

        const utterance = new SpeechSynthesisUtterance(sentence);

        // Настраиваем голос
        if (this.tts.settings.voice !== null && this.tts.voices[this.tts.settings.voice]) {
            utterance.voice = this.tts.voices[this.tts.settings.voice];
        }

        // Настраиваем параметры
        utterance.rate = this.tts.settings.rate;
        utterance.pitch = this.tts.settings.pitch;
        utterance.volume = this.tts.settings.volume;

        // Обработчики событий
        utterance.onstart = () => {
            this.tts.isPlaying = true;
            this.tts.isPaused = false;
            this.tts.currentSentence = this.tts.currentSentenceIndex + 1;
            this.updateTTSControls();
            this.startProgressUpdate();
            this.highlightCurrentSentence(this.tts.currentSentenceIndex);
        };

            utterance.onend = () => {
                // Снимаем выделение текущего предложения
                this.clearSentenceHighlight();

                // Сохраняем позицию
                this.saveTTSPosition();

                this.tts.currentSentenceIndex++;

                // Пауза между предложениями
                if (this.tts.currentSentenceIndex < this.tts.textChunks.length && this.tts.settings.sentencePause > 0) {
                    setTimeout(() => {
                        this.playNextSentence();
                    }, this.tts.settings.sentencePause * 1000);
                } else {
                    this.playNextSentence();
                }
            };

        utterance.onpause = () => {
            this.tts.isPaused = true;
            this.stopProgressUpdate();
            this.updateTTSControls();
        };

        utterance.onresume = () => {
            this.tts.isPaused = false;
            this.updateTTSControls();
        };

        utterance.onerror = (e) => {
            console.error('TTS error:', e);
            this.tts.isPlaying = false;
            this.tts.isPaused = false;
            this.tts.isSentenceMode = false;
            this.updateTTSControls();
        };

        this.tts.currentUtterance = utterance;
        speechSynthesis.speak(utterance);
    }

    ttsPause() {
        if (this.tts.isPlaying && !this.tts.isPaused) {
            speechSynthesis.pause();
            this.stopProgressUpdate();
        }
    }

    ttsStop() {
        if (this.tts.isPlaying || this.tts.isPaused) {
            speechSynthesis.cancel();
            this.tts.isPlaying = false;
            this.tts.isPaused = false;

            // Сохраняем позицию если это было чтение по предложениям
            if (this.tts.isSentenceMode && this.tts.currentSentenceIndex > 0) {
                this.saveTTSPosition();
            }

            this.tts.isSentenceMode = false;
            this.tts.currentSentenceIndex = 0;
            this.stopProgressUpdate();
            this.clearSentenceHighlight();
            this.updateTTSControls();
            this.updateTTSProgress(0);
        }
    }

    updateTTSControls() {
        const playBtn = document.getElementById('tts-play-btn');
        const resumeBtn = document.getElementById('tts-resume-btn');
        const playSelectedBtn = document.getElementById('tts-play-selected-btn');
        const pauseBtn = document.getElementById('tts-pause-btn');
        const stopBtn = document.getElementById('tts-stop-btn');

        // Проверяем наличие выделенного текста
        const selection = window.getSelection();
        const hasSelection = selection.toString().trim().length > 0;

        // Показываем/скрываем кнопку продолжения
        const hasSavedPosition = this.tts.savedPosition && this.tts.settings.sentenceMode;
        resumeBtn.style.display = hasSavedPosition ? 'inline-block' : 'none';
        resumeBtn.disabled = this.tts.isPlaying && !this.tts.isPaused;

        playBtn.disabled = this.tts.isPlaying && !this.tts.isPaused;
        playSelectedBtn.disabled = !hasSelection || (this.tts.isPlaying && !this.tts.isPaused);
        pauseBtn.disabled = !this.tts.isPlaying || this.tts.isPaused;
        stopBtn.disabled = !this.tts.isPlaying && !this.tts.isPaused;
    }

    updateTTSProgress(percent) {
        const progressFill = document.getElementById('tts-progress-fill');
        const progressText = document.getElementById('tts-progress-text');

        progressFill.style.width = percent + '%';

        const currentSentence = this.tts.currentSentence || 0;
        const totalSentences = this.tts.totalSentences || 0;

        if (this.tts.isSentenceMode) {
            // В режиме предложений показываем только счетчик предложений
            progressText.textContent = `${currentSentence}/${totalSentences}`;
        } else if (this.tts.startTime && this.tts.estimatedDuration > 0) {
            const elapsed = Math.floor((Date.now() - this.tts.startTime) / 1000);
            const total = Math.floor(this.tts.estimatedDuration / 1000);

            const elapsedFormatted = this.formatTime(elapsed);
            const totalFormatted = this.formatTime(total);

            progressText.textContent = `${elapsedFormatted} / ${totalFormatted}`;
        } else {
            progressText.textContent = `${currentSentence}/${totalSentences}`;
        }
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    startProgressUpdate() {
        // Останавливаем предыдущий интервал если он есть
        this.stopProgressUpdate();

        // Запускаем обновление прогресса каждые 100мс
        this.tts.progressInterval = setInterval(() => {
            if (this.tts.isPlaying && !this.tts.isPaused) {
                const elapsed = Date.now() - this.tts.startTime;
                const percent = Math.min((elapsed / this.tts.estimatedDuration) * 100, 100);
                this.updateTTSProgress(percent);
            }
        }, 100);
    }

    stopProgressUpdate() {
        if (this.tts.progressInterval) {
            clearInterval(this.tts.progressInterval);
            this.tts.progressInterval = null;
        }
    }

    highlightCurrentSentence(sentenceIndex) {
        // Снимаем предыдущее выделение
        this.clearSentenceHighlight();

        if (sentenceIndex < 0 || sentenceIndex >= this.tts.textChunks.length) return;

        const sentence = this.tts.textChunks[sentenceIndex].trim();
        if (sentence.length === 0) return;

        // Ищем предложение в DOM
        const bookContent = document.getElementById('book-content');
        const textNodes = this.getAllTextNodes(bookContent);

        for (const node of textNodes) {
            const nodeText = node.textContent;
            const sentenceStart = nodeText.indexOf(sentence);

            if (sentenceStart !== -1) {
                // Нашли предложение, создаем выделение
                const range = document.createRange();
                range.setStart(node, sentenceStart);
                range.setEnd(node, sentenceStart + sentence.length);

                // Создаем элемент для выделения
                const highlightElement = document.createElement('span');
                highlightElement.className = 'tts-current-sentence';
                highlightElement.textContent = sentence;

                range.deleteContents();
                range.insertNode(highlightElement);

                this.tts.currentHighlightedElement = highlightElement;

                // Прокручиваем к выделенному предложению
                highlightElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });

                break;
            }
        }
    }

    clearSentenceHighlight() {
        if (this.tts.currentHighlightedElement) {
            const parent = this.tts.currentHighlightedElement.parentNode;
            const text = this.tts.currentHighlightedElement.textContent;
            parent.replaceChild(document.createTextNode(text), this.tts.currentHighlightedElement);
            this.tts.currentHighlightedElement = null;
        }
    }

    getAllTextNodes(element) {
        const textNodes = [];
        const walker = document.createTreeWalker(
            element,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );

        let node;
        while (node = walker.nextNode()) {
            if (node.textContent.trim().length > 0) {
                textNodes.push(node);
            }
        }

        return textNodes;
    }

    previewVoice() {
        if (!this.tts.isSupported) return;

        const selectedVoiceIndex = document.getElementById('tts-voice').value;
        if (selectedVoiceIndex === '' || !this.tts.voices[selectedVoiceIndex]) return;

        // Текст для предварительного прослушивания
        const previewText = 'Привет! Это пример звучания выбранного голоса для озвучки текста.';

        // Останавливаем текущее воспроизведение если оно есть
        speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(previewText);
        utterance.voice = this.tts.voices[selectedVoiceIndex];
        utterance.rate = this.tts.settings.rate;
        utterance.pitch = this.tts.settings.pitch;
        utterance.volume = this.tts.settings.volume;

        // Короткое воспроизведение для превью
        utterance.onstart = () => {
            const button = document.getElementById('tts-voice-preview-btn');
            button.disabled = true;
            button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
        };

        utterance.onend = () => {
            this.updateVoicePreviewButton();
        };

        utterance.onerror = () => {
            this.updateVoicePreviewButton();
        };

        speechSynthesis.speak(utterance);
    }

    updateVoicePreviewButton() {
        const button = document.getElementById('tts-voice-preview-btn');
        const selectedVoiceIndex = document.getElementById('tts-voice').value;

        button.disabled = selectedVoiceIndex === '';
        button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19 11,5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>';
    }

    saveTTSPosition() {
        if (!this.currentBookId) return;

        const position = {
            sentenceIndex: this.tts.currentSentenceIndex,
            isSentenceMode: this.tts.isSentenceMode,
            timestamp: new Date().toISOString()
        };

        localStorage.setItem(`tts_position_${this.currentBookId}`, JSON.stringify(position));
        this.tts.savedPosition = position;
    }

    loadTTSPosition() {
        if (!this.currentBookId) return null;

        const saved = localStorage.getItem(`tts_position_${this.currentBookId}`);
        if (saved) {
            try {
                const position = JSON.parse(saved);
                this.tts.savedPosition = position;
                return position;
            } catch (e) {
                console.error('Error loading TTS position:', e);
            }
        }
        return null;
    }

    clearTTSPosition() {
        if (!this.currentBookId) return;

        localStorage.removeItem(`tts_position_${this.currentBookId}`);
        this.tts.savedPosition = null;
    }

    resumeFromSavedPosition() {
        const position = this.loadTTSPosition();
        if (position && this.tts.settings.sentenceMode && this.tts.textChunks.length > 0) {
            this.tts.currentSentenceIndex = position.sentenceIndex;
            this.ttsPlaySentences();
            return true;
        }
        return false;
    }

    // Методы выделения и заметок
    handleTextSelection() {
        const selection = window.getSelection();
        const selectedText = selection.toString().trim();

        if (selectedText.length > 0) {
            this.currentSelection = {
                text: selectedText,
                range: selection.getRangeAt(0),
                chapter: this.currentChapter,
                timestamp: new Date().toLocaleString()
            };

            // Визуально выделяем кнопки
            document.getElementById('highlight-btn').classList.add('active');
            document.getElementById('notes-btn').classList.add('active');
            
            // Активируем кнопку добавления слова из выделения
            const addFromSelectionBtn = document.getElementById('add-word-from-selection-btn');
            if (addFromSelectionBtn) {
                addFromSelectionBtn.disabled = false;
            }
        } else {
            this.currentSelection = null;
            document.getElementById('highlight-btn').classList.remove('active');
            document.getElementById('notes-btn').classList.remove('active');
            
            // Деактивируем кнопку добавления слова из выделения
            const addFromSelectionBtn = document.getElementById('add-word-from-selection-btn');
            if (addFromSelectionBtn) {
                addFromSelectionBtn.disabled = true;
            }
        }

        // Обновляем состояние кнопки TTS для выделенного текста
        this.updateTTSControls();
    }

    addHighlight() {
        if (!this.currentSelection) {
            alert('Сначала выделите текст в книге.');
            return;
        }

        // Выбор цвета выделения
        const colors = [
            { name: 'Желтый', value: '#fff3cd' },
            { name: 'Голубой', value: '#d1ecf1' },
            { name: 'Зеленый', value: '#d4edda' },
            { name: 'Красный', value: '#f8d7da' },
            { name: 'Серый', value: '#e2e3e5' },
            { name: 'Оранжевый', value: '#ffeaa7' }
        ];

        let selectedColor = '#fff3cd'; // По умолчанию желтый
        
        // Создаем диалог выбора цвета
        const colorDialog = document.createElement('div');
        colorDialog.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.3); z-index: 10000; min-width: 300px;';
        colorDialog.innerHTML = `
            <h3 style="margin: 0 0 1rem 0;">Выберите цвет выделения</h3>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-bottom: 1rem;">
                ${colors.map((color, index) => `
                    <button class="color-option" data-color="${color.value}" style="
                        width: 100%; 
                        height: 50px; 
                        background: ${color.value}; 
                        border: 2px solid ${index === 0 ? '#007bff' : '#ddd'}; 
                        border-radius: 4px; 
                        cursor: pointer;
                        transition: all 0.2s;
                    " title="${color.name}"></button>
                `).join('')}
            </div>
            <div style="display: flex; gap: 0.5rem;">
                <button id="confirm-color-btn" class="btn-primary" style="flex: 1; padding: 0.5rem;">Выбрать</button>
                <button id="cancel-color-btn" class="btn-secondary" style="flex: 1; padding: 0.5rem;">Отмена</button>
            </div>
        `;
        document.body.appendChild(colorDialog);

        // Обработчики выбора цвета
        let tempColor = selectedColor;
        colorDialog.querySelectorAll('.color-option').forEach(btn => {
            btn.addEventListener('click', () => {
                colorDialog.querySelectorAll('.color-option').forEach(b => {
                    b.style.borderColor = '#ddd';
                });
                btn.style.borderColor = '#007bff';
                btn.style.borderWidth = '3px';
                tempColor = btn.dataset.color;
            });
        });

        // Подтверждение или отмена
        document.getElementById('confirm-color-btn').addEventListener('click', () => {
            selectedColor = tempColor;
            document.body.removeChild(colorDialog);
            this.createHighlight(selectedColor);
        });

        document.getElementById('cancel-color-btn').addEventListener('click', () => {
            document.body.removeChild(colorDialog);
            window.getSelection().removeAllRanges();
            this.currentSelection = null;
            document.getElementById('highlight-btn').classList.remove('active');
        });
    }

    createHighlight(color) {
        const highlight = {
            id: Date.now(),
            text: this.currentSelection.text,
            chapter: this.currentSelection.chapter,
            bookId: this.currentBookId,
            timestamp: this.currentSelection.timestamp,
            color: color,
            note: '' // Заметка к выделению
        };

        this.highlights.push(highlight);

        // Визуально выделяем текст в книге
        this.renderHighlight(highlight);

        // Очищаем выделение
        window.getSelection().removeAllRanges();
        this.currentSelection = null;
        document.getElementById('highlight-btn').classList.remove('active');

        this.saveSettings();
        this.displayHighlights();
    }

    renderHighlight(highlight) {
        const contentElement = document.getElementById('book-content');
        const textNodes = this.getTextNodes(contentElement);

        for (let node of textNodes) {
            if (node.textContent.includes(highlight.text)) {
                const index = node.textContent.indexOf(highlight.text);
                if (index !== -1) {
                    const beforeText = node.textContent.substring(0, index);
                    const highlightText = node.textContent.substring(index, index + highlight.text.length);
                    const afterText = node.textContent.substring(index + highlight.text.length);

                    const fragment = document.createDocumentFragment();
                    if (beforeText) {
                        fragment.appendChild(document.createTextNode(beforeText));
                    }

                    const highlightSpan = document.createElement('span');
                    highlightSpan.className = 'highlighted-text';
                    highlightSpan.textContent = highlightText;
                    highlightSpan.dataset.highlightId = highlight.id;
                    highlightSpan.style.backgroundColor = highlight.color || '#fff3cd';
                    highlightSpan.style.cursor = 'pointer';
                    highlightSpan.title = 'Нажмите для перехода к выделению';
                    fragment.appendChild(highlightSpan);

                    if (afterText) {
                        fragment.appendChild(document.createTextNode(afterText));
                    }

                    node.parentNode.replaceChild(fragment, node);
                    break; // Выделяем только первое вхождение
                }
            }
        }
    }

    renderAllHighlights() {
        // Очищаем старые выделения
        document.querySelectorAll('.highlighted-text').forEach(el => {
            const text = el.textContent;
            el.parentNode.replaceChild(document.createTextNode(text), el);
        });

        // Перерисовываем выделения только для текущей книги
        const currentBookHighlights = this.highlights.filter(highlight => highlight.bookId === this.currentBookId);
        currentBookHighlights.forEach(highlight => {
            this.renderHighlight(highlight);
        });

        // Добавляем обработчики клика на выделенный текст
        document.querySelectorAll('.highlighted-text').forEach(el => {
            el.addEventListener('click', (e) => {
                const highlightId = parseInt(el.dataset.highlightId);
                if (highlightId) {
                    this.goToHighlight(highlightId);
                }
            });
        });
    }

    getTextNodes(element) {
        const textNodes = [];
        const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while (node = walk.nextNode()) {
            textNodes.push(node);
        }
        return textNodes;
    }

    addNote() {
        const noteText = prompt('Введите текст заметки:');
        if (!noteText || noteText.trim() === '') return;

        const note = {
            id: Date.now(),
            text: noteText.trim(),
            chapter: this.currentChapter,
            bookId: this.currentBookId,
            timestamp: new Date().toLocaleString()
        };

        this.notes.push(note);
        this.saveSettings();
        this.displayNotes();
    }

    displayHighlights(searchTerm = null, sortBy = null, colorFilter = null) {
        const highlightsList = document.getElementById('highlights-list');
        if (!highlightsList) return;
        
        highlightsList.innerHTML = '';

        // Получаем значения из элементов управления, если они не переданы
        const searchInput = document.getElementById('highlights-search-input');
        const sortSelect = document.getElementById('highlights-sort');
        const colorSelect = document.getElementById('highlights-color-filter');
        
        searchTerm = searchTerm !== null ? searchTerm : (searchInput ? searchInput.value : '');
        sortBy = sortBy !== null ? sortBy : (sortSelect ? sortSelect.value : 'newest');
        colorFilter = colorFilter !== null ? colorFilter : (colorSelect ? colorSelect.value : 'all');

        // Фильтруем выделения по текущей книге
        let currentBookHighlights = this.highlights.filter(highlight => highlight.bookId === this.currentBookId);

        // Фильтрация по цвету
        if (colorFilter !== 'all') {
            currentBookHighlights = currentBookHighlights.filter(highlight => 
                (highlight.color || '#fff3cd') === colorFilter
            );
        }

        // Поиск по тексту
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            currentBookHighlights = currentBookHighlights.filter(highlight => 
                highlight.text.toLowerCase().includes(searchLower) ||
                (highlight.note && highlight.note.toLowerCase().includes(searchLower))
            );
        }

        // Сортировка
        currentBookHighlights.sort((a, b) => {
            switch(sortBy) {
                case 'oldest':
                    return a.id - b.id;
                case 'newest':
                    return b.id - a.id;
                case 'chapter':
                    return a.chapter - b.chapter;
                case 'text':
                    return a.text.localeCompare(b.text, 'ru');
                default:
                    return b.id - a.id;
            }
        });

        // Обновляем счетчик
        const totalCount = this.highlights.filter(h => h.bookId === this.currentBookId).length;
        document.getElementById('highlights-count').textContent = totalCount;

        if (currentBookHighlights.length === 0) {
            const message = this.currentBookId
                ? (searchTerm || colorFilter !== 'all' 
                    ? 'Нет выделений, соответствующих фильтрам.' 
                    : 'Выделений пока нет. Выделите текст в книге и нажмите кнопку выделения.')
                : 'Загрузите книгу, чтобы видеть выделения.';
            highlightsList.innerHTML = `<p class="empty-message">${message}</p>`;
            return;
        }

        currentBookHighlights.forEach(highlight => {
            const highlightElement = document.createElement('div');
            highlightElement.className = 'highlight-item';
            const color = highlight.color || '#fff3cd';
            const colorName = this.getColorName(color);
            
            highlightElement.innerHTML = `
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                    <div style="width: 20px; height: 20px; background: ${color}; border-radius: 3px; border: 1px solid #ddd; flex-shrink: 0;"></div>
                    <div class="highlight-text" style="flex: 1;">"${highlight.text}"</div>
                </div>
                ${highlight.note ? `<div style="padding: 0.5rem; background: rgba(0,0,0,0.03); border-radius: 4px; margin-bottom: 0.5rem; font-size: 0.9rem; font-style: italic;">${highlight.note}</div>` : ''}
                <div class="highlight-info">
                    <span>Глава ${highlight.chapter + 1}</span>
                    <span>${highlight.timestamp}</span>
                    <span style="font-size: 0.8rem; color: var(--text-light);">${colorName}</span>
                </div>
                <div class="note-actions" style="margin-top: 0.5rem;">
                    <button class="btn-small btn-secondary go-to-highlight" data-id="${highlight.id}" title="Перейти к выделению">Перейти</button>
                    <button class="btn-small btn-secondary change-color-highlight" data-id="${highlight.id}" title="Изменить цвет">Цвет</button>
                    <button class="btn-small btn-secondary add-note-highlight" data-id="${highlight.id}" title="Добавить заметку">Заметка</button>
                    <button class="btn-small btn-secondary delete-highlight" data-id="${highlight.id}" title="Удалить">Удалить</button>
                </div>
            `;
            highlightsList.appendChild(highlightElement);
        });

        // Обработчики событий
        document.querySelectorAll('.delete-highlight').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.deleteHighlight(id);
            });
        });

        document.querySelectorAll('.go-to-highlight').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.goToHighlight(id);
            });
        });

        document.querySelectorAll('.change-color-highlight').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.changeHighlightColor(id);
            });
        });

        document.querySelectorAll('.add-note-highlight').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.addNoteToHighlight(id);
            });
        });
    }

    getColorName(color) {
        const colors = {
            '#fff3cd': 'Желтый',
            '#d1ecf1': 'Голубой',
            '#d4edda': 'Зеленый',
            '#f8d7da': 'Красный',
            '#e2e3e5': 'Серый',
            '#ffeaa7': 'Оранжевый'
        };
        return colors[color] || 'Неизвестный';
    }

    searchHighlights(searchTerm) {
        const sortBy = document.getElementById('highlights-sort').value;
        const colorFilter = document.getElementById('highlights-color-filter').value;
        this.displayHighlights(searchTerm, sortBy, colorFilter);
    }

    sortHighlights(sortBy) {
        const searchTerm = document.getElementById('highlights-search-input').value;
        const colorFilter = document.getElementById('highlights-color-filter').value;
        this.displayHighlights(searchTerm, sortBy, colorFilter);
    }

    filterHighlightsByColor(colorFilter) {
        const searchTerm = document.getElementById('highlights-search-input').value;
        const sortBy = document.getElementById('highlights-sort').value;
        this.displayHighlights(searchTerm, sortBy, colorFilter);
    }

    goToHighlight(highlightId) {
        const highlight = this.highlights.find(h => h.id === highlightId);
        if (!highlight) return;

        // Переключаемся на нужную главу
        if (highlight.chapter !== this.currentChapter) {
            this.currentChapter = highlight.chapter;
            this.displayChapter();
        }

        // Прокручиваем к выделению
        setTimeout(() => {
            const highlightElement = document.querySelector(`[data-highlight-id="${highlightId}"]`);
            if (highlightElement) {
                highlightElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                // Временно подсвечиваем
                const originalBg = highlightElement.style.backgroundColor;
                highlightElement.style.backgroundColor = '#ff6b6b';
                highlightElement.style.transition = 'background-color 0.3s';
                setTimeout(() => {
                    highlightElement.style.backgroundColor = originalBg;
                }, 2000);
            }
        }, 100);
    }

    changeHighlightColor(highlightId) {
        const highlight = this.highlights.find(h => h.id === highlightId);
        if (!highlight) return;

        const colors = [
            { name: 'Желтый', value: '#fff3cd' },
            { name: 'Голубой', value: '#d1ecf1' },
            { name: 'Зеленый', value: '#d4edda' },
            { name: 'Красный', value: '#f8d7da' },
            { name: 'Серый', value: '#e2e3e5' },
            { name: 'Оранжевый', value: '#ffeaa7' }
        ];

        const colorDialog = document.createElement('div');
        colorDialog.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.3); z-index: 10000; min-width: 300px;';
        colorDialog.innerHTML = `
            <h3 style="margin: 0 0 1rem 0;">Выберите новый цвет</h3>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-bottom: 1rem;">
                ${colors.map((color, index) => `
                    <button class="color-option" data-color="${color.value}" style="
                        width: 100%; 
                        height: 50px; 
                        background: ${color.value}; 
                        border: 2px solid ${highlight.color === color.value ? '#007bff' : '#ddd'}; 
                        border-radius: 4px; 
                        cursor: pointer;
                        transition: all 0.2s;
                    " title="${color.name}"></button>
                `).join('')}
            </div>
            <div style="display: flex; gap: 0.5rem;">
                <button id="confirm-color-btn" class="btn-primary" style="flex: 1; padding: 0.5rem;">Выбрать</button>
                <button id="cancel-color-btn" class="btn-secondary" style="flex: 1; padding: 0.5rem;">Отмена</button>
            </div>
        `;
        document.body.appendChild(colorDialog);

        let tempColor = highlight.color || '#fff3cd';
        colorDialog.querySelectorAll('.color-option').forEach(btn => {
            btn.addEventListener('click', () => {
                colorDialog.querySelectorAll('.color-option').forEach(b => {
                    b.style.borderColor = '#ddd';
                    b.style.borderWidth = '2px';
                });
                btn.style.borderColor = '#007bff';
                btn.style.borderWidth = '3px';
                tempColor = btn.dataset.color;
            });
        });

        document.getElementById('confirm-color-btn').addEventListener('click', () => {
            highlight.color = tempColor;
            this.saveSettings();
            this.renderAllHighlights();
            this.displayHighlights();
            document.body.removeChild(colorDialog);
        });

        document.getElementById('cancel-color-btn').addEventListener('click', () => {
            document.body.removeChild(colorDialog);
        });
    }

    addNoteToHighlight(highlightId) {
        const highlight = this.highlights.find(h => h.id === highlightId);
        if (!highlight) return;

        const noteText = prompt('Добавить заметку к выделению:', highlight.note || '');
        if (noteText !== null) {
            highlight.note = noteText.trim();
            this.saveSettings();
            this.displayHighlights();
        }
    }

    exportHighlights() {
        const currentBookHighlights = this.highlights.filter(h => h.bookId === this.currentBookId);
        if (currentBookHighlights.length === 0) {
            alert('Нет выделений для экспорта');
            return;
        }

        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            bookTitle: this.bookTitle,
            highlights: currentBookHighlights.map(h => ({
                text: h.text,
                chapter: h.chapter,
                color: h.color || '#fff3cd',
                note: h.note || '',
                timestamp: h.timestamp
            }))
        };

        // Создаем текстовый файл
        let textContent = `Экспорт выделений из книги "${this.bookTitle}"\n`;
        textContent += `Дата экспорта: ${new Date().toLocaleString('ru-RU')}\n`;
        textContent += `Всего выделений: ${currentBookHighlights.length}\n\n`;
        textContent += '='.repeat(50) + '\n\n';

        currentBookHighlights.forEach((h, index) => {
            textContent += `Выделение ${index + 1}:\n`;
            textContent += `Текст: "${h.text}"\n`;
            textContent += `Глава: ${h.chapter + 1}\n`;
            textContent += `Цвет: ${this.getColorName(h.color || '#fff3cd')}\n`;
            if (h.note) {
                textContent += `Заметка: ${h.note}\n`;
            }
            textContent += `Дата: ${h.timestamp}\n`;
            textContent += '-'.repeat(50) + '\n\n';
        });

        const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `highlights-${this.bookTitle.replace(/[^a-zA-Z0-9]/g, '_')}-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('Выделения успешно экспортированы', 'success');
    }

    displayNotes(searchTerm = null, sortBy = null) {
        const notesList = document.getElementById('notes-list');
        if (!notesList) return;

        notesList.innerHTML = '';

        // Получаем значения из элементов управления, если они не переданы
        const searchInput = document.getElementById('notes-search-input');
        const sortSelect = document.getElementById('notes-sort');

        searchTerm = searchTerm !== null ? searchTerm : (searchInput ? searchInput.value : '');
        sortBy = sortBy !== null ? sortBy : (sortSelect ? sortSelect.value : 'newest');

        // Фильтруем заметки по текущей книге
        let currentBookNotes = this.notes.filter(note => note.bookId === this.currentBookId);

        // Поиск по тексту
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            currentBookNotes = currentBookNotes.filter(note =>
                note.text.toLowerCase().includes(searchLower)
            );
        }

        // Сортировка
        currentBookNotes.sort((a, b) => {
            switch(sortBy) {
                case 'oldest':
                    return a.id - b.id;
                case 'newest':
                    return b.id - a.id;
                case 'chapter':
                    return a.chapter - b.chapter;
                case 'text-az':
                    return a.text.localeCompare(b.text, 'ru');
                case 'text-za':
                    return b.text.localeCompare(a.text, 'ru');
                default:
                    return b.id - a.id;
            }
        });

        // Обновляем статистику
        const totalCount = this.notes.filter(n => n.bookId === this.currentBookId).length;
        const countEl = document.getElementById('notes-count');
        if (countEl) {
            countEl.textContent = totalCount;
        }

        if (currentBookNotes.length === 0) {
            const message = this.currentBookId
                ? (searchTerm
                    ? 'Нет заметок, соответствующих поисковому запросу.'
                    : 'Заметок пока нет. Нажмите "Добавить заметку" для создания новой заметки.')
                : 'Загрузите книгу, чтобы видеть заметки.';
            notesList.innerHTML = `<p class="empty-message">${message}</p>`;
            return;
        }

        currentBookNotes.forEach(note => {
            const noteElement = document.createElement('div');
            noteElement.className = 'note-item';
            noteElement.style.cssText = 'background: rgba(0, 0, 0, 0.02); border-radius: 8px; padding: 1rem; margin-bottom: 0.75rem; border-left: 3px solid #28a745;';
            noteElement.innerHTML = `
                <div class="note-content" style="margin-bottom: 0.5rem; line-height: 1.4; white-space: pre-wrap;">${note.text}</div>
                <div class="note-info" style="font-size: 0.8rem; color: var(--text-light); display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem;">
                    <span>Глава ${note.chapter + 1} • ${note.timestamp}</span>
                </div>
                <div class="note-actions" style="margin-top: 0.75rem; display: flex; gap: 0.5rem;">
                    <button class="btn-small btn-secondary edit-note" data-id="${note.id}" title="Редактировать заметку">Изменить</button>
                    <button class="btn-small btn-secondary delete-note" data-id="${note.id}" title="Удалить заметку">Удалить</button>
                </div>
            `;
            notesList.appendChild(noteElement);
        });

        // Обработчики для заметок
        document.querySelectorAll('.edit-note').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.editNote(id);
            });
        });

        document.querySelectorAll('.delete-note').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.deleteNote(id);
            });
        });
    }

    searchNotes(searchTerm) {
        const sortBy = document.getElementById('notes-sort').value;
        this.displayNotes(searchTerm, sortBy);
    }

    sortNotes(sortBy) {
        const searchTerm = document.getElementById('notes-search-input').value;
        this.displayNotes(searchTerm, sortBy);
    }

    exportNotes() {
        const currentBookNotes = this.notes.filter(note => note.bookId === this.currentBookId);
        if (currentBookNotes.length === 0) {
            alert('Нет заметок для экспорта');
            return;
        }

        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            bookTitle: this.bookTitle,
            notes: currentBookNotes.map(note => ({
                text: note.text,
                chapter: note.chapter,
                timestamp: note.timestamp
            }))
        };

        // Создаем текстовый файл
        let textContent = `Экспорт заметок из книги "${this.bookTitle}"\n`;
        textContent += `Дата экспорта: ${new Date().toLocaleString('ru-RU')}\n`;
        textContent += `Всего заметок: ${currentBookNotes.length}\n\n`;
        textContent += '='.repeat(50) + '\n\n';

        currentBookNotes.forEach((note, index) => {
            textContent += `Заметка ${index + 1}:\n`;
            textContent += `${note.text}\n`;
            textContent += `Глава: ${note.chapter + 1}\n`;
            textContent += `Дата: ${note.timestamp}\n`;
            textContent += '-'.repeat(50) + '\n\n';
        });

        const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `notes-${this.bookTitle.replace(/[^a-zA-Z0-9]/g, '_')}-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('Заметки успешно экспортированы', 'success');
    }

    deleteHighlight(id) {
        this.highlights = this.highlights.filter(h => h.id !== id);
        this.saveSettings();
        this.displayHighlights();
        this.renderAllHighlights(); // Перерисовываем выделения
    }

    deleteNote(id) {
        this.notes = this.notes.filter(n => n.id !== id);
        this.saveSettings();
        this.displayNotes();
    }

    clearNotesForCurrentBook() {
        if (!this.currentBookId) {
            alert('Сначала загрузите книгу.');
            return;
        }

        if (!confirm('Удалить все заметки для текущей книги? Это действие нельзя отменить.')) {
            return;
        }

        this.notes = this.notes.filter(note => note.bookId !== this.currentBookId);
        this.saveSettings();
        this.displayNotes();
    }

    clearHighlightsForCurrentBook() {
        if (!this.currentBookId) {
            alert('Сначала загрузите книгу.');
            return;
        }

        if (!confirm('Удалить все выделения для текущей книги? Это действие нельзя отменить.')) {
            return;
        }

        // Удаляем выделения только для текущей книги
        this.highlights = this.highlights.filter(highlight => highlight.bookId !== this.currentBookId);
        this.saveSettings();
        this.displayHighlights();
        this.renderAllHighlights(); // Перерисовываем текст книги
    }

    editNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;

        const newText = prompt('Изменить заметку:', note.text);
        if (newText && newText.trim() !== '' && newText.trim() !== note.text) {
            note.text = newText.trim();
            note.timestamp = new Date().toLocaleString();
            this.saveSettings();
            this.displayNotes();
        }
    }

    switchNotesTab(tabName) {
        // Обновляем активную вкладку
        document.querySelectorAll('.notes-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        // Показываем соответствующий контент
        document.querySelectorAll('.notes-tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });

        // Если открыли вкладку словаря, обновляем его отображение
        if (tabName === 'dictionary') {
            this.displayDictionary();
            // Обновляем состояние кнопки добавления из выделения
            const addFromSelectionBtn = document.getElementById('add-word-from-selection-btn');
            if (addFromSelectionBtn) {
                addFromSelectionBtn.disabled = !this.currentSelection;
            }
        }

        // Если открыли вкладку заметок, обновляем их отображение
        if (tabName === 'notes') {
            const notesSearchTerm = document.getElementById('notes-search-input')?.value || '';
            const notesSortBy = document.getElementById('notes-sort')?.value || 'newest';
            this.displayNotes(notesSearchTerm, notesSortBy);
        }
    }

    // Методы словаря
    addWordToDictionary() {
        const word = prompt('Введите слово:');
        if (!word || word.trim() === '') return;

        const translation = prompt('Введите перевод:');
        if (!translation || translation.trim() === '') {
            alert('Перевод обязателен!');
            return;
        }

        const category = prompt('Введите категорию (необязательно, оставьте пустым для пропуска):') || 'Без категории';
        const example = prompt('Введите пример использования (необязательно):') || '';

        const dictionaryEntry = {
            id: Date.now(),
            word: word.trim(),
            translation: translation.trim(),
            category: category.trim(),
            example: example.trim(),
            studied: false,
            studyCount: 0,
            lastStudied: null,
            createdAt: new Date().toISOString(),
            timestamp: new Date().toLocaleString(),
            bookId: this.currentBookId,
            bookTitle: this.bookTitle || 'Общий словарь'
        };

        this.dictionary.push(dictionaryEntry);
        this.saveSettings();
        this.displayDictionary();
        this.updateDictionaryCategories();
        this.showNotification('Слово добавлено в словарь', 'success');
    }

    addWordFromSelection() {
        if (!this.currentSelection) {
            alert('Сначала выделите слово в тексте.');
            return;
        }

        const word = this.currentSelection.text.trim();
        if (!word) {
            alert('Выделенный текст пуст.');
            return;
        }

        // Проверяем, нет ли уже такого слова
        const existingWord = this.dictionary.find(entry => 
            entry.word.toLowerCase() === word.toLowerCase()
        );

        if (existingWord) {
            if (!confirm(`Слово "${word}" уже есть в словаре. Добавить еще раз?`)) {
                return;
            }
        }

        const translation = prompt(`Введите перевод для слова "${word}":`);
        if (!translation || translation.trim() === '') {
            alert('Перевод обязателен!');
            return;
        }

        const category = prompt('Введите категорию (необязательно):') || 'Без категории';
        const example = prompt('Введите пример использования (необязательно):') || '';

        const dictionaryEntry = {
            id: Date.now(),
            word: word.trim(),
            translation: translation.trim(),
            category: category.trim(),
            example: example.trim(),
            studied: false,
            studyCount: 0,
            lastStudied: null,
            createdAt: new Date().toISOString(),
            timestamp: new Date().toLocaleString(),
            bookId: this.currentBookId,
            bookTitle: this.bookTitle || 'Общий словарь',
            context: this.currentSelection.text // Сохраняем контекст из книги
        };

        this.dictionary.push(dictionaryEntry);
        this.saveSettings();
        this.displayDictionary();
        this.updateDictionaryCategories();
        this.showNotification('Слово добавлено в словарь', 'success');

        // Очищаем выделение
        window.getSelection().removeAllRanges();
        this.currentSelection = null;
    }

    displayDictionary(searchTerm = '', sortBy = 'word-az', categoryFilter = 'all') {
        const dictionaryList = document.getElementById('dictionary-list');
        if (!dictionaryList) return;

        dictionaryList.innerHTML = '';

        // Получаем значения из элементов управления, если они не переданы
        const searchInput = document.getElementById('dictionary-search-input');
        const sortSelect = document.getElementById('dictionary-sort');
        const categorySelect = document.getElementById('dictionary-category-filter');

        searchTerm = searchTerm !== null ? searchTerm : (searchInput ? searchInput.value : '');
        sortBy = sortBy !== null ? sortBy : (sortSelect ? sortSelect.value : 'word-az');
        categoryFilter = categoryFilter !== null ? categoryFilter : (categorySelect ? categorySelect.value : 'all');

        let filteredDictionary = [...this.dictionary];

        // Фильтрация по поисковому запросу
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            filteredDictionary = filteredDictionary.filter(entry =>
                entry.word.toLowerCase().includes(searchLower) ||
                entry.translation.toLowerCase().includes(searchLower) ||
                (entry.example && entry.example.toLowerCase().includes(searchLower)) ||
                (entry.category && entry.category.toLowerCase().includes(searchLower))
            );
        }

        // Фильтрация по категории
        if (categoryFilter !== 'all') {
            filteredDictionary = filteredDictionary.filter(entry =>
                entry.category === categoryFilter
            );
        }

        // Фильтрация по статусу изучения
        if (sortBy === 'studied') {
            filteredDictionary = filteredDictionary.filter(entry => entry.studied);
        } else if (sortBy === 'not-studied') {
            filteredDictionary = filteredDictionary.filter(entry => !entry.studied);
        }

        // Сортировка
        filteredDictionary.sort((a, b) => {
            switch(sortBy) {
                case 'word-az':
                    return a.word.localeCompare(b.word, 'ru');
                case 'word-za':
                    return b.word.localeCompare(a.word, 'ru');
                case 'date-new':
                    return b.id - a.id;
                case 'date-old':
                    return a.id - b.id;
                case 'category':
                    return a.category.localeCompare(b.category, 'ru') || a.word.localeCompare(b.word, 'ru');
                default:
                    return a.word.localeCompare(b.word, 'ru');
            }
        });

        // Обновляем статистику
        this.updateDictionaryStats();

        if (filteredDictionary.length === 0) {
            const message = searchTerm || categoryFilter !== 'all'
                ? 'Нет слов, соответствующих фильтрам.'
                : 'Словарь пуст. Добавьте первое слово!';
            dictionaryList.innerHTML = `<p class="empty-message">${message}</p>`;
            return;
        }

        filteredDictionary.forEach(entry => {
            const entryElement = document.createElement('div');
            entryElement.className = 'dictionary-item';
            entryElement.style.cssText = 'background: rgba(0, 0, 0, 0.02); border-radius: 8px; padding: 1rem; margin-bottom: 0.75rem; border-left: 3px solid var(--primary-color);';
            
            entryElement.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                    <div style="flex: 1;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                            <strong style="font-size: 1.1rem; color: var(--primary-color);">${entry.word}</strong>
                            ${entry.studied ? '<span style="font-size: 0.7rem; background: var(--success-color); color: white; padding: 0.2rem 0.5rem; border-radius: 3px;">✓ Изучено</span>' : ''}
                        </div>
                        <div style="color: var(--text-light); font-size: 0.95rem; margin-bottom: 0.25rem;">${entry.translation}</div>
                        ${entry.example ? `<div style="font-style: italic; color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem; padding: 0.5rem; background: rgba(0,0,0,0.03); border-radius: 4px;">Пример: ${entry.example}</div>` : ''}
                        ${entry.context ? `<div style="font-size: 0.8rem; color: var(--text-light); margin-top: 0.25rem; opacity: 0.7;">Контекст: "${entry.context}"</div>` : ''}
                    </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; font-size: 0.8rem; color: var(--text-light);">
                    <div style="display: flex; gap: 1rem;">
                        <span>📁 ${entry.category}</span>
                        <span>📚 ${entry.bookTitle}</span>
                        ${entry.studyCount > 0 ? `<span>📊 Изучено ${entry.studyCount} раз</span>` : ''}
                    </div>
                    <span>${entry.timestamp}</span>
                </div>
                <div class="note-actions" style="margin-top: 0.75rem; display: flex; gap: 0.5rem;">
                    <button class="btn-small btn-secondary toggle-studied" data-id="${entry.id}" title="${entry.studied ? 'Отметить как не изученное' : 'Отметить как изученное'}">
                        ${entry.studied ? '✗ Не изучено' : '✓ Изучено'}
                    </button>
                    <button class="btn-small btn-secondary edit-word" data-id="${entry.id}" title="Редактировать">Изменить</button>
                    <button class="btn-small btn-secondary delete-word" data-id="${entry.id}" title="Удалить">Удалить</button>
                </div>
            `;
            dictionaryList.appendChild(entryElement);
        });

        // Обработчики событий
        document.querySelectorAll('.toggle-studied').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.toggleWordStudied(id);
            });
        });

        document.querySelectorAll('.edit-word').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.editWord(id);
            });
        });

        document.querySelectorAll('.delete-word').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                this.deleteWord(id);
            });
        });
    }

    toggleWordStudied(wordId) {
        const entry = this.dictionary.find(e => e.id === wordId);
        if (!entry) return;

        entry.studied = !entry.studied;
        if (entry.studied) {
            entry.studyCount = (entry.studyCount || 0) + 1;
            entry.lastStudied = new Date().toISOString();
        }
        this.saveSettings();
        this.displayDictionary();
        this.updateDictionaryStats();
    }

    editWord(wordId) {
        const entry = this.dictionary.find(e => e.id === wordId);
        if (!entry) return;

        const newWord = prompt('Изменить слово:', entry.word);
        if (newWord === null) return;
        if (!newWord.trim()) {
            alert('Слово не может быть пустым!');
            return;
        }

        const newTranslation = prompt('Изменить перевод:', entry.translation);
        if (newTranslation === null) return;
        if (!newTranslation.trim()) {
            alert('Перевод не может быть пустым!');
            return;
        }

        const newCategory = prompt('Изменить категорию:', entry.category) || 'Без категории';
        const newExample = prompt('Изменить пример:', entry.example || '') || '';

        entry.word = newWord.trim();
        entry.translation = newTranslation.trim();
        entry.category = newCategory.trim();
        entry.example = newExample.trim();
        entry.timestamp = new Date().toLocaleString();

        this.saveSettings();
        this.displayDictionary();
        this.updateDictionaryCategories();
        this.showNotification('Слово обновлено', 'success');
    }

    deleteWord(wordId) {
        const entry = this.dictionary.find(e => e.id === wordId);
        if (!entry) return;

        if (!confirm(`Удалить слово "${entry.word}" из словаря?`)) return;

        this.dictionary = this.dictionary.filter(e => e.id !== wordId);
        this.saveSettings();
        this.displayDictionary();
        this.updateDictionaryCategories();
        this.updateDictionaryStats();
        this.showNotification('Слово удалено', 'success');
    }

    searchDictionary(searchTerm) {
        const sortBy = document.getElementById('dictionary-sort').value;
        const categoryFilter = document.getElementById('dictionary-category-filter').value;
        this.displayDictionary(searchTerm, sortBy, categoryFilter);
    }

    sortDictionary(sortBy) {
        const searchTerm = document.getElementById('dictionary-search-input').value;
        const categoryFilter = document.getElementById('dictionary-category-filter').value;
        this.displayDictionary(searchTerm, sortBy, categoryFilter);
    }

    filterDictionaryByCategory(categoryFilter) {
        const searchTerm = document.getElementById('dictionary-search-input').value;
        const sortBy = document.getElementById('dictionary-sort').value;
        this.displayDictionary(searchTerm, sortBy, categoryFilter);
    }

    updateDictionaryCategories() {
        const categorySelect = document.getElementById('dictionary-category-filter');
        if (!categorySelect) return;

        const categories = [...new Set(this.dictionary.map(e => e.category).filter(c => c))];
        const currentValue = categorySelect.value;

        categorySelect.innerHTML = '<option value="all">Все категории</option>';
        categories.sort().forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        });

        if (categories.includes(currentValue)) {
            categorySelect.value = currentValue;
        }
    }

    updateDictionaryStats() {
        const totalCount = this.dictionary.length;
        const studiedCount = this.dictionary.filter(e => e.studied).length;
        const categoriesCount = new Set(this.dictionary.map(e => e.category)).size;

        const totalEl = document.getElementById('dictionary-total-count');
        const studiedEl = document.getElementById('dictionary-studied-count');
        const categoriesEl = document.getElementById('dictionary-categories-count');

        if (totalEl) totalEl.textContent = totalCount;
        if (studiedEl) studiedEl.textContent = studiedCount;
        if (categoriesEl) categoriesEl.textContent = categoriesCount;
    }

    exportDictionary() {
        if (this.dictionary.length === 0) {
            alert('Словарь пуст. Нет данных для экспорта.');
            return;
        }

        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            dictionary: this.dictionary
        };

        let textContent = `Экспорт словаря\n`;
        textContent += `Дата экспорта: ${new Date().toLocaleString('ru-RU')}\n`;
        textContent += `Всего слов: ${this.dictionary.length}\n`;
        textContent += `Изучено: ${this.dictionary.filter(e => e.studied).length}\n\n`;
        textContent += '='.repeat(50) + '\n\n';

        this.dictionary.forEach((entry, index) => {
            textContent += `${index + 1}. ${entry.word} - ${entry.translation}\n`;
            if (entry.category && entry.category !== 'Без категории') {
                textContent += `   Категория: ${entry.category}\n`;
            }
            if (entry.example) {
                textContent += `   Пример: ${entry.example}\n`;
            }
            if (entry.studied) {
                textContent += `   ✓ Изучено (${entry.studyCount} раз)\n`;
            }
            textContent += `   Книга: ${entry.bookTitle}\n`;
            textContent += `   Дата: ${entry.timestamp}\n`;
            textContent += '-'.repeat(50) + '\n\n';
        });

        const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dictionary-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('Словарь успешно экспортирован', 'success');
    }

    importDictionary(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (!data.dictionary || !Array.isArray(data.dictionary)) {
                    throw new Error('Неверный формат файла');
                }

                if (!confirm(`Импортировать ${data.dictionary.length} слов? Существующие слова будут сохранены.`)) {
                    return;
                }

                // Добавляем новые слова (проверяем на дубликаты)
                let added = 0;
                data.dictionary.forEach(entry => {
                    const exists = this.dictionary.some(e => 
                        e.word.toLowerCase() === entry.word.toLowerCase() &&
                        e.translation.toLowerCase() === entry.translation.toLowerCase()
                    );
                    if (!exists) {
                        entry.id = Date.now() + Math.random(); // Новый ID
                        entry.timestamp = entry.timestamp || new Date().toLocaleString();
                        this.dictionary.push(entry);
                        added++;
                    }
                });

                this.saveSettings();
                this.displayDictionary();
                this.updateDictionaryCategories();
                this.updateDictionaryStats();
                this.showNotification(`Импортировано ${added} новых слов`, 'success');
            } catch (error) {
                console.error('Ошибка импорта:', error);
                alert(`Ошибка при импорте словаря: ${error.message}`);
            }
        };
        reader.readAsText(file);
    }

    clearDictionary() {
        if (this.dictionary.length === 0) {
            alert('Словарь уже пуст.');
            return;
        }

        if (!confirm(`Вы уверены, что хотите удалить все ${this.dictionary.length} слов из словаря? Это действие нельзя отменить.`)) {
            return;
        }

        this.dictionary = [];
        this.saveSettings();
        this.displayDictionary();
        this.updateDictionaryCategories();
        this.updateDictionaryStats();
        this.showNotification('Словарь очищен', 'success');
    }

    // Методы коллекций
    createCollection() {
        const name = prompt('Введите название коллекции:');
        if (!name || name.trim() === '') return;

        const collection = {
            id: Date.now(),
            name: name.trim(),
            description: '',
            color: this.getRandomCollectionColor(),
            createdDate: new Date().toLocaleDateString(),
            bookCount: 0
        };

        this.collections.push(collection);
        this.saveSettings();
        this.displayCollections();

        // Показываем уведомление
        this.showNotification(`Коллекция "${name}" создана`, 'success');
    }

    displayCollections() {
        const collectionsList = document.getElementById('collections-list');
        collectionsList.innerHTML = '';

        if (this.collections.length === 0) {
            collectionsList.innerHTML = '<p class="empty-message">Коллекций пока нет. Создайте первую коллекцию.</p>';
            return;
        }

        this.collections.forEach(collection => {
            const collectionElement = document.createElement('div');
            collectionElement.className = 'collection-item';
            collectionElement.dataset.collectionId = collection.id;

            // Считаем количество книг в коллекции
            const booksInCollection = this.library.filter(book => book.collectionId === collection.id);
            collection.bookCount = booksInCollection.length;

            collectionElement.innerHTML = `
                <div class="collection-header">
                    <div class="collection-color" style="background-color: ${collection.color};"></div>
                    <div class="collection-info">
                        <div class="collection-name">${collection.name}</div>
                        <div class="collection-meta">${collection.bookCount} книг • Создана ${collection.createdDate}</div>
                    </div>
                    <div class="collection-actions">
                        <button class="btn-tiny btn-secondary edit-collection" data-collection-id="${collection.id}" title="Редактировать">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-tiny btn-secondary delete-collection" data-collection-id="${collection.id}" title="Удалить">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3,6 5,6 21,6"></polyline>
                                <path d="M19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="collection-books" id="collection-books-${collection.id}">
                    ${booksInCollection.length > 0 ?
                        booksInCollection.slice(0, 3).map(book => `
                            <div class="collection-book-item">
                                <div class="book-cover-small" style="background: linear-gradient(135deg, ${book.coverColor}, ${this.adjustColor(book.coverColor, -30)});">
                                    ${book.format.toUpperCase()}
                                </div>
                                <span class="book-title-small">${book.title}</span>
                            </div>
                        `).join('') +
                        (booksInCollection.length > 3 ? `<div class="collection-more">и ещё ${booksInCollection.length - 3} книг...</div>` : '')
                        : '<div class="collection-empty">Книг в коллекции нет</div>'
                    }
                </div>
            `;

            collectionsList.appendChild(collectionElement);
        });

        // Добавляем обработчики событий
        document.querySelectorAll('.edit-collection').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const collectionId = parseInt(e.currentTarget.dataset.collectionId);
                this.editCollection(collectionId);
            });
        });

        document.querySelectorAll('.delete-collection').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const collectionId = parseInt(e.currentTarget.dataset.collectionId);
                this.deleteCollection(collectionId);
            });
        });

        // Обработчик клика на коллекцию для фильтрации
        document.querySelectorAll('.collection-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.collection-actions')) {
                    const collectionId = parseInt(item.dataset.collectionId);
                    this.filterLibraryByCollection(collectionId);
                }
            });
        });
    }

    editCollection(collectionId) {
        const collection = this.collections.find(c => c.id === collectionId);
        if (!collection) return;

        const newName = prompt('Введите новое название коллекции:', collection.name);
        if (!newName || newName.trim() === '' || newName.trim() === collection.name) return;

        collection.name = newName.trim();
        this.saveSettings();
        this.displayCollections();
        this.showNotification(`Коллекция переименована в "${newName}"`, 'success');
    }

    deleteCollection(collectionId) {
        const collection = this.collections.find(c => c.id === collectionId);
        if (!collection) return;

        if (!confirm(`Вы уверены, что хотите удалить коллекцию "${collection.name}"? Книги останутся в библиотеке.`)) {
            return;
        }

        // Убираем коллекцию из всех книг
        this.library.forEach(book => {
            if (book.collectionId === collectionId) {
                book.collectionId = null;
            }
        });

        // Удаляем коллекцию
        this.collections = this.collections.filter(c => c.id !== collectionId);
        this.saveSettings();
        this.displayCollections();
        this.displayLibrary(); // Обновляем отображение библиотеки
        this.showNotification(`Коллекция "${collection.name}" удалена`, 'success');
    }

    getRandomCollectionColor() {
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
            '#F8C471', '#82E0AA', '#F1948A', '#85C1E9', '#D7BDE2'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    assignBookToCollection(bookId, collectionId) {
        const book = this.library.find(b => b.id == bookId);
        if (!book) return;

        book.collectionId = collectionId;
        this.saveSettings();
        this.displayCollections();
    }

    removeBookFromCollection(bookId) {
        const book = this.library.find(b => b.id == bookId);
        if (!book) return;

        book.collectionId = null;
        this.saveSettings();
        this.displayCollections();
    }

    showAssignCollectionDialog(bookId) {
        const book = this.library.find(b => b.id == bookId);
        if (!book) return;

        // Создаем диалог
        const dialog = document.createElement('div');
        dialog.className = 'collection-dialog-overlay';
        dialog.innerHTML = `
            <div class="collection-dialog">
                <div class="collection-dialog__header">
                    <h3>Выбрать коллекцию для "${book.title}"</h3>
                    <button class="close-dialog-btn" title="Закрыть">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                <div class="collection-dialog__content">
                    <button class="collection-option none-collection" data-collection-id="null">
                        <div class="collection-color" style="background-color: #ccc;"></div>
                        <span>Без коллекции</span>
                    </button>
                    ${this.collections.map(collection => `
                        <button class="collection-option" data-collection-id="${collection.id}">
                            <div class="collection-color" style="background-color: ${collection.color};"></div>
                            <div class="collection-info">
                                <span class="collection-name">${collection.name}</span>
                                <span class="collection-count">${this.library.filter(b => b.collectionId === collection.id).length} книг</span>
                            </div>
                        </button>
                    `).join('')}
                </div>
            </div>
        `;

        document.body.appendChild(dialog);

        // Обработчики
        dialog.addEventListener('click', (e) => {
            if (e.target.classList.contains('collection-dialog-overlay') || e.target.classList.contains('close-dialog-btn')) {
                document.body.removeChild(dialog);
            }
        });

        dialog.querySelectorAll('.collection-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const collectionId = e.currentTarget.dataset.collectionId;
                const targetCollectionId = collectionId === 'null' ? null : parseInt(collectionId);

                if (targetCollectionId === null) {
                    this.removeBookFromCollection(bookId);
                } else {
                    this.assignBookToCollection(bookId, targetCollectionId);
                }

                this.displayLibrary(); // Обновляем отображение
                document.body.removeChild(dialog);

                const collectionName = targetCollectionId === null ? 'Без коллекции' :
                    this.collections.find(c => c.id === targetCollectionId)?.name || 'Неизвестная';
                this.showNotification(`Книга добавлена в коллекцию "${collectionName}"`, 'success');
            });
        });
    }

    filterLibraryByCollection(collectionId) {
        // Сохраняем текущий фильтр
        this.currentCollectionFilter = collectionId;

        // Закрываем панель коллекций и открываем библиотеку
        this.closePanel('collections-panel');
        this.togglePanel('library-panel');

        // Фильтруем книги
        this.displayLibrary('', collectionId === null ? null : collectionId);

        const collection = collectionId === null ? null : this.collections.find(c => c.id === collectionId);
        const filterText = collection ? `Коллекция: ${collection.name}` : 'Все книги';
        this.showNotification(`Показаны: ${filterText}`, 'info');
    }

    clearCollectionFilter() {
        this.currentCollectionFilter = null;
        this.displayLibrary();
        this.showNotification('Показаны все книги', 'info');
    }

    // Методы истории чтения
    addReadingSession(bookTitle, bookFormat, pagesRead, timeSpent) {
        const session = {
            id: Date.now(),
            bookTitle: bookTitle,
            bookFormat: bookFormat,
            pagesRead: pagesRead,
            timeSpent: timeSpent, // в секундах
            date: new Date().toISOString(),
            timestamp: new Date().toLocaleString(),
            currentChapter: this.currentChapter,
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            readingSpeed: timeSpent > 0 ? Math.round((pagesRead / (timeSpent / 3600)) * 10) / 10 : 0, // страниц в час
            progress: this.totalPages > 0 ? Math.round((this.currentPage / this.totalPages) * 100) : 0,
            bookId: this.currentBookId
        };

        this.readingHistory.unshift(session); // Добавляем в начало массива

        // Ограничиваем историю до 200 записей
        if (this.readingHistory.length > 200) {
            this.readingHistory = this.readingHistory.slice(0, 200);
        }

        this.saveSettings();
    }

    displayReadingHistory(period = 'all', grouping = 'sessions', searchTerm = '') {
        const historyList = document.getElementById('history-list');
        let filteredHistory = [...this.readingHistory];

        // Фильтруем по периоду
        const now = new Date();
        switch (period) {
            case 'today':
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                filteredHistory = filteredHistory.filter(session =>
                    new Date(session.date) >= today
                );
                break;
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filteredHistory = filteredHistory.filter(session =>
                    new Date(session.date) >= weekAgo
                );
                break;
            case 'month':
                const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
                filteredHistory = filteredHistory.filter(session =>
                    new Date(session.date) >= monthAgo
                );
                break;
        }

        // Фильтруем по поисковому запросу
        if (searchTerm.trim()) {
            filteredHistory = filteredHistory.filter(session =>
                session.bookTitle.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Обновляем статистику
        this.updateHistoryStats(filteredHistory);

        if (filteredHistory.length === 0) {
            historyList.innerHTML = '<p class="empty-message">История чтения пуста для выбранных фильтров.</p>';
            return;
        }

        let historyHTML = '';

        if (grouping === 'books') {
            // Группировка по книгам
            const booksMap = new Map();

            filteredHistory.forEach(session => {
                if (!booksMap.has(session.bookTitle)) {
                    booksMap.set(session.bookTitle, {
                        sessions: [],
                        totalPages: 0,
                        totalTime: 0,
                        format: session.bookFormat,
                        bookId: session.bookId,
                        lastRead: session.date
                    });
                }

                const bookData = booksMap.get(session.bookTitle);
                bookData.sessions.push(session);
                bookData.totalPages += session.pagesRead;
                bookData.totalTime += session.timeSpent;
            });

            historyHTML = Array.from(booksMap.entries()).map(([bookTitle, bookData]) => {
                const avgSpeed = bookData.totalTime > 0 ?
                    Math.round((bookData.totalPages / (bookData.totalTime / 3600)) * 10) / 10 : 0;

                const lastSession = bookData.sessions[0]; // самая свежая сессия

                return `
                    <div class="history-book-group">
                        <div class="history-book-header">
                            <div class="history-book-title">${bookTitle}</div>
                            <div class="history-book-meta">
                                <span class="history-book-format">${bookData.format.toUpperCase()}</span>
                                <span class="history-book-sessions">${bookData.sessions.length} сессий</span>
                            </div>
                        </div>
                        <div class="history-book-stats">
                            <div class="stat-item">
                                <span class="stat-label">Всего страниц:</span>
                                <span class="stat-value">${bookData.totalPages}</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-label">Общее время:</span>
                                <span class="stat-value">${this.formatTime(bookData.totalTime)}</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-label">Средняя скорость:</span>
                                <span class="stat-value">${avgSpeed} стр/час</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-label">Последнее чтение:</span>
                                <span class="stat-value">${new Date(lastSession.date).toLocaleDateString()}</span>
                            </div>
                        </div>
                        <div class="history-book-actions">
                            <button class="btn-tiny btn-primary continue-reading" data-book-id="${bookData.bookId}" title="Продолжить чтение">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polygon points="5,3 19,12 5,21 5,3"></polygon>
                                </svg>
                            </button>
                            <button class="btn-tiny btn-secondary view-sessions" data-book-title="${bookTitle}" title="Показать сессии">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                    <circle cx="12" cy="12" r="3"></circle>
                                </svg>
                            </button>
                        </div>
                        <div class="history-sessions-list" id="sessions-${bookTitle.replace(/[^a-zA-Z0-9]/g, '')}" style="display: none;">
                            ${bookData.sessions.slice(0, 5).map(session => `
                                <div class="history-session-item">
                                    <div class="history-session-date">${session.timestamp}</div>
                                    <div class="history-session-stats">
                                        <span>📖 ${session.pagesRead} стр</span>
                                        <span>⏱️ ${this.formatTime(session.timeSpent)}</span>
                                        <span>📊 ${session.readingSpeed} стр/ч</span>
                                        ${session.progress > 0 ? `<span>📈 ${session.progress}%</span>` : ''}
                                    </div>
                                    <button class="btn-tiny btn-secondary delete-session" data-session-id="${session.id}" title="Удалить сессию">
                                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <polyline points="3,6 5,6 21,6"></polyline>
                                            <path d="M19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"></path>
                                        </svg>
                                    </button>
                                </div>
                            `).join('')}
                            ${bookData.sessions.length > 5 ? `<div class="history-more-sessions">И ещё ${bookData.sessions.length - 5} сессий...</div>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            // Отображение по сессиям
            historyHTML = filteredHistory.map(session => `
                <div class="history-item" data-session-id="${session.id}">
                    <div class="history-item__header">
                        <div class="history-book-title">${session.bookTitle}</div>
                        <div class="history-book-format">${session.bookFormat.toUpperCase()}</div>
                        <button class="btn-tiny btn-secondary delete-session" data-session-id="${session.id}" title="Удалить сессию">
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3,6 5,6 21,6"></polyline>
                                <path d="M19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="history-item__stats">
                        <div class="stat-row">
                            <span>📖 ${session.pagesRead} страниц</span>
                            <span>⏱️ ${this.formatTime(session.timeSpent)}</span>
                            <span>📊 ${session.readingSpeed} стр/час</span>
                        </div>
                        <div class="stat-row">
                            ${session.progress > 0 ? `<span>📈 Прогресс: ${session.progress}%</span>` : ''}
                            <span>📅 ${session.timestamp}</span>
                        </div>
                    </div>
                    <div class="history-item__actions">
                        <button class="btn-tiny btn-primary continue-reading" data-book-id="${session.bookId}" title="Продолжить чтение">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="5,3 19,12 5,21 5,3"></polygon>
                            </svg>
                        </button>
                    </div>
                </div>
            `).join('');
        }

        historyList.innerHTML = historyHTML;

        // Добавляем обработчики событий
        this.attachHistoryEventListeners();
    }

    updateHistoryStats(filteredHistory) {
        const totalSessions = filteredHistory.length;
        const totalTime = filteredHistory.reduce((sum, session) => sum + session.timeSpent, 0);
        const totalPages = filteredHistory.reduce((sum, session) => sum + session.pagesRead, 0);
        const avgSpeed = totalTime > 0 ? Math.round((totalPages / (totalTime / 3600)) * 10) / 10 : 0;

        document.getElementById('total-sessions').textContent = totalSessions;
        document.getElementById('total-reading-time').textContent = this.formatTime(totalTime);
        document.getElementById('total-pages-read').textContent = totalPages;
        document.getElementById('avg-reading-speed').textContent = `${avgSpeed} стр/час`;
    }

    attachHistoryEventListeners() {
        // Кнопки продолжить чтение
        document.querySelectorAll('.continue-reading').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const bookId = e.currentTarget.dataset.bookId;
                this.continueReading(bookId);
            });
        });

        // Кнопки удаления сессий
        document.querySelectorAll('.delete-session').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sessionId = parseInt(e.currentTarget.dataset.sessionId);
                this.deleteReadingSession(sessionId);
            });
        });

        // Кнопки просмотра сессий книги
        document.querySelectorAll('.view-sessions').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const bookTitle = e.currentTarget.dataset.bookTitle;
                this.toggleBookSessions(bookTitle);
            });
        });
    }

    searchReadingHistory(searchTerm) {
        const period = document.getElementById('history-period').value;
        const grouping = document.getElementById('history-grouping').value;
        this.displayReadingHistory(period, grouping, searchTerm);
    }

    continueReading(bookId) {
        const book = this.library.find(b => b.id == bookId);
        if (!book) {
            this.showNotification('Книга не найдена в библиотеке', 'error');
            return;
        }

        // Загружаем книгу
        this.loadBook(book.file);

        // Закрываем панель истории
        this.closePanel('history-panel');

        this.showNotification(`Продолжено чтение: "${book.title}"`, 'success');
    }

    deleteReadingSession(sessionId) {
        if (!confirm('Вы уверены, что хотите удалить эту запись из истории чтения?')) {
            return;
        }

        this.readingHistory = this.readingHistory.filter(session => session.id !== sessionId);
        this.saveSettings();

        // Обновляем отображение
        const period = document.getElementById('history-period').value;
        const grouping = document.getElementById('history-grouping').value;
        const searchTerm = document.getElementById('history-search').value;
        this.displayReadingHistory(period, grouping, searchTerm);

        this.showNotification('Запись удалена из истории', 'success');
    }

    clearReadingHistory() {
        if (!confirm('Вы уверены, что хотите очистить всю историю чтения? Это действие нельзя отменить.')) {
            return;
        }

        this.readingHistory = [];
        this.saveSettings();
        this.displayReadingHistory();

        this.showNotification('История чтения очищена', 'success');
    }

    toggleBookSessions(bookTitle) {
        const sessionsList = document.getElementById(`sessions-${bookTitle.replace(/[^a-zA-Z0-9]/g, '')}`);
        if (sessionsList) {
            const isVisible = sessionsList.style.display !== 'none';
            sessionsList.style.display = isVisible ? 'none' : 'block';
        }
    }

    // Методы библиотеки
    addBookToLibrary() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.txt,.epub,.pdf,.fb2,.zip,.mobi';
        input.multiple = true;

        input.onchange = (e) => {
            const files = Array.from(e.target.files);
            files.forEach(file => {
                this.processBookForLibrary(file);
            });
        };

        input.click();
    }

    processBookForLibrary(file) {
        const bookId = Date.now() + Math.random();
        const format = file.name.split('.').pop().toLowerCase();

        // Проверяем размер файла (примерно оцениваем размер после base64 кодирования)
        const maxSize = 4 * 1024 * 1024; // 4MB лимит для безопасности
        if (file.size > maxSize) {
            alert(`Файл "${file.name}" слишком большой (${Math.round(file.size / 1024 / 1024)}MB). Максимальный размер: ${Math.round(maxSize / 1024 / 1024)}MB.`);
            return;
        }

        // Для поддерживаемых текстовых форматов сохраняем как текст
        if (['txt', 'rtf'].includes(format)) {
            const reader = new FileReader();
            reader.onload = (e) => {
                // Сохраняем содержимое файла в localStorage
                const bookData = {
                    id: bookId,
                    content: e.target.result,
                    format: format,
                    fileName: file.name,
                    fileSize: file.size
                };

                try {
                    localStorage.setItem(`book_${bookId}`, JSON.stringify(bookData));
                } catch (error) {
                    console.error('Ошибка сохранения книги:', error);
                    alert(`Не удалось сохранить книгу "${file.name}". Возможно, файл слишком большой или превышен лимит хранилища браузера.`);
                    return;
                }

                // Создаем запись в библиотеке
                const bookEntry = {
                    id: bookId,
                    title: file.name.replace(/\.[^/.]+$/, ''), // Убираем расширение
                    fileName: file.name,
                    fileSize: file.size,
                    format: format,
                    author: 'Неизвестен',
                    addedDate: new Date().toLocaleDateString(),
                    lastRead: null,
                    progress: 0,
                    coverColor: this.getRandomCoverColor(),
                    rating: 0,
                    collectionId: null
                };

                this.library.push(bookEntry);
                this.saveSettings();
                this.displayLibrary();
            };
            reader.readAsText(file, 'UTF-8');
        } else if (['epub', 'pdf', 'fb2', 'zip'].includes(format)) {
            // Для поддерживаемых бинарных форматов сохраняем содержимое как base64
            const reader = new FileReader();
            reader.onload = (e) => {
                // Конвертируем ArrayBuffer в base64
                const arrayBuffer = e.target.result;
                const uint8Array = new Uint8Array(arrayBuffer);
                const binaryString = Array.from(uint8Array, byte => String.fromCharCode(byte)).join('');
                const base64Content = btoa(binaryString);

                // Сохраняем содержимое файла в localStorage
                const bookData = {
                    id: bookId,
                    content: base64Content,
                    format: format,
                    fileName: file.name,
                    fileSize: file.size
                };

                try {
                    localStorage.setItem(`book_${bookId}`, JSON.stringify(bookData));
                } catch (error) {
                    console.error('Ошибка сохранения книги:', error);
                    alert(`Не удалось сохранить книгу "${file.name}". Возможно, файл слишком большой или превышен лимит хранилища браузера.`);
                    return;
                }

                // Создаем запись в библиотеке
                const bookEntry = {
                    id: bookId,
                    title: file.name.replace(/\.[^/.]+$/, ''), // Убираем расширение
                    fileName: file.name,
                    fileSize: file.size,
                    format: format,
                    author: 'Неизвестен',
                    addedDate: new Date().toLocaleDateString(),
                    lastRead: null,
                    progress: 0,
                    coverColor: this.getRandomCoverColor(),
                    rating: 0,
                    collectionId: null
                };

                this.library.push(bookEntry);
                this.saveSettings();
                this.displayLibrary();
            };
            reader.readAsArrayBuffer(file);
        } else {
            // Для неподдерживаемых форматов (например, mobi) показываем предупреждение
            alert(`Формат ${format.toUpperCase()} пока не поддерживается для сохранения в библиотеке.`);
            return;
        }
    }

    getRandomCoverColor() {
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    displayLibrary(searchTerm = '', collectionFilter = null) {
        const libraryBooks = document.getElementById('library-books');

        let filteredBooks = this.library.filter(book =>
            book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            book.fileName.toLowerCase().includes(searchTerm.toLowerCase())
        );

        // Применяем фильтр по коллекции
        if (collectionFilter !== null) {
            filteredBooks = filteredBooks.filter(book => book.collectionId === collectionFilter);
        }

        libraryBooks.innerHTML = '';

        // Управляем видимостью кнопки сброса фильтра
        const clearFilterBtn = document.getElementById('clear-collection-filter');
        if (clearFilterBtn) {
            clearFilterBtn.style.display = this.currentCollectionFilter !== null ? 'inline-block' : 'none';
        }

        if (filteredBooks.length === 0) {
            const message = searchTerm
                ? 'Книги не найдены по вашему запросу.'
                : 'Библиотека пуста. Добавьте книги для чтения.';
            libraryBooks.innerHTML = `<p class="empty-message">${message}</p>`;
            return;
        }

        filteredBooks.forEach(book => {
            const bookElement = document.createElement('div');
            bookElement.className = `book-item ${this.currentBookId === book.id ? 'current' : ''}`;
            bookElement.dataset.bookId = book.id;

            bookElement.innerHTML = `
                <div class="book-cover" style="background: linear-gradient(135deg, ${book.coverColor}, ${this.adjustColor(book.coverColor, -30)});">
                    ${book.format.toUpperCase()}
                </div>
                <div class="book-info">
                    <div class="book-title">${book.title}</div>
                    <div class="book-rating" data-book-id="${book.id}"></div>
                    <div class="book-author">${book.author}</div>
                    <div class="book-meta">
                        ${book.format.toUpperCase()} • ${(book.fileSize / 1024 / 1024).toFixed(1)} MB<br>
                        Добавлена: ${book.addedDate}
                        ${book.lastRead ? `<br>Последнее чтение: ${book.lastRead}` : ''}
                        ${book.progress > 0 ? `<br>Прогресс: ${book.progress}%` : ''}
                    </div>
                </div>
                <div class="book-actions">
                    <button class="btn-tiny btn-primary read-book" data-book-id="${book.id}" title="Читать">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                            <polyline points="14,2 14,8 20,8"></polyline>
                        </svg>
                    </button>
                    <button class="btn-tiny btn-secondary assign-collection" data-book-id="${book.id}" title="Коллекция">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
                            <polyline points="14,2 14,8 20,8"></polyline>
                        </svg>
                    </button>
                    <button class="btn-tiny btn-secondary remove-book" data-book-id="${book.id}" title="Удалить (Del)">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3,6 5,6 21,6"></polyline>
                            <path d="M19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"></path>
                        </svg>
                    </button>
                </div>
            `;

            libraryBooks.appendChild(bookElement);

            // Добавляем рейтинг звездочками
            const ratingContainer = bookElement.querySelector(`[data-book-id="${book.id}"]`);
            const stars = this.createRatingStars(book.rating, book.id);
            stars.forEach(star => ratingContainer.appendChild(star));

            // Обработчики событий добавляются делегированно выше
        });

        // Используем делегирование событий для предотвращения дублирования обработчиков
        // Удаляем предыдущий обработчик, если он существует
        if (this.libraryBooksClickHandler) {
            libraryBooks.removeEventListener('click', this.libraryBooksClickHandler);
        }

        // Создаем новый обработчик для всех действий с книгами
        this.libraryBooksClickHandler = (e) => {
            const target = e.target;

            // Обработка клика на кнопке "Читать"
            if (target.classList.contains('read-book') || target.closest('.read-book')) {
                e.stopPropagation();
                const btn = target.classList.contains('read-book') ? target : target.closest('.read-book');
                const bookId = btn.dataset.bookId;
                console.log('Кнопка чтения нажата, bookId:', bookId);
                this.loadBookFromLibrary(bookId);
                return;
            }

            // Обработка клика на кнопке "Коллекция"
            if (target.classList.contains('assign-collection') || target.closest('.assign-collection')) {
                e.stopPropagation();
                const btn = target.classList.contains('assign-collection') ? target : target.closest('.assign-collection');
                const bookId = btn.dataset.bookId;
                this.showAssignCollectionDialog(bookId);
                return;
            }

            // Обработка клика на кнопке "Удалить"
            if (target.classList.contains('remove-book') || target.closest('.remove-book')) {
                e.stopPropagation();
                const btn = target.classList.contains('remove-book') ? target : target.closest('.remove-book');
                const bookId = btn.dataset.bookId;
                console.log('Кнопка удаления нажата, bookId:', bookId);
                this.removeBookFromLibrary(bookId);
                return;
            }

            // Обработка клика на элементе книги (выбор для клавиши Delete)
            if (target.classList.contains('book-item') || target.closest('.book-item')) {
                const bookItem = target.classList.contains('book-item') ? target : target.closest('.book-item');

                // Если клик не на кнопке действия, обрабатываем как выбор книги
                if (!target.classList.contains('btn-tiny') && !target.closest('.btn-tiny')) {
                    // Снимаем выделение с других книг
                    document.querySelectorAll('.book-item.selected').forEach(item => {
                        item.classList.remove('selected');
                    });

                    // Выделяем текущую книгу
                    bookItem.classList.add('selected');
                    return;
                }
            }
        };

        // Добавляем обработчик на контейнер библиотеки
        libraryBooks.addEventListener('click', this.libraryBooksClickHandler);

        // Добавляем обработчик двойного клика для открытия книги
        if (this.libraryBooksDoubleClickHandler) {
            libraryBooks.removeEventListener('dblclick', this.libraryBooksDoubleClickHandler);
        }

        this.libraryBooksDoubleClickHandler = (e) => {
            const target = e.target;

            // Обработка двойного клика на элементе книги
            if (target.classList.contains('book-item') || target.closest('.book-item')) {
                const bookItem = target.classList.contains('book-item') ? target : target.closest('.book-item');

                // Если двойной клик не на кнопке действия, открываем книгу
                if (!target.classList.contains('btn-tiny') && !target.closest('.btn-tiny')) {
                    e.stopPropagation();
                    const bookId = bookItem.dataset.bookId;
                    this.loadBookFromLibrary(bookId);
                }
            }
        };

        libraryBooks.addEventListener('dblclick', this.libraryBooksDoubleClickHandler);

        // Добавляем обработчик клавиши Delete для удаления выделенной книги
        this.setupKeyboardDelete();
    }

    setupKeyboardDelete() {
        // Удаляем предыдущий обработчик клавиатуры, если он существует
        if (this.keyboardDeleteHandler) {
            document.removeEventListener('keydown', this.keyboardDeleteHandler);
        }

        // Создаем новый обработчик
        this.keyboardDeleteHandler = (e) => {
            // Проверяем, открыта ли панель библиотеки
            const libraryPanel = document.getElementById('library-panel');
            if (!libraryPanel.classList.contains('open')) {
                return;
            }

            // Проверяем, нажата ли клавиша Delete
            if (e.key === 'Delete') {
                e.preventDefault();

                // Ищем выделенную книгу
                const selectedBook = document.querySelector('.book-item.selected');
                if (selectedBook) {
                    const bookId = selectedBook.dataset.bookId;
                    this.removeBookFromLibrary(bookId);
                } else {
                    // Если нет выделенной книги, показываем подсказку
                    this.showNotification('Выберите книгу для удаления, кликнув на неё', 'info');
                }
            }
        };

        // Добавляем обработчик на документ
        document.addEventListener('keydown', this.keyboardDeleteHandler);
    }

    showNotification(message, type = 'info') {
        // Создаем элемент уведомления
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#007bff'};
            color: white;
            padding: 10px 15px;
            border-radius: 5px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            z-index: 10000;
            font-size: 14px;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;

        document.body.appendChild(notification);

        // Показываем уведомление
        setTimeout(() => {
            notification.style.opacity = '1';
        }, 10);

        // Удаляем уведомление через 3 секунды
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    loadBookFromLibrary(bookId) {
        const book = this.library.find(b => b.id == bookId);
        if (!book) return;

        // Завершаем предыдущую сессию чтения перед загрузкой новой книги
        this.endReadingSession();

        // Загружаем содержимое из localStorage
        const bookDataStr = localStorage.getItem(`book_${bookId}`);
        if (!bookDataStr) {
            alert('Файл книги не найден. Пожалуйста, добавьте книгу в библиотеку заново.');
            return;
        }

        const bookData = JSON.parse(bookDataStr);

        // Создаем файл из сохраненных данных
        let file;
        if (['txt', 'rtf'].includes(bookData.format)) {
            // Для текстовых форматов создаем Blob с текстовым содержимым
            file = new Blob([bookData.content], { type: 'text/plain' });
        } else {
            // Для бинарных форматов конвертируем из base64 обратно в ArrayBuffer
            const binaryString = atob(bookData.content);
            const arrayBuffer = new ArrayBuffer(binaryString.length);
            const uint8Array = new Uint8Array(arrayBuffer);
            for (let i = 0; i < binaryString.length; i++) {
                uint8Array[i] = binaryString.charCodeAt(i);
            }
            file = new Blob([arrayBuffer]);
        }
        file.name = bookData.fileName;

        // Загружаем книгу
        this.loadBook(file);

        // Обновляем текущую книгу
        this.currentBookId = bookId;
        book.lastRead = new Date().toLocaleDateString();

        this.saveSettings();
        this.closePanel('library-panel');
        this.displayLibrary(); // Обновляем отображение
    }

    removeBookFromLibrary(bookId) {
        if (!confirm('Вы уверены, что хотите удалить эту книгу из библиотеки?')) return;

        this.library = this.library.filter(book => book.id != bookId);

        // Удаляем содержимое из localStorage для TXT книг
        localStorage.removeItem(`book_${bookId}`);

        // Если удаляем текущую книгу, очищаем читалку
        if (this.currentBookId == bookId) {
            this.currentBookId = null;
            this.bookContent = '';
            this.bookTitle = '';
            this.chapters = [];
            this.displayBook();
        }

        this.saveSettings();
        this.displayLibrary();
    }

    searchLibrary(query) {
        this.displayLibrary(query);
    }

    setBookRating(bookId, rating) {
        const book = this.library.find(b => b.id == bookId);
        if (book) {
            book.rating = rating;
            this.saveSettings();
            this.displayLibrary();
        }
    }


    createRatingStars(rating, bookId) {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            const star = document.createElement('span');
            star.className = `rating-star ${i <= rating ? 'filled' : ''}`;
            star.dataset.rating = i;
            star.dataset.bookId = bookId;
            star.textContent = '★';
            star.style.cursor = 'pointer';
            star.style.color = i <= rating ? '#ffc107' : '#ddd';
            star.style.fontSize = '16px';
            star.style.margin = '0 1px';

            star.addEventListener('click', (e) => {
                e.stopPropagation();
                const newRating = parseInt(e.target.dataset.rating);
                this.setBookRating(bookId, newRating);
            });

            stars.push(star);
        }
        return stars;
    }


    adjustColor(color, amount) {
        // Простая функция для затемнения цвета
        const usePound = color[0] === '#';
        const col = usePound ? color.slice(1) : color;

        const num = parseInt(col, 16);
        let r = (num >> 16) + amount;
        let g = (num >> 8 & 0x00FF) + amount;
        let b = (num & 0x0000FF) + amount;

        r = r > 255 ? 255 : r < 0 ? 0 : r;
        g = g > 255 ? 255 : g < 0 ? 0 : g;
        b = b > 255 ? 255 : b < 0 ? 0 : b;

        return (usePound ? '#' : '') + (r << 16 | g << 8 | b).toString(16);
    }

    searchInBook() {
        const searchTerm = document.getElementById('search-input').value.trim();
        const resultsElement = document.getElementById('search-results');

        if (!searchTerm) {
            resultsElement.innerHTML = '<p>Введите текст для поиска</p>';
            return;
        }

        if (this.bookFormat === 'pdf') {
            resultsElement.innerHTML = '<p>Поиск в PDF файлах пока не поддерживается</p>';
            return;
        }

        const results = [];
        this.chapters.forEach((chapter, chapterIndex) => {
            if (this.bookFormat === 'txt') {
                // Для TXT ищем по строкам
                const lines = chapter.split('\n');
                lines.forEach((line, lineIndex) => {
                    if (line.toLowerCase().includes(searchTerm.toLowerCase())) {
                        results.push({
                            chapter: chapterIndex,
                            line: lineIndex,
                            text: line.trim()
                        });
                    }
                });
            } else {
                // Для EPUB и FB2 ищем в HTML контенте
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = chapter;
                const textContent = tempDiv.textContent || tempDiv.innerText;

                if (textContent.toLowerCase().includes(searchTerm.toLowerCase())) {
                    // Находим позицию в тексте
                    const index = textContent.toLowerCase().indexOf(searchTerm.toLowerCase());
                    const contextStart = Math.max(0, index - 50);
                    const contextEnd = Math.min(textContent.length, index + searchTerm.length + 50);
                    const context = textContent.substring(contextStart, contextEnd);

                    results.push({
                        chapter: chapterIndex,
                        text: '...' + context + '...'
                    });
                }
            }
        });

        if (results.length === 0) {
            resultsElement.innerHTML = '<p>Ничего не найдено</p>';
            return;
        }

        const chapterText = this.bookFormat === 'pdf' ? 'Страница' : 'Глава';
        resultsElement.innerHTML = results.map(result => `
            <div class="search-result" data-chapter="${result.chapter}">
                <strong>${chapterText} ${result.chapter + 1}:</strong> ${result.text}
            </div>
        `).join('');

        // Добавляем обработчики клика на результаты поиска
        document.querySelectorAll('.search-result').forEach(result => {
            result.addEventListener('click', () => {
                const chapter = parseInt(result.dataset.chapter);
                this.goToChapter(chapter);
                this.closePanel('search-panel');
            });
        });
    }

    goToChapter(chapterIndex) {
        if (chapterIndex >= 0 && chapterIndex < this.totalPages) {
            if (this.bookFormat === 'pdf') {
                this.currentPage = chapterIndex;
            } else {
                this.currentChapter = chapterIndex;
                this.currentPage = chapterIndex;
            }
            this.trackPageChange();
            this.displayBook();
            // Обновляем список глав в панели закладок, если она открыта
            if (document.getElementById('bookmarks-panel')?.classList.contains('open')) {
                this.displayChapters();
            }
        }
    }

    addBookmark() {
        if (!this.bookTitle) {
            this.showNotification('Сначала загрузите книгу', 'error');
            return;
        }

        const bookmark = {
            id: Date.now(),
            chapter: this.currentChapter,
            page: this.currentPage,
            title: `Глава ${this.currentChapter + 1}`,
            timestamp: new Date().toLocaleString(),
            date: new Date().toISOString(),
            type: 'quick', // 'quick' или 'text'
            text: null,
            note: '',
            color: this.getRandomBookmarkColor(),
            bookTitle: this.bookTitle
        };

        this.bookmarks.push(bookmark);
        this.displayBookmarks();
        this.saveSettings();
        this.showNotification('Закладка добавлена', 'success');
    }

    addTextBookmark() {
        if (!this.bookTitle) {
            this.showNotification('Сначала загрузите книгу', 'error');
            return;
        }

        if (!this.currentSelection) {
            this.showNotification('Сначала выделите текст в книге', 'info');
            return;
        }

        const bookmark = {
            id: Date.now(),
            chapter: this.currentChapter,
            page: this.currentPage,
            title: this.currentSelection.text.length > 50 ?
                this.currentSelection.text.substring(0, 50) + '...' :
                this.currentSelection.text,
            timestamp: new Date().toLocaleString(),
            date: new Date().toISOString(),
            type: 'text',
            text: this.currentSelection.text,
            note: '',
            color: this.getRandomBookmarkColor(),
            bookTitle: this.bookTitle
        };

        this.bookmarks.push(bookmark);

        // Очищаем выделение
        window.getSelection().removeAllRanges();
        this.currentSelection = null;
        document.getElementById('highlight-btn').classList.remove('active');

        this.displayBookmarks();
        this.saveSettings();
        this.showNotification('Закладка с текстом добавлена', 'success');
    }

    getRandomBookmarkColor() {
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    displayChapters() {
        const chaptersList = document.getElementById('chapters-list');
        if (!chaptersList) return;

        chaptersList.innerHTML = '';

        if (!this.bookTitle || this.chapters.length === 0) {
            chaptersList.innerHTML = '<p class="empty-message">Загрузите книгу, чтобы видеть список глав.</p>';
            return;
        }

        this.chapters.forEach((chapter, index) => {
            // Пытаемся извлечь заголовок главы
            let chapterTitle = `Глава ${index + 1}`;
            let chapterPreview = '';

            if (this.bookFormat === 'txt') {
                const lines = chapter.split('\n');
                for (let line of lines.slice(0, 3)) {
                    line = line.trim();
                    if (line.match(/^Глава\s+\d+/i) ||
                        line.match(/^Chapter\s+\d+/i) ||
                        line.match(/^Часть\s+\d+/i) ||
                        line.match(/^Part\s+\d+/i)) {
                        chapterTitle = line;
                        break;
                    }
                }
                // Берем первые строки как превью
                chapterPreview = lines.slice(0, 2).join(' ').substring(0, 100);
            } else if (this.bookFormat === 'epub' || this.bookFormat === 'fb2') {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = chapter;
                const heading = tempDiv.querySelector('h1, h2, h3');
                if (heading) {
                    chapterTitle = heading.textContent.trim();
                }
                // Берем текст после заголовка как превью
                const textContent = tempDiv.textContent.trim();
                chapterPreview = textContent.substring(0, 100);
            } else if (this.bookFormat === 'pdf') {
                chapterTitle = `Страница ${index + 1}`;
            }

            const chapterElement = document.createElement('div');
            chapterElement.className = 'chapter-item';
            chapterElement.style.cssText = 'background: rgba(0, 0, 0, 0.02); border-radius: 8px; padding: 1rem; margin-bottom: 0.75rem; border-left: 3px solid var(--primary-color); cursor: pointer; transition: all 0.2s ease;';
            
            if (index === this.currentChapter) {
                chapterElement.style.borderLeftColor = 'var(--success-color)';
                chapterElement.style.background = 'rgba(40, 167, 69, 0.1)';
            }

            chapterElement.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                    <div style="flex: 1;">
                        <div style="font-weight: 600; color: var(--primary-color); margin-bottom: 0.25rem; font-size: 1rem;">${chapterTitle}</div>
                        ${chapterPreview ? `<div style="font-size: 0.85rem; color: var(--text-light); opacity: 0.8; line-height: 1.4;">${chapterPreview}${chapterPreview.length >= 100 ? '...' : ''}</div>` : ''}
                    </div>
                    ${index === this.currentChapter ? '<span style="font-size: 0.7rem; background: var(--success-color); color: white; padding: 0.2rem 0.5rem; border-radius: 3px; white-space: nowrap; margin-left: 0.5rem;">Текущая</span>' : ''}
                </div>
                <div style="font-size: 0.8rem; color: var(--text-light); display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem;">
                    <span>Глава ${index + 1} из ${this.chapters.length}</span>
                    <button class="btn-small btn-secondary go-to-chapter" data-chapter="${index}" title="Перейти к главе">Перейти</button>
                </div>
            `;

            chapterElement.addEventListener('click', (e) => {
                if (!e.target.classList.contains('go-to-chapter') && !e.target.closest('.go-to-chapter')) {
                    this.goToChapter(index);
                    this.closePanel('bookmarks-panel');
                }
            });

            const goToBtn = chapterElement.querySelector('.go-to-chapter');
            if (goToBtn) {
                goToBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.goToChapter(index);
                    this.closePanel('bookmarks-panel');
                });
            }

            chaptersList.appendChild(chapterElement);
        });
    }

    displayBookmarks(searchTerm = '', sortBy = 'newest') {
        const bookmarksList = document.getElementById('bookmarks-list');
        if (!bookmarksList) return;
        
        const bookmarksCount = document.getElementById('bookmarks-count');

        // Фильтрация по поиску
        let filteredBookmarks = this.bookmarks.filter(bookmark =>
            !searchTerm ||
            bookmark.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (bookmark.text && bookmark.text.toLowerCase().includes(searchTerm.toLowerCase())) ||
            bookmark.bookTitle.toLowerCase().includes(searchTerm.toLowerCase())
        );

        // Сортировка
        switch (sortBy) {
            case 'newest':
                filteredBookmarks.sort((a, b) => new Date(b.date) - new Date(a.date));
                break;
            case 'oldest':
                filteredBookmarks.sort((a, b) => new Date(a.date) - new Date(b.date));
                break;
            case 'chapter':
                filteredBookmarks.sort((a, b) => a.chapter - b.chapter);
                break;
        }

        // Обновляем статистику
        bookmarksCount.textContent = filteredBookmarks.length;

        if (filteredBookmarks.length === 0) {
            bookmarksList.innerHTML = searchTerm ?
                '<p class="empty-message">Закладок по вашему запросу не найдено.</p>' :
                '<p class="empty-message">Закладок пока нет. Выделите текст и нажмите "Добавить закладку с текстом" или используйте кнопку "Добавить закладку" для быстрого создания.</p>';
            return;
        }

        bookmarksList.innerHTML = filteredBookmarks.map((bookmark, index) => `
            <div class="bookmark-item ${bookmark.type === 'text' ? 'text-bookmark' : 'quick-bookmark'}" data-bookmark-id="${bookmark.id}" style="border-left-color: ${bookmark.color};">
                <div class="bookmark-header">
                    <div class="bookmark-color" style="background-color: ${bookmark.color};"></div>
                    <div class="bookmark-meta">
                        <span class="bookmark-type">${bookmark.type === 'text' ? '📝' : '📌'}</span>
                        <span class="bookmark-chapter">Глава ${bookmark.chapter + 1}</span>
                        <span class="bookmark-date">${bookmark.timestamp}</span>
                    </div>
                    <div class="bookmark-actions">
                        <button class="btn-tiny btn-secondary edit-bookmark" data-bookmark-id="${bookmark.id}" title="Редактировать">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-tiny btn-secondary delete-bookmark" data-bookmark-id="${bookmark.id}" title="Удалить">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3,6 5,6 21,6"></polyline>
                                <path d="M19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="bookmark-content">
                    <div class="bookmark-title">${bookmark.title}</div>
                    ${bookmark.text ? `
                        <div class="bookmark-text">"${bookmark.text.length > 100 ? bookmark.text.substring(0, 100) + '...' : bookmark.text}"</div>
                    ` : ''}
                    ${bookmark.note ? `
                        <div class="bookmark-note">
                            <strong>Заметка:</strong> ${bookmark.note}
                        </div>
                    ` : ''}
                </div>

                <div class="bookmark-footer">
                    <span class="bookmark-book">${bookmark.bookTitle}</span>
                    <button class="btn-tiny btn-primary goto-bookmark" data-bookmark-id="${bookmark.id}" title="Перейти">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polygon points="5,3 19,12 5,21 5,3"></polygon>
                        </svg>
                    </button>
                </div>
            </div>
        `).join('');

        // Добавляем делегированные обработчики событий
        this.attachBookmarkEventListeners();
    }

    attachBookmarkEventListeners() {
        const bookmarksList = document.getElementById('bookmarks-list');

        // Удаляем предыдущий обработчик, если он существует
        if (this.bookmarksClickHandler) {
            bookmarksList.removeEventListener('click', this.bookmarksClickHandler);
        }

        // Создаем новый делегированный обработчик
        this.bookmarksClickHandler = (e) => {
            const target = e.target;

            // Переход к закладке (кнопка "Перейти")
            if (target.classList.contains('goto-bookmark') || target.closest('.goto-bookmark')) {
                e.stopPropagation();
                const btn = target.classList.contains('goto-bookmark') ? target : target.closest('.goto-bookmark');
                const bookmarkId = parseInt(btn.dataset.bookmarkId);
                this.goToBookmark(bookmarkId);
                return;
            }

            // Редактирование закладки
            if (target.classList.contains('edit-bookmark') || target.closest('.edit-bookmark')) {
                e.stopPropagation();
                const btn = target.classList.contains('edit-bookmark') ? target : target.closest('.edit-bookmark');
                const bookmarkId = parseInt(btn.dataset.bookmarkId);
                this.editBookmark(bookmarkId);
                return;
            }

            // Удаление закладки
            if (target.classList.contains('delete-bookmark') || target.closest('.delete-bookmark')) {
                e.stopPropagation();
                const btn = target.classList.contains('delete-bookmark') ? target : target.closest('.delete-bookmark');
                const bookmarkId = parseInt(btn.dataset.bookmarkId);
                this.deleteBookmark(bookmarkId);
                return;
            }

            // Клик на элемент закладки (переход к закладке)
            if (target.classList.contains('bookmark-item') || target.closest('.bookmark-item')) {
                const bookmarkItem = target.classList.contains('bookmark-item') ? target : target.closest('.bookmark-item');

                // Если клик не на кнопке действия, переходим к закладке
                if (!target.classList.contains('btn-tiny') && !target.closest('.btn-tiny')) {
                    const bookmarkId = parseInt(bookmarkItem.dataset.bookmarkId);
                    this.goToBookmark(bookmarkId);
                }
            }
        };

        // Добавляем обработчик на контейнер закладок
        bookmarksList.addEventListener('click', this.bookmarksClickHandler);
    }

    goToBookmark(bookmarkId) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (!bookmark) return;

        // Если книга не загружена или другая книга, сначала загрузим нужную
        if (!this.bookTitle || this.bookTitle !== bookmark.bookTitle) {
            const book = this.library.find(b => b.title === bookmark.bookTitle);
            if (book) {
                this.loadBook(book.file);
            } else {
                this.showNotification('Книга не найдена в библиотеке', 'error');
                return;
            }
        }

        // Переходим к закладке
        this.goToChapter(bookmark.chapter);
        this.closePanel('bookmarks-panel');
        this.showNotification(`Переход к закладке: ${bookmark.title}`, 'success');
    }

    editBookmark(bookmarkId) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (!bookmark) return;

        const newNote = prompt('Изменить заметку к закладке:', bookmark.note || '');
        if (newNote === null) return; // Отмена

        bookmark.note = newNote.trim();
        this.saveSettings();
        this.displayBookmarks();
        this.showNotification('Закладка обновлена', 'success');
    }

    deleteBookmark(bookmarkId) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (!bookmark) return;

        if (!confirm(`Удалить закладку "${bookmark.title}"?`)) return;

        this.bookmarks = this.bookmarks.filter(b => b.id !== bookmarkId);
        this.saveSettings();
        this.displayBookmarks();
        this.showNotification('Закладка удалена', 'success');
    }

    searchBookmarks(searchTerm) {
        const sortBy = document.getElementById('bookmarks-sort').value;
        this.displayBookmarks(searchTerm, sortBy);
    }

    sortBookmarks(sortBy) {
        const searchTerm = document.getElementById('bookmarks-search').value;
        this.displayBookmarks(searchTerm, sortBy);
    }

    clearAllBookmarks() {
        if (this.bookmarks.length === 0) {
            alert('Закладок нет.');
            return;
        }

        if (!confirm(`Вы уверены, что хотите удалить все ${this.bookmarks.length} закладок? Это действие нельзя отменить.`)) return;

        this.bookmarks = [];
        this.saveSettings();
        this.displayBookmarks();
        this.showNotification('Все закладки удалены', 'success');
    }

    clearBookmarksForCurrentBook() {
        if (!this.currentBookId) {
            alert('Сначала загрузите книгу.');
            return;
        }

        const currentBookBookmarks = this.bookmarks.filter(b => b.bookId === this.currentBookId);
        if (currentBookBookmarks.length === 0) {
            alert('Нет закладок для текущей книги.');
            return;
        }

        if (!confirm(`Удалить все ${currentBookBookmarks.length} закладок для книги "${this.bookTitle}"? Это действие нельзя отменить.`)) return;

        this.bookmarks = this.bookmarks.filter(b => b.bookId !== this.currentBookId);
        this.saveSettings();
        this.displayBookmarks();
        this.showNotification(`Все закладки для "${this.bookTitle}" удалены`, 'success');
    }

    updateExportInfo() {
        document.getElementById('export-bookmarks-count').textContent = this.bookmarks.length;
        document.getElementById('export-library-count').textContent = this.library.length;
        document.getElementById('export-notes-count').textContent = Object.keys(this.notes).length;
        document.getElementById('export-highlights-count').textContent = Object.keys(this.highlights).length;
        document.getElementById('export-collections-count').textContent = this.collections.length;
        document.getElementById('export-settings-count').textContent = Object.keys(this.settings).length;
    }

    executeExport() {
        const exportOptions = {
            settings: document.getElementById('export-settings').checked,
            bookmarks: document.getElementById('export-bookmarks').checked,
            library: document.getElementById('export-library').checked,
            notes: document.getElementById('export-notes').checked,
            highlights: document.getElementById('export-highlights').checked,
            statistics: document.getElementById('export-statistics').checked,
            history: document.getElementById('export-history').checked,
            collections: document.getElementById('export-collections').checked,
            currentPosition: document.getElementById('export-current-position').checked
        };

        // Проверяем, что выбрано хотя бы что-то
        if (!Object.values(exportOptions).some(v => v)) {
            alert('Выберите хотя бы один тип данных для экспорта');
            return;
        }

        // Создаем резервную копию, если нужно
        if (document.getElementById('export-backup').checked) {
            this.createBackup();
        }

        const data = {
            version: '1.0',
            exportDate: new Date().toISOString()
        };

        if (exportOptions.settings) {
            data.settings = this.settings;
            data.ttsSettings = this.tts.settings;
        }
        if (exportOptions.bookmarks) {
            data.bookmarks = this.bookmarks;
        }
        if (exportOptions.library) {
            data.library = this.library.map(book => ({
                ...book,
                file: undefined
            }));
            data.currentBookId = this.currentBookId;
        }
        if (exportOptions.notes) {
            data.notes = this.notes;
        }
        if (exportOptions.highlights) {
            data.highlights = this.highlights;
        }
        if (exportOptions.statistics) {
            data.readingStats = this.readingStats;
        }
        if (exportOptions.history) {
            data.readingHistory = this.readingHistory;
        }
        if (exportOptions.collections) {
            data.collections = this.collections;
            data.currentCollectionFilter = this.currentCollectionFilter;
        }
        if (exportOptions.currentPosition) {
            data.currentChapter = this.currentChapter;
            data.currentPage = this.currentPage;
            data.bookTitle = this.bookTitle;
            data.bookFormat = this.bookFormat;
        }

        const format = document.getElementById('export-format-select').value;
        let blob, filename, mimeType;

        if (format === 'json') {
            const jsonString = JSON.stringify(data, null, 2);
            blob = new Blob([jsonString], { type: 'application/json' });
            filename = `bookreader-backup-${new Date().toISOString().split('T')[0]}.json`;
        } else {
            // Текстовый формат
            let text = `Экспорт данных читалки книг\n`;
            text += `Дата экспорта: ${new Date(data.exportDate).toLocaleString('ru-RU')}\n`;
            text += `Версия: ${data.version}\n\n`;
            
            if (data.settings) text += `Настройки: экспортированы\n`;
            if (data.bookmarks) text += `Закладок: ${data.bookmarks.length}\n`;
            if (data.library) text += `Книг в библиотеке: ${data.library.length}\n`;
            if (data.notes) text += `Заметок: ${Object.keys(data.notes).length}\n`;
            if (data.highlights) text += `Выделений: ${Object.keys(data.highlights).length}\n`;
            if (data.collections) text += `Коллекций: ${data.collections.length}\n`;
            
            text += `\nПолные данные в JSON формате:\n${JSON.stringify(data, null, 2)}`;
            
            blob = new Blob([text], { type: 'text/plain' });
            filename = `bookreader-backup-${new Date().toISOString().split('T')[0]}.txt`;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('Данные успешно экспортированы!', 'success');
    }

    previewImportFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);

                if (!data.version) {
                    throw new Error('Неверный формат файла');
                }

                // Показываем информацию о файле
                document.getElementById('import-file-name').style.display = 'block';
                document.getElementById('import-file-name-text').textContent = file.name;
                document.getElementById('import-preview-section').style.display = 'block';
                document.getElementById('execute-import-btn').disabled = false;

                // Заполняем предпросмотр
                document.getElementById('import-version').textContent = data.version || '-';
                document.getElementById('import-date').textContent = data.exportDate ? 
                    new Date(data.exportDate).toLocaleString('ru-RU') : '-';
                document.getElementById('import-settings-count').textContent = data.settings ? 'Да' : 'Нет';
                document.getElementById('import-bookmarks-count').textContent = data.bookmarks ? data.bookmarks.length : 0;
                document.getElementById('import-library-count').textContent = data.library ? data.library.length : 0;
                document.getElementById('import-notes-count').textContent = data.notes ? Object.keys(data.notes).length : 0;
                document.getElementById('import-highlights-count').textContent = data.highlights ? Object.keys(data.highlights).length : 0;
                document.getElementById('import-collections-count').textContent = data.collections ? data.collections.length : 0;
            } catch (error) {
                alert(`Ошибка при чтении файла: ${error.message}`);
                document.getElementById('import-file-name').style.display = 'none';
                document.getElementById('import-preview-section').style.display = 'none';
                document.getElementById('execute-import-btn').disabled = true;
            }
        };
        reader.readAsText(file);
    }

    executeImport(file) {
        if (!file) return;

        const importOptions = {
            settings: document.getElementById('import-settings').checked,
            bookmarks: document.getElementById('import-bookmarks').checked,
            library: document.getElementById('import-library').checked,
            notes: document.getElementById('import-notes').checked,
            highlights: document.getElementById('import-highlights').checked,
            statistics: document.getElementById('import-statistics').checked,
            history: document.getElementById('import-history').checked,
            collections: document.getElementById('import-collections').checked,
            currentPosition: document.getElementById('import-current-position').checked
        };

        const merge = document.getElementById('import-merge').checked;
        const overwrite = document.getElementById('import-overwrite').checked;

        if (!confirm('Импорт данных заменит текущие данные выбранных типов. Продолжить?')) {
            return;
        }

        // Создаем резервную копию, если нужно
        if (document.getElementById('import-backup').checked) {
            this.createBackup();
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);

                if (!data.version) {
                    throw new Error('Неверный формат файла экспорта');
                }

                // Импортируем данные согласно выбранным опциям
                if (importOptions.settings && data.settings) {
                    if (merge) {
                        this.settings = { ...this.settings, ...data.settings };
                        if (data.ttsSettings) {
                            this.tts.settings = { ...this.tts.settings, ...data.ttsSettings };
                        }
                    } else {
                        this.settings = data.settings;
                        if (data.ttsSettings) this.tts.settings = data.ttsSettings;
                    }
                }

                if (importOptions.bookmarks && data.bookmarks) {
                    if (merge && !overwrite) {
                        // Объединяем закладки
                        const existingIds = new Set(this.bookmarks.map(b => b.id));
                        const newBookmarks = data.bookmarks.filter(b => !existingIds.has(b.id));
                        this.bookmarks = [...this.bookmarks, ...newBookmarks];
                    } else {
                        this.bookmarks = data.bookmarks;
                    }
                }

                if (importOptions.library && data.library) {
                    if (merge && !overwrite) {
                        const existingIds = new Set(this.library.map(b => b.id));
                        const newBooks = data.library.filter(b => !existingIds.has(b.id));
                        this.library = [...this.library, ...newBooks];
                    } else {
                        this.library = data.library;
                    }
                    if (data.currentBookId) this.currentBookId = data.currentBookId;
                }

                if (importOptions.notes && data.notes) {
                    if (merge && !overwrite) {
                        Object.keys(data.notes).forEach(key => {
                            if (!this.notes[key]) {
                                this.notes[key] = data.notes[key];
                            }
                        });
                    } else {
                        this.notes = { ...this.notes, ...data.notes };
                    }
                }

                if (importOptions.highlights && data.highlights) {
                    if (merge && !overwrite) {
                        Object.keys(data.highlights).forEach(key => {
                            if (!this.highlights[key]) {
                                this.highlights[key] = data.highlights[key];
                            }
                        });
                    } else {
                        this.highlights = { ...this.highlights, ...data.highlights };
                    }
                }

                if (importOptions.statistics && data.readingStats) {
                    if (merge) {
                        this.readingStats = { ...this.readingStats, ...data.readingStats };
                    } else {
                        this.readingStats = data.readingStats;
                    }
                }

                if (importOptions.history && data.readingHistory) {
                    if (merge && !overwrite) {
                        this.readingHistory = [...this.readingHistory, ...data.readingHistory];
                    } else {
                        this.readingHistory = data.readingHistory;
                    }
                }

                if (importOptions.collections && data.collections) {
                    if (merge && !overwrite) {
                        const existingIds = new Set(this.collections.map(c => c.id));
                        const newCollections = data.collections.filter(c => !existingIds.has(c.id));
                        this.collections = [...this.collections, ...newCollections];
                    } else {
                        this.collections = data.collections;
                    }
                    if (data.currentCollectionFilter !== undefined) {
                        this.currentCollectionFilter = data.currentCollectionFilter;
                    }
                }

                if (importOptions.currentPosition) {
                    if (data.currentChapter !== undefined) this.currentChapter = data.currentChapter;
                    if (data.currentPage !== undefined) this.currentPage = data.currentPage;
                    if (data.bookTitle) this.bookTitle = data.bookTitle;
                    if (data.bookFormat) this.bookFormat = data.bookFormat;
                }

                // Применяем импортированные настройки
                this.applySettings();
                if (importOptions.settings && data.settings) {
                    this.setTheme(this.settings.theme);
                }
                if (importOptions.bookmarks) this.displayBookmarks();
                if (importOptions.highlights) this.displayHighlights();
                if (importOptions.notes) this.displayNotes();
                if (importOptions.library) this.displayLibrary();

                // Обновляем UI
                this.updateUI();
                this.updateStatsDisplay();
                this.updateExportInfo();

                this.showNotification('Данные успешно импортированы!', 'success');
                this.closePanel('export-import-panel');
            } catch (error) {
                console.error('Ошибка импорта:', error);
                alert(`Ошибка при импорте данных: ${error.message}`);
            }
        };

        reader.readAsText(file);
    }

    createBackup() {
        const backupData = {
            version: '1.0',
            backupDate: new Date().toISOString(),
            settings: this.settings,
            bookmarks: this.bookmarks,
            currentChapter: this.currentChapter,
            currentPage: this.currentPage,
            bookTitle: this.bookTitle,
            bookFormat: this.bookFormat,
            readingStats: this.readingStats,
            ttsSettings: this.tts.settings,
            highlights: this.highlights,
            notes: this.notes,
            library: this.library.map(book => ({
                ...book,
                file: undefined
            })),
            currentBookId: this.currentBookId,
            readingHistory: this.readingHistory,
            collections: this.collections,
            currentCollectionFilter: this.currentCollectionFilter
        };

        const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bookreader-backup-${new Date().toISOString().split('T')[0]}-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Старые методы для обратной совместимости
    exportData() {
        this.togglePanel('export-import-panel');
        this.updateExportInfo();
        // Переключаемся на вкладку экспорта
        document.querySelectorAll('.export-import-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.export-import-tab-content').forEach(c => c.classList.remove('active'));
        document.querySelector('.export-import-tab[data-tab="export"]').classList.add('active');
        document.getElementById('export-tab').classList.add('active');
    }

    importData(file) {
        if (!file) {
            this.togglePanel('export-import-panel');
            this.updateExportInfo();
            // Переключаемся на вкладку импорта
            document.querySelectorAll('.export-import-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.export-import-tab-content').forEach(c => c.classList.remove('active'));
            document.querySelector('.export-import-tab[data-tab="import"]').classList.add('active');
            document.getElementById('import-tab').classList.add('active');
            return;
        }
        // Если файл передан, используем новый метод
        this.previewImportFile(file);
        setTimeout(() => {
            if (document.getElementById('execute-import-btn') && !document.getElementById('execute-import-btn').disabled) {
                this.executeImport(file);
            }
        }, 100);
    }

    saveSettings() {
        const data = {
            settings: this.settings,
            bookmarks: this.bookmarks,
            currentChapter: this.currentChapter,
            currentPage: this.currentPage,
            bookTitle: this.bookTitle,
            bookFormat: this.bookFormat,
            readingStats: this.readingStats,
            ttsSettings: this.tts.settings,
            highlights: this.highlights,
            notes: this.notes,
            dictionary: this.dictionary,
            library: this.library.map(book => ({
                ...book,
                file: undefined // Не сохраняем файлы - они восстанавливаются из localStorage для TXT
            })),
            currentBookId: this.currentBookId,
            readingHistory: this.readingHistory,
            collections: this.collections,
            currentCollectionFilter: this.currentCollectionFilter
        };

        // Сохраняем содержимое книги для восстановления
        if (this.bookFormat === 'txt' && this.bookContent) {
            data.bookContent = this.bookContent;
        }

        localStorage.setItem('bookReaderSettings', JSON.stringify(data));
    }

    loadSettings() {
        const data = localStorage.getItem('bookReaderSettings');
        if (data) {
            const parsed = JSON.parse(data);
            this.settings = { ...this.settings, ...parsed.settings };
            this.bookmarks = parsed.bookmarks || [];
            this.currentChapter = parsed.currentChapter || 0;
            this.currentPage = parsed.currentPage || 0;
            this.bookTitle = parsed.bookTitle || '';
            this.bookFormat = parsed.bookFormat || null;
            this.readingStats = { ...this.readingStats, ...parsed.readingStats };
            this.tts.settings = { ...this.tts.settings, ...parsed.ttsSettings };
            this.highlights = parsed.highlights || [];
            this.notes = parsed.notes || [];
            this.dictionary = parsed.dictionary || [];
            this.library = parsed.library || [];
            this.currentBookId = parsed.currentBookId || null;
            this.readingHistory = parsed.readingHistory || [];
            this.collections = parsed.collections || [];
            this.currentCollectionFilter = parsed.currentCollectionFilter || null;

            // Восстанавливаем содержимое книги, если оно было сохранено
            if (parsed.bookContent && parsed.bookFormat === 'txt') {
                this.bookContent = parsed.bookContent;
                this.parseTXTBook();
                this.displayBook();
            }

            // Если была активная книга, восстанавливаем её из библиотеки
            if (parsed.currentBookId && this.library.length > 0) {
                const currentBook = this.library.find(book => book.id == parsed.currentBookId);
                if (currentBook) {
                    // Автоматически загружаем книгу из библиотеки
                    setTimeout(() => {
                        this.loadBookFromLibrary(parsed.currentBookId);
                    }, 100); // Небольшая задержка для инициализации
                }
            }

            // Применяем настройки
            this.setTheme(this.settings.theme);
            document.getElementById('font-size').value = this.settings.fontSize;
            document.getElementById('line-height').value = this.settings.lineHeight;
            document.getElementById('font-family').value = this.settings.fontFamily;
            document.getElementById('margin-width').value = this.settings.marginWidth;

            document.getElementById('font-size-value').textContent = this.settings.fontSize + 'px';
            document.getElementById('line-height-value').textContent = this.settings.lineHeight;
            document.getElementById('margin-width-value').textContent = this.settings.marginWidth + '%';

            // Применяем настройки TTS
            document.getElementById('tts-rate').value = this.tts.settings.rate;
            document.getElementById('tts-rate-value').textContent = this.tts.settings.rate + 'x';
            document.getElementById('tts-pitch').value = this.tts.settings.pitch;
            document.getElementById('tts-pitch-value').textContent = this.tts.settings.pitch;
            document.getElementById('tts-volume').value = this.tts.settings.volume;
            document.getElementById('tts-volume-value').textContent = Math.round(this.tts.settings.volume * 100) + '%';
            document.getElementById('tts-sentence-pause').value = this.tts.settings.sentencePause;
            document.getElementById('tts-sentence-pause-value').textContent = this.tts.settings.sentencePause + ' сек';
            document.getElementById('tts-sentence-mode').checked = this.tts.settings.sentenceMode;

            this.displayBookmarks();
            this.displayHighlights();
            this.displayNotes();

            // Обновляем UI настроек
            this.updateSettingsUI();
        }
    }

    showBookRestoreMessage(bookInfo) {
        const bookContent = document.getElementById('book-content');
        const formatText = bookInfo.format ? bookInfo.format.toUpperCase() : 'неизвестного формата';

        bookContent.innerHTML = `
            <div class="book-restore-message">
                <h2>Книга "${bookInfo.title}" была загружена</h2>
                <p>Формат: ${formatText}</p>
                <p>Для продолжения чтения загрузите файл книги заново.</p>
                <button id="restore-book-btn" class="btn-primary">Загрузить книгу</button>
                <p class="restore-info">Книга была сохранена, но требует повторной загрузки файла.</p>
            </div>
        `;

        // Добавляем обработчик для кнопки восстановления
        document.getElementById('restore-book-btn').addEventListener('click', () => {
            document.getElementById('book-file-input').click();
        });
    }
}

// Инициализация читалки при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    const reader = new BookReader();
});
