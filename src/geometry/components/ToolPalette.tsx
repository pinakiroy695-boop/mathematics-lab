import { GeometryTool } from '../model/types';
import { TOOL_BY_ID, TOOL_GROUPS, TOOLS, ToolGroupId } from '../tools/tools';

export function ToolPalette({
  tool,
  onPick,
  disabled = false,
}: {
  tool: GeometryTool;
  onPick: (tool: GeometryTool) => void;
  disabled?: boolean;
}) {
  const groups: Array<{ id: ToolGroupId; tools: typeof TOOLS }> = TOOL_GROUPS.map((group) => ({
    id: group.id,
    tools: TOOLS.filter((entry) => entry.group === group.id),
  }));

  return (
    <aside className="geometry-tools" aria-label="Construction tools">
      {groups.map((group) => (
        <div className="geometry-tool-group" key={group.id}>
          <div className="geometry-tool-group__label">{TOOL_GROUPS.find((entry) => entry.id === group.id)?.label}</div>
          <div className="geometry-tool-grid">
            {group.tools.map((entry) => {
              const active = entry.id === tool;
              const shortcut = entry.shortcut ? ` (${entry.shortcut})` : '';
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={`geometry-tool ${active ? 'is-active' : ''}`.trim()}
                  aria-pressed={active}
                  title={`${entry.label}${shortcut} — ${entry.description}`}
                  aria-label={`${entry.label}${shortcut}`}
                  onClick={() => onPick(entry.id)}
                  disabled={disabled}
                >
                  <span className="geometry-tool__glyph" aria-hidden="true">{entry.glyph}</span>
                  <span className="geometry-tool__label">{entry.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="geometry-tools__note">
        {TOOL_BY_ID[tool].description}
      </p>
    </aside>
  );
}
