export function mergeApprovedPhotos(seed, catalog, selection, records) {
  if (selection.version !== 1 || selection.sourceSHA256 !== catalog.sourceSHA256 || !Array.isArray(selection.decisions)) {
    throw new Error('A seleção não corresponde a esta coleta. Abra a galeria atual e exporte novamente.');
  }
  const byCode = new Map(records.map(row => [row.foodCode,row]));
  const assigned = new Set();
  const photos = new Map();
  for (const photo of seed.photos) {
    for (const food of photo.foods) {
      if (byCode.get(food.code)?.name !== food.name || assigned.has(food.code)) throw new Error('A coleção inicial não corresponde à base.');
      assigned.add(food.code);
    }
    photos.set(photo.id,{...photo,kind:'food',foods:photo.foods.map(food=>({...food}))});
  }
  const groups = new Map(catalog.groups.map(group => [group.id,group]));
  const seen = new Set();
  for (const choice of selection.decisions) {
    if (choice.approved !== true || seen.has(choice.groupId)) throw new Error('Seleção duplicada ou sem aprovação.');
    seen.add(choice.groupId);
    const group = groups.get(choice.groupId);
    const candidate = group?.candidates.find(photo => photo.id === choice.photoId);
    if (!candidate) throw new Error('Fotografia não encontrada entre as candidatas da coleta.');
    if (!/^commons-\d+$/.test(candidate.id) || candidate.file !== candidate.id+'.jpg' || !/^https:\/\/(?:thumb|upload)\.wikimedia\.org\//.test(candidate.downloadURL) || !/^https:\/\/commons\.wikimedia\.org\//.test(candidate.sourceURL)) {
      throw new Error('Metadados da candidata fora do formato permitido.');
    }
    const foods = [];
    for (const food of group.foods) {
      if (byCode.get(food.code)?.name !== food.name) throw new Error(`A ficha ${food.code} mudou desde a coleta.`);
      if (!assigned.has(food.code)) {foods.push(food);assigned.add(food.code);}
    }
    if (!foods.length) continue;
    if (photos.has(candidate.id)) photos.get(candidate.id).foods.push(...foods);
    else photos.set(candidate.id,{
      id:candidate.id,label:group.label,sourceTitle:candidate.title,file:candidate.file,downloadURL:candidate.downloadURL,
      sourceURL:candidate.sourceURL,author:candidate.author,license:candidate.license,licenseURL:candidate.licenseURL,
      changes:candidate.changes,kind:'category',foods,
    });
  }
  return {
    version:2,description:'Fotografias ilustrativas e de categoria selecionadas para a base TBCA. Não representam a amostra analisada nem o preparo exato.',
    photos:[...photos.values()],
    coverage:{totalFoods:records.length,foodsWithPhoto:assigned.size,foodsWithoutPhoto:records.length-assigned.size,approvedGroups:seen.size},
  };
}
