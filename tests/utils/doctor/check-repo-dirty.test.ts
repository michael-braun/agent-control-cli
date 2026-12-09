import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('checkRepoDirty', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('returns no issues when repos dir does not exist', async () => {
    vi.doMock('fs', () => ({
      existsSync: vi.fn(() => false),
      readdirSync: vi.fn(),
      lstatSync: vi.fn(),
      readlinkSync: vi.fn(),
      statSync: vi.fn()
    }));
    vi.doMock('child_process', () => ({ execSync: vi.fn() }));
    vi.doMock('../../../src/constants.js', () => ({ REPOS_DIR: '/repos' }));

    const { checkRepoDirty } = await import('../../../src/utils/doctor/check-repo-dirty.js');
    const result = checkRepoDirty();

    expect(result.issues).toBe(0);
    expect(result.dirtyRepos).toHaveLength(0);
  });

  it('detects dirty git repository', async () => {
    vi.doMock('fs', () => ({
      existsSync: vi.fn((p: string) => {
        if (p === '/repos') return true;
        if (p === '/repos/my-repo/.git') return true;
        return false;
      }),
      readdirSync: vi.fn(() => ['my-repo']),
      statSync: vi.fn(() => ({ isDirectory: () => true })),
      lstatSync: vi.fn(() => ({ isSymbolicLink: () => false })),
      readlinkSync: vi.fn()
    }));
    vi.doMock('child_process', () => ({
      execSync: vi.fn(() => ' M file1.ts\n?? file2.ts')
    }));
    vi.doMock('../../../src/constants.js', () => ({ REPOS_DIR: '/repos' }));

    const { checkRepoDirty } = await import('../../../src/utils/doctor/check-repo-dirty.js');
    const result = checkRepoDirty();

    expect(result.issues).toBe(1);
    expect(result.dirtyRepos).toHaveLength(1);
    expect(result.dirtyRepos[0].name).toBe('my-repo');
  });

  it('reports clean git repository as no issue', async () => {
    vi.doMock('fs', () => ({
      existsSync: vi.fn((p: string) => {
        if (p === '/repos') return true;
        if (p === '/repos/my-repo/.git') return true;
        return false;
      }),
      readdirSync: vi.fn(() => ['my-repo']),
      statSync: vi.fn(() => ({ isDirectory: () => true })),
      lstatSync: vi.fn(() => ({ isSymbolicLink: () => false })),
      readlinkSync: vi.fn()
    }));
    vi.doMock('child_process', () => ({
      execSync: vi.fn(() => '')
    }));
    vi.doMock('../../../src/constants.js', () => ({ REPOS_DIR: '/repos' }));

    const { checkRepoDirty } = await import('../../../src/utils/doctor/check-repo-dirty.js');
    const result = checkRepoDirty();

    expect(result.issues).toBe(0);
    expect(result.dirtyRepos).toHaveLength(0);
  });

  it('resolves symlinked repo and checks the target', async () => {
    vi.doMock('fs', () => ({
      existsSync: vi.fn((p: string) => {
        if (p === '/repos') return true;
        if (p === '/real/path') return true;
        if (p === '/real/path/.git') return true;
        return false;
      }),
      readdirSync: vi.fn(() => ['my-repo']),
      statSync: vi.fn(() => ({ isDirectory: () => true })),
      lstatSync: vi.fn(() => ({ isSymbolicLink: () => true })),
      readlinkSync: vi.fn(() => '/real/path')
    }));
    vi.doMock('child_process', () => ({
      execSync: vi.fn(() => 'M  dirty-file.ts')
    }));
    vi.doMock('../../../src/constants.js', () => ({ REPOS_DIR: '/repos' }));

    const { checkRepoDirty } = await import('../../../src/utils/doctor/check-repo-dirty.js');
    const result = checkRepoDirty();

    expect(result.issues).toBe(1);
    expect(result.dirtyRepos[0].path).toBe('/real/path');
  });

  it('skips repos without .git directory', async () => {
    vi.doMock('fs', () => ({
      existsSync: vi.fn((p: string) => {
        if (p === '/repos') return true;
        return false; // No .git dir
      }),
      readdirSync: vi.fn(() => ['no-git-repo']),
      statSync: vi.fn(() => ({ isDirectory: () => true })),
      lstatSync: vi.fn(() => ({ isSymbolicLink: () => false })),
      readlinkSync: vi.fn()
    }));
    vi.doMock('child_process', () => ({ execSync: vi.fn() }));
    vi.doMock('../../../src/constants.js', () => ({ REPOS_DIR: '/repos' }));

    const { checkRepoDirty } = await import('../../../src/utils/doctor/check-repo-dirty.js');
    const result = checkRepoDirty();

    expect(result.issues).toBe(0);
    expect(result.dirtyRepos).toHaveLength(0);
  });
});
