// A small JSON Schema checker covering the keywords used in data/schema/*.json.
const kind = v => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
export function schemaErrors(root, value, schema = root, path = '') {
  const out = [], bad = m => out.push(`${path || '/'}: ${m}`), sub = (v, s, p) => out.push(...schemaErrors(root, v, s, `${path}/${p}`));
  if (schema.$ref) out.push(...schemaErrors(root, value, schema.$ref.slice(2).split('/').reduce((o, k) => o[k], root), path));
  const t = kind(value), types = schema.type && [schema.type].flat();
  if (types && !types.some(x => x === t || (x === 'integer' && Number.isInteger(value)))) { bad(`expected ${types.join(' or ')}, got ${t}`); return out; }
  if (schema.enum && !schema.enum.includes(value)) bad(`"${value}" is not one of ${schema.enum.join(', ')}`);
  if ('const' in schema && schema.const !== value) bad(`expected "${schema.const}"`);
  if (schema.oneOf) {
    const tries = schema.oneOf.map(s => schemaErrors(root, value, s, path));
    if (tries.filter(e => !e.length).length !== 1) { const i = schema.oneOf.findIndex(s => s.properties?.type?.const === value?.type); out.push(...(tries[i] || [`${path}: unknown type "${value?.type}"`])); }
  }
  if (t === 'number') {
    if (value < schema.minimum) bad(`below ${schema.minimum}`);
    if (value > schema.maximum) bad(`above ${schema.maximum}`);
    if (value <= schema.exclusiveMinimum) bad(`must be more than ${schema.exclusiveMinimum}`);
  }
  if (t === 'string') { if (value.length < schema.minLength) bad('is empty'); if (schema.pattern && !new RegExp(schema.pattern).test(value)) bad(`"${value}" does not match ${schema.pattern}`); }
  if (t === 'array') { if (value.length < schema.minItems) bad(`needs ${schema.minItems} entries`); if (value.length > schema.maxItems) bad(`allows ${schema.maxItems} entries`); if (schema.items) value.forEach((v, i) => sub(v, schema.items, i)); }
  if (t === 'object') {
    const keys = Object.keys(value); (schema.required || []).filter(k => !(k in value)).forEach(k => bad(`missing "${k}"`));
    if (keys.length < schema.minProperties || keys.length > schema.maxProperties) bad(`has ${keys.length} entries`);
    for (const k of keys) {
      const pats = Object.entries(schema.patternProperties || {}).filter(([p]) => new RegExp(p).test(k)); let known = false;
      if (schema.properties?.[k]) { known = true; sub(value[k], schema.properties[k], k); }
      for (const [, s] of pats) { known = true; sub(value[k], s, k); }
      if (!known && schema.additionalProperties === false) bad(`unknown key "${k}"`);
    }
  }
  return out;
}
