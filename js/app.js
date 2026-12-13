(function () {
  'use strict';

  const DEFAULT_STATE = Object.freeze({
    type: 'url',
    vcardVer: '3.0',
    fbMode: 'url',
    twMode: 'url',
    wifiHidden: false,
    colorMode: 'solid',
    fgColor: '#000000',
    bgColor: '#ffffff',
    gradType: 'linear',
    gradDir: 'tb',
    gradStart: '#ff7e33',
    gradEnd: '#1b1464',
    customEyeColor: false,
    eyeFrameColor: '#000000',
    eyeBallColor: '#000000',
    transparentBg: false,
    bodyShape: 'square',
    eyeFrameShape: 'frame0',
    eyeBallShape: 'ball0',
    logo: null,
    logoId: null,
    logoName: '',
    logoRemoveBg: false,
    logoSize: 0.18,
    margin: 4,
    quality: 2048,
    format: 'png',
    ecLevel: 'H'
  });

  const state = { ...DEFAULT_STATE };

  const previewCanvas = document.getElementById('qr-preview');
  const exportCanvas = document.getElementById('qr-canvas');
  const versionBadge = document.getElementById('qr-version-badge');
  const emptyNote = document.getElementById('qr-empty-note');
  const contrastWarn = document.getElementById('contrast-warn');
  const canvasWrap = document.getElementById('qr-canvas-wrap');

  /* ── Priority-Deferred Background Image Loader (Fast Fade-In) ── */
  (function initBackgroundLoader() {
    const scene = document.getElementById('scene');
    const bgArt = document.getElementById('bg-art');
    if (!scene || !bgArt) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const reveal = () => scene.classList.add('art-ready');
      bgArt.addEventListener('load', () => {
        if (typeof bgArt.decode === 'function') {
          bgArt.decode().then(reveal).catch(reveal);
        } else {
          reveal();
        }
      }, { once: true });
      bgArt.src = 'assets/bg/background.webp';
      if (bgArt.complete && bgArt.naturalWidth > 0) reveal();
    }));
  })();

  /* ── Range Slider Progress Fill ── */
  function updateSliderFill(slider) {
    const min = parseFloat(slider.min) || 0;
    const max = parseFloat(slider.max) || 100;
    const val = parseFloat(slider.value) || 0;
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    slider.style.setProperty('--progress', `${pct}%`);
  }

  /* ── Sliding Pill Tracks ── */
  function moveSlidingPill(track, targetBtn) {
    const pill = track.querySelector('.sliding-pill');
    if (!pill || !targetBtn) return;
    track.querySelectorAll('.sliding-tab-btn').forEach((b) => b.classList.remove('is-selected'));
    targetBtn.classList.add('is-selected');
    pill.style.width = `${targetBtn.offsetWidth}px`;
    pill.style.transform = `translateX(${targetBtn.offsetLeft}px)`;
  }

  function repositionSlidingPills() {
    document.querySelectorAll('[data-sliding-group]').forEach((track) => {
      const active = track.querySelector('.sliding-tab-btn.is-selected') || track.querySelector('.sliding-tab-btn');
      if (active) moveSlidingPill(track, active);
    });
  }

  /* ── Escaping & Payload Builders ── */
  function wifiEsc(s) {
    return String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/:/g, '\\:');
  }

  function vcardEsc(s) {
    return String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  function formatIcalDate(dtLocal) {
    if (!dtLocal) return '';
    return dtLocal.replace(/[-:]/g, '') + '00';
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function buildPayload() {
    switch (state.type) {
      case 'url':
        return val('url-input');
      case 'text':
        return (document.getElementById('text-input') || {}).value || '';
      case 'email': {
        const to = val('email-to');
        if (!to) return '';
        const params = new URLSearchParams();
        const sub = val('email-subject');
        const body = (document.getElementById('email-body') || {}).value.trim();
        if (sub) params.set('subject', sub);
        if (body) params.set('body', body);
        const q = params.toString();
        return `mailto:${to}${q ? '?' + q : ''}`;
      }
      case 'phone': {
        const p = val('phone-input');
        return p ? `tel:${p.replace(/\s+/g, '')}` : '';
      }
      case 'sms': {
        const num = val('sms-phone').replace(/\s+/g, '');
        const msg = (document.getElementById('sms-message') || {}).value.trim();
        if (!num && !msg) return '';
        return `SMSTO:${num}:${msg}`;
      }
      case 'whatsapp': {
        const digits = val('wa-phone').replace(/[^0-9]/g, '');
        if (!digits) return '';
        const msg = (document.getElementById('wa-message') || {}).value.trim();
        return msg ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/${digits}`;
      }
      case 'wifi': {
        const ssid = val('wifi-ssid');
        if (!ssid) return '';
        const pass = (document.getElementById('wifi-pass') || {}).value || '';
        const enc = val('wifi-enc') || 'nopass';
        const hid = state.wifiHidden ? 'true' : 'false';
        return `WIFI:T:${enc};S:${wifiEsc(ssid)};P:${wifiEsc(pass)};H:${hid};;`;
      }
      case 'location': {
        const u = val('loc-url');
        if (u) return u;
        const lat = val('loc-lat');
        const lng = val('loc-lng');
        if (!lat || !lng) return '';
        return `geo:${lat},${lng}`;
      }
      case 'vcard': {
        const first = val('vcard-first');
        const last = val('vcard-last');
        const org = val('vcard-org');
        const title = val('vcard-title');
        const mobile = val('vcard-phone');
        const work = val('vcard-work-phone');
        const email = val('vcard-email');
        const url = val('vcard-url');
        const street = val('vcard-address');
        const city = val('vcard-city');
        const zip = val('vcard-zip');
        const country = val('vcard-country');
        if (!first && !last && !org && !mobile && !work && !email && !street) return '';

        const full = [first, last].filter(Boolean).join(' ') || org;
        const lines = ['BEGIN:VCARD', `VERSION:${state.vcardVer}`];
        lines.push(`N:${vcardEsc(last)};${vcardEsc(first)};;;`);
        lines.push(`FN:${vcardEsc(full)}`);
        if (org) lines.push(`ORG:${vcardEsc(org)}`);
        if (title) lines.push(`TITLE:${vcardEsc(title)}`);
        if (mobile) lines.push(state.vcardVer === '2.1' ? `TEL;CELL:${vcardEsc(mobile)}` : `TEL;TYPE=CELL:${vcardEsc(mobile)}`);
        if (work) lines.push(state.vcardVer === '2.1' ? `TEL;WORK:${vcardEsc(work)}` : `TEL;TYPE=WORK:${vcardEsc(work)}`);
        if (email) lines.push(state.vcardVer === '2.1' ? `EMAIL;INTERNET:${vcardEsc(email)}` : `EMAIL;TYPE=INTERNET:${vcardEsc(email)}`);
        if (url) lines.push(`URL:${vcardEsc(url)}`);
        if (street || city || zip || country) {
          const adr = `;;${vcardEsc(street)};${vcardEsc(city)};;${vcardEsc(zip)};${vcardEsc(country)}`;
          lines.push(state.vcardVer === '2.1' ? `ADR;HOME:${adr}` : `ADR;TYPE=HOME:${adr}`);
        }
        lines.push('END:VCARD');
        return lines.join('\r\n');
      }
      case 'mecard': {
        const first = val('me-first');
        const last = val('me-last');
        const phone = val('me-phone');
        const email = val('me-email');
        const url = val('me-url');
        const bday = val('me-bday').replace(/-/g, '');
        const addr = val('me-address');
        const note = val('me-note');
        if (!first && !last && !phone && !email) return '';
        const parts = ['MECARD:'];
        if (first || last) parts.push(`N:${[last, first].filter(Boolean).join(',')};`);
        if (phone) parts.push(`TEL:${phone};`);
        if (email) parts.push(`EMAIL:${email};`);
        if (url) parts.push(`URL:${url};`);
        if (bday) parts.push(`BDAY:${bday};`);
        if (addr) parts.push(`ADR:${addr};`);
        if (note) parts.push(`NOTE:${note};`);
        parts.push(';');
        return parts.join('');
      }
      case 'event': {
        const title = val('evt-title');
        const loc = val('evt-loc');
        const start = formatIcalDate(val('evt-start'));
        const end = formatIcalDate(val('evt-end'));
        if (!title) return '';
        const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `SUMMARY:${vcardEsc(title)}`];
        if (loc) lines.push(`LOCATION:${vcardEsc(loc)}`);
        if (start) lines.push(`DTSTART:${start}`);
        if (end) lines.push(`DTEND:${end}`);
        lines.push('END:VEVENT', 'END:VCALENDAR');
        return lines.join('\r\n');
      }
      case 'facebook': {
        const u = val('fb-input');
        if (!u) return '';
        return state.fbMode === 'share'
          ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`
          : u;
      }
      case 'twitter': {
        if (state.twMode === 'tweet') {
          const t = (document.getElementById('tw-text') || {}).value.trim();
          return t ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}` : '';
        }
        return val('tw-url');
      }
      case 'youtube':
        return val('yt-input');
      case 'crypto': {
        const coin = val('crypto-coin') || 'bitcoin';
        const addr = val('crypto-addr');
        const amt = val('crypto-amt');
        if (!addr) return '';
        return amt ? `${coin}:${addr}?amount=${encodeURIComponent(amt)}` : `${coin}:${addr}`;
      }
      default:
        return '';
    }
  }

  /* ── Contrast Calculation ── */
  function normalizeHex(valStr) {
    let h = String(valStr || '').trim();
    if (!h.startsWith('#')) h = '#' + h;
    if (/^#[0-9a-fA-F]{3}$/.test(h)) {
      h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    }
    return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toLowerCase() : null;
  }

  function luminance(hex) {
    const h = normalizeHex(hex) || '#000000';
    const r = parseInt(h.slice(1, 3), 16);
    const g = parseInt(h.slice(3, 5), 16);
    const b = parseInt(h.slice(5, 7), 16);
    const lin = (x) => {
      const s = x / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function contrastRatio(c1, c2) {
    const l1 = luminance(c1);
    const l2 = luminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function checkContrast() {
    if (state.transparentBg) {
      contrastWarn.classList.remove('visible');
      return;
    }
    const bg = state.bgColor;
    const fgColors = state.colorMode === 'solid'
      ? [state.fgColor]
      : [state.gradStart, state.gradEnd];
    if (state.customEyeColor) {
      fgColors.push(state.eyeFrameColor, state.eyeBallColor);
    }
    const minRatio = Math.min(...fgColors.map((c) => contrastRatio(c, bg)));
    contrastWarn.classList.toggle('visible', minRatio < 3.0);
  }

  /* ── Matrix & Preview Rendering ── */
  function getMatrixForCurrentState() {
    const payload = buildPayload();
    if (!payload) return { status: 'empty', payload: '' };
    const requestedEC = state.logo ? 'H' : state.ecLevel;
    const matrix = QREngine.generate(payload, requestedEC);
    if (!matrix) return { status: 'overflow', payload };
    return { status: 'ok', payload, matrix };
  }

  let renderTimer = null;
  function renderPreview() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(async () => {
      const result = getMatrixForCurrentState();
      const ctx = previewCanvas.getContext('2d');

      if (result.status !== 'ok') {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssSize = window.innerWidth <= 960 ? 185 : 280;
        previewCanvas.width = cssSize * dpr;
        previewCanvas.height = cssSize * dpr;
        ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        versionBadge.textContent = result.status === 'overflow' ? 'TOO LONG' : 'EMPTY';
        emptyNote.textContent = result.status === 'overflow'
          ? 'Payload exceeds QR code max capacity (2,953 bytes).'
          : 'Enter content to generate your QR code.';
        emptyNote.classList.add('visible');
        checkContrast();
        return;
      }

      emptyNote.classList.remove('visible');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSize = window.innerWidth <= 960 ? 185 : 280;
      const renderPx = Math.max(360, Math.round(cssSize * dpr));

      canvasWrap.classList.toggle('is-transparent', Boolean(state.transparentBg));
      canvasWrap.style.backgroundColor = state.transparentBg ? '' : state.bgColor;
      canvasWrap.classList.remove('qr-flash');
      void canvasWrap.offsetWidth;
      canvasWrap.classList.add('qr-flash');

      await QRShapes.renderCanvas(previewCanvas, result.matrix, state, renderPx, {
        transparent: state.transparentBg
      });
      versionBadge.textContent = `V${result.matrix.version} · ${result.matrix.count}×${result.matrix.count}`;
      checkContrast();
    }, 60);
  }

  /* ── Exports ── */
  function getExportFilename(ext) {
    const raw = val('export-filename').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    return `${raw || 'qr-wiz'}.${ext}`;
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  async function doDownload() {
    const result = getMatrixForCurrentState();
    if (result.status !== 'ok') {
      showToast(result.status === 'overflow' ? 'Payload too long for QR' : 'Enter content first');
      return;
    }

    const fmt = state.format;
    const filename = getExportFilename(fmt);

    if (fmt === 'svg') {
      const svg = QRShapes.renderSvg(result.matrix, state);
      triggerBlobDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), filename);
      showToast('SVG downloaded!');
      return;
    }

    if (fmt === 'eps') {
      const eps = await QRShapes.renderEps(result.matrix, state);
      triggerBlobDownload(new Blob([eps], { type: 'application/postscript' }), filename);
      showToast('EPS downloaded!');
      return;
    }

    if (fmt === 'pdf') {
      await QRShapes.renderCanvas(exportCanvas, result.matrix, state, state.quality, { transparent: false });
      const jpegUrl = exportCanvas.toDataURL('image/jpeg', 0.96);
      const pdfBlob = QRShapes.buildPdfFromJpegDataUrl(jpegUrl, state.quality);
      triggerBlobDownload(pdfBlob, filename);
      showToast('PDF downloaded!');
      return;
    }

    const isTransparent = (fmt === 'png' || fmt === 'webp') && state.transparentBg;
    await QRShapes.renderCanvas(exportCanvas, result.matrix, state, state.quality, { transparent: isTransparent });

    const mime = fmt === 'png' ? 'image/png' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';
    const qualityArg = fmt === 'png' ? undefined : 0.96;
    exportCanvas.toBlob((blob) => {
      if (!blob) {
        showToast('Export failed');
        return;
      }
      triggerBlobDownload(blob, filename);
      showToast(`${fmt.toUpperCase()} downloaded!`);
    }, mime, qualityArg);
  }

  async function copyImageToClipboard() {
    const result = getMatrixForCurrentState();
    if (result.status !== 'ok') {
      showToast('Enter content first');
      return;
    }
    try {
      await QRShapes.renderCanvas(exportCanvas, result.matrix, state, Math.min(state.quality, 2048), {
        transparent: state.transparentBg
      });
      const blob = await new Promise((resolve) => exportCanvas.toBlob(resolve, 'image/png'));
      if (!blob || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('Clipboard image copy unavailable');
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('PNG copied to clipboard!');
    } catch (_) {
      showToast('Clipboard image copy not supported here — use Download');
    }
  }

  /* ── Toast ── */
  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById('copy-toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  /* ── Color Sync Wiring (Fixed: updates on both input & change + HEX sync) ── */
  const colorBindings = [
    { stateKey: 'fgColor', pickerId: 'color-fg', hexId: 'hex-fg' },
    { stateKey: 'bgColor', pickerId: 'color-bg', hexId: 'hex-bg' },
    { stateKey: 'gradStart', pickerId: 'grad-start', hexId: 'hex-grad-start' },
    { stateKey: 'gradEnd', pickerId: 'grad-end', hexId: 'hex-grad-end' },
    { stateKey: 'eyeFrameColor', pickerId: 'eye-frame-color', hexId: 'hex-eye-frame' },
    { stateKey: 'eyeBallColor', pickerId: 'eye-ball-color', hexId: 'hex-eye-ball' }
  ];

  function applyColorValue(stateKey, hexStr, skipRender = false) {
    const norm = normalizeHex(hexStr);
    if (!norm) return;
    state[stateKey] = norm;
    const binding = colorBindings.find((b) => b.stateKey === stateKey);
    if (binding) {
      const picker = document.getElementById(binding.pickerId);
      const hexInput = document.getElementById(binding.hexId);
      const swatch = document.querySelector(`[data-swatch-for="${binding.pickerId}"]`);
      if (picker) picker.value = norm;
      if (hexInput) hexInput.value = norm.toUpperCase();
      if (swatch) swatch.style.background = norm;
    }
    if (!skipRender) renderPreview();
  }

  colorBindings.forEach(({ stateKey, pickerId, hexId }) => {
    const picker = document.getElementById(pickerId);
    const hexInput = document.getElementById(hexId);
    const onPickerUpdate = (e) => applyColorValue(stateKey, e.target.value);
    picker.addEventListener('input', onPickerUpdate);
    picker.addEventListener('change', onPickerUpdate);

    hexInput.addEventListener('input', (e) => {
      const norm = normalizeHex(e.target.value);
      if (norm) applyColorValue(stateKey, norm);
    });
    hexInput.addEventListener('blur', () => {
      hexInput.value = state[stateKey].toUpperCase();
    });
  });

  /* ── Toggle Switch Helper ── */
  function setToggle(btn, on) {
    btn.classList.toggle('on', Boolean(on));
    btn.setAttribute('aria-checked', String(Boolean(on)));
  }

  /* ── Populate Shape Grids, Preset Logos & Templates ── */
  function populateDesignGrids() {
    const buildGrid = (gridId, list, category, stateKey) => {
      const container = document.getElementById(gridId);
      container.innerHTML = '';
      list.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shape-btn' + (state[stateKey] === item.id ? ' active' : '');
        btn.dataset.shapeId = item.id;
        btn.innerHTML = `${QRShapes.renderShapeThumbnailSvg(category, item.id)}<span>${item.label}</span>`;
        btn.addEventListener('click', () => {
          state[stateKey] = item.id;
          container.querySelectorAll('.shape-btn').forEach((b) => b.classList.toggle('active', b === btn));
          renderPreview();
        });
        container.appendChild(btn);
      });
    };

    buildGrid('grid-body', QRShapes.BODY_SHAPES, 'body', 'bodyShape');
    buildGrid('grid-frame', QRShapes.EYE_FRAME_SHAPES, 'frame', 'eyeFrameShape');
    buildGrid('grid-ball', QRShapes.EYE_BALL_SHAPES, 'ball', 'eyeBallShape');
  }

  function setActiveLogo(src, name, logoId = null) {
    state.logo = src;
    state.logoId = logoId;
    state.logoName = name;
    document.getElementById('logo-thumb').src = src;
    document.getElementById('logo-filename').textContent = name;
    document.getElementById('logo-preview-row').classList.add('visible');
    state.ecLevel = 'H';
    document.getElementById('ec-level').value = 'H';
    document.querySelectorAll('.preset-logo-btn').forEach((b) => {
      b.classList.toggle('active', Boolean(logoId && b.dataset.logoId === logoId));
    });
  }

  function clearLogo() {
    state.logo = null;
    state.logoId = null;
    state.logoName = '';
    document.getElementById('logo-file').value = '';
    document.getElementById('logo-preview-row').classList.remove('visible');
    document.querySelectorAll('.preset-logo-btn').forEach((b) => b.classList.remove('active'));
  }

  function populatePresetLogos() {
    const grid = document.getElementById('preset-logo-grid');
    grid.innerHTML = '';
    QRPresets.PRESET_LOGOS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-logo-btn';
      btn.dataset.logoId = item.id;
      btn.title = item.name;
      btn.setAttribute('aria-label', item.name);
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.name;
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        if (state.logoId === item.id) {
          clearLogo();
        } else {
          setActiveLogo(item.src, `${item.name} (Preset)`, item.id);
        }
        renderPreview();
      });
      grid.appendChild(btn);
    });
  }

  function syncUiToState() {
    colorBindings.forEach(({ stateKey }) => applyColorValue(stateKey, state[stateKey], true));

    // Color mode track
    const colorTrack = document.getElementById('color-mode-track');
    const modeBtn = colorTrack.querySelector(`[data-mode="${state.colorMode}"]`);
    if (modeBtn) moveSlidingPill(colorTrack, modeBtn);
    document.getElementById('section-solid').style.display = state.colorMode === 'solid' ? 'block' : 'none';
    document.getElementById('section-gradient').style.display = state.colorMode === 'gradient' ? 'block' : 'none';

    document.getElementById('grad-type').value = state.gradType;
    document.getElementById('grad-dir').value = state.gradDir;
    document.getElementById('grad-dir-wrap').style.display = state.gradType === 'linear' ? 'block' : 'none';

    setToggle(document.getElementById('toggle-custom-eye'), state.customEyeColor);
    document.getElementById('custom-eye-box').style.display = state.customEyeColor ? 'block' : 'none';
    setToggle(document.getElementById('toggle-trans-bg'), state.transparentBg);
    setToggle(document.getElementById('toggle-logo-rmbg'), state.logoRemoveBg);
    setToggle(document.getElementById('wifi-hidden'), state.wifiHidden);

    document.querySelectorAll('#grid-body .shape-btn').forEach((b) => b.classList.toggle('active', b.dataset.shapeId === state.bodyShape));
    document.querySelectorAll('#grid-frame .shape-btn').forEach((b) => b.classList.toggle('active', b.dataset.shapeId === state.eyeFrameShape));
    document.querySelectorAll('#grid-ball .shape-btn').forEach((b) => b.classList.toggle('active', b.dataset.shapeId === state.eyeBallShape));

    const logoRange = document.getElementById('logo-size-range');
    logoRange.value = Math.round(state.logoSize * 100);
    document.getElementById('logo-size-label').textContent = `${logoRange.value}%`;
    updateSliderFill(logoRange);

    const qRange = document.getElementById('quality-range');
    qRange.value = state.quality;
    document.getElementById('quality-val-label').textContent = `${state.quality} × ${state.quality} px`;
    updateSliderFill(qRange);
    document.querySelectorAll('.q-preset-btn').forEach((b) => {
      const on = parseInt(b.dataset.q, 10) === state.quality;
      b.classList.toggle('btn-active', on);
      b.classList.toggle('btn-passive', !on);
    });

    document.querySelectorAll('.download-fmt-btn').forEach((b) => {
      const on = b.dataset.fmt === state.format;
      b.classList.toggle('btn-active', on);
      b.classList.toggle('btn-passive', !on);
    });

    const mRange = document.getElementById('margin-range');
    mRange.value = state.margin;
    document.getElementById('margin-val-label').textContent = state.margin;
    updateSliderFill(mRange);
    document.getElementById('ec-level').value = state.ecLevel;
  }

  function applyTemplate(tpl) {
    const cfg = tpl.config;
    state.colorMode = cfg.colorMode || 'solid';
    state.fgColor = cfg.fgColor || '#000000';
    state.bgColor = cfg.bgColor || cfg.gradBg || '#ffffff';
    state.gradType = cfg.gradType || 'linear';
    state.gradDir = cfg.gradDir || 'tb';
    state.gradStart = cfg.gradStart || '#ff7e33';
    state.gradEnd = cfg.gradEnd || '#1b1464';
    state.customEyeColor = Boolean(cfg.customEyeColor);
    state.eyeFrameColor = cfg.eyeFrameColor || state.fgColor;
    state.eyeBallColor = cfg.eyeBallColor || state.fgColor;
    state.bodyShape = cfg.bodyShape || 'square';
    state.eyeFrameShape = cfg.eyeFrameShape || 'frame0';
    state.eyeBallShape = cfg.eyeBallShape || 'ball0';
    state.logoRemoveBg = Boolean(cfg.logoRemoveBg);

    if (cfg.logoId && QRPresets.LOGO_MAP.has(cfg.logoId)) {
      const icon = QRPresets.LOGO_MAP.get(cfg.logoId);
      setActiveLogo(icon.src, `${icon.name} (Preset)`, icon.id);
    } else {
      clearLogo();
    }

    syncUiToState();
    renderPreview();
    closeTemplatesModal();
    showToast(`Applied "${tpl.name}" template`);
  }

  function populateTemplates() {
    const grid = document.getElementById('template-grid');
    grid.innerHTML = '';
    QRPresets.TEMPLATES.forEach((tpl) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'btn-passive template-card';
      const c1 = tpl.config.colorMode === 'gradient' ? tpl.config.gradStart : tpl.config.fgColor;
      const c2 = tpl.config.colorMode === 'gradient' ? tpl.config.gradEnd : (tpl.config.eyeFrameColor || tpl.config.fgColor);
      const c3 = tpl.config.bgColor || tpl.config.gradBg || '#ffffff';
      card.innerHTML = `
        <div class="template-swatches">
          <span class="template-swatch-dot" style="background:${c1}"></span>
          <span class="template-swatch-dot" style="background:${c2}"></span>
          <span class="template-swatch-dot" style="background:${c3}"></span>
        </div>
        <div class="template-name">${tpl.name}</div>
        <div class="template-desc">${tpl.desc}</div>
      `;
      card.addEventListener('click', () => applyTemplate(tpl));
      grid.appendChild(card);
    });
  }

  /* ── Templates Modal ── */
  const templatesModal = document.getElementById('templates-modal');
  function openTemplatesModal() {
    templatesModal.classList.add('open');
    templatesModal.setAttribute('aria-hidden', 'false');
  }
  function closeTemplatesModal() {
    templatesModal.classList.remove('open');
    templatesModal.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('btn-open-templates').addEventListener('click', openTemplatesModal);
  document.getElementById('btn-close-templates').addEventListener('click', closeTemplatesModal);
  document.getElementById('templates-backdrop').addEventListener('click', closeTemplatesModal);

  /* ── Content Tabs & Form Listeners ── */
  document.querySelectorAll('.type-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.type = tab.dataset.type;
      document.querySelectorAll('.type-tab').forEach((t) => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.classList.toggle('btn-active', on);
        t.classList.toggle('btn-passive', !on);
      });
      document.querySelectorAll('.type-form').forEach((f) => f.classList.toggle('active', f.id === `form-${state.type}`));
      renderPreview();
    });
  });

  document.querySelectorAll('.type-form input, .type-form textarea, .type-form select').forEach((el) => {
    el.addEventListener('input', renderPreview);
    el.addEventListener('change', renderPreview);
  });

  document.getElementById('text-input').addEventListener('input', function () {
    const len = this.value.length;
    document.getElementById('text-char-count').textContent = `${len} chars`;
    const hint = document.getElementById('text-density-hint');
    if (len > 1800) hint.textContent = `Dense payload (${len} chars) — using direct matrix encoding up to 2,953 bytes.`;
    else if (len > 400) hint.textContent = `${len} chars — crisp matrix scaling active.`;
    else hint.textContent = 'Supports up to 2,953 bytes (UTF-8) across Versions 1–40.';
  });

  document.querySelectorAll('.vcard-ver-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.vcardVer = btn.dataset.ver;
      document.querySelectorAll('.vcard-ver-btn').forEach((b) => {
        b.classList.toggle('btn-active', b === btn);
        b.classList.toggle('btn-passive', b !== btn);
      });
      renderPreview();
    });
  });

  document.querySelectorAll('.fb-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fbMode = btn.dataset.fb;
      document.querySelectorAll('.fb-mode-btn').forEach((b) => {
        b.classList.toggle('btn-active', b === btn);
        b.classList.toggle('btn-passive', b !== btn);
      });
      document.getElementById('fb-label').textContent = state.fbMode === 'share' ? 'URL to Share on Facebook' : 'Facebook Profile / Page URL';
      renderPreview();
    });
  });

  document.querySelectorAll('.tw-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.twMode = btn.dataset.tw;
      document.querySelectorAll('.tw-mode-btn').forEach((b) => {
        b.classList.toggle('btn-active', b === btn);
        b.classList.toggle('btn-passive', b !== btn);
      });
      document.getElementById('tw-url-wrap').style.display = state.twMode === 'url' ? 'block' : 'none';
      document.getElementById('tw-tweet-wrap').style.display = state.twMode === 'tweet' ? 'block' : 'none';
      renderPreview();
    });
  });

  document.getElementById('pw-toggle').addEventListener('click', () => {
    const inp = document.getElementById('wifi-pass');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  document.getElementById('wifi-hidden').addEventListener('click', function () {
    state.wifiHidden = !state.wifiHidden;
    setToggle(this, state.wifiHidden);
    renderPreview();
  });

  /* ── Color Mode & Toggles ── */
  const colorTrack = document.getElementById('color-mode-track');
  colorTrack.querySelectorAll('.sliding-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.colorMode = btn.dataset.mode;
      moveSlidingPill(colorTrack, btn);
      document.getElementById('section-solid').style.display = state.colorMode === 'solid' ? 'block' : 'none';
      document.getElementById('section-gradient').style.display = state.colorMode === 'gradient' ? 'block' : 'none';
      renderPreview();
    });
  });

  document.getElementById('grad-type').addEventListener('change', (e) => {
    state.gradType = e.target.value;
    document.getElementById('grad-dir-wrap').style.display = state.gradType === 'linear' ? 'block' : 'none';
    renderPreview();
  });

  document.getElementById('grad-dir').addEventListener('change', (e) => {
    state.gradDir = e.target.value;
    renderPreview();
  });

  document.getElementById('btn-swap-grad').addEventListener('click', () => {
    const tmp = state.gradStart;
    applyColorValue('gradStart', state.gradEnd, true);
    applyColorValue('gradEnd', tmp, false);
  });

  document.getElementById('toggle-custom-eye').addEventListener('click', function () {
    state.customEyeColor = !state.customEyeColor;
    setToggle(this, state.customEyeColor);
    document.getElementById('custom-eye-box').style.display = state.customEyeColor ? 'block' : 'none';
    renderPreview();
  });

  document.getElementById('btn-swap-eye').addEventListener('click', () => {
    const tmp = state.eyeFrameColor;
    applyColorValue('eyeFrameColor', state.eyeBallColor, true);
    applyColorValue('eyeBallColor', tmp, false);
  });

  document.getElementById('btn-copy-fg-eye').addEventListener('click', () => {
    const fg = state.colorMode === 'solid' ? state.fgColor : state.gradStart;
    applyColorValue('eyeFrameColor', fg, true);
    applyColorValue('eyeBallColor', state.colorMode === 'gradient' ? state.gradEnd : fg, false);
  });

  document.getElementById('toggle-trans-bg').addEventListener('click', function () {
    state.transparentBg = !state.transparentBg;
    setToggle(this, state.transparentBg);
    renderPreview();
  });

  /* ── Design Sub-Tabs ── */
  const designTrack = document.getElementById('design-tab-track');
  designTrack.querySelectorAll('.sliding-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      moveSlidingPill(designTrack, btn);
      const tab = btn.dataset.dtab;
      document.querySelectorAll('.shape-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${tab}`));
    });
  });

  /* ── Logo Upload & Controls ── */
  function handleLogoFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setActiveLogo(ev.target.result, file.name, null);
      renderPreview();
    };
    reader.readAsDataURL(file);
  }

  document.getElementById('logo-file').addEventListener('change', (e) => handleLogoFile(e.target.files[0]));
  document.getElementById('btn-remove-logo').addEventListener('click', () => {
    clearLogo();
    renderPreview();
  });

  const dropArea = document.getElementById('logo-drop');
  ['dragover', 'dragleave', 'drop'].forEach((ev) => dropArea.addEventListener(ev, (e) => e.preventDefault()));
  dropArea.addEventListener('dragover', () => { dropArea.style.borderColor = 'var(--l3-active-fill)'; });
  dropArea.addEventListener('dragleave', () => { dropArea.style.borderColor = ''; });
  dropArea.addEventListener('drop', (e) => {
    dropArea.style.borderColor = '';
    handleLogoFile(e.dataTransfer.files[0]);
  });

  document.getElementById('toggle-logo-rmbg').addEventListener('click', function () {
    state.logoRemoveBg = !state.logoRemoveBg;
    setToggle(this, state.logoRemoveBg);
    renderPreview();
  });

  document.getElementById('logo-size-range').addEventListener('input', (e) => {
    const pct = parseInt(e.target.value, 10);
    state.logoSize = pct / 100;
    document.getElementById('logo-size-label').textContent = `${pct}%`;
    updateSliderFill(e.target);
    renderPreview();
  });

  /* ── Export & Advanced Controls ── */
  const qRange = document.getElementById('quality-range');
  qRange.addEventListener('input', (e) => {
    state.quality = parseInt(e.target.value, 10);
    document.getElementById('quality-val-label').textContent = `${state.quality} × ${state.quality} px`;
    updateSliderFill(qRange);
    document.querySelectorAll('.q-preset-btn').forEach((b) => {
      const on = parseInt(b.dataset.q, 10) === state.quality;
      b.classList.toggle('btn-active', on);
      b.classList.toggle('btn-passive', !on);
    });
  });

  document.querySelectorAll('.q-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.quality = parseInt(btn.dataset.q, 10);
      qRange.value = state.quality;
      document.getElementById('quality-val-label').textContent = `${state.quality} × ${state.quality} px`;
      updateSliderFill(qRange);
      document.querySelectorAll('.q-preset-btn').forEach((b) => {
        b.classList.toggle('btn-active', b === btn);
        b.classList.toggle('btn-passive', b !== btn);
      });
    });
  });

  document.querySelectorAll('.download-fmt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.format = btn.dataset.fmt;
      document.querySelectorAll('.download-fmt-btn').forEach((b) => {
        b.classList.toggle('btn-active', b === btn);
        b.classList.toggle('btn-passive', b !== btn);
      });
    });
  });

  document.getElementById('advanced-toggle').addEventListener('click', function () {
    this.classList.toggle('expanded');
    document.getElementById('advanced-content').classList.toggle('expanded');
  });

  document.getElementById('margin-range').addEventListener('input', (e) => {
    state.margin = parseInt(e.target.value, 10);
    document.getElementById('margin-val-label').textContent = state.margin;
    updateSliderFill(e.target);
    renderPreview();
  });

  document.getElementById('ec-level').addEventListener('change', (e) => {
    state.ecLevel = e.target.value;
    renderPreview();
  });

  /* ── Primary Actions ── */
  document.getElementById('btn-generate').addEventListener('click', renderPreview);
  document.getElementById('btn-download-main').addEventListener('click', doDownload);
  document.getElementById('btn-copy-image').addEventListener('click', copyImageToClipboard);

  document.getElementById('btn-copy-payload').addEventListener('click', () => {
    const p = buildPayload();
    if (!p) { showToast('Nothing to copy yet'); return; }
    navigator.clipboard.writeText(p).then(() => showToast('Payload copied!')).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = p;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Payload copied!');
    });
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    document.querySelectorAll('.type-form input:not([type="number"]), .type-form textarea').forEach((el) => {
      el.value = el.id === 'url-input' ? 'https://example.com' : '';
    });
    document.getElementById('loc-lat').value = '48.8584';
    document.getElementById('loc-lng').value = '2.2945';
    document.getElementById('wifi-enc').value = 'WPA';
    document.getElementById('crypto-coin').value = 'bitcoin';
    document.getElementById('crypto-amt').value = '';
    document.getElementById('export-filename').value = 'qr-wiz';
    document.getElementById('text-char-count').textContent = '0 chars';

    Object.assign(state, DEFAULT_STATE);
    clearLogo();

    document.querySelectorAll('.type-tab').forEach((t) => {
      const on = t.dataset.type === 'url';
      t.classList.toggle('active', on);
      t.classList.toggle('btn-active', on);
      t.classList.toggle('btn-passive', !on);
    });
    document.querySelectorAll('.type-form').forEach((f) => f.classList.toggle('active', f.id === 'form-url'));

    syncUiToState();
    renderPreview();
    showToast('Reset to defaults');
  });

  /* ── Mobile Color Picker Modal ── */
  (function setupMobileColorPicker() {
    const picker = document.getElementById('mobile-color-picker');
    const sv = document.getElementById('mcp-sv');
    const hue = document.getElementById('mcp-hue');
    const hex = document.getElementById('mcp-hex');
    const current = document.getElementById('mcp-current');
    const eye = document.getElementById('mcp-eye');
    const close = document.getElementById('mcp-close');
    const done = document.getElementById('mcp-done');
    if (!picker || !sv || !hue || !hex || !current) return;

    let target = null, H = 0, S = 0, V = 0;
    const ctx = sv.getContext('2d');
    const isMobile = () => window.matchMedia('(max-width: 960px)').matches;

    function hexToRgbLocal(v) {
      const norm = normalizeHex(v);
      if (!norm) return null;
      const n = parseInt(norm.slice(1), 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }
    function rgbToHexLocal(r, g, b) {
      return '#' + [r, g, b].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('').toUpperCase();
    }
    function rgbToHsv(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
      let h = 0;
      if (d) {
        if (max === r) h = 60 * (((g - b) / d) % 6);
        else if (max === g) h = 60 * ((b - r) / d + 2);
        else h = 60 * ((r - g) / d + 4);
      }
      if (h < 0) h += 360;
      return { h, s: max === 0 ? 0 : d / max, v: max };
    }
    function hsvToRgb(h, s, v) {
      const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
      let r = 0, g = 0, b = 0;
      if (h < 60) { r = c; g = x; }
      else if (h < 120) { r = x; g = c; }
      else if (h < 180) { g = c; b = x; }
      else if (h < 240) { g = x; b = c; }
      else if (h < 300) { r = x; b = c; }
      else { r = c; b = x; }
      return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
    }
    function drawSV() {
      const w = sv.width, h = sv.height;
      const pure = hsvToRgb(H, 1, 1);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = rgbToHexLocal(pure.r, pure.g, pure.b);
      ctx.fillRect(0, 0, w, h);
      const white = ctx.createLinearGradient(0, 0, w, 0);
      white.addColorStop(0, '#fff');
      white.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = white;
      ctx.fillRect(0, 0, w, h);
      const black = ctx.createLinearGradient(0, 0, 0, h);
      black.addColorStop(0, 'rgba(0,0,0,0)');
      black.addColorStop(1, '#000');
      ctx.fillStyle = black;
      ctx.fillRect(0, 0, w, h);

      const x = S * w, y = (1 - V) * h;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 2; ctx.stroke();
    }
    function applyColor(value, dispatch = true) {
      const rgb = hexToRgbLocal(value);
      if (!rgb || !target) return;
      const norm = rgbToHexLocal(rgb.r, rgb.g, rgb.b);
      target.value = norm.toLowerCase();
      current.style.background = norm;
      hex.value = norm;
      if (dispatch) target.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function syncFromHSV() {
      const c = hsvToRgb(H, S, V);
      applyColor(rgbToHexLocal(c.r, c.g, c.b));
      drawSV();
    }
    function setFromHex(value, dispatch = false) {
      const rgb = hexToRgbLocal(value);
      if (!rgb) return false;
      const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
      H = hsv.h; S = hsv.s; V = hsv.v;
      hue.value = Math.round(H);
      drawSV();
      if (target) applyColor(rgbToHexLocal(rgb.r, rgb.g, rgb.b), dispatch);
      return true;
    }
    function openPicker(input) {
      if (!isMobile()) return;
      target = input;
      setFromHex(input.value || '#000000', false);
      picker.classList.add('open');
      picker.setAttribute('aria-hidden', 'false');
    }
    function closePicker() {
      picker.classList.remove('open');
      picker.setAttribute('aria-hidden', 'true');
      target = null;
    }
    function pickSV(ev) {
      if (!target) return;
      const rect = sv.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, ev.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, ev.clientY - rect.top));
      S = rect.width ? x / rect.width : 0;
      V = rect.height ? 1 - y / rect.height : 0;
      syncFromHSV();
    }

    document.querySelectorAll('.color-swatch').forEach((swatch) => {
      swatch.addEventListener('click', (e) => {
        if (!isMobile()) return;
        e.preventDefault();
        const input = swatch.querySelector('input[type="color"]');
        if (input) openPicker(input);
      });
    });

    sv.addEventListener('pointerdown', (e) => { sv.setPointerCapture?.(e.pointerId); pickSV(e); });
    sv.addEventListener('pointermove', (e) => { if (e.buttons || e.pressure > 0) pickSV(e); });
    hue.addEventListener('input', () => { H = Number(hue.value) || 0; syncFromHSV(); });
    hex.addEventListener('input', () => {
      if (/^#?[0-9a-fA-F]{6}$/.test(hex.value.trim())) setFromHex(hex.value, true);
    });
    close.addEventListener('click', closePicker);
    done.addEventListener('click', closePicker);
    picker.addEventListener('click', (e) => { if (e.target === picker) closePicker(); });

    if ('EyeDropper' in window) {
      eye.addEventListener('click', async () => {
        try {
          const result = await new EyeDropper().open();
          if (result && result.sRGBHex) setFromHex(result.sRGBHex, true);
        } catch (_) {}
      });
    } else {
      eye.style.display = 'none';
      eye.parentElement.style.gridTemplateColumns = '38px 1fr';
    }
  })();

  /* ── Init ── */
  populateDesignGrids();
  populatePresetLogos();
  populateTemplates();
  syncUiToState();
  document.querySelectorAll('input[type="range"].glass-slider').forEach(updateSliderFill);
  window.addEventListener('resize', repositionSlidingPills);
  window.addEventListener('load', repositionSlidingPills);
  requestAnimationFrame(repositionSlidingPills);
  renderPreview();
})();
