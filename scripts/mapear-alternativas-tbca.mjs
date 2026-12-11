import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataPath = path.join(root, 'src/features/food/data/tbca.json');
const groupsPath = path.join(root, 'src/features/food/data/tbca-alternative-groups.json');
const records = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const { groups } = JSON.parse(fs.readFileSync(groupsPath, 'utf8'));
const byCode = new Map(records.map((row) => [row.foodCode, row]));
const assignments = new Map();

for (const group of groups) {
  if (!group.family || !group.preparationCode || group.foods.length < 2) {
    throw new Error('Grupo sem família, preparo ou pelo menos duas fichas.');
  }
  for (const item of group.foods) {
    const row = byCode.get(item.code);
    if (!row || row.name !== item.name || row.qualityHold || assignments.has(item.code)) {
      throw new Error(`Revise o mapeamento de ${item.code}. Nenhum arquivo foi alterado.`);
    }
    assignments.set(item.code, group);
  }
}

const updated = records.map((row) => {
  const group = assignments.get(row.foodCode);
  return {
    ...row,
    family: group?.family ?? null,
    preparationCode: group?.preparationCode ?? `nao-mapeado:${row.foodCode}`,
  };
});

if (process.argv.includes('--write')) {
  fs.writeFileSync(dataPath, JSON.stringify(updated));
  console.log(`Mapeamento aplicado: ${assignments.size} fichas em ${groups.length} grupos de preparo.`);
} else {
  for (let index = 0; index < records.length; index++) {
    if (records[index].family !== updated[index].family || records[index].preparationCode !== updated[index].preparationCode) {
      throw new Error('O mapa e tbca.json são diferentes. Revise os grupos antes de executar com --write.');
    }
  }
  console.log(`Mapeamento conferido: ${assignments.size} fichas em ${groups.length} grupos de preparo.`);
}
