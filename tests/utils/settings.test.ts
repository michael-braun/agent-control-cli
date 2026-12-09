import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('settings', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  function setup(opts: { dirs: string[]; config: any; entries?: Record<string, string[]> }) {
    const writeConfig = vi.fn();
    vi.doMock('fs', () => ({
      existsSync: vi.fn((p: string) => opts.dirs.includes(p)),
      readdirSync: vi.fn((p: string) => opts.entries?.[p] ?? ['settings.json']),
      accessSync: vi.fn(() => { throw new Error('nope'); }),
      constants: { X_OK: 1 }
    }));
    vi.doMock('../../src/constants.js', () => ({ KIRO_HOME: '/h/.kiro', CLAUDE_HOME: '/h/.claude' }));
    vi.doMock('../../src/utils/config.js', () => ({
      readConfig: vi.fn(() => opts.config),
      writeConfig
    }));
    return { writeConfig };
  }

  it('detects tools by config directory', async () => {
    setup({ dirs: ['/h/.claude'], config: {} });
    const { detectTools } = await import('../../src/utils/settings.js');
    expect(detectTools()).toEqual(['claude']);
  });

  it('ignores folders agent-control creates itself', async () => {
    setup({ dirs: ['/h/.kiro', '/h/.claude'], config: {}, entries: { '/h/.kiro': ['agents', 'skills'], '/h/.claude': ['projects'] } });
    const { detectTools } = await import('../../src/utils/settings.js');
    expect(detectTools()).toEqual(['claude']);
  });

  it('initialises settings from detection and persists them', async () => {
    const { writeConfig } = setup({ dirs: ['/h/.kiro', '/h/.claude'], config: { agents: [], skills: [], symlinks: {} } });
    const { ensureSettings } = await import('../../src/utils/settings.js');
    const result = ensureSettings();
    expect(result).toMatchObject({ created: true, settings: { tools: ['kiro', 'claude'] } });
    expect(writeConfig).toHaveBeenCalledWith(expect.objectContaining({ settings: { tools: ['kiro', 'claude'] } }));
  });

  it('falls back to kiro when nothing is detected', async () => {
    setup({ dirs: [], config: {} });
    const { ensureSettings } = await import('../../src/utils/settings.js');
    expect(ensureSettings().settings.tools).toEqual(['kiro']);
  });

  it('keeps existing settings untouched', async () => {
    const { writeConfig } = setup({ dirs: ['/h/.kiro'], config: { settings: { tools: ['claude'] } } });
    const { ensureSettings } = await import('../../src/utils/settings.js');
    expect(ensureSettings()).toMatchObject({ created: false, settings: { tools: ['claude'] } });
    expect(writeConfig).not.toHaveBeenCalled();
  });
});
