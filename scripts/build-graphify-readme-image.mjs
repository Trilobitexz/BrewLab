import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(projectRoot, 'graphify-out/graph.json');
const outputPath = resolve(projectRoot, 'docs/images/graphify-product-architecture.svg');
const source = JSON.parse(await readFile(sourcePath, 'utf8'));

const LAYERS = Object.freeze([
  { id: 0, name: 'Runtime Shell', color: '#64748b', matches: (file) => file === 'index.html' || file === 'sw.js', center: [285, 365] },
  { id: 1, name: 'Composition Root', color: '#d97706', matches: (file) => file === 'src/app.js', center: [850, 365] },
  { id: 2, name: 'Domain', color: '#0f766e', matches: (file) => file.startsWith('src/domain/'), center: [1415, 365] },
  { id: 3, name: 'Application', color: '#2563eb', matches: (file) => file.startsWith('src/application/'), center: [285, 805] },
  { id: 4, name: 'Features', color: '#7c3aed', matches: (file) => file.startsWith('src/features/'), center: [850, 805] },
  { id: 5, name: 'Infrastructure', color: '#be123c', matches: (file) => file.startsWith('src/infrastructure/'), center: [1415, 805] },
  { id: 6, name: 'Core', color: '#475569', matches: (file) => file.startsWith('src/core/'), center: [285, 1245] },
  { id: 7, name: 'Shared', color: '#15803d', matches: (file) => file.startsWith('src/shared/'), center: [850, 1245] },
  { id: 8, name: 'Data', color: '#a16207', matches: (file) => file.startsWith('src/data/'), center: [1415, 1245] }
]);

const escapeXml = (value) => String(value).replace(/[<>&"']/g, (char) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
})[char]);

function layerForFile(file) {
  return LAYERS.find((layer) => layer.matches(file)) ?? null;
}

const nodes = source.nodes
  .map((node) => ({ node, layer: layerForFile(String(node.source_file ?? '')) }))
  .filter(({ layer }) => layer)
  .map(({ node, layer }) => ({ ...node, layer }));
const nodeById = new Map(nodes.map((node) => [node.id, node]));
const edges = (source.links ?? source.edges ?? []).filter((edge) => nodeById.has(edge.source) && nodeById.has(edge.target));
const degree = new Map(nodes.map((node) => [node.id, 0]));

for (const edge of edges) {
  degree.set(edge.source, degree.get(edge.source) + 1);
  degree.set(edge.target, degree.get(edge.target) + 1);
}

const layerGroups = LAYERS.map((layer) => {
  const members = nodes.filter((node) => node.layer.id === layer.id);
  const radius = Math.min(170, Math.max(36, 15 + Math.sqrt(members.length) * 8.8));
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  members.forEach((node, index) => {
    const distance = radius * Math.sqrt((index + 0.5) / Math.max(1, members.length));
    const angle = index * goldenAngle;
    node.x = layer.center[0] + Math.cos(angle) * distance;
    node.y = layer.center[1] + Math.sin(angle) * distance;
    node.radius = 1.8 + Math.min(3.3, Math.log2((degree.get(node.id) ?? 0) + 1) * 0.42);
  });
  return { ...layer, members, radius };
});

const pathFor = (predicate) => edges
  .filter(predicate)
  .map((edge) => {
    const from = nodeById.get(edge.source);
    const to = nodeById.get(edge.target);
    return `M${from.x.toFixed(1)},${from.y.toFixed(1)}L${to.x.toFixed(1)},${to.y.toFixed(1)}`;
  })
  .join('');

const extractedPath = pathFor((edge) => edge.confidence !== 'INFERRED');
const inferredPath = pathFor((edge) => edge.confidence === 'INFERRED');
const fullCommit = source.built_at_commit ?? 'unknown';
const shortCommit = String(fullCommit).slice(0, 8);
const representedFiles = new Set(nodes.map((node) => node.source_file)).size;

const clusterMarkup = layerGroups.map((layer) => {
  const [cx, cy] = layer.center;
  const titleY = cy - layer.radius - 28;
  return `<g class="cluster" aria-label="${escapeXml(layer.name)}: ${layer.members.length} symbols">
    <circle cx="${cx}" cy="${cy}" r="${layer.radius + 14}" fill="${layer.color}" fill-opacity=".045" stroke="${layer.color}" stroke-opacity=".24" stroke-width="1.5"/>
    <text x="${cx}" y="${titleY}" text-anchor="middle" class="cluster-title">${escapeXml(layer.name)}</text>
    <text x="${cx}" y="${titleY + 22}" text-anchor="middle" class="cluster-count">${layer.members.length} symbols</text>
    ${layer.members.map((node) => `<circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${node.radius.toFixed(1)}" fill="${layer.color}" fill-opacity=".88"><title>${escapeXml(node.label)} · ${escapeXml(node.source_file)}:${escapeXml(node.source_location ?? '')} · ${degree.get(node.id)} links</title></circle>`).join('')}
  </g>`;
}).join('\n');

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1700 1420" role="img" aria-labelledby="title description">
  <title id="title">BrewLab Graphify product code graph</title>
  <desc id="description">A symbol-level graph of ${representedFiles} BrewLab source files, grouped into nine architecture layers, with ${edges.length} extracted and inferred relationships. Source commit ${escapeXml(shortCommit)}.</desc>
  <rect width="1700" height="1420" rx="28" fill="#f8f6f1"/>
  <text x="72" y="76" class="eyebrow">BREWLAB · GRAPHIFY PRODUCT GRAPH</text>
  <text x="72" y="126" class="title">A layered map of the application</text>
  <text x="72" y="164" class="subtitle">${representedFiles} source files · ${nodes.length} symbols · ${edges.length.toLocaleString('en-US')} relationships · Graphify ${escapeXml(source.graph?.graphify_version ?? 'unknown')} · ${escapeXml(shortCommit)}</text>
  <path d="${extractedPath}" fill="none" stroke="#475569" stroke-opacity=".10" stroke-width=".9"/>
  <path d="${inferredPath}" fill="none" stroke="#475569" stroke-opacity=".065" stroke-width=".8" stroke-dasharray="2 3"/>
  ${clusterMarkup}
  <path d="M72 1360H1628" stroke="#d6d0c4" stroke-width="1"/>
  <text x="72" y="1390" class="footnote">Each dot is a Graphify symbol; color marks its source layer. Solid lines are extracted links; dotted lines are inferred links.</text>
  <text x="1628" y="1390" text-anchor="end" class="footnote">Static snapshot · see interactive graph for details</text>
  <style>
    text { font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .eyebrow { fill: #946f34; font-size: 14px; font-weight: 700; letter-spacing: 2px; }
    .title { fill: #292822; font-size: 34px; font-weight: 700; }
    .subtitle { fill: #66645d; font-size: 16px; }
    .cluster-title { fill: #302f2a; font-size: 18px; font-weight: 700; }
    .cluster-count { fill: #77746b; font-size: 12px; }
    .footnote { fill: #716e66; font-size: 12px; }
  </style>
</svg>
`;

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, svg, 'utf8');
console.log(`README graph image written: ${outputPath}`);
console.log(`Graph source: ${shortCommit} · ${representedFiles} files · ${nodes.length} symbols · ${edges.length} links`);
