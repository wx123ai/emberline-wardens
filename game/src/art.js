// Hand-drawn inline SVG figures. Each class has its own silhouette and
// weapon so the board reads at a glance: sword, bow, ember staff, lantern
// for the wardens; hunched husk, spitter sac, brute, wraith and the tall
// Keeper for the ash side. No image files, no network.

const SKIN = '#f2c9a0';
const ASH = '#8d8578';

function figure(body, head, extra, cloak) {
  return `<svg viewBox="0 0 48 56" aria-hidden="true">
    ${cloak ? `<path d="M14 54 L18 22 Q24 16 30 22 L34 54 Z" fill="${cloak}"/>` : ''}
    <path d="M17 54 L20 30 L28 30 L31 54 Z" fill="${body}"/>
    <rect x="18" y="26" width="12" height="9" rx="3" fill="${body}"/>
    <circle cx="24" cy="19" r="7" fill="${head}"/>
    ${extra}</svg>`;
}

export const ART = {
  blade: () => figure('#2e6f8e', SKIN, `
    <path d="M17 14 Q24 6 31 14 L31 17 L17 17 Z" fill="#c8552e"/>
    <path d="M32 30 L44 12 L46 14 L36 34 Z" fill="#dfe7ee"/>
    <rect x="30" y="31" width="7" height="3" rx="1" transform="rotate(-38 33 32)" fill="#8a5a2b"/>
    <circle cx="13" cy="34" r="7" fill="#b5462a"/><circle cx="13" cy="34" r="3" fill="#e8b04b"/>`, '#24586f'),
  bow: () => figure('#3f7d44', SKIN, `
    <path d="M16 16 Q24 5 32 16 L28 13 Q24 10 20 13 Z" fill="#2c5a31"/>
    <path d="M38 8 Q48 28 38 48" fill="none" stroke="#8a5a2b" stroke-width="3"/>
    <line x1="38" y1="8" x2="38" y2="48" stroke="#e8e2d0" stroke-width="1.4"/>
    <line x1="24" y1="28" x2="42" y2="28" stroke="#c9a35c" stroke-width="2"/>
    <path d="M42 28 L37 25 L37 31 Z" fill="#dfe7ee"/>`, '#2c5a31'),
  mage: () => figure('#6b3f8e', SKIN, `
    <path d="M24 2 L33 17 L15 17 Z" fill="#4c2a66"/>
    <rect x="14" y="16" width="20" height="3" rx="1.5" fill="#4c2a66"/>
    <line x1="38" y1="52" x2="38" y2="16" stroke="#8a5a2b" stroke-width="3"/>
    <circle cx="38" cy="12" r="6" fill="#ff9a3c"/><circle cx="38" cy="12" r="3" fill="#ffd23c"/>`, '#4c2a66'),
  cleric: () => figure('#c9a227', SKIN, `
    <path d="M17 15 Q24 7 31 15 L31 18 L17 18 Z" fill="#f4ead2"/>
    <line x1="36" y1="24" x2="36" y2="30" stroke="#8a5a2b" stroke-width="2.4"/>
    <rect x="30" y="30" width="12" height="15" rx="2" fill="#5a4632"/>
    <rect x="33" y="33" width="6" height="9" fill="#ffd23c"/>
    <circle cx="36" cy="37" r="7" fill="#ffd23c" opacity="0.35"/>`, '#a8841d'),
  husk: () => figure('#5c554b', ASH, `
    <circle cx="21" cy="18" r="1.8" fill="#ffb03c"/><circle cx="27" cy="18" r="1.8" fill="#ffb03c"/>
    <path d="M16 30 L7 44 M32 30 L41 42" stroke="#5c554b" stroke-width="5" stroke-linecap="round"/>
    <path d="M19 40 L29 36 M20 47 L28 44" stroke="#3d382f" stroke-width="2"/>`),
  spitter: () => figure('#6e5a2e', ASH, `
    <circle cx="24" cy="34" r="9" fill="#a8b83c"/><circle cx="24" cy="34" r="5" fill="#c9d94e"/>
    <circle cx="21" cy="18" r="1.8" fill="#ffb03c"/><circle cx="27" cy="18" r="1.8" fill="#ffb03c"/>
    <ellipse cx="24" cy="24" rx="4" ry="2.6" fill="#3d382f"/>`),
  brute: () => `<svg viewBox="0 0 48 56" aria-hidden="true">
    <path d="M10 54 L14 26 Q24 18 34 26 L38 54 Z" fill="#4a4038"/>
    <circle cx="24" cy="17" r="8" fill="${ASH}"/>
    <path d="M15 12 L10 4 L19 9 M33 12 L38 4 L29 9" fill="#d8cfc0"/>
    <circle cx="21" cy="16" r="1.9" fill="#ff7a2e"/><circle cx="27" cy="16" r="1.9" fill="#ff7a2e"/>
    <path d="M12 30 L4 48 M36 30 L44 48" stroke="#4a4038" stroke-width="7" stroke-linecap="round"/>
    <path d="M17 38 L31 34 M18 46 L30 43" stroke="#ff7a2e" stroke-width="2" opacity="0.8"/></svg>`,
  wraith: () => `<svg viewBox="0 0 48 56" aria-hidden="true">
    <path d="M14 52 Q12 26 24 12 Q36 26 34 52 L29 45 L24 52 L19 45 Z" fill="#7fa8b8" opacity="0.92"/>
    <circle cx="24" cy="20" r="7" fill="#cfe4ec"/>
    <circle cx="21" cy="19" r="1.9" fill="#17303c"/><circle cx="27" cy="19" r="1.9" fill="#17303c"/>
    <ellipse cx="24" cy="25" rx="2.6" ry="3.4" fill="#17303c"/>
    <path d="M13 34 Q5 30 4 22 M35 34 Q43 30 44 22" stroke="#7fa8b8" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  keeper: () => `<svg viewBox="0 0 48 56" aria-hidden="true">
    <path d="M12 54 L17 20 Q24 14 31 20 L36 54 Z" fill="#33291f"/>
    <circle cx="24" cy="14" r="7.5" fill="${ASH}"/>
    <path d="M16 10 L14 1 L20 7 L24 0 L28 7 L34 1 L32 10 Z" fill="#c9a227"/>
    <circle cx="21" cy="13" r="1.9" fill="#ff5a2e"/><circle cx="27" cy="13" r="1.9" fill="#ff5a2e"/>
    <line x1="39" y1="54" x2="39" y2="14" stroke="#5a4632" stroke-width="3.4"/>
    <circle cx="39" cy="10" r="5" fill="#ff7a2e"/><circle cx="39" cy="10" r="2.4" fill="#ffd23c"/>
    <path d="M18 34 L30 30 M19 43 L29 40" stroke="#ff7a2e" stroke-width="2" opacity="0.85"/></svg>`,
};

// Terrain marks drawn inside tiles.
export const TILE_ART = {
  f: '<svg viewBox="0 0 48 48"><path d="M24 4 L36 26 L29 26 L38 40 L10 40 L19 26 L12 26 Z" fill="#2c5a31"/><rect x="22" y="40" width="4" height="6" fill="#6b4a2a"/></svg>',
  '^': '<svg viewBox="0 0 48 48"><path d="M4 42 L24 10 L44 42 Z" fill="#9a8a72"/><path d="M24 10 L31 22 L24 19 L17 22 Z" fill="#f4ead2"/></svg>',
  '~': '<svg viewBox="0 0 48 48"><path d="M2 16 Q12 10 22 16 T42 16 M6 30 Q16 24 26 30 T46 30" stroke="#bfe0ee" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  '#': '<svg viewBox="0 0 48 48"><path d="M8 42 L14 16 L30 8 L42 24 L40 42 Z" fill="#7d766a"/><path d="M14 16 L26 26 L40 24" stroke="#5c554b" stroke-width="2.4" fill="none"/></svg>',
  '*': '<svg viewBox="0 0 48 48"><rect x="14" y="26" width="20" height="16" rx="2" fill="#8a6a42"/><path d="M24 6 Q32 16 27 24 Q24 28 21 24 Q16 16 24 6Z" fill="#ff9a3c"/><circle cx="24" cy="20" r="3.4" fill="#ffd23c"/></svg>',
};
