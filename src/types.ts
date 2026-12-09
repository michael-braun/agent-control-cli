export interface AgentConfig {
  id: string;
  repo: string;
  name: string;
}

export type SkillTarget = 'kiro' | 'claude';

export const SKILL_TARGETS: readonly SkillTarget[] = ['kiro', 'claude'];

export interface SkillConfig {
  id: string;
  repo: string;
  name: string;
  /** Tools the skill is linked into. Missing means `['kiro']` (legacy configs). */
  targets?: SkillTarget[];
}

export interface Settings {
  /** Tools the interactive mode installs skills for. */
  tools: SkillTarget[];
}

export interface Config {
  settings?: Settings;
  agents: AgentConfig[];
  skills: SkillConfig[];
  symlinks: Record<string, string[]>;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  files: string[];
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  dir: string;
  files: string[];
}

export interface Steering {
  name: string;
  description: string;
  dir: string;
  files: string[];
}

export interface RepoMeta {
  agents: Agent[];
  skills: Skill[];
  steerings?: Steering[];
  lastUpdated?: string;
}

export interface KnowledgeBaseResource {
  type: 'knowledgeBase';
  source: string;
  name: string;
  indexType?: 'fast' | 'best';
  include?: string[];
  exclude?: string[];
  autoUpdate?: boolean;
}

export type AgentResource = string | KnowledgeBaseResource;

export interface AgentJson {
  id?: string;
  name?: string;
  description?: string;
  prompt?: string;
  resources?: AgentResource[];
}
