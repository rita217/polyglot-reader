// ============================================================
// EPUB WebView HTML Template
// Optimized for fast rendering and tap-to-read functionality
// ============================================================

export const getEpubHtml = (params: {
  epubBase64?: string;
  epubUrl?: string;
  fontSize: number;
  fontFamily: string;
  lineSpacing: number;
  theme: 'light' | 'dark' | 'sepia';
  language: string;
  showFurigana: boolean;
  showPinyin: boolean;
}) => {
  const themeStyles = {
    light: { bg: '#ffffff', text: '#1a1a1a', link: '#4F46E5' },
    dark: { bg: '#0F172A', text: '#F1F5F9', link: '#818CF8' },
    sepia: { bg: '#F5F0E8', text: '#3D2B1F', link: '#8B5E3C' },
  };

  const theme = themeStyles[params.theme];

  return `<!DOCTYPE html>
<html lang="${params.language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes">
  <meta name="theme-color" content="${theme.bg}">
  <title>PolyglotReader EPUB</title>
  <style>
    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: rgba(79,70,229,0.2);
    }
    html, body {
      margin: 0;
      padding: 0;
      background: ${theme.bg};
      color: ${theme.text};
      font-family: ${params.fontFamily === 'System' ? '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' : params.fontFamily};
      font-size: ${params.fontSize}px;
      line-height: ${params.lineSpacing};
      overflow-x: hidden;
      word-break: break-word;
      -webkit-text-size-adjust: 100%;
    }
    #reader-container {
      padding: 20px 24px 80px;
      max-width: 800px;
      margin: 0 auto;
      min-height: 100vh;
    }
    /* Text selection highlight */
    ::selection {
      background: rgba(79, 70, 229, 0.3);
    }
    /* Tappable word spans */
    .word-token {
      cursor: pointer;
      border-radius: 2px;
      transition: background 0.15s ease;
      display: inline;
    }
    .word-token:active,
    .word-token.tapped {
      background: rgba(79, 70, 229, 0.25);
    }
    .word-token.highlighted {
      background: rgba(253, 224, 71, 0.5);
      border-bottom: 2px solid #F59E0B;
    }
    /* Loading indicator */
    #loading-overlay {
      position: fixed;
      inset: 0;
      background: ${theme.bg};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      transition: opacity 0.3s ease;
    }
    #loading-overlay.hidden {
      opacity: 0;
      pointer-events: none;
    }
    .loading-spinner {
      width: 48px;
      height: 48px;
      border: 4px solid rgba(79,70,229,0.2);
      border-top-color: #4F46E5;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    .loading-text {
      margin-top: 16px;
      color: ${theme.text};
      font-size: 14px;
      opacity: 0.7;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    /* Typography */
    h1, h2, h3, h4, h5, h6 {
      color: ${theme.text};
      line-height: 1.3;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
    }
    p { margin: 0.8em 0; }
    img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
    }
    a { color: ${theme.link}; text-decoration: none; }
    /* Furigana / Ruby support */
    ruby { ruby-align: center; }
    rt {
      font-size: 0.55em;
      color: ${theme.text};
      opacity: 0.7;
      ${params.showFurigana ? '' : 'display: none;'}
    }
    /* Pinyin above Chinese characters */
    .pinyin-container {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      line-height: 1;
      margin: 0 1px;
    }
    .pinyin-text {
      font-size: 0.5em;
      color: #4F46E5;
      line-height: 1.2;
      ${params.showPinyin ? '' : 'display: none;'}
    }
    /* Selection toolbar */
    #selection-toolbar {
      position: fixed;
      bottom: -100px;
      left: 50%;
      transform: translateX(-50%);
      background: #1E293B;
      border-radius: 12px;
      padding: 8px 4px;
      display: flex;
      gap: 4px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      transition: bottom 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
      z-index: 1000;
      max-width: 95vw;
      flex-wrap: wrap;
      justify-content: center;
    }
    #selection-toolbar.visible {
      bottom: 24px;
    }
    .toolbar-btn {
      background: rgba(79,70,229,0.15);
      border: 1px solid rgba(79,70,229,0.3);
      color: #818CF8;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }
    .toolbar-btn:active {
      background: rgba(79,70,229,0.4);
      transform: scale(0.96);
    }
    /* Progress bar */
    #progress-bar {
      position: fixed;
      top: 0;
      left: 0;
      height: 3px;
      background: linear-gradient(90deg, #4F46E5, #818CF8);
      transition: width 0.3s ease;
      z-index: 100;
    }
    /* Chapter navigation */
    #chapter-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: ${theme.bg};
      border-top: 1px solid rgba(128,128,128,0.2);
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 50;
    }
    .nav-btn {
      background: rgba(79,70,229,0.1);
      border: 1px solid rgba(79,70,229,0.3);
      color: #4F46E5;
      padding: 8px 20px;
      border-radius: 8px;
      font-size: 14px;
      cursor: pointer;
    }
    .page-info {
      font-size: 13px;
      color: ${theme.text};
      opacity: 0.6;
    }
  </style>
</head>
<body>
  <div id="progress-bar" style="width: 0%"></div>
  
  <div id="loading-overlay">
    <div class="loading-spinner"></div>
    <div class="loading-text">正在加载书籍...</div>
  </div>

  <div id="reader-container"></div>

  <div id="selection-toolbar">
    <button class="toolbar-btn" onclick="handleToolbarAction('tts')">🔊 朗读</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('analyze')">🤖 AI解读</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('vocabulary')">📚 收录生词</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('note')">📝 添加笔记</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('copy')">📋 复制</button>
  </div>

  <div id="chapter-nav">
    <button class="nav-btn" onclick="navigate('prev')">◀ 上一章</button>
    <span class="page-info" id="page-info">第 1 章</span>
    <button class="nav-btn" onclick="navigate('next')">下一章 ▶</button>
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/epub.js/0.3.93/epub.min.js"></script>
  <script>
    // ============================================================
    // EPUB Reader Core Logic
    // ============================================================
    let book = null;
    let rendition = null;
    let currentCfi = null;
    let selectedText = '';
    let ttsActive = false;

    // Post message to React Native
    function postMessage(type, data) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type, ...data }));
      }
    }

    // Initialize EPUB from base64 or URL
    async function initEpub(source, savedCfi) {
      try {
        book = ePub(source);
        
        rendition = book.renderTo('reader-container', {
          width: '100%',
          flow: 'scrolled-doc',
          manager: 'continuous',
          allowScriptedContent: true,
        });

        // Apply theme
        rendition.themes.default({
          body: {
            'font-size': '${params.fontSize}px',
            'line-height': '${params.lineSpacing}',
            'color': '${theme.text}',
            'background': '${theme.bg}',
          }
        });

        // Display at saved position or start
        if (savedCfi) {
          await rendition.display(savedCfi);
        } else {
          await rendition.display();
        }

        // Book metadata
        book.loaded.metadata.then(meta => {
          postMessage('metadata', { title: meta.title, author: meta.creator });
        });

        // Navigation / TOC
        book.loaded.navigation.then(nav => {
          const toc = nav.toc.map(item => ({ label: item.label, href: item.href }));
          postMessage('toc', { toc });
        });

        // Track location changes
        rendition.on('locationChanged', (loc) => {
          currentCfi = loc.start.cfi;
          const progress = book.locations.percentageFromCfi(loc.start.cfi) || 0;
          document.getElementById('progress-bar').style.width = (progress * 100) + '%';
          postMessage('locationChanged', { cfi: currentCfi, progress });
        });

        // Text selection handling
        rendition.on('selected', (cfiRange, contents) => {
          selectedText = contents.window.getSelection().toString().trim();
          if (selectedText.length > 0) {
            showSelectionToolbar();
            postMessage('textSelected', { text: selectedText, cfi: cfiRange });
          }
        });

        // Word tap handling
        rendition.on('click', (e) => {
          const target = e.target;
          if (target && target.classList.contains('word-token')) {
            const word = target.textContent.trim();
            postMessage('wordTapped', { word, context: getWordContext(target) });
            highlightWord(target);
          }
        });

        // Hide loading overlay
        hideLoading();
        
        // Generate locations for progress tracking (background)
        book.locations.generate(1024).then(() => {
          postMessage('locationsReady', {});
        });

        // Tokenize words for tap-to-read
        tokenizeContent();

      } catch (err) {
        postMessage('error', { message: err.message });
        hideLoading();
      }
    }

    function hideLoading() {
      const overlay = document.getElementById('loading-overlay');
      if (overlay) {
        overlay.classList.add('hidden');
        setTimeout(() => overlay.remove(), 400);
      }
    }

    // Tokenize text nodes into tappable word spans
    function tokenizeContent() {
      const container = document.getElementById('reader-container');
      if (!container) return;
      
      const walker = document.createTreeWalker(
        container,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: (node) => {
            const parent = node.parentElement;
            if (!parent) return NodeFilter.FILTER_REJECT;
            const tag = parent.tagName.toLowerCase();
            if (['script', 'style', 'rt', 'rp'].includes(tag)) return NodeFilter.FILTER_REJECT;
            if (parent.classList.contains('word-token')) return NodeFilter.FILTER_REJECT;
            return node.textContent.trim().length > 0
              ? NodeFilter.FILTER_ACCEPT
              : NodeFilter.FILTER_REJECT;
          }
        }
      );

      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) textNodes.push(node);

      // Process in chunks to avoid blocking UI
      const CHUNK_SIZE = 50;
      let idx = 0;
      function processChunk() {
        const end = Math.min(idx + CHUNK_SIZE, textNodes.length);
        for (let i = idx; i < end; i++) {
          tokenizeTextNode(textNodes[i]);
        }
        idx = end;
        if (idx < textNodes.length) {
          requestAnimationFrame(processChunk);
        }
      }
      requestAnimationFrame(processChunk);
    }

    function tokenizeTextNode(textNode) {
      const text = textNode.textContent;
      const parent = textNode.parentElement;
      if (!parent || !text.trim()) return;

      // Split by CJK characters and spaces for multi-language support
      const parts = text.split(/(?<=\\S)(?=\\s)|(?<=\\s)(?=\\S)|(?<=[\\u4e00-\\u9fff\\u3040-\\u309f\\u30a0-\\u30ff\\uac00-\\ud7af])|(?=[\\u4e00-\\u9fff\\u3040-\\u309f\\u30a0-\\u30ff\\uac00-\\ud7af])/);

      const fragment = document.createDocumentFragment();
      parts.forEach(part => {
        if (!part.trim()) {
          fragment.appendChild(document.createTextNode(part));
        } else {
          const span = document.createElement('span');
          span.className = 'word-token';
          span.textContent = part;
          fragment.appendChild(span);
        }
      });
      parent.replaceChild(fragment, textNode);
    }

    function getWordContext(wordEl) {
      const parent = wordEl.closest('p, div, li, td') || wordEl.parentElement;
      return parent ? parent.textContent.trim().substring(0, 200) : '';
    }

    function highlightWord(el) {
      document.querySelectorAll('.word-token.tapped').forEach(e => e.classList.remove('tapped'));
      el.classList.add('tapped');
      setTimeout(() => el.classList.remove('tapped'), 1500);
    }

    // Selection toolbar
    function showSelectionToolbar() {
      document.getElementById('selection-toolbar').classList.add('visible');
    }

    function hideSelectionToolbar() {
      document.getElementById('selection-toolbar').classList.remove('visible');
    }

    function handleToolbarAction(action) {
      postMessage('toolbarAction', { action, text: selectedText });
      hideSelectionToolbar();
    }

    // Navigation
    function navigate(direction) {
      if (!rendition) return;
      if (direction === 'next') {
        rendition.next();
      } else {
        rendition.prev();
      }
    }

    // Receive messages from React Native
    window.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleRNMessage(msg);
      } catch (e) {}
    });

    function handleRNMessage(msg) {
      switch (msg.type) {
        case 'init':
          initEpub(msg.source, msg.savedCfi);
          break;
        case 'navigate':
          navigate(msg.direction);
          break;
        case 'goToCfi':
          if (rendition) rendition.display(msg.cfi);
          break;
        case 'updateTheme':
          if (rendition) {
            rendition.themes.default({
              body: {
                'font-size': msg.fontSize + 'px',
                'line-height': msg.lineSpacing,
                'color': msg.textColor,
                'background': msg.bgColor,
              }
            });
          }
          break;
        case 'tts':
          handleTTS(msg.text);
          break;
        case 'hideToolbar':
          hideSelectionToolbar();
          break;
      }
    }

    // TTS via Web Speech API
    function handleTTS(text) {
      if (!text) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = '${params.language}';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }

    // Hide toolbar on outside tap
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#selection-toolbar') && !e.target.classList.contains('word-token')) {
        hideSelectionToolbar();
      }
    });

    // Scroll progress update
    window.addEventListener('scroll', () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      document.getElementById('progress-bar').style.width = progress + '%';
    });
  </script>
</body>
</html>`;
};

// ============================================================
// PDF WebView HTML Template
// Uses PDF.js for fast, optimized rendering
// ============================================================
export const getPdfHtml = (params: {
  pdfBase64?: string;
  pdfUrl?: string;
  fontSize: number;
  theme: 'light' | 'dark' | 'sepia';
  language: string;
  initialPage?: number;
}) => {
  const themeStyles = {
    light: { bg: '#f0f0f0', canvas: '#ffffff', text: '#1a1a1a' },
    dark: { bg: '#0F172A', canvas: '#1E293B', text: '#F1F5F9' },
    sepia: { bg: '#E8E0D0', canvas: '#F5F0E8', text: '#3D2B1F' },
  };
  const theme = themeStyles[params.theme];

  return `<!DOCTYPE html>
<html lang="${params.language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes">
  <title>PolyglotReader PDF</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: ${theme.bg};
      overflow-x: hidden;
      touch-action: pan-y pinch-zoom;
    }
    #loading-overlay {
      position: fixed;
      inset: 0;
      background: ${theme.bg};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      transition: opacity 0.3s ease;
    }
    #loading-overlay.hidden { opacity: 0; pointer-events: none; }
    .loading-spinner {
      width: 48px; height: 48px;
      border: 4px solid rgba(79,70,229,0.2);
      border-top-color: #4F46E5;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    .loading-text { margin-top: 16px; color: ${theme.text}; font-size: 14px; opacity: 0.7; }
    @keyframes spin { to { transform: rotate(360deg); } }
    #pdf-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 16px 8px 100px;
      gap: 16px;
    }
    .pdf-page-wrapper {
      position: relative;
      box-shadow: 0 4px 20px rgba(0,0,0,0.2);
      border-radius: 4px;
      overflow: hidden;
      background: ${theme.canvas};
    }
    canvas {
      display: block;
      max-width: 100%;
    }
    .text-layer {
      position: absolute;
      inset: 0;
      overflow: hidden;
      opacity: 0.3;
      line-height: 1;
      pointer-events: auto;
    }
    .text-layer span {
      color: transparent;
      position: absolute;
      white-space: pre;
      cursor: text;
      transform-origin: 0% 0%;
    }
    .text-layer span.word-token {
      cursor: pointer;
      border-radius: 2px;
    }
    .text-layer span.word-token:active {
      background: rgba(79, 70, 229, 0.3) !important;
      color: transparent !important;
    }
    #progress-bar {
      position: fixed; top: 0; left: 0;
      height: 3px;
      background: linear-gradient(90deg, #4F46E5, #818CF8);
      transition: width 0.3s ease;
      z-index: 100;
    }
    #page-nav {
      position: fixed; bottom: 0; left: 0; right: 0;
      background: ${theme.bg};
      border-top: 1px solid rgba(128,128,128,0.2);
      padding: 10px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
      z-index: 50;
    }
    .nav-btn {
      background: rgba(79,70,229,0.1);
      border: 1px solid rgba(79,70,229,0.3);
      color: #4F46E5;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 14px;
      cursor: pointer;
      flex-shrink: 0;
    }
    #page-slider { flex: 1; accent-color: #4F46E5; }
    .page-info { font-size: 13px; color: ${theme.text}; opacity: 0.7; flex-shrink: 0; min-width: 60px; text-align: center; }
    #selection-toolbar {
      position: fixed;
      bottom: -100px;
      left: 50%;
      transform: translateX(-50%);
      background: #1E293B;
      border-radius: 12px;
      padding: 8px 4px;
      display: flex;
      gap: 4px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      transition: bottom 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
      z-index: 1000;
      flex-wrap: wrap;
      justify-content: center;
      max-width: 95vw;
    }
    #selection-toolbar.visible { bottom: 70px; }
    .toolbar-btn {
      background: rgba(79,70,229,0.15);
      border: 1px solid rgba(79,70,229,0.3);
      color: #818CF8;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;
      white-space: nowrap;
    }
    .toolbar-btn:active { background: rgba(79,70,229,0.4); }
  </style>
</head>
<body>
  <div id="progress-bar" style="width:0%"></div>
  <div id="loading-overlay">
    <div class="loading-spinner"></div>
    <div class="loading-text">正在加载 PDF...</div>
  </div>
  <div id="pdf-container"></div>
  <div id="selection-toolbar">
    <button class="toolbar-btn" onclick="handleToolbarAction('tts')">🔊 朗读</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('analyze')">🤖 AI解读</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('vocabulary')">📚 收录生词</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('note')">📝 添加笔记</button>
    <button class="toolbar-btn" onclick="handleToolbarAction('copy')">📋 复制</button>
  </div>
  <div id="page-nav">
    <button class="nav-btn" onclick="goToPage(currentPage - 1)">◀</button>
    <input type="range" id="page-slider" min="1" max="1" value="1" oninput="goToPage(parseInt(this.value))">
    <span class="page-info" id="page-info">1 / 1</span>
    <button class="nav-btn" onclick="goToPage(currentPage + 1)">▶</button>
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    let pdfDoc = null;
    let currentPage = ${params.initialPage || 1};
    let totalPages = 0;
    let selectedText = '';
    let renderQueue = [];
    let isRendering = false;
    const RENDER_AHEAD = 2; // Pre-render pages ahead

    function postMessage(type, data) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type, ...data }));
      }
    }

    async function loadPDF(source) {
      try {
        const loadingTask = pdfjsLib.getDocument({ data: source, cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/', cMapPacked: true });
        pdfDoc = await loadingTask.promise;
        totalPages = pdfDoc.numPages;

        document.getElementById('page-slider').max = totalPages;
        document.getElementById('page-slider').value = currentPage;
        updatePageInfo();

        hideLoading();
        postMessage('pdfLoaded', { totalPages });

        // Render initial page and pre-render ahead
        await renderPage(currentPage);
        preRenderPages();
      } catch (err) {
        postMessage('error', { message: err.message });
        hideLoading();
      }
    }

    function hideLoading() {
      const overlay = document.getElementById('loading-overlay');
      if (overlay) {
        overlay.classList.add('hidden');
        setTimeout(() => overlay.remove(), 400);
      }
    }

    const pageCache = new Map();

    async function renderPage(pageNum) {
      if (pageNum < 1 || pageNum > totalPages) return;
      if (pageCache.has(pageNum)) {
        scrollToPage(pageNum);
        return;
      }

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: getOptimalScale(page) });

      const wrapper = document.createElement('div');
      wrapper.className = 'pdf-page-wrapper';
      wrapper.id = 'page-' + pageNum;
      wrapper.style.width = viewport.width + 'px';

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = '100%';

      const ctx = canvas.getContext('2d', { alpha: false });
      wrapper.appendChild(canvas);

      // Text layer for selection
      const textLayerDiv = document.createElement('div');
      textLayerDiv.className = 'text-layer';
      textLayerDiv.style.width = viewport.width + 'px';
      textLayerDiv.style.height = viewport.height + 'px';
      wrapper.appendChild(textLayerDiv);

      document.getElementById('pdf-container').appendChild(wrapper);

      // Render canvas
      await page.render({ canvasContext: ctx, viewport }).promise;

      // Render text layer
      const textContent = await page.getTextContent();
      pdfjsLib.renderTextLayer({
        textContent,
        container: textLayerDiv,
        viewport,
        textDivs: [],
      });

      // Make text spans tappable
      setTimeout(() => makeTextTappable(textLayerDiv, pageNum), 200);

      pageCache.set(pageNum, true);
    }

    function getOptimalScale(page) {
      const viewport = page.getViewport({ scale: 1 });
      const screenWidth = window.innerWidth - 16;
      return (screenWidth / viewport.width) * window.devicePixelRatio;
    }

    function makeTextTappable(container, pageNum) {
      container.querySelectorAll('span').forEach(span => {
        span.classList.add('word-token');
        span.addEventListener('click', (e) => {
          e.stopPropagation();
          const word = span.textContent.trim();
          if (word) {
            postMessage('wordTapped', { word, pageNumber: pageNum, context: getSpanContext(span) });
          }
        });
      });
    }

    function getSpanContext(span) {
      const parent = span.closest('.text-layer');
      if (!parent) return '';
      return Array.from(parent.querySelectorAll('span'))
        .map(s => s.textContent)
        .join(' ')
        .trim()
        .substring(0, 200);
    }

    function preRenderPages() {
      for (let i = 1; i <= Math.min(RENDER_AHEAD, totalPages); i++) {
        if (!pageCache.has(currentPage + i)) {
          renderPage(currentPage + i);
        }
      }
    }

    async function goToPage(pageNum) {
      if (pageNum < 1 || pageNum > totalPages) return;
      currentPage = pageNum;
      document.getElementById('page-slider').value = pageNum;
      updatePageInfo();

      if (!pageCache.has(pageNum)) {
        await renderPage(pageNum);
      }
      scrollToPage(pageNum);
      preRenderPages();

      const progress = ((pageNum - 1) / (totalPages - 1)) * 100;
      document.getElementById('progress-bar').style.width = progress + '%';
      postMessage('pageChanged', { page: pageNum, totalPages, progress: progress / 100 });
    }

    function scrollToPage(pageNum) {
      const el = document.getElementById('page-' + pageNum);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function updatePageInfo() {
      document.getElementById('page-info').textContent = currentPage + ' / ' + totalPages;
    }

    // Text selection
    document.addEventListener('selectionchange', () => {
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0) {
        selectedText = sel.toString().trim();
        showSelectionToolbar();
        postMessage('textSelected', { text: selectedText, pageNumber: currentPage });
      }
    });

    function showSelectionToolbar() {
      document.getElementById('selection-toolbar').classList.add('visible');
    }

    function hideSelectionToolbar() {
      document.getElementById('selection-toolbar').classList.remove('visible');
    }

    function handleToolbarAction(action) {
      postMessage('toolbarAction', { action, text: selectedText, pageNumber: currentPage });
      hideSelectionToolbar();
    }

    // Messages from React Native
    window.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(event.data);
        switch (msg.type) {
          case 'init':
            loadPDF(msg.source);
            break;
          case 'goToPage':
            goToPage(msg.page);
            break;
          case 'tts':
            speakText(msg.text);
            break;
        }
      } catch (e) {}
    });

    function speakText(text) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = '${params.language}';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#selection-toolbar') && !e.target.classList.contains('word-token')) {
        hideSelectionToolbar();
      }
    });
  </script>
</body>
</html>`;
};
