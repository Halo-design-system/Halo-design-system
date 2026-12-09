import { useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, SegmentedControl, Tab, TabList, TabPanel, Tabs } from '@halo-ds/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { CodeBlock } from '../CodeBlock';
import { Changelog } from './Changelog';
import { Link, links, useRoute } from '../router';
import { brandBlocks, parseHex } from '../../../../packages/cli/src/colour';

// ---------- Shared bits ----------

const managers = ['npm', 'pnpm', 'yarn', 'bun'] as const;
type Manager = (typeof managers)[number];
const add: Record<Manager, string> = { npm: 'npm install', pnpm: 'pnpm add', yarn: 'yarn add', bun: 'bun add' };
const run: Record<Manager, string> = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' };

/** One package-manager choice for the whole Docs section, so every command matches. */
let chosen: Manager = 'npm';
function useManager() {
  const [pm, setPm] = useState<Manager>(chosen);
  const set = (m: Manager) => {
    chosen = m;
    setPm(m);
  };
  const picker = (
    <SegmentedControl aria-label="Package manager" size="sm" value={pm} onValueChange={(v) => set(v as Manager)} options={managers.map((m) => ({ value: m, label: m }))} />
  );
  return { pm, picker };
}

function Head({ title, lede }: { title: string; lede: ReactNode }) {
  return (
    <header className="page-head">
      <p className="eyebrow">Docs</p>
      <h1>{title}</h1>
      <p className="lede">{lede}</p>
    </header>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="docs-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="step" aria-labelledby={`step-${n}`}>
      <span className="step-n" aria-hidden="true">{n}</span>
      <div className="step-body">
        <h3 id={`step-${n}`}>{title}</h3>
        {children}
      </div>
    </section>
  );
}

const usage = `import { Button, InputField } from '@halo-ds/react';

export default function App() {
  return (
    <form>
      <InputField label="Email" type="email" placeholder="name@company.com" />
      <Button type="submit">Continue</Button>
    </form>
  );
}`;

// ---------- Pages ----------

function Introduction() {
  return (
    <>
      <Head title="Introduction" lede="An open-source design system: a Figma library and React components built from the same tokens." />
      <Section id="what" title="What you get">
        <ul className="docs-list">
          <li><strong>56 React components</strong> that work with the keyboard and screen readers, in light and dark mode.</li>
          <li><strong>A Figma library</strong> with the same names, variants and tokens, so designs and code match.</li>
          <li><strong>One install.</strong> The styles, tokens and font load by themselves; there is nothing to import first.</li>
          <li><strong>A CLI</strong> that sets up a project, applies your brand colour and shows the docs in your terminal.</li>
          <li><strong>Ready for AI coding tools.</strong> An MCP server and skills let Claude Code, Cursor and others look up every component&apos;s props, examples and rules while they build.</li>
        </ul>
      </Section>
      <Section id="start" title="Start here">
        <div className="docs-cards">
          <Link to="/docs/installation" className="docs-card"><strong>Installation</strong><span>Add Halo to a Vite or Next.js app.</span></Link>
          <Link to="/docs/cli" className="docs-card"><strong>CLI</strong><span>Set up, theme and read the docs from the terminal.</span></Link>
          <Link to="/docs/theming" className="docs-card"><strong>Theming</strong><span>Your brand colour, and light and dark mode.</span></Link>
          <Link to="/docs/ai" className="docs-card"><strong>AI and MCP server</strong><span>Connect Claude Code, Cursor or VS Code to Halo.</span></Link>
          <Link to="/components" className="docs-card"><strong>Components</strong><span>Every component, live, with code.</span></Link>
        </div>
      </Section>
    </>
  );
}

const frameworks = {
  vite: { label: 'Vite', create: { npm: 'npm create vite@latest my-app -- --template react-ts', pnpm: 'pnpm create vite my-app --template react-ts', yarn: 'yarn create vite my-app --template react-ts', bun: 'bun create vite my-app --template react-ts' } },
  next: { label: 'Next.js', create: { npm: 'npx create-next-app@latest my-app', pnpm: 'pnpm create next-app my-app', yarn: 'yarn create next-app my-app', bun: 'bun create next-app my-app' } },
} as const;
type Framework = keyof typeof frameworks;

function Installation() {
  const { pm, picker } = useManager();
  const [fw, setFw] = useState<Framework>('vite');
  const [way, setWay] = useState<'cli' | 'manual'>('cli');
  return (
    <>
      <Head title="Installation" lede="Add Halo to a React 18 or 19 app built with Vite, Next.js or any other setup." />
      <div className="install-controls">
        <div>
          <span className="control-label">Package manager</span>
          {picker}
        </div>
      </div>

      <div className="docs-choice" role="radiogroup" aria-label="How to install">
        <button type="button" role="radio" aria-checked={way === 'cli'} className="docs-card" onClick={() => setWay('cli')}>
          <strong>Use the CLI</strong>
          <span>One command sets everything up, including dark mode and your brand colour.</span>
        </button>
        <button type="button" role="radio" aria-checked={way === 'manual'} className="docs-card" onClick={() => setWay('manual')}>
          <strong>Install manually</strong>
          <span>Add the package yourself. It is one install, with nothing to import first.</span>
        </button>
      </div>

      <Tabs value={fw} onValueChange={(v) => setFw(v as Framework)}>
        <TabList aria-label="Framework">
          {(Object.keys(frameworks) as Framework[]).map((k) => (
            <Tab key={k} value={k}>{frameworks[k].label}</Tab>
          ))}
        </TabList>
        {(Object.keys(frameworks) as Framework[]).map((k) => (
          <TabPanel key={k} value={k} className="install-panel">
            <Step n={1} title="Create an app">
              <p>Skip this if you already have one. New Vite and Next.js apps need Node.js 22.12 or later; check yours with <code>node -v</code>.</p>
              <CodeBlock code={frameworks[k].create[pm]} label="Copy command" />
            </Step>
            {way === 'cli' ? (
              <Step n={2} title="Run init in your app's folder">
                <p>It installs Halo, asks for light, dark or system mode and, if you like, your brand colour, and makes the page follow that mode.</p>
                <CodeBlock code={`${run[pm]} halo-ds init`} label="Copy command" />
              </Step>
            ) : (
              <Step n={2} title="Install Halo">
                <p>That is all the setup. The styles, the design tokens and the Geist font load by themselves when you use a component.</p>
                <CodeBlock code={`${add[pm]} @halo-ds/react`} label="Copy command" />
              </Step>
            )}
            <Step n={3} title="Use a component">
              <p>
                Import what you need. Every component is on the <Link to="/components">Components</Link> page.
                {way === 'manual' && <> For dark mode, see <Link to="/docs/theming">Theming</Link>.</>}
              </p>
              <CodeBlock code={usage} />
            </Step>
          </TabPanel>
        ))}
      </Tabs>

      <Section id="router" title="Router links">
        <p>
          <code>NavItem</code>, <code>LinkButton</code>, <code>Card</code>, <code>BreadcrumbItem</code>, <code>ListItem</code> and <code>Menu</code> items take your router&apos;s link as <code>render</code>, so they move between pages without a reload. The link keeps Halo&apos;s styles, <code>aria-current</code> and the collapsed sidebar&apos;s tooltip.
        </p>
        <CodeBlock code={routerLinks} />
      </Section>

      <Alert
        className="docs-note"
        type="information"
        title="Designing in Figma?"
        description="The Figma library uses the same tokens and component names as the code, so designs and builds match."
        actions={<Link to="/figma">Get the Figma file</Link>}
      />
    </>
  );
}

const routerLinks = `// Next.js
import Link from 'next/link';
<NavItem render={<Link href="/settings" />} icon={<Gear />} selected>Settings</NavItem>

// React Router
import { Link } from 'react-router';
<LinkButton render={<Link to="/projects" />}>View all</LinkButton>

// Menu items: a router link, or href for other sites
<Menu
  trigger={<Button>Help</Button>}
  items={[
    { label: 'Settings', render: <Link to="/settings" /> },
    { label: 'Documentation', href: 'https://example.com/docs', target: '_blank' },
  ]}
/>`;

const initOutput = `Halo · Vite app, using npm

? Light, dark or system mode? (system) dark
? Brand colour as a hex, or Enter to keep Halo purple: (keep) #2F6BFF

✓ Installed @halo-ds/react
✓ Set data-theme="dark" in index.html
✓ Wrote your brand colours to src/halo-theme.css
✓ Imported it in src/main.tsx`;

const docsOutput = `Badge
A small label that shows the status, category or count of something.

Import
  import { Badge } from '@halo-ds/react';

When to use it
  Use a badge to tag an item with a short status like Active or Beta...

Do
  + Keep labels to one or two words, in sentence case.
Don't
  - Make badges clickable; use a Tag or a Button instead.`;

function Options({ rows }: { rows: [string, string][] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th scope="col">Option</th>
            <th scope="col">What it does</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([o, d]) => (
            <tr key={o}>
              <td><code>{o}</code></td>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cli() {
  const { pm, picker } = useManager();
  const x = run[pm];
  return (
    <>
      <Head title="CLI" lede="A terminal tool for setup, brand colours, component docs and the MCP server. It runs with npx, with nothing to install." />
      <div className="install-controls">
        <div>
          <span className="control-label">Package manager</span>
          {picker}
        </div>
      </div>

      <Section id="init" title="init">
        <p>Sets Halo up in the app you run it in. It finds out whether the app uses Vite or Next.js and which package manager it uses, then:</p>
        <ul className="docs-list">
          <li>installs <code>@halo-ds/react</code></li>
          <li>sets light, dark or system mode on the <code>html</code> element</li>
          <li>writes <code>halo-theme.css</code> and imports it: the page&apos;s background, text colour and font, plus your brand colour if you give one</li>
          <li>offers to clear a Vite starter template&apos;s own styles, which would fight light and dark mode</li>
        </ul>
        <CodeBlock code={`${x} halo-ds init`} label="Copy command" />
        <p>What you will see:</p>
        <pre className="docs-terminal">{initOutput}</pre>
        <Options
          rows={[
            ['-y, --yes', "Use the defaults and don't ask questions: system mode, Halo purple."],
            ['--theme <mode>', 'light, dark or system.'],
            ['--brand <colour>', 'A brand colour as a hex, like "#2F6BFF".'],
            ['--skip-install', "Don't install the package, only set things up."],
            ['-c, --cwd <path>', "The app's folder, if it isn't the current one."],
          ]}
        />
      </Section>

      <Section id="theme" title="theme">
        <p>
          Makes Halo your brand colour. From one colour it works out the button, hover, tint, text and focus colours for light and dark mode, and keeps brand text readable. Run it again any time to change colour.
        </p>
        <CodeBlock code={`${x} halo-ds theme "#2F6BFF"`} label="Copy command" />
        <Options
          rows={[
            ['--print', 'Print the CSS instead of writing a file, to paste wherever you like.'],
            ['-c, --cwd <path>', "The app's folder, if it isn't the current one."],
          ]}
        />
      </Section>

      <Section id="add" title="add">
        <p>
          Adds a <Link to="/components#blocks">block</Link>, a whole page section like a sign-in screen or a dashboard, to your app as a file in <code>src/blocks</code>. It installs anything the block needs. Leave the name out to list every block.
        </p>
        <CodeBlock code={`${x} halo-ds add sign-in`} label="Copy command" />
        <Options
          rows={[
            ['--overwrite', 'Replace the block file if it is already there.'],
            ['--skip-install', "Don't install packages the block needs; print the command instead."],
            ['-c, --cwd <path>', "The app's folder, if it isn't the current one."],
          ]}
        />
      </Section>

      <Section id="docs" title="docs">
        <p>Shows when to use a component, how to import it, and its do's and don'ts. Leave the name out to list every component.</p>
        <CodeBlock code={`${x} halo-ds docs badge`} label="Copy command" />
        <pre className="docs-terminal">{docsOutput}</pre>
      </Section>

      <Section id="skills" title="skills">
        <p>
          Adds Halo&apos;s AI skills to the project: the skill files go to <code>.claude/skills</code> for Claude Code, and Halo&apos;s rules go into <code>AGENTS.md</code>, which Cursor, Copilot, Codex and others read. Running it again updates them. See <Link to="/docs/ai">AI and MCP server</Link>.
        </p>
        <CodeBlock code={`${x} halo-ds skills`} label="Copy command" />
        <Options rows={[['--skip-agents', "Don't add Halo's rules to AGENTS.md."]]} />
      </Section>

      <Section id="mcp" title="mcp">
        <p>
          Starts the MCP server that AI assistants use to look Halo up while they code. You don&apos;t run it yourself; you add it to your AI tool&apos;s settings. See <Link to="/docs/ai">AI and MCP server</Link>.
        </p>
      </Section>

      <Section id="help" title="Help">
        <CodeBlock code={`${x} halo-ds --help`} label="Copy command" />
      </Section>
    </>
  );
}

// Made by the same code as `halo-ds theme`, so this is always exactly what the command writes
const example = brandBlocks(parseHex('#2F6BFF')!);
const brandCss = `/* In any CSS file of yours. Your values always win over Halo's.
   ${example.note} */
:root,
[data-theme='light'] {
${example.light()}
}

[data-theme='dark'] {
${example.dark()}
}`;

const toggle = `const html = document.documentElement;

// Follow the device, or pick one
html.dataset.theme = 'system'; // 'light' | 'dark' | 'system'`;

function Theming() {
  const { pm } = useManager();
  return (
    <>
      <Head
        title="Theming"
        lede="Your brand colour, and light and dark mode. Every colour, space and corner is a CSS variable."
      />
      <Section id="brand" title="Brand colour">
        <p>The quick way: one command works out every brand colour from yours, for light and dark mode, and adds them to your app.</p>
        <CodeBlock code={`${run[pm]} halo-ds theme "#2F6BFF"`} label="Copy command" />
        <p>
          Or set the brand variables by hand in any CSS file. Halo keeps its defaults in a CSS layer, so yours win whatever order the files load in. Buttons and filled controls like checkboxes have their own variables, so you can change one without the other.
        </p>
        <CodeBlock code={brandCss} />
        <p>
          Exactly what the command writes for <code>#2F6BFF</code>, including illustrations, outline badges and the Premium gradient. <code>--halo-text-on-brand</code> and <code>--halo-icon-on-brand</code> colour labels and icons on brand fills: white where it reads, a deep shade of the brand where it doesn&apos;t.
        </p>
      </Section>
      <Section id="modes" title="Light and dark mode">
        <p>Every component works in both. Choose with the <code>data-theme</code> attribute on the html element:</p>
        <ul className="docs-list">
          <li><code>light</code>: the default, when <code>data-theme</code> is not set.</li>
          <li><code>dark</code>: always dark.</li>
          <li><code>system</code>: follows the device setting, and changes when it does.</li>
        </ul>
        <CodeBlock code={`<html lang="en" data-theme="system">`} />
        <p>To let people switch, change the attribute from anywhere, for example from a toggle in your settings:</p>
        <CodeBlock code={toggle} />
        <p>A section can use the other mode too: set <code>data-theme</code> on any element and everything inside it follows.</p>
      </Section>
      <Section id="more" title="More">
        <p>
          The <a href={`${links.storybook}?path=/docs/theming--docs`}>Theming guide</a> lists every variable, and the <a href={`${links.storybook}?path=/docs/customising--docs`}>Customising guide</a> shows how to restyle the parts inside a component.
        </p>
      </Section>
    </>
  );
}

const mcpCommand = 'npx -y halo-ds@latest mcp';
export const mcpConfigs = {
  claude: { label: 'Claude Code', file: 'In your terminal', code: `claude mcp add halo -- ${mcpCommand}` },
  cursor: { label: 'Cursor', file: '.cursor/mcp.json', code: JSON.stringify({ mcpServers: { halo: { command: 'npx', args: ['-y', 'halo-ds@latest', 'mcp'] } } }, null, 2) },
  vscode: { label: 'VS Code', file: '.vscode/mcp.json', code: JSON.stringify({ servers: { halo: { type: 'stdio', command: 'npx', args: ['-y', 'halo-ds@latest', 'mcp'] } } }, null, 2) },
  windsurf: { label: 'Windsurf', file: '~/.codeium/windsurf/mcp_config.json', code: JSON.stringify({ mcpServers: { halo: { command: 'npx', args: ['-y', 'halo-ds@latest', 'mcp'] } } }, null, 2) },
  desktop: { label: 'Claude Desktop', file: 'claude_desktop_config.json', code: JSON.stringify({ mcpServers: { halo: { command: 'npx', args: ['-y', 'halo-ds@latest', 'mcp'] } } }, null, 2) },
} as const;
type Tool = keyof typeof mcpConfigs;

const prompt = `Build an account settings page with Halo. Use the Halo MCP server to find the
right components and check their props before writing code: profile fields,
notification switches, and a delete account button that asks for confirmation.
Use Halo tokens for spacing and colour, and check the page in light and dark mode.`;

function Ai() {
  const [tool, setTool] = useState<Tool>('claude');
  const site = 'https://halodesignsystem.dev';
  return (
    <>
      <Head
        title="AI and MCP server"
        lede="An MCP server, skills, the CLI and plain-text docs, for Claude Code, Cursor, VS Code and Windsurf."
      />

      <Section id="mcp" title="Connect the MCP server">
        <p>
          The MCP server lets your assistant look Halo up while it codes. Add it once in your tool&apos;s settings. It runs on your computer through npx, with nothing else to install.
        </p>
        <Tabs value={tool} onValueChange={(v) => setTool(v as Tool)}>
          <TabList aria-label="AI tool">
            {(Object.keys(mcpConfigs) as Tool[]).map((k) => (
              <Tab key={k} value={k}>{mcpConfigs[k].label}</Tab>
            ))}
          </TabList>
          {(Object.keys(mcpConfigs) as Tool[]).map((k) => (
            <TabPanel key={k} value={k} className="install-panel">
              <p className="docs-file">{mcpConfigs[k].file}</p>
              <CodeBlock code={mcpConfigs[k].code} label="Copy" />
            </TabPanel>
          ))}
        </Tabs>
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">What your assistant gets</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><code>get_setup_and_rules</code></td><td>How to set Halo up, and the rules for using it well.</td></tr>
              <tr><td><code>find_component</code></td><td>The right component for a need, like &quot;confirm before deleting&quot;.</td></tr>
              <tr><td><code>list_components</code></td><td>Every component, grouped, with one line each.</td></tr>
              <tr><td><code>get_component</code></td><td>Import line, every prop, working examples, when to use it, and do&apos;s and don&apos;ts.</td></tr>
              <tr><td><code>list_blocks</code></td><td>Ready-made page sections, like sign in, a dashboard or pricing, to start a screen from.</td></tr>
              <tr><td><code>get_block</code></td><td>The full working code of one block.</td></tr>
              <tr><td><code>get_tokens</code></td><td>Colour, spacing and radius variables, with light and dark values.</td></tr>
              <tr><td><code>get_skill</code></td><td>Any of the skill files below, by name.</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="skills" title="Add the skills">
        <p>
          Skills teach your assistant how to work with Halo: which component fits which job, the design and writing rules, and a review checklist to run before finishing.
        </p>
        <p><strong>Claude Code:</strong> install the Halo plugin. It adds the skills; the MCP server is the separate step above. Open Claude Code in your project folder, then run these one at a time.</p>
        <p>1. Add Halo to your list of plugin sources:</p>
        <CodeBlock code="/plugin marketplace add Halo-design-system/halo-claude-plugin" label="Copy command" plain />
        <p>
          2. Install the plugin. Claude Code asks where: <strong>Install for you</strong> turns Halo on in every project you open, and <strong>in this repo only</strong> keeps it to this project, which is the better choice for trying it out.
        </p>
        <CodeBlock code="/plugin install halo-ds@halo-design-system" label="Copy command" plain />
        <p>3. Restart Claude Code so it loads the plugin: type <code>/exit</code>, then open it again in the same folder.</p>
        <p>
          4. Check it works: ask it to build a page with Halo. Before writing code it should use the <code>build-ui</code> skill. To remove Halo later, open <code>/plugin</code> and go to Installed.
        </p>
        <p>
          <strong>Any other tool:</strong> run this in your project. It adds the skills to <code>.claude/skills</code> and Halo&apos;s rules to <code>AGENTS.md</code>, which Cursor, Copilot, Codex and others read.
        </p>
        <CodeBlock code="npx halo-ds skills" label="Copy command" />
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th scope="col">Skill</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><a href={`${site}/skills/build-ui/SKILL.md`}><code>build-ui</code></a></td><td>Builds screens with Halo, with topic guides for components, design, layout, words, accessibility, a checklist, and two worked examples.</td></tr>
              <tr><td><a href={`${site}/skills/review-ui/SKILL.md`}><code>review-ui</code></a></td><td>Reviews code against Halo&apos;s rules and lists what to fix, file by file.</td></tr>
              <tr><td><a href={`${site}/skills/brand-theme/SKILL.md`}><code>brand-theme</code></a></td><td>Applies your brand colour in light and dark mode.</td></tr>
              <tr><td><a href={`${site}/skills/migrate/SKILL.md`}><code>migrate</code></a></td><td>Moves screens from shadcn/ui, Ant Design or Material UI to Halo.</td></tr>
              <tr><td><a href={`${site}/INSTRUCTIONS.md`}><code>INSTRUCTIONS.md</code></a></td><td>Short rules to paste into AGENTS.md, CLAUDE.md or Cursor rules yourself.</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="cli" title="Use the CLI">
        <p>
          Assistants that can run commands can also use the CLI: <code>init</code> to set a project up, <code>theme</code> for a brand colour, <code>add</code> to add a block, and <code>docs</code> to read about a component. The <Link to="/docs/cli">CLI page</Link> lists every command.
        </p>
        <CodeBlock code="npx halo-ds docs badge" label="Copy command" />
      </Section>

      <Section id="context" title="Readable docs">
        <p>Plain text for assistants that read links, and for your own tools. No setup needed.</p>
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th scope="col">File</th>
                <th scope="col">What it holds</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><a href={`${site}/llms.txt`}><code>llms.txt</code></a></td><td>An index of every component, the rules and the skills, with links to each as Markdown.</td></tr>
              <tr><td><a href={`${site}/llms-full.txt`}><code>llms-full.txt</code></a></td><td>The rules, every component and the tokens in one file, for a single read.</td></tr>
              <tr><td><code>/components/&lt;name&gt;.md</code></td><td>Any component as Markdown: add <code>.md</code> to its page address, like <a href={`${site}/components/badge.md`}><code>/components/badge.md</code></a>.</td></tr>
              <tr><td><code>/components/blocks/&lt;name&gt;.md</code></td><td>Any block&apos;s code as Markdown, like <a href={`${site}/components/blocks/sign-in.md`}><code>/components/blocks/sign-in.md</code></a>.</td></tr>
              <tr><td><a href={`${site}/llms/tokens.md`}><code>llms/tokens.md</code></a></td><td>Every design token, with light and dark values.</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="try" title="Try a prompt">
        <p>Once your tool is connected, paste this to see it work:</p>
        <CodeBlock code={prompt} label="Copy prompt" plain />
      </Section>
    </>
  );
}

// ---------- Layout ----------

const flat = [
  { slug: '', title: 'Introduction', Page: Introduction },
  { slug: 'installation', title: 'Installation', Page: Installation },
  { slug: 'cli', title: 'CLI', Page: Cli },
  { slug: 'theming', title: 'Theming', Page: Theming },
  { slug: 'ai', title: 'AI and MCP server', Page: Ai },
  { slug: 'changelog', title: 'Changelog', Page: Changelog },
];
// Older links that now live on another page
const moved: Record<string, string> = { 'dark-mode': 'theming' };
const to = (slug: string) => (slug ? `/docs/${slug}` : '/docs');

export function Docs() {
  const { path } = useRoute();
  // The old /installation link still opens Installation
  const asked = path === '/installation' ? 'installation' : path.replace(/^\/docs\/?/, '');
  const slug = moved[asked] ?? asked;
  const i = Math.max(0, flat.findIndex((p) => p.slug === slug));
  const page = flat[i]!;
  const prev = flat[i - 1];
  const next = flat[i + 1];
  return (
    <div className="docs">
      <aside className="docs-side" aria-label="Docs">
        <nav className="docs-nav">
          {/* One group, so the links sit as close together as in the Components menu */}
          <div className="docs-group">
            {flat.map((p) => (
              <Link key={p.slug} to={to(p.slug)} className="docs-link" aria-current={p === page ? 'page' : undefined}>
                {p.title}
              </Link>
            ))}
          </div>
        </nav>
      </aside>
      <div className="docs-main docs-page">
        <page.Page />
        <nav className="pager" aria-label="More docs">
          {prev ? <Link to={to(prev.slug)} className="pager-link"><ArrowLeft aria-hidden="true" /> {prev.title}</Link> : <span />}
          {next && <Link to={to(next.slug)} className="pager-link pager-next">{next.title} <ArrowRight aria-hidden="true" /></Link>}
        </nav>
      </div>
    </div>
  );
}
