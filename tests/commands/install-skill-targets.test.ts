import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('parseSkillTargets', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('defaults to kiro', async () => {
    const { parseSkillTargets } = await import('../../src/commands/install-skill.js');
    expect(parseSkillTargets(undefined)).toEqual(['kiro']);
  });

  it('parses comma lists, aliases and dedupes', async () => {
    const { parseSkillTargets } = await import('../../src/commands/install-skill.js');
    expect(parseSkillTargets('claude')).toEqual(['claude']);
    expect(parseSkillTargets('kiro, claude,kiro')).toEqual(['kiro', 'claude']);
    expect(parseSkillTargets(['claude', 'kiro'])).toEqual(['claude', 'kiro']);
    expect(parseSkillTargets('all')).toEqual(['kiro', 'claude']);
  });

  it('rejects unknown targets', async () => {
    const { parseSkillTargets } = await import('../../src/commands/install-skill.js');
    expect(() => parseSkillTargets('cursor')).toThrow(/Unknown target/);
  });

  it('installSkill stores targets in config and passes them on', async () => {
    const config = { agents: [], skills: [] as any[], symlinks: {} };
    const installSkillFiles = vi.fn(() => ({ symlinks: ['/home/.claude/skills/agent-control_s1'] }));

    vi.doMock('../../src/utils/index.js', () => ({
      readConfig: vi.fn(() => config),
      writeConfig: vi.fn()
    }));
    vi.doMock('../../src/analyzer.js', () => ({
      loadRepoMeta: vi.fn(() => ({ agents: [], skills: [{ id: 's1', name: 'Skill', description: 'd', dir: '/x', files: [] }] }))
    }));
    vi.doMock('../../src/symlinks.js', () => ({
      installSkillFiles,
      registerSymlinks: vi.fn(),
      rollbackSkillInstallation: vi.fn()
    }));
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const { installSkill } = await import('../../src/commands/install-skill.js');
    await installSkill('repo', 's1', { target: 'claude' });

    expect(installSkillFiles).toHaveBeenCalledWith(expect.objectContaining({ id: 's1' }), ['claude']);
    expect(config.skills[0]).toMatchObject({ id: 's1', targets: ['claude'] });
  });
});
