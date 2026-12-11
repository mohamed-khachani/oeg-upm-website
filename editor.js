/** CodeMirror Markdown editor shared by both article languages. */
import { EditorState } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  drawSelection,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import {
  syntaxHighlighting,
  defaultHighlightStyle,
  bracketMatching,
} from '@codemirror/language';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';

/** Mount a documented Markdown editor with undo/redo, search, syntax and formatting. */
window.OEGEditor = (parent, text, onChange) => {
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: text,
      extensions: [
        lineNumbers(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        bracketMatching(),
        markdown(),
        syntaxHighlighting(defaultHighlightStyle),
        highlightSelectionMatches(),
        EditorView.lineWrapping,
        keymap.of([
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
          indentWithTab,
        ]),
        EditorView.contentAttributes.of({
          'aria-label': 'Contenido del artículo en Markdown',
          spellcheck: 'true',
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange(update.state.doc.toString());
        }),
      ],
    }),
  });
  return {
    /** Release editor listeners before changing tabs or records. */
    destroy() {
      view.destroy();
    },
    /** Read the exact MDX source without converting or normalizing its content. */
    getValue() {
      return view.state.doc.toString();
    },
    /** Replace the current body when importing a Markdown file. */
    setValue(value) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
      });
    },
    /** Insert a reusable component or media reference at the current cursor. */
    insert(value) {
      const range = view.state.selection.main;
      view.dispatch({
        changes: { from: range.from, to: range.to, insert: value },
        selection: { anchor: range.from + value.length },
      });
      view.focus();
    },
    /** Apply toolbar formatting around selected text, using a friendly placeholder if empty. */
    wrap(before, after, fallback) {
      const range = view.state.selection.main,
        value = view.state.sliceDoc(range.from, range.to) || fallback;
      view.dispatch({
        changes: {
          from: range.from,
          to: range.to,
          insert: before + value + after,
        },
        selection: {
          anchor: range.from + before.length,
          head: range.from + before.length + value.length,
        },
      });
      view.focus();
    },
  };
};
