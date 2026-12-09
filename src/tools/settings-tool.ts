import { ensureSettings, saveSettings, detectTools, formatTools, TOOL_LABELS } from '../utils/settings.js';
import { SKILL_TARGETS, type SkillTarget } from '../types.js';

export async function settingsTool(): Promise<void> {
  const { checkbox } = await import('@inquirer/prompts');
  const { settings } = ensureSettings();
  const detected = detectTools();

  console.log(`\nDetected on this machine: ${detected.length ? formatTools(detected) : 'none'}\n`);

  const tools = await checkbox<SkillTarget>({
    message: 'Which tools do you use? (Space: toggle, Enter: save)',
    choices: SKILL_TARGETS.map(t => ({
      name: TOOL_LABELS[t],
      value: t,
      checked: settings.tools.includes(t)
    })),
    validate: (choices) => choices.length > 0 || 'Select at least one tool'
  });

  saveSettings({ ...settings, tools: [...tools] });
  console.log(`\nSaved. Skills will be installed for: ${formatTools(tools)}\n`);
}
