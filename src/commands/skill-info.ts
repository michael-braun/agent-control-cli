import { loadRepoMeta } from '../analyzer.js';
import { readConfig } from '../utils/index.js';

export async function showSkillInfo(repo: string, skillId: string): Promise<void> {
  const meta = loadRepoMeta(repo);

  if (!meta) throw new Error(`Repository ${repo} not found`);

  const skill = meta.skills?.find(s => s.id === skillId);
  if (!skill) throw new Error(`Skill ${skillId} not found in ${repo}`);

  const config = readConfig();
  const installedConfig = config.skills.find(s => s.id === skillId && s.repo === repo);
  const isInstalled = !!installedConfig;

  console.log(`\nSkill Information:\n`);
  console.log(`  ID: ${skill.id}`);
  console.log(`  Name: ${skill.name}`);
  console.log(`  Repository: ${repo}`);
  console.log(`  Description: ${skill.description}`);
  console.log(`  Status: ${isInstalled ? '\x1b[32mInstalled\x1b[0m' : '\x1b[33mNot installed\x1b[0m'}`);
  if (installedConfig) console.log(`  Targets: ${(installedConfig.targets ?? ['kiro']).join(', ')}`);
  console.log(`\n  Files (${skill.files.length}):`);
  for (const file of skill.files) {
    console.log(`    - ${file}`);
  }
  console.log();
}
