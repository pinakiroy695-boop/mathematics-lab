import { useEffect, useRef, useState } from 'react';
import { GraphExpression, GraphFolder, ParsedExpression } from '../types';
import { Math as Tex } from '../../components/shared/MathText';
import { Icon } from '../../components/ui';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import { CURVE_PALETTE, resolveCurveColor } from '../state/workspace';

interface Props {
  expressions: GraphExpression[];
  folders: GraphFolder[];
  parsed: Map<string, ParsedExpression>;
  selectedId: string | null;
  autoFocusId: string | null;
  onSelect: (id: string) => void;
  onInput: (id: string, input: string) => void;
  onUpdate: (id: string, patch: Partial<Omit<GraphExpression, 'id'>>) => void;
  onToggleVisible: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onCycleColor: (id: string) => void;
  onCaret: (id: string, start: number, end: number) => void;
  registerInput: (id: string, element: HTMLInputElement | null) => void;
  onAddFolder: () => void;
  onUpdateFolder: (id: string, patch: Partial<Omit<GraphFolder, 'id'>>) => void;
  onDeleteFolder: (id: string) => void;
}

function kindLabel(parsed: ParsedExpression | undefined): string {
  if (!parsed) return '';
  switch (parsed.kind) {
    case 'cartesian':
      return 'y = f(x)';
    case 'vertical':
      return 'x = f(y)';
    case 'implicit':
      return 'implicit equation';
    case 'inequality':
      return 'inequality region';
    case 'parametric':
      return 'parametric curve';
    case 'polar':
      return 'polar curve';
    case 'point':
      return 'point';
    case 'constant':
      return 'parameter';
    case 'definition':
      return 'function definition';
    case 'sequence':
      return 'sequence';
    default:
      return '';
  }
}

function ErrorText({ parsed }: { parsed: ParsedExpression | undefined }) {
  if (!parsed?.issue) return null;
  return (
    <p className="calc-expr__error" role="alert">
      {parsed.issue.message}
      {parsed.issue.position !== undefined ? (
        <span className="calc-expr__position"> · position {parsed.issue.position + 1}</span>
      ) : null}
    </p>
  );
}

function ExpressionRow({
  expression,
  parsed,
  selected,
  autoFocus,
  folders,
  themeName,
  onSelect,
  onInput,
  onUpdate,
  onToggleVisible,
  onDelete,
  onDuplicate,
  onMove,
  onCycleColor,
  onCaret,
  registerInput,
}: {
  expression: GraphExpression;
  parsed: ParsedExpression | undefined;
  selected: boolean;
  autoFocus: boolean;
  folders: GraphFolder[];
  themeName: 'light' | 'dark';
  onSelect: () => void;
  onInput: (input: string) => void;
  onUpdate: (patch: Partial<Omit<GraphExpression, 'id'>>) => void;
  onToggleVisible: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (direction: -1 | 1) => void;
  onCycleColor: () => void;
  onCaret: (start: number, end: number) => void;
  registerInput: (element: HTMLInputElement | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const resolved = resolveCurveColor(expression.color, themeName);
  const params = parsed?.parameters ?? [];

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
      const length = inputRef.current?.value.length ?? 0;
      inputRef.current?.setSelectionRange(length, length);
    }
  }, [autoFocus]);

  return (
    <div
      className={`calc-expr ${selected ? 'calc-expr--selected' : ''} ${!expression.visible ? 'calc-expr--hidden' : ''}`.trim()}
      onMouseDown={() => onSelect()}
    >
      <button
        type="button"
        className="calc-color"
        style={{ background: resolved }}
        onClick={(event) => {
          event.stopPropagation();
          onCycleColor();
        }}
        aria-label={`Change colour for ${expression.input || 'expression'}`}
        title="Change curve colour"
      />
      <div className="calc-expr__body">
        <div className="calc-expr__line">
          <input
            ref={(element) => {
              inputRef.current = element;
              registerInput(element);
            }}
            className={`calc-expr__input ${parsed?.issue ? 'is-invalid' : ''}`.trim()}
            value={expression.input}
            onChange={(event) => {
              onSelect();
              onInput(event.target.value);
              onCaret(event.target.selectionStart ?? 0, event.target.selectionEnd ?? 0);
            }}
            onFocus={(event) => {
              onSelect();
              onCaret(event.target.selectionStart ?? 0, event.target.selectionEnd ?? 0);
            }}
            onSelect={(event) => {
              const target = event.currentTarget;
              onCaret(target.selectionStart ?? 0, target.selectionEnd ?? 0);
            }}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder="y = x^2"
            aria-label="Mathematical expression"
            aria-invalid={Boolean(parsed?.issue)}
            aria-describedby={`${expression.id}-kind`}
            inputMode="text"
          />
          <button
            type="button"
            className={`calc-iconbtn ${!expression.visible ? 'is-muted' : ''}`.trim()}
            onClick={(event) => {
              event.stopPropagation();
              onToggleVisible();
            }}
            aria-label={expression.visible ? 'Hide graph' : 'Show graph'}
            aria-pressed={!expression.visible}
            title={expression.visible ? 'Hide graph' : 'Show graph'}
          >
            <Icon name={expression.visible ? 'eye' : 'eyeOff'} size={15} />
          </button>
          <button
            type="button"
            className="calc-iconbtn"
            onClick={(event) => {
              event.stopPropagation();
              setOptionsOpen((value) => !value);
            }}
            aria-expanded={optionsOpen}
            aria-label="Expression options"
            title="Expression options"
          >
            ⋯
          </button>
        </div>

        <div className="calc-expr__meta" id={`${expression.id}-kind`}>
          <span>{kindLabel(parsed)}</span>
          {parsed?.kind === 'definition' ? <span>· defines {parsed.name}</span> : null}
          {params.length > 0 ? <span>· parameters: {params.join(', ')}</span> : null}
        </div>

        <ErrorText parsed={parsed} />

        {!parsed?.issue && parsed?.latex && parsed.kind !== 'empty' ? (
          <div className="calc-expr__preview" aria-hidden="true">
            <Tex latex={parsed.latex} />
          </div>
        ) : null}

        {optionsOpen ? (
          <div className="calc-expr__options">
            <label className="calc-expr__option">
              <span>Label</span>
              <input
                value={expression.label ?? ''}
                maxLength={40}
                placeholder="Optional"
                onChange={(event) => onUpdate({ label: event.target.value })}
              />
            </label>
            <label className="calc-expr__option">
              <span>Group</span>
              <select
                value={expression.folderId ?? ''}
                onChange={(event) => onUpdate({ folderId: event.target.value || null })}
              >
                <option value="">Ungrouped</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </label>
            {parsed?.kind === 'parametric' || parsed?.kind === 'polar' ? (
              <>
                <label className="calc-expr__option calc-expr__option--number">
                  <span>Range from</span>
                  <input
                    type="number"
                    value={expression.tMin ?? 0}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value)) onUpdate({ tMin: value });
                    }}
                  />
                </label>
                <label className="calc-expr__option calc-expr__option--number">
                  <span>to</span>
                  <input
                    type="number"
                    value={expression.tMax ?? Math.PI * 2}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isFinite(value)) onUpdate({ tMax: value });
                    }}
                  />
                </label>
              </>
            ) : null}
            <div className="calc-expr__option-actions">
              <button type="button" className="calc-textbtn" onClick={onDuplicate}>
                Duplicate
              </button>
              <button type="button" className="calc-textbtn" onClick={() => onMove(-1)}>
                Move up
              </button>
              <button type="button" className="calc-textbtn" onClick={() => onMove(1)}>
                Move down
              </button>
              <button type="button" className="calc-textbtn calc-textbtn--danger" onClick={onDelete}>
                Delete
              </button>
            </div>
            <div className="calc-swatches" role="group" aria-label="Curve colour">
              {CURVE_PALETTE.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`calc-swatch ${expression.color === entry.id ? 'active' : ''}`.trim()}
                  style={{ background: entry[themeName] }}
                  onClick={() => onUpdate({ color: entry.id })}
                  aria-label={`Use ${entry.id} line colour`}
                  aria-pressed={expression.color === entry.id}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FolderHeader({
  folder,
  count,
  onUpdate,
  onDelete,
}: {
  folder: GraphFolder;
  count: number;
  onUpdate: (patch: Partial<Omit<GraphFolder, 'id'>>) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(folder.name);

  useEffect(() => setName(folder.name), [folder.name]);

  const commit = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== folder.name) onUpdate({ name: trimmed });
    else setName(folder.name);
  };

  return (
    <div className="calc-folder-head">
      <button
        type="button"
        className="calc-folder-toggle"
        onClick={() => onUpdate({ collapsed: !folder.collapsed })}
        aria-expanded={!folder.collapsed}
        aria-label={folder.collapsed ? 'Expand group' : 'Collapse group'}
      >
        <Icon name="chevron" size={12} className={folder.collapsed ? '' : 'is-open'} />
      </button>
      <input
        className="calc-folder-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') {
            setName(folder.name);
            event.currentTarget.blur();
          }
        }}
        aria-label="Group name"
      />
      <span className="calc-folder-count">{count}</span>
      <button
        type="button"
        className="calc-iconbtn"
        onClick={() => {
          if (window.confirm(`Delete the group "${folder.name}"? Its expressions stay in the list.`)) {
            onDelete();
          }
        }}
        aria-label="Delete group"
        title="Delete group"
      >
        <Icon name="close" size={12} />
      </button>
    </div>
  );
}

export function ExpressionEditor({
  expressions,
  folders,
  parsed,
  selectedId,
  autoFocusId,
  onSelect,
  onInput,
  onUpdate,
  onToggleVisible,
  onDelete,
  onDuplicate,
  onMove,
  onCycleColor,
  onCaret,
  registerInput,
  onAddFolder,
  onUpdateFolder,
  onDeleteFolder,
}: Props) {
  const themeName = useResolvedTheme();

  const renderRow = (expression: GraphExpression) => (
    <ExpressionRow
      key={expression.id}
      expression={expression}
      parsed={parsed.get(expression.id)}
      selected={selectedId === expression.id}
      autoFocus={autoFocusId === expression.id}
      folders={folders}
      themeName={themeName}
      onSelect={() => onSelect(expression.id)}
      onInput={(input) => onInput(expression.id, input)}
      onUpdate={(patch) => onUpdate(expression.id, patch)}
      onToggleVisible={() => onToggleVisible(expression.id)}
      onDelete={() => onDelete(expression.id)}
      onDuplicate={() => onDuplicate(expression.id)}
      onMove={(direction) => onMove(expression.id, direction)}
      onCycleColor={() => onCycleColor(expression.id)}
      onCaret={(start, end) => onCaret(expression.id, start, end)}
      registerInput={(element) => registerInput(expression.id, element)}
    />
  );

  const ungrouped = expressions.filter((expression) => !expression.folderId);

  return (
    <div className="calc-expressions">
      {expressions.length === 0 ? (
        <div className="calc-empty">
          <p>No expressions yet.</p>
          <p className="calc-hint">
            Add one in the field above, or type something like <code>y = x^2 - 4</code>.
          </p>
        </div>
      ) : null}

      {ungrouped.map(renderRow)}

      {folders.map((folder) => {
        const items = expressions.filter((expression) => expression.folderId === folder.id);
        return (
          <div className="calc-folder" key={folder.id}>
            <FolderHeader
              folder={folder}
              count={items.length}
              onUpdate={(patch) => onUpdateFolder(folder.id, patch)}
              onDelete={() => onDeleteFolder(folder.id)}
            />
            {!folder.collapsed ? items.map(renderRow) : null}
          </div>
        );
      })}

      <div className="calc-list-foot">
        <button type="button" className="calc-textbtn" onClick={onAddFolder}>
          + New group
        </button>
        <span className="tiny muted">{expressions.length} expression{expressions.length === 1 ? '' : 's'}</span>
      </div>
    </div>
  );
}
