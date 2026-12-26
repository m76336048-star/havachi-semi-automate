import security from 'eslint-plugin-security';
import base from './eslint.config.mjs';
export default [
  ...base,
  security.configs.recommended,
  {
    files: ['**/*.ts', '**/*.mjs'],
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': [
        'error',
        ...[
          'innerHTML',
          'outerHTML',
          'insertAdjacentHTML',
          'geolocation',
          'localStorage',
          'sessionStorage',
          'sendBeacon',
        ].map((property) => ({ property, message: 'Disallowed in the offline app.' })),
      ],
      'no-restricted-globals': ['error', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'],
    },
    ignores: ['tests/**'],
  },
];
