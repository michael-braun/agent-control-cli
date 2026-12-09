import { existsSync, readdirSync, lstatSync, readlinkSync, statSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';
import { REPOS_DIR } from '../../constants.js';

export interface DirtyRepoResult {
  issues: number;
  dirtyRepos: Array<{ name: string; path: string }>;
}

export function checkRepoDirty(): DirtyRepoResult {
  console.log('\nChecking for uncommitted changes in repositories...');

  const dirtyRepos: Array<{ name: string; path: string }> = [];

  if (!existsSync(REPOS_DIR)) {
    return { issues: 0, dirtyRepos };
  }

  const entries = readdirSync(REPOS_DIR);
  const repos = entries.filter(entry => {
    const fullPath = join(REPOS_DIR, entry);
    try {
      return statSync(fullPath).isDirectory();
    } catch {
      return false;
    }
  });

  for (const repo of repos) {
    const repoPath = join(REPOS_DIR, repo);

    try {
      const stat = lstatSync(repoPath);

      // Resolve symlinks to their target
      let targetPath = repoPath;
      if (stat.isSymbolicLink()) {
        const target = readlinkSync(repoPath);
        if (!existsSync(target)) {
          continue; // Broken symlink, handled by checkRepositories
        }
        targetPath = target;
      }

      // Only check git repos
      if (!existsSync(join(targetPath, '.git'))) {
        continue;
      }

      const status = execSync('git status --porcelain', {
        cwd: targetPath,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
      }).trim();

      if (status.length > 0) {
        const changedFiles = status.split('\n').length;
        console.log(`  ⚠️  Repository '${repo}' has ${changedFiles} uncommitted change${changedFiles !== 1 ? 's' : ''}`);
        dirtyRepos.push({ name: repo, path: targetPath });
      } else {
        console.log(`  ✓ Repository '${repo}' is clean`);
      }
    } catch {
      // Git command failed — skip, other checks handle this
      continue;
    }
  }

  return { issues: dirtyRepos.length, dirtyRepos };
}
