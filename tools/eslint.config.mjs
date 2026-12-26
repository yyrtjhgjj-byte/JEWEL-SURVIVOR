// 書き間違いと使い残しを拾う（tools/test/static.js が使う。ESLint が無い環境では、文法だけを見る）
const names = (s) => Object.fromEntries(s.split(/\s+/).map((k) => [k, 'readonly']));
const WEB = names('window document navigator location history localStorage console setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame performance fetch URL URLSearchParams Blob File FileReader Image AudioContext OfflineAudioContext AudioWorkletNode AudioWorkletProcessor registerProcessor sampleRate Path2D getComputedStyle innerWidth innerHeight devicePixelRatio caches self atob btoa crypto alert confirm prompt HTMLElement NodeFilter MutationObserver IntersectionObserver ResizeObserver CompressionStream DecompressionStream TextEncoder TextDecoder Response Request Event CustomEvent Touch TouchEvent DOMException CanvasRenderingContext2D WebGL2RenderingContext Storage matchMedia structuredClone queueMicrotask Element Node addEventListener removeEventListener currentTime');
const NODE = names('require module process __dirname __filename Buffer');
export default [{
  files: ['**/*.js', '**/*.mjs'],
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...WEB, ...NODE } },
  rules: {
    'no-undef': 'error', 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }], 'no-unreachable': 'error', 'no-dupe-keys': 'error', 'no-dupe-else-if': 'error', 'no-duplicate-case': 'error',
    'no-redeclare': 'error', 'no-self-assign': 'error', 'no-self-compare': 'error', 'no-const-assign': 'error', 'no-import-assign': 'error', 'no-func-assign': 'error', 'no-dupe-args': 'error', 'no-dupe-class-members': 'error',
    'no-unused-labels': 'error', 'no-useless-assignment': 'error', 'no-useless-return': 'error', 'no-duplicate-imports': 'error', 'no-unsafe-finally': 'error', 'no-var': 'error', 'no-loss-of-precision': 'error', 'no-shadow-restricted-names': 'error',
  },
}];
