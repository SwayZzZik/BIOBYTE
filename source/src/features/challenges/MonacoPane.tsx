import Editor, { loader, type OnMount } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js'
import 'monaco-editor/esm/vs/editor/browser/coreCommands.js'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker&inline'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })
monaco.editor.defineTheme('biobyte-dark', {
  base: 'vs-dark', inherit: true,
  rules: [
    { token: 'comment', foreground: '8595aa' }, { token: 'keyword', foreground: 'a693ff' }, { token: 'string', foreground: '7be0b4' },
  ],
  colors: {
    'editor.background': '#0b121e', 'editor.foreground': '#e4ebf5', 'editorLineNumber.foreground': '#7889a0',
    'editorLineNumber.activeForeground': '#42e8c3', 'editor.selectionBackground': '#233d54',
    'editor.lineHighlightBackground': '#101c2b', 'editorCursor.foreground': '#42e8c3',
  },
})

const onMount: OnMount = (editor, api) => {
  editor.addCommand(api.KeyCode.Escape, () => document.getElementById('simple-editor-toggle')?.focus())
}

export default function MonacoPane({ value, onChange, readOnly }: { value: string; onChange: (value: string) => void; readOnly: boolean }) {
  return <Editor height="268px" value={value} language="javascript" theme="biobyte-dark"
    loading={<div className="editor-placeholder">Завантаження редактора…</div>}
    onChange={(next) => onChange(next ?? '')} onMount={onMount}
    options={{ ariaLabel: 'Код JavaScript', fontFamily: 'JetBrains Mono, monospace', fontSize: 14, lineHeight: 23,
      minimap: { enabled: false }, scrollBeyondLastLine: false, wordWrap: 'on', automaticLayout: true, readOnly,
      tabSize: 2, padding: { top: 13, bottom: 12 }, contextmenu: false, hover: { enabled: false }, quickSuggestions: false,
      suggestOnTriggerCharacters: false, renderLineHighlight: 'line', folding: false, glyphMargin: false, guides: { indentation: true },
      overviewRulerLanes: 0, stickyScroll: { enabled: false }, lineNumbersMinChars: 3,
    }} />
}
