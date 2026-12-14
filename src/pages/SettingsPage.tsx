import { useRef, useState } from 'react';
import { useProgress } from '../progress/ProgressProvider';
import { MODULE_BY_ID } from '../content/curriculum';
import { Button, Callout, Modal, NumberField, Panel, SelectField, TextField, Toggle } from '../components/ui';
import { ModuleId, ThemeMode } from '../types';
import { SCHEMA_VERSION, storageKeyFor } from '../progress/storage';
import { useClass } from '../classes/ClassProvider';

export function SettingsPage() {
  const {
    data,
    preferences,
    updatePreferences,
    downloadExport,
    importData,
    resetModule,
    resetAllProgress,
    resetPreferences,
  } = useProgress();

  const { modules, info, classId, enabledOptional, toggleOptionalTopic, resetOptionalTopics } = useClass();
  const [moduleToReset, setModuleToReset] = useState<ModuleId>(modules[0]?.id ?? 'rational');
  const activeModuleToReset = modules.some((m) => m.id === moduleToReset) ? moduleToReset : (modules[0]?.id ?? 'rational');
  const optionalTopics = modules.flatMap((m) => m.topics.filter((t) => t.optional).map((t) => ({ module: m, topic: t, key: `${m.id}:${t.id}` })));
  const [confirm, setConfirm] = useState<null | 'module' | 'all' | 'preferences'>(null);
  const [importText, setImportText] = useState('');
  const [importMessage, setImportMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const runImport = (text: string) => {
    const result = importData(text);
    if (result.ok) {
      setImportMessage({ tone: 'success', text: 'Progress imported and applied.' });
      setImportText('');
    } else {
      setImportMessage({ tone: 'error', text: result.error ?? 'The file could not be imported.' });
    }
  };

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Settings</div>
        <h1>Preferences and data</h1>
        <p>Adjust the interface and look after the progress saved in this browser.</p>
      </header>

      <div className="settings-grid">
        <div className="stack">
          <Panel>
            <div className="panel-head">
              <div>
                <h3>Learning preferences</h3>
                <p>Applied immediately and stored locally.</p>
              </div>
            </div>
            <div className="stack">
              <TextField
                label="Display name"
                value={preferences.displayName}
                onChange={(value) => updatePreferences({ displayName: value.slice(0, 40) })}
                placeholder="Student"
                hint="Optional. Used in the dashboard greeting and profile menu, stored only in this browser."
              />
              <NumberField
                label="Daily question target"
                value={preferences.dailyTarget}
                onChange={(value) => {
                  const target = Number(value);
                  if (Number.isFinite(target) && target >= 5 && target <= 50) {
                    updatePreferences({ dailyTarget: Math.round(target) });
                  }
                }}
                min={5}
                max={50}
                unit="questions"
                hint="Between 5 and 50 questions a day. Progress resets each morning."
              />
              <SelectField
                label="Default practice difficulty"
                value={preferences.defaultDifficulty}
                onChange={(v) => updatePreferences({ defaultDifficulty: v as typeof preferences.defaultDifficulty })}
                options={[
                  { value: 'easy', label: 'Easy: build confidence' },
                  { value: 'medium', label: 'Medium: exam standard' },
                  { value: 'hard', label: 'Hard: extension' },
                ]}
                hint="Practice sessions still mix in the next difficulty once you are comfortable."
              />
              <SelectField
                label="Theme"
                value={preferences.theme}
                onChange={(v) => updatePreferences({ theme: v as ThemeMode })}
                options={[
                  { value: 'system', label: 'Follow system' },
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
                hint="Dark mode keeps the editorial palette with lower light output."
              />
              <SelectField
                label="Text size"
                value={preferences.fontScale}
                onChange={(v) => updatePreferences({ fontScale: v as 'normal' | 'large' })}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'large', label: 'Large' },
                ]}
              />
              <Toggle
                label="Reduce motion"
                checked={preferences.reduceMotion}
                onChange={(checked) => updatePreferences({ reduceMotion: checked })}
                description="Turns off interface transitions and animations."
              />
              <Toggle
                label="Sound effects"
                checked={preferences.sound}
                onChange={(checked) => updatePreferences({ sound: checked })}
                description="Short tones confirm correct and incorrect answers and the end of a practice session."
              />
            </div>
          </Panel>

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Backup and restore</h3>
                <p>Progress lives only in this browser. Export a copy before clearing site data.</p>
              </div>
              <Button onClick={downloadExport}>Export progress (.json)</Button>
            </div>
            <div className="stack">
              <div className="row">
                <Button onClick={() => fileRef.current?.click()}>Choose a backup file</Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  style={{ display: 'none' }}
                  aria-label="Import progress file"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => runImport(String(reader.result ?? ''));
                    reader.onerror = () => setImportMessage({ tone: 'error', text: 'The file could not be read.' });
                    reader.readAsText(file);
                    event.target.value = '';
                  }}
                />
                <span className="tiny muted">The file is validated before anything is changed.</span>
              </div>
              <TextField
                label="Or paste backup JSON"
                value={importText}
                onChange={setImportText}
                placeholder='{"app":"mathematics-lab", ...}'
              />
              <Button size="sm" onClick={() => runImport(importText)} disabled={!importText.trim()}>
                Validate and import
              </Button>
              {importMessage ? (
                <Callout tone={importMessage.tone === 'success' ? 'success' : 'error'}>{importMessage.text}</Callout>
              ) : null}
            </div>
          </Panel>

          {classId === '7' ? (
            <Panel>
              <div className="panel-head">
                <div>
                  <h3>Curriculum configuration</h3>
                  <p>School-specific extension topics. Switch off anything your school does not examine.</p>
                </div>
                <Button size="sm" variant="ghost" onClick={resetOptionalTopics}>Enable all</Button>
              </div>
              {optionalTopics.length === 0 ? (
                <p className="small muted">All optional topics are currently switched off.</p>
              ) : (
                <div className="stack tight">
                  {optionalTopics.map(({ module, topic, key }) => (
                    <Toggle
                      key={key}
                      label={`${topic.title} (${module.name})`}
                      checked={enabledOptional.includes(key)}
                      onChange={() => toggleOptionalTopic(key)}
                      description={topic.summary}
                    />
                  ))}
                </div>
              )}
              <p className="tiny muted" style={{ marginTop: 10 }}>
                Disabled topics disappear from the modules, practice pools and exam papers for this class.
              </p>
            </Panel>
          ) : null}

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Stored data</h3>
                <p>Schema version {SCHEMA_VERSION} · {info.label}</p>
              </div>
            </div>
            <div className="grid-2">
              <div className="metric-line"><span className="muted">Attempts</span><strong>{data.attempts.length}</strong></div>
              <div className="metric-line"><span className="muted">Sessions</span><strong>{data.sessions.length}</strong></div>
              <div className="metric-line"><span className="muted">Topics opened</span><strong>{Object.keys(data.studiedTopics).length}</strong></div>
              <div className="metric-line"><span className="muted">Bookmarks</span><strong>{data.bookmarks.length}</strong></div>
              <div className="metric-line"><span className="muted">Stored mistakes</span><strong>{Object.keys(data.mistakes).length}</strong></div>
              <div className="metric-line"><span className="muted">Storage key</span><strong className="mono">{storageKeyFor(classId)}</strong></div>
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel>
            <div className="panel-head"><h3>Reset one module</h3></div>
            <p className="small muted" style={{ marginBottom: 10 }}>
              Removes that module's attempts, sessions, mistakes and studied topics. Other modules are untouched.
            </p>
            <SelectField
              label="Module"
              value={activeModuleToReset}
              onChange={(v) => setModuleToReset(v as ModuleId)}
              options={modules.map((m) => ({ value: m.id, label: m.name }))}
            />
            <Button variant="danger" size="sm" onClick={() => setConfirm('module')}>
              Reset {MODULE_BY_ID[activeModuleToReset].name}
            </Button>
          </Panel>

          <div className="danger-zone">
            <div className="panel-head"><h3>Danger zone</h3></div>
            <p className="small muted" style={{ marginBottom: 12 }}>
              These actions cannot be undone. Export a backup first if you might need the data.
            </p>
            <div className="stack tight">
              <Button variant="danger" onClick={() => setConfirm('all')}>Reset all progress</Button>
              <Button variant="danger" onClick={() => setConfirm('preferences')}>Reset preferences</Button>
            </div>
          </div>

          <Panel>
            <div className="panel-head"><h3>About</h3></div>
            <p className="small muted">
              Mathematics Lab is a client-side learning environment for Class 7 and Class 8 ICSE mathematics. Every
              calculation, question and validation runs in your browser. There is no server, no account and no network
              request after loading. Each class keeps its own progress, stored under its own browser key.
            </p>
          </Panel>
        </div>
      </div>

      <Modal
        open={confirm !== null}
        title={
          confirm === 'all' ? 'Reset all progress?' : confirm === 'module' ? `Reset ${MODULE_BY_ID[activeModuleToReset].name}?` : 'Reset preferences?'
        }
        onClose={() => setConfirm(null)}
        actions={
          <>
            <Button onClick={() => setConfirm(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirm === 'all') resetAllProgress();
                if (confirm === 'module') resetModule(activeModuleToReset);
                if (confirm === 'preferences') resetPreferences();
                setConfirm(null);
              }}
            >
              {confirm === 'all' ? 'Reset everything' : confirm === 'module' ? 'Reset module' : 'Reset preferences'}
            </Button>
          </>
        }
      >
        <p>
          {confirm === 'all'
            ? 'All attempts, sessions, topic progress, bookmarks and stored mistakes will be deleted from this browser.'
            : confirm === 'module'
              ? `All recorded work for ${MODULE_BY_ID[activeModuleToReset].name} will be deleted. Bookmarks are kept.`
              : 'Difficulty, text size, motion, theme and sound settings will return to their defaults.'}
        </p>
      </Modal>
    </>
  );
}
