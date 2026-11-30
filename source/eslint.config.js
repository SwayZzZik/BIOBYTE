import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'

export default tseslint.config(
  { ignores: ['dist', 'playwright-report', 'test-results', 'coverage', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': hooks },
    rules: { ...hooks.configs.recommended.rules },
  },
  { files: ['src/workers/*.js', 'scripts/service-worker.js'], languageOptions: { globals: { ...globals.worker, ...globals.browser } } },
  { files: ['tests/**/*.{ts,tsx}', 'e2e/**/*.ts', '*.config.ts'], languageOptions: { globals: globals.node } },
)
