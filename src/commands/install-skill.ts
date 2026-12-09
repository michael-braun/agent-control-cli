import { readConfig, writeConfig } from '../utils/index.js';
import { loadRepoMeta } from '../analyzer.js';
import { installSkillFiles, registerSymlinks, rollbackSkillInstallation } from '../symlinks.js';
import { SKILL_TARGETS, type SkillTarget } from '../types.js';

export interface InstallSkillOptions {
  /** Comma-separated list of targets, e.g. `kiro,claude`. Defaults to `kiro`. */
  target?: string | string[];
}

export function parseSkillTargets(value: string | string[] | undefined): SkillTarget[] {
  if (value === undefined) return ['kiro'];

  const raw = (Array.isArray(value) ? value : [value])
    .flatMap(v => v.split(','))
    .map(v => v.trim().toLowerCase())
    .filter(Boolean);

  const expanded = raw.flatMap(v => (v === 'all' || v === 'both' ? [...SKILL_TARGETS] : [v]));
  const invalid = expanded.filter(v => !SKILL_TARGETS.includes(v as SkillTarget));
  if (invalid.length > 0) {
    throw new Error(`Unknown target(s): ${invalid.join(', ')}. Valid targets: ${SKILL_TARGETS.join(', ')}`);
  }
  if (expanded.length === 0) return ['kiro'];

  return [...new Set(expanded)] as SkillTarget[];
}

export async function installSkill(repo: string, skillId: string, options: InstallSkillOptions = {}): Promise<void> {
  const targets = parseSkillTargets(options.target);
  const config = readConfig();
  const meta = loadRepoMeta(repo);

  if (!meta) throw new Error(`Repository ${repo} not found`);

  const skill = meta.skills?.find(s => s.id === skillId);
  if (!skill) throw new Error(`Skill ${skillId} not found in ${repo}`);

  if (config.skills.some(s => s.id === skill.id && s.repo === repo)) {
    throw new Error(`Skill ${skill.name} (${skill.id}) is already installed`);
  }

  let symlinks: string[] = [];
  try {
    const result = installSkillFiles(skill, targets);
    symlinks = result.symlinks;
    config.skills.push({ id: skill.id, repo, name: skill.name, targets });
    writeConfig(config);
    registerSymlinks(skill.id, symlinks);
    console.log(`Installed skill ${skill.name} (${skill.id}) from ${repo} for ${targets.join(', ')}`);
  } catch (err) {
    rollbackSkillInstallation(skill.id, symlinks);
    throw err;
  }
}
