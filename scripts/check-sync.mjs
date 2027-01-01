import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const errors = [];

function fail(message) {
  errors.push(message);
}

function readNormalized(filePath) {
  return readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n').trim();
}

function stripFrontmatter(content) {
  const match = content.match(/^---\n[\s\S]*?\n---\n?/);
  if (!match) {
    return { frontmatter: null, body: content.trim() };
  }
  return {
    frontmatter: match[0],
    body: content.slice(match[0].length).trim(),
  };
}

function parseSimpleYamlScalar(content, key) {
  const match = content.match(new RegExp(`^${key}:\\s*(.+?)\\s*$`, 'm'));
  if (!match) return null;
  return match[1].replace(/^["']|["']$/g, '');
}

function parseSimpleYamlList(content, key) {
  const lines = content.split('\n');
  const items = [];
  let inList = false;

  for (const line of lines) {
    if (!inList) {
      if (new RegExp(`^${key}:\\s*$`).test(line)) {
        inList = true;
        continue;
      }
      const inlineMatch = line.match(new RegExp(`^${key}:\\s*\\[(.+)\\]\\s*$`));
      if (inlineMatch) {
        return inlineMatch[1]
          .split(',')
          .map((item) => item.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean);
      }
    } else {
      const itemMatch = line.match(/^\s+-\s+(.+?)\s*$/);
      if (itemMatch) {
        items.push(itemMatch[1].replace(/^["']|["']$/g, ''));
      } else if (/^\S/.test(line)) {
        break;
      }
    }
  }

  return items;
}

function listMarkdownFiles(dirPath) {
  if (!existsSync(dirPath)) return [];
  return readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort();
}

// 1. Validate plugin.json
const pluginPath = join(root, 'plugin.json');
let plugin = null;

if (!existsSync(pluginPath)) {
  fail('Missing plugin.json');
} else {
  try {
    plugin = JSON.parse(readFileSync(pluginPath, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in plugin.json: ${err.message}`);
  }
}

if (plugin) {
  if (!plugin.name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plugin.name)) {
    fail('plugin.json: "name" must be lowercase kebab-case');
  }
  if (!plugin.version || !/^\d+\.\d+\.\d+$/.test(plugin.version)) {
    fail('plugin.json: "version" must be valid SemVer (MAJOR.MINOR.PATCH)');
  }

  const skillsList = Array.isArray(plugin.skills)
    ? plugin.skills
    : typeof plugin.skills === 'string'
      ? [plugin.skills]
      : [];
  const pointsToApmSkills = skillsList.some(
    (entry) => entry === './.apm/skills' || entry === '.apm/skills',
  );
  if (!pointsToApmSkills) {
    fail('plugin.json: "skills" must include "./.apm/skills"');
  }

  if (plugin.suggestedPrompts !== undefined) {
    if (
      !Array.isArray(plugin.suggestedPrompts) ||
      plugin.suggestedPrompts.length > 3 ||
      plugin.suggestedPrompts.some((p) => typeof p !== 'string' || !p.trim())
    ) {
      fail('plugin.json: "suggestedPrompts" must contain at most 3 non-empty strings');
    }
  }
}

if (existsSync(join(root, 'skills'))) {
  fail('Duplicate root skills/ directory found; keep canonical skills in .apm/skills/');
}

// 2. Validate apm.yml
const apmPath = join(root, 'apm.yml');
if (!existsSync(apmPath)) {
  fail('Missing apm.yml');
} else {
  const apmContent = readNormalized(apmPath);
  const apmName = parseSimpleYamlScalar(apmContent, 'name');
  const apmVersion = parseSimpleYamlScalar(apmContent, 'version');
  const apmTargets = parseSimpleYamlList(apmContent, 'targets');

  if (!apmName) {
    fail('apm.yml: missing "name"');
  } else if (plugin && apmName !== plugin.name) {
    fail(`Manifest name mismatch: plugin.json="${plugin.name}" vs apm.yml="${apmName}"`);
  }

  if (!apmVersion) {
    fail('apm.yml: missing "version"');
  } else if (plugin && apmVersion !== plugin.version) {
    fail(`Manifest version mismatch: plugin.json="${plugin.version}" vs apm.yml="${apmVersion}"`);
  }

  if (!apmTargets.includes('antigravity')) {
    fail('apm.yml: "targets" must include "antigravity"');
  }
}

// 3. Validate end-user rules sync
const pluginRulesPath = join(root, 'rules', 'AGENTS.md');
const apmRulesPath = join(root, '.apm', 'instructions', 'orchestra.instructions.md');

if (!existsSync(pluginRulesPath)) {
  fail('Missing rules/AGENTS.md');
}
if (!existsSync(apmRulesPath)) {
  fail('Missing .apm/instructions/orchestra.instructions.md');
}

if (existsSync(pluginRulesPath) && existsSync(apmRulesPath)) {
  const pluginRules = stripFrontmatter(readNormalized(pluginRulesPath));
  const apmRules = stripFrontmatter(readNormalized(apmRulesPath));

  if (!apmRules.frontmatter || !/applyTo:\s*["']?\*\*["']?/.test(apmRules.frontmatter)) {
    fail('.apm/instructions/orchestra.instructions.md must declare frontmatter applyTo: "**"');
  }
  if (pluginRules.body !== apmRules.body) {
    fail('Rules drift: rules/AGENTS.md body does not match .apm/instructions/orchestra.instructions.md');
  }
}

// 4. Validate subagent definitions sync
const nativeAgentsDir = join(root, 'agents');
const bundledAgentsDir = join(root, '.apm', 'skills', 'implement-plan', 'references', 'agents');
const nativeAgents = listMarkdownFiles(nativeAgentsDir);
const bundledAgents = listMarkdownFiles(bundledAgentsDir);

if (nativeAgents.length !== bundledAgents.length || nativeAgents.some((f, i) => f !== bundledAgents[i])) {
  fail(
    `Subagent file mismatch: agents/=[${nativeAgents.join(', ')}] vs .apm/skills/implement-plan/references/agents/=[${bundledAgents.join(', ')}]`,
  );
} else {
  for (const file of nativeAgents) {
    const nativeContent = readNormalized(join(nativeAgentsDir, file));
    const bundledContent = readNormalized(join(bundledAgentsDir, file));
    if (nativeContent !== bundledContent) {
      fail(`Subagent drift: ${file} differs between agents/ and .apm/skills/implement-plan/references/agents/`);
    }
  }
}

if (errors.length > 0) {
  console.error('Orchestra validation failed:\n');
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log(
  `OK: manifests aligned (v${plugin.version}), rules synced, subagents checked (${nativeAgents.length} pairs).`,
);
