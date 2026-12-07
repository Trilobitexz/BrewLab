import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(projectRoot, 'graphify-out/graph.json');
const outputDirectory = resolve(projectRoot, 'graphify-out/product');
const outputGraphPath = resolve(outputDirectory, 'graph.json');
const outputReportPath = resolve(outputDirectory, 'PRODUCT_REPORT.md');

const LAYERS = Object.freeze([
  { id: 0, name: 'Runtime Shell', color: '#64748b', matches: (file) => file === 'index.html' || file === 'sw.js' },
  { id: 1, name: 'Composition Root', color: '#d97706', matches: (file) => file === 'src/app.js' },
  { id: 2, name: 'Domain', color: '#0f766e', matches: (file) => file.startsWith('src/domain/') },
  { id: 3, name: 'Application', color: '#2563eb', matches: (file) => file.startsWith('src/application/') },
  { id: 4, name: 'Features', color: '#7c3aed', matches: (file) => file.startsWith('src/features/') },
  { id: 5, name: 'Infrastructure', color: '#be123c', matches: (file) => file.startsWith('src/infrastructure/') },
  { id: 6, name: 'Core', color: '#475569', matches: (file) => file.startsWith('src/core/') },
  { id: 7, name: 'Shared', color: '#15803d', matches: (file) => file.startsWith('src/shared/') },
  { id: 8, name: 'Data', color: '#a16207', matches: (file) => file.startsWith('src/data/') }
]);

function layerForFile(file) {
  return LAYERS.find((layer) => layer.matches(file)) ?? null;
}

function markdownTable(rows) {
  return rows.map((row) => `| ${row.join(' | ')} |`).join('\n');
}

const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const includedNodes = source.nodes
  .map((node) => ({ node, layer: layerForFile(String(node.source_file ?? '')) }))
  .filter(({ layer }) => layer)
  .map(({ node, layer }) => ({
    ...node,
    community: layer.id,
    community_name: layer.name
  }));
const includedIds = new Set(includedNodes.map((node) => node.id));
const edges = source.links ?? source.edges ?? [];
const includedEdges = edges.filter((edge) => includedIds.has(edge.source) && includedIds.has(edge.target));
const includedFiles = new Set(includedNodes.map((node) => node.source_file));
const layerRows = LAYERS
  .map((layer) => [layer.name, includedNodes.filter((node) => node.community === layer.id).length])
  .filter(([, count]) => count > 0);
const degree = new Map(includedNodes.map((node) => [node.id, 0]));
for (const edge of includedEdges) {
  degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1);
  degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1);
}
const labels = new Map(includedNodes.map((node) => [node.id, node.label]));
const topNodes = [...degree.entries()]
  .sort((left, right) => right[1] - left[1] || String(labels.get(left[0])).localeCompare(String(labels.get(right[0]))))
  .slice(0, 10)
  .map(([id, count]) => [labels.get(id) ?? id, count]);

const productGraph = {
  ...source,
  nodes: includedNodes,
  edges: includedEdges,
  links: undefined,
  hyperedges: (source.hyperedges ?? []).filter((hyperedge) => {
    const endpoints = [hyperedge.source, hyperedge.target, ...(hyperedge.nodes ?? [])].filter(Boolean);
    return endpoints.length > 0 && endpoints.every((id) => includedIds.has(id));
  }),
  graph: {
    ...source.graph,
    view_scope: 'production-source-and-web-shell',
    layer_coloring: 'source-directory'
  }
};
delete productGraph.links;

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputGraphPath, `${JSON.stringify(productGraph)}\n`, 'utf8');

const report = [
  '# BrewLab Product Code Graph',
  '',
  `- Source snapshot commit: \`${source.built_at_commit ?? 'unknown'}\``,
  `- Scope: runtime shell and production modules under \`src/\`; tests, docs and tooling are excluded.`,
  `- ${includedFiles.size} represented files · ${includedNodes.length} nodes · ${includedEdges.length} edges`,
  '- Node colors are assigned by source layer for navigation; they describe file placement, not inferred runtime ownership.',
  '',
  '## Nodes by layer',
  '',
  markdownTable([['Layer', 'Nodes'], ...layerRows]),
  '',
  '## Most connected nodes in this view',
  '',
  markdownTable([['Node', 'Edges'], ...topNodes]),
  '',
  '## Reading limits',
  '',
  '- This is a filtered view of the full Graphify snapshot. Edges are retained only when both endpoints belong to the included product scope.',
  '- Dependency injection, browser events and other runtime wiring may not be fully represented by static extraction.',
  '- Use the full graph and source code when investigating tests, deployment, Firestore rules or files outside the product scope.',
  ''
].join('\n');

await writeFile(outputReportPath, report, 'utf8');
const graphifyCommand = process.platform === 'win32' ? 'graphify.exe' : 'graphify';
const exportResult = spawnSync(graphifyCommand, ['export', 'html', '--graph', 'graph.json'], {
  cwd: outputDirectory,
  stdio: 'inherit'
});
if (exportResult.error) throw exportResult.error;
if (exportResult.status !== 0) throw new Error(`Graphify HTML export failed with exit code ${exportResult.status}`);

const htmlPath = resolve(outputDirectory, 'graph.html');
let html = await readFile(htmlPath, 'utf8');
const nodesMatch = html.match(/const RAW_NODES = (\[[\s\S]*?\]);\s*const RAW_EDGES =/);
if (!nodesMatch) throw new Error('Graphify HTML output did not contain the expected RAW_NODES payload');
const renderedNodes = JSON.parse(nodesMatch[1]);
const counts = new Map(LAYERS.map((layer) => [layer.id, 0]));
for (const node of renderedNodes) {
  const layer = layerForFile(String(node.source_file ?? ''));
  if (!layer) throw new Error(`Unexpected node outside product scope: ${node.source_file ?? node.id}`);
  node.community = layer.id;
  node.community_name = layer.name;
  node.color = {
    background: layer.color,
    border: layer.color,
    highlight: { background: '#ffffff', border: layer.color }
  };
  counts.set(layer.id, counts.get(layer.id) + 1);
}
html = html.replace(nodesMatch[0], `const RAW_NODES = ${JSON.stringify(renderedNodes)};\nconst RAW_EDGES =`);

const legend = LAYERS.filter((layer) => counts.get(layer.id) > 0).map((layer) => ({
  id: layer.id,
  label: layer.name,
  color: layer.color,
  count: counts.get(layer.id)
}));
const legendPattern = /const LEGEND = \[[^\]]*\];/;
if (!legendPattern.test(html)) throw new Error('Graphify HTML output did not contain the expected LEGEND payload');
html = html.replace(legendPattern, `const LEGEND = ${JSON.stringify(legend)};`);
html = html.replace(/<div id="stats">[^<]*<\/div>/, `<div id="stats">${renderedNodes.length} nodes &middot; ${includedEdges.length} edges &middot; ${legend.length} source layers</div>`);
await writeFile(htmlPath, html, 'utf8');
await unlink(outputGraphPath);
console.log(`Product graph: ${includedFiles.size} files, ${includedNodes.length} nodes, ${includedEdges.length} edges`);
console.log(`Wrote ${htmlPath} and ${outputReportPath}`);
