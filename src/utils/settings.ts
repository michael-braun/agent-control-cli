import { existsSync, readdirSync, accessSync, constants as fsConstants } from 'fs';
import { delimiter, join } from 'path';
import { CLAUDE_HOME, KIRO_HOME } from '../constants.js';
import type { Settings, SkillTarget } from '../types.js';
import { readConfig, writeConfig } from './config.js';

export const TOOL_LABELS: Record<SkillTarget, string> = {
  kiro: 'Kiro',
  claude: 'Claude Code'
};

function commandExists(name: string): boolean {
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  for (const dir of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
    for (const ext of exts) {
      try {
        accessSync(join(dir, name + ext), fsConstants.X_OK);
        return true;
      } catch {
        // not found in this directory
      }
    }
  }
  return false;
}

/**
 * True if the tool's home directory holds anything other than the folders
 * agent-control creates itself (ensureDirectories() creates ~/.kiro/agents and
 * ~/.kiro/skills for every user, so their existence says nothing).
 */
function homeInUse(dir: string): boolean {
  if (!existsSync(dir)) return false;
  try {
    return readdirSync(dir).some(entry => entry !== 'agents' && entry !== 'skills');
  } catch {
    return false;
  }
}

/** Detects which supported tools are installed (config dir or binary on PATH). */
export function detectTools(): SkillTarget[] {
  const detected: SkillTarget[] = [];
  if (homeInUse(KIRO_HOME) || commandExists('kiro-cli') || commandExists('kiro')) detected.push('kiro');
  if (homeInUse(CLAUDE_HOME) || commandExists('claude')) detected.push('claude');
  return detected;
}

export function formatTools(tools: SkillTarget[]): string {
  return tools.map(t => TOOL_LABELS[t]).join(' + ');
}

export function readSettings(): Settings | undefined {
  return readConfig().settings;
}

export function saveSettings(settings: Settings): void {
  const config = readConfig();
  config.settings = settings;
  writeConfig(config);
}

/**
 * Returns the stored settings. On first use they are initialised from the
 * detected tools (falling back to Kiro) and persisted.
 */
export function ensureSettings(): { settings: Settings; created: boolean; detected: SkillTarget[] } {
  const existing = readSettings();
  if (existing?.tools?.length) return { settings: existing, created: false, detected: [] };

  const detected = detectTools();
  const settings: Settings = { tools: detected.length > 0 ? detected : ['kiro'] };
  saveSettings(settings);
  return { settings, created: true, detected };
}
