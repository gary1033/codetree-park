// Bundled into the two portable course pages. No CDN, eval or editor telemetry.
import {EditorState, Compartment} from '@codemirror/state';
import {EditorView, keymap, highlightActiveLine, lineNumbers,
        highlightActiveLineGutter, highlightSpecialChars, drawSelection} from '@codemirror/view';
import {history, defaultKeymap, historyKeymap, indentWithTab} from '@codemirror/commands';
import {closeBrackets, closeBracketsKeymap} from '@codemirror/autocomplete';
import {searchKeymap, highlightSelectionMatches} from '@codemirror/search';
import {bracketMatching, indentUnit, HighlightStyle,
        syntaxHighlighting} from '@codemirror/language';
import {tags as t} from '@lezer/highlight';
import {python} from '@codemirror/lang-python';
import {cpp} from '@codemirror/lang-cpp';

const paint = HighlightStyle.define([
  {tag: [t.keyword,t.modifier,t.controlKeyword,t.operatorKeyword], color:'#8dd8ff'},
  {tag: [t.function(t.variableName),t.function(t.propertyName),t.macroName], color:'#ffdb93'},
  {tag: [t.typeName,t.className,t.namespace,t.standard(t.variableName)], color:'#87e6d4'},
  {tag: [t.string,t.character,t.special(t.string)], color:'#b3e8ab'},
  {tag: [t.number,t.bool,t.null,t.atom], color:'#ffc19f'},
  {tag: [t.comment,t.docComment], color:'#a0b9c1', fontStyle:'italic'},
  {tag: [t.meta,t.processingInstruction,t.self], color:'#d2b9ff'},
  {tag: [t.operator,t.punctuation], color:'#c9d9e8'},
  {tag: t.invalid, color:'#ffafa5'}
]);
const appearance = EditorView.theme({
  '&': {height:'100%',backgroundColor:'#142b36',color:'#f0f6fd',fontSize:'inherit'},
  '&.cm-focused': {outline:'none'},
  '.cm-scroller': {fontFamily:'inherit',lineHeight:'1.76',overscrollBehavior:'contain'},
  '.cm-content': {padding:'14px 0',caretColor:'#ffe18c'},
  '.cm-line': {padding:'0 14px'},
  '.cm-gutters': {border:'none',backgroundColor:'#102732',color:'#96b4bf'},
  '.cm-lineNumbers .cm-gutterElement': {padding:'0 10px 0 13px',minWidth:'3em',fontSize:'0.91em'},
  '.cm-activeLine,.cm-activeLineGutter': {backgroundColor:'#1f414e'},
  '.cm-activeLineGutter': {color:'#ffd974'},
  '.cm-cursor': {borderLeftColor:'#ffe18c',borderLeftWidth:'2px'},
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {backgroundColor:'#315c73'},
  '&.cm-focused .cm-matchingBracket': {outline:'1px solid #a6c6d4',color:'#ffe293'},
  '.cm-panels': {backgroundColor:'#213f4d',color:'#fff',fontFamily:'system-ui'},
  '.cm-panel input': {backgroundColor:'#112832',color:'white',border:'1px solid #7092a0',width:'auto'},
  '.cm-panel button': {color:'white',background:'#375564',border:'none'}
},{dark:true});
const phrases = EditorState.phrases.of({
  'Find':'尋找', 'Replace':'取代', 'replace':'取代', 'replace all':'全部取代',
  'next':'下一個', 'previous':'上一個', 'all':'全部', 'close':'關閉',
  'match case':'區分大小寫','regexp':'規則運算式','by word':'全字比對',
  'Go to line':'前往行號','go':'前往','No matches':'找不到相符內容',
  'current match':'目前的相符項目','on line':'所在行','replaced $ matches':'已取代 $ 個相符項目'
});

export function create({parent, doc, isCpp, onChange, onPosition, run}) {
  const wrap = new Compartment();
  const view = new EditorView({
    parent, doc, extensions:[
      appearance, phrases, lineNumbers(), highlightActiveLineGutter(), highlightSpecialChars(),
      history(), drawSelection(), bracketMatching(), closeBrackets(),
      highlightActiveLine(), highlightSelectionMatches(), wrap.of(EditorView.lineWrapping),
      EditorState.tabSize.of(4), indentUnit.of('    '), syntaxHighlighting(paint),
      isCpp ? cpp() : python(),
      EditorView.contentAttributes.of({
        'aria-label':(isCpp?'C++':'Python')+' 程式碼編輯器',
        'aria-describedby':'code-keyboard', 'aria-keyshortcuts':'Control+Enter Meta+Enter',
        spellcheck:'false', autocapitalize:'off', autocorrect:'off', translate:'no'
      }),
      keymap.of([{key:'Mod-Enter',run:()=>{ run(); return true; }},
                 ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
      EditorView.updateListener.of(update=>{
        if (update.docChanged) onChange(update.state.doc.toString());
        if (update.docChanged || update.selectionSet) {
          const pos = update.state.selection.main.head, line = update.state.doc.lineAt(pos);
          onPosition(line.number, pos - line.from + 1);
        }
      })
    ]
  });
  return {
    read: () => view.state.doc.toString(),
    replace(text) {
      view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text},
                     selection:{anchor:0},scrollIntoView:true});
    },
    focus: () => view.focus(),
    line(number) {
      if (number < 1 || number > view.state.doc.lines) return;
      const {from,to} = view.state.doc.line(number);
      view.dispatch({selection:{anchor:from,head:to},
                     effects:EditorView.scrollIntoView(from,{y:'center'})});
      view.focus();
    },
    wrap: enabled => view.dispatch({effects:wrap.reconfigure(enabled ? EditorView.lineWrapping : [])}),
    measure: () => view.requestMeasure(),
    destroy: () => view.destroy()
  };
}
