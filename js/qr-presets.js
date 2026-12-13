/**
 * Preset SVG Logos (24 built-in icons) & One-Click QR Templates (13 presets).
 * Embedded as data-URI SVGs so they work 100% offline and never taint Canvas exports.
 */
(function (global) {
  'use strict';

  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function badgeIcon(bg, fg, inner, circle = true) {
    const bgEl = circle
      ? `<circle cx="32" cy="32" r="30" fill="${bg}"/>`
      : `<rect x="2" y="2" width="60" height="60" rx="14" fill="${bg}"/>`;
    return svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${bgEl}<g fill="${fg}" stroke="${fg}" stroke-width="0">${inner}</g></svg>`);
  }

  function strokeBadgeIcon(bg, stroke, inner, circle = true) {
    const bgEl = circle
      ? `<circle cx="32" cy="32" r="30" fill="${bg}"/>`
      : `<rect x="2" y="2" width="60" height="60" rx="14" fill="${bg}"/>`;
    return svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${bgEl}<g fill="none" stroke="${stroke}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`);
  }

  const PRESET_LOGOS = [
    {
      id: 'qrwiz',
      name: 'QR Wiz',
      src: badgeIcon('#ff7e33', '#ffffff', '<rect x="16" y="16" width="12" height="12" rx="2"/><rect x="36" y="16" width="12" height="12" rx="2"/><rect x="16" y="36" width="12" height="12" rx="2"/><rect x="36" y="36" width="5" height="5" rx="1"/><rect x="43" y="36" width="5" height="5" rx="1"/><rect x="36" y="43" width="5" height="5" rx="1"/><rect x="43" y="43" width="5" height="5" rx="1"/>', false)
    },
    {
      id: 'facebook',
      name: 'Facebook',
      src: badgeIcon('#1877f2', '#ffffff', '<path d="M35.5 52V34h5.6l.9-6.6h-6.5v-4.2c0-1.9.5-3.2 3.3-3.2H42v-5.9c-.6-.1-2.7-.3-5.1-.3-5.1 0-8.6 3.1-8.6 8.8v4.8H22.5V34h5.8v18h7.2z"/>', false)
    },
    {
      id: 'facebook-circle',
      name: 'Facebook Circle',
      src: badgeIcon('#1877f2', '#ffffff', '<path d="M35.5 52V34h5.6l.9-6.6h-6.5v-4.2c0-1.9.5-3.2 3.3-3.2H42v-5.9c-.6-.1-2.7-.3-5.1-.3-5.1 0-8.6 3.1-8.6 8.8v4.8H22.5V34h5.8v18h7.2z"/>', true)
    },
    {
      id: 'twitter-circle',
      name: 'X / Twitter',
      src: badgeIcon('#111827', '#ffffff', '<path d="M43.2 18h5.2L37 31l13.4 17H39.9l-8.2-10.7L22.3 48H17l12.2-13.9L16.4 18h10.8l7.4 9.8L43.2 18zm-1.8 27h2.9L25.5 20.9h-3.1L41.4 45z"/>', true)
    },
    {
      id: 'youtube',
      name: 'YouTube',
      src: badgeIcon('#ff0000', '#ffffff', '<path d="M27 23l15 9-15 9V23z"/>', false)
    },
    {
      id: 'youtube-circle',
      name: 'YouTube Circle',
      src: badgeIcon('#ff0000', '#ffffff', '<path d="M27 23l15 9-15 9V23z"/>', true)
    },
    {
      id: 'instagram-circle',
      name: 'Instagram',
      src: strokeBadgeIcon('#e1306c', '#ffffff', '<rect x="18" y="18" width="28" height="28" rx="8"/><circle cx="32" cy="32" r="6.5"/><circle cx="40.5" cy="23.5" r="1.5" fill="#ffffff"/>', true)
    },
    {
      id: 'linkedin-circle',
      name: 'LinkedIn',
      src: badgeIcon('#0a66c2', '#ffffff', '<circle cx="22.5" cy="22" r="3"/><rect x="19.8" y="27.5" width="5.4" height="17.5" rx="1"/><path d="M29.5 27.5h5v2.4c1.1-1.6 3-2.8 5.6-2.8 4.6 0 7.4 3 7.4 8.2V45h-5.4v-8.4c0-2.6-1-4.3-3.4-4.3-2 0-3.4 1.4-3.7 3.2-.1.5-.1 1.1-.1 1.7V45h-5.4V27.5z"/>', true)
    },
    {
      id: 'whatsapp-circle',
      name: 'WhatsApp',
      src: badgeIcon('#25d366', '#ffffff', '<path d="M32 15a16.5 16.5 0 00-14.2 24.9L15 49l9.4-2.5A16.5 16.5 0 1032 15zm0 29.8c-2.6 0-5.1-.7-7.3-2.1l-.5-.3-5.6 1.5 1.5-5.4-.4-.6A13.3 13.3 0 1132 44.8zm7.3-9.9c-.4-.2-2.4-1.2-2.8-1.3-.4-.1-.6-.2-.9.2-.3.4-1 1.3-1.3 1.6-.2.3-.5.3-.9.1-2.4-1.2-4-2.2-5.6-5-.4-.7.4-.7 1.2-2.2.1-.3.1-.5 0-.7-.1-.2-.9-2.2-1.2-3-.3-.8-.7-.7-.9-.7h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.4s1.5 3.9 1.7 4.2c.2.3 2.9 4.5 7 6.3 2.6 1.1 3.6 1.2 4.9 1 .8-.1 2.4-1 2.7-1.9.3-.9.3-1.7.2-1.9-.1-.2-.4-.3-.8-.5z"/>', true)
    },
    {
      id: 'telegram',
      name: 'Telegram',
      src: badgeIcon('#229ed9', '#ffffff', '<path d="M46.5 19.5l-5.2 24.7c-.4 1.7-1.4 2.1-2.9 1.3l-8-5.9-3.9 3.7c-.4.4-.8.8-1.6.8l.6-8.2 14.9-13.5c.6-.6-.1-.9-1-.3L21 33.7l-7.9-2.5c-1.7-.5-1.7-1.7.4-2.5l30.8-11.9c1.4-.5 2.7.3 2.2 2.7z"/>', true)
    },
    {
      id: 'pinterest-circle',
      name: 'Pinterest',
      src: badgeIcon('#e60023', '#ffffff', '<path d="M32.4 16c-9.1 0-14 6.1-14 12.6 0 3.1 1.7 6.9 4.4 8.1.4.2.7.1.8-.3l.7-2.8c.1-.3 0-.5-.2-.8-.9-1.1-1.6-3-1.6-4.8 0-4.7 3.5-9.2 9.4-9.2 5.1 0 8.7 3.5 8.7 8.4 0 5.6-2.8 9.6-6.5 9.6-2 0-3.5-1.7-3-3.7.6-2.4 1.7-5 1.7-6.8 0-1.6-.8-2.9-2.6-2.9-2.1 0-3.7 2.1-3.7 5 0 1.8.6 3.1.6 3.1l-2.5 10.4c-.7 3-.1 6.7 0 7 .1.2.4.3.5.1.2-.3 2.8-3.5 3.6-6.7l1.2-4.6c.7 1.3 2.7 2.4 4.8 2.4 6.4 0 10.9-5.8 10.9-13.6C46.3 21.5 40.6 16 32.4 16z"/>', true)
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      src: badgeIcon('#0f172a', '#ffffff', '<path d="M38 17c1 3.7 3.5 6 7 6.3v4.9c-2.6-.1-5-.9-7-2.2v9.9c0 6-4.9 10.9-10.9 10.9S16.2 42 16.2 36c0-5.8 4.6-10.6 10.4-10.9v5.1c-2.9.3-5.2 2.8-5.2 5.8 0 3.2 2.6 5.8 5.8 5.8s5.8-2.6 5.8-5.8V17h5z"/>', true)
    },
    {
      id: 'github',
      name: 'GitHub',
      src: badgeIcon('#1f2328', '#ffffff', '<path d="M32 16.5c-8.8 0-16 7.2-16 16 0 7.1 4.6 13.1 11 15.2.8.1 1.1-.3 1.1-.8v-2.8c-4.5 1-5.4-2.1-5.4-2.1-.7-1.9-1.8-2.4-1.8-2.4-1.5-1 .1-1 .1-1 1.6.1 2.5 1.7 2.5 1.7 1.4 2.5 3.8 1.8 4.7 1.4.1-1.1.6-1.8 1-2.2-3.6-.4-7.3-1.8-7.3-8 0-1.8.6-3.2 1.7-4.3-.2-.4-.7-2 .2-4.2 0 0 1.4-.4 4.4 1.7a15.3 15.3 0 018 0c3-2.1 4.4-1.7 4.4-1.7.9 2.2.3 3.8.2 4.2 1 1.1 1.7 2.5 1.7 4.3 0 6.2-3.8 7.6-7.4 8 .6.5 1.1 1.5 1.1 3v4.4c0 .5.3.9 1.1.8A16 16 0 0048 32.5c0-8.8-7.2-16-16-16z"/>', true)
    },
    {
      id: 'spotify',
      name: 'Spotify',
      src: strokeBadgeIcon('#1db954', '#ffffff', '<path d="M19 25c8-2.4 18.6-2.1 26.5 1.5"/><path d="M21 32.5c6.7-1.9 15.3-1.5 21.8 1.5"/><path d="M22.8 39.5c5.2-1.3 12-1 17.2 1.3"/>', true)
    },
    {
      id: 'appstore',
      name: 'App Store',
      src: strokeBadgeIcon('#007aff', '#ffffff', '<path d="M32 19l-11 21"/><path d="M32 19l11 21"/><path d="M18 35h28"/><path d="M23 44l-2.5 4"/><path d="M41 44l2.5 4"/>', false)
    },
    {
      id: 'google-play',
      name: 'Play Store',
      src: badgeIcon('#0f766e', '#ffffff', '<path d="M22 18l24 14-24 14V18z"/>', false)
    },
    {
      id: 'gmail',
      name: 'Email',
      src: strokeBadgeIcon('#ea4335', '#ffffff', '<rect x="16" y="21" width="32" height="22" rx="3"/><path d="M17 22l15 11 15-11"/>', true)
    },
    {
      id: 'calendar-circle',
      name: 'Calendar',
      src: strokeBadgeIcon('#4f46e5', '#ffffff', '<rect x="17" y="20" width="30" height="25" rx="4"/><path d="M17 28h30M25 16v7M39 16v7"/>', true)
    },
    {
      id: 'document-circle',
      name: 'Document',
      src: strokeBadgeIcon('#0284c7', '#ffffff', '<path d="M22 17h14l8 8v22H22z"/><path d="M36 17v8h8M27 33h10M27 39h10"/>', true)
    },
    {
      id: 'phone-circle',
      name: 'Phone',
      src: badgeIcon('#16a34a', '#ffffff', '<path d="M24 19c-.8 0-1.6.4-2.1 1l-2.2 2.4c-1.2 1.3-1.4 3.2-.6 4.7 3.7 6.8 9.2 12.3 16 16 1.5.8 3.4.6 4.7-.6l2.4-2.2c.9-.8 1.2-2 .7-3.1l-2.3-4.6c-.5-1-1.6-1.5-2.7-1.2l-3.4.9c-.8.2-1.6 0-2.2-.6l-3.2-3.2c-.6-.6-.8-1.4-.6-2.2l.9-3.4c.3-1.1-.2-2.2-1.2-2.7L25.4 19c-.4-.1-.9 0-1.4 0z"/>', true)
    },
    {
      id: 'sms-circle',
      name: 'Message',
      src: strokeBadgeIcon('#0ea5e9', '#ffffff', '<path d="M18 22h28v18H29l-7 6v-6h-4z"/>', true)
    },
    {
      id: 'share-circle',
      name: 'Link / Share',
      src: strokeBadgeIcon('#7c3aed', '#ffffff', '<circle cx="40" cy="21" r="4"/><circle cx="22" cy="32" r="4"/><circle cx="40" cy="43" r="4"/><path d="M25.5 30l11-6.5M25.5 34l11 6.5"/>', true)
    },
    {
      id: 'wifi-circle',
      name: 'WiFi',
      src: strokeBadgeIcon('#0284c7', '#ffffff', '<path d="M17 26a21 21 0 0130 0"/><path d="M22 32a14 14 0 0120 0"/><path d="M27 38a7 7 0 0110 0"/><circle cx="32" cy="44" r="1.5" fill="#ffffff"/>', true)
    },
    {
      id: 'bitcoin',
      name: 'Bitcoin',
      src: badgeIcon('#f7931a', '#ffffff', '<path d="M37.4 30.8c2-.7 3.3-2.1 3-4.6-.4-3-2.8-4.1-6.2-4.4V17h-2.8v4.6c-.7 0-1.5 0-2.3.1V17h-2.8v4.8h-5.6v3h2.1c1.1 0 1.4.6 1.4 1.2v12.2c0 .6-.3 1.1-1.1 1.1h-2.1l-.5 3.3h5.3V47h2.8v-4.5c.8 0 1.5 0 2.3-.1V47h2.8v-4.7c4.7-.3 8-1.5 8.4-6 .3-3.5-1.4-5-4.1-5.5zm-8.5-5.7c1.6 0 6.5-.5 6.5 2.7 0 3.1-4.9 2.7-6.5 2.7v-5.4zm0 13.7v-6c1.9 0 7.7-.5 7.7 3 0 3.4-5.8 3-7.7 3z"/>', true)
    }
  ];

  const LOGO_MAP = new Map(PRESET_LOGOS.map((item) => [item.id, item]));

  const TEMPLATES = [
    {
      id: 'classic',
      name: 'Classic',
      desc: 'Crisp high-contrast square',
      config: {
        colorMode: 'solid', fgColor: '#000000', bgColor: '#ffffff',
        customEyeColor: false, bodyShape: 'square', eyeFrameShape: 'frame0', eyeBallShape: 'ball0',
        logoId: null
      }
    },
    {
      id: 'easy',
      name: 'Easy Smooth',
      desc: 'Soft rounded slate & orange',
      config: {
        colorMode: 'solid', fgColor: '#1e293b', bgColor: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#ff7e33', eyeBallColor: '#1e293b',
        bodyShape: 'round', eyeFrameShape: 'frame1', eyeBallShape: 'ball1',
        logoId: 'qrwiz', logoRemoveBg: true
      }
    },
    {
      id: 'facebook',
      name: 'Facebook',
      desc: 'Social blue rounded',
      config: {
        colorMode: 'gradient', gradType: 'linear', gradDir: 'tb', gradStart: '#1877f2', gradEnd: '#0b4ca6', gradBg: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#1877f2', eyeBallColor: '#0b4ca6',
        bodyShape: 'round', eyeFrameShape: 'frame2', eyeBallShape: 'ball2',
        logoId: 'facebook-circle', logoRemoveBg: true
      }
    },
    {
      id: 'twitter',
      name: 'X / Dark',
      desc: 'Minimalist obsidian',
      config: {
        colorMode: 'solid', fgColor: '#111827', bgColor: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#0ea5e9', eyeBallColor: '#111827',
        bodyShape: 'circular', eyeFrameShape: 'frame4', eyeBallShape: 'ball5',
        logoId: 'twitter-circle', logoRemoveBg: true
      }
    },
    {
      id: 'youtube',
      name: 'YouTube',
      desc: 'Crimson leaf style',
      config: {
        colorMode: 'gradient', gradType: 'linear', gradDir: 'diag', gradStart: '#ff0000', gradEnd: '#990000', gradBg: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#cc0000', eyeBallColor: '#111111',
        bodyShape: 'leaf', eyeFrameShape: 'frame4', eyeBallShape: 'ball5',
        logoId: 'youtube-circle', logoRemoveBg: true
      }
    },
    {
      id: 'sunset',
      name: 'Warm Sunset',
      desc: 'Amber to deep indigo',
      config: {
        colorMode: 'gradient', gradType: 'linear', gradDir: 'diag', gradStart: '#ff7e33', gradEnd: '#3b1d72', gradBg: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#ff7e33', eyeBallColor: '#3b1d72',
        bodyShape: 'rounded-in-smooth', eyeFrameShape: 'frame16', eyeBallShape: 'ball3',
        logoId: null
      }
    },
    {
      id: 'rain',
      name: 'Ocean Rain',
      desc: 'Radial teal-cobalt droplets',
      config: {
        colorMode: 'gradient', gradType: 'radial', gradStart: '#06b6d4', gradEnd: '#1e3a8a', gradBg: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#1e3a8a', eyeBallColor: '#06b6d4',
        bodyShape: 'dot', eyeFrameShape: 'frame3', eyeBallShape: 'ball3',
        logoId: null
      }
    },
    {
      id: 'jungle',
      name: 'Jungle Leaf',
      desc: 'Emerald organic leaves',
      config: {
        colorMode: 'gradient', gradType: 'linear', gradDir: 'tb', gradStart: '#16a34a', gradEnd: '#064e3b', gradBg: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#065f46', eyeBallColor: '#16a34a',
        bodyShape: 'edge-cut-smooth', eyeFrameShape: 'frame5', eyeBallShape: 'ball6',
        logoId: null
      }
    },
    {
      id: 'mosaic',
      name: 'Mosaic Tile',
      desc: 'Architectural bevel grid',
      config: {
        colorMode: 'solid', fgColor: '#1f2937', bgColor: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#ea580c', eyeBallColor: '#1f2937',
        bodyShape: 'mosaic', eyeFrameShape: 'frame8', eyeBallShape: 'ball8',
        logoId: null
      }
    },
    {
      id: 'dot',
      name: 'Dot Matrix',
      desc: 'Precision circular array',
      config: {
        colorMode: 'solid', fgColor: '#0f172a', bgColor: '#ffffff',
        customEyeColor: false,
        bodyShape: 'dot', eyeFrameShape: 'frame3', eyeBallShape: 'ball19',
        logoId: null
      }
    },
    {
      id: 'coffee',
      name: 'Espresso',
      desc: 'Warm roast & cream',
      config: {
        colorMode: 'gradient', gradType: 'linear', gradDir: 'tb', gradStart: '#78350f', gradEnd: '#29170a', gradBg: '#fffbeb',
        customEyeColor: true, eyeFrameColor: '#451a03', eyeBallColor: '#b45309',
        bodyShape: 'circle-zebra', eyeFrameShape: 'frame10', eyeBallShape: 'ball17',
        logoId: null
      }
    },
    {
      id: 'ninja',
      name: 'Stealth Star',
      desc: 'Sharp diamond & star eyes',
      config: {
        colorMode: 'solid', fgColor: '#09090b', bgColor: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#dc2626', eyeBallColor: '#09090b',
        bodyShape: 'pointed', eyeFrameShape: 'frame13', eyeBallShape: 'ball11',
        logoId: null
      }
    },
    {
      id: 'bitcoin',
      name: 'Bitcoin',
      desc: 'Gold-amber crypto badge',
      config: {
        colorMode: 'gradient', gradType: 'linear', gradDir: 'diag', gradStart: '#f7931a', gradEnd: '#b45309', gradBg: '#ffffff',
        customEyeColor: true, eyeFrameColor: '#1f2937', eyeBallColor: '#f7931a',
        bodyShape: 'diamond', eyeFrameShape: 'frame8', eyeBallShape: 'ball10',
        logoId: 'bitcoin', logoRemoveBg: true
      }
    }
  ];

  global.QRPresets = Object.freeze({
    PRESET_LOGOS,
    LOGO_MAP,
    TEMPLATES
  });
})(typeof window !== 'undefined' ? window : globalThis);
