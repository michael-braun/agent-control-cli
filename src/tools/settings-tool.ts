import { isAutoUpdateEnabled, enableAutoUpdate, disableAutoUpdate } from '../utils/cron.js';
import { ensureSettings, saveSettings, detectTools, formatTools, TOOL_LABELS } from '../utils/settings.js';
import { SKILL_TARGETS, type SkillTarget } from '../types.js';

async function toolsSetting(): Promise<void> {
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

export async function settingsTool(): Promise<void> {
  const { select } = await import('@inquirer/prompts');

  while (true) {
    const enabled = isAutoUpdateEnabled();
    const { settings } = ensureSettings();

    const action = await select({
      message: `⚙️  Settings — Tools: ${formatTools(settings.tools)} | Auto-Update: ${enabled ? '\x1b[32menabled\x1b[0m' : '\x1b[33mdisabled\x1b[0m'}`,
      loop: false,
      choices: [
        { name: '🧰  Tools I use (Kiro / Claude Code)', value: 'tools' },
        { name: enabled ? '⏹  Disable auto-update' : '▶️  Enable auto-update (every 6h)', value: 'toggle' },
        { name: '← Back', value: 'back' }
      ],
      default: 'back'
    });

    if (action === 'back') break;

    try {
      if (action === 'tools') {
        await toolsSetting();
      } else if (enabled) {
        disableAutoUpdate();
        console.log('\n  Auto-update disabled.\n');
      } else {
        enableAutoUpdate();
        console.log('\n  Auto-update enabled (every 6 hours).\n');
        console.log('  Logs: ~/.agent-control/logs/auto-update.log\n');
      }
    } catch (err) {
      if ((err as any).name === 'ExitPromptError') throw err;
      console.error('Error:', (err as Error).message);
    }
  }
}
