import { isBodumGrinder } from './bodum-grinder-dial.js';

function normalizeModel(value) {
  return String(value ?? '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

export function resolveTemplateGrinder(recipe, preferences) {
  const sourceGrinder = String(recipe?.grinder ?? '').trim();
  const targetGrinder = String(preferences?.grinder ?? '').trim();
  const sameModel = sourceGrinder && targetGrinder && (
    normalizeModel(sourceGrinder) === normalizeModel(targetGrinder)
    || (isBodumGrinder(sourceGrinder) && isBodumGrinder(targetGrinder))
  );

  if (sameModel || !targetGrinder) return { adapted: false };

  const sourceSetting = String(recipe?.grind ?? '').trim();
  const targetSetting = String(preferences?.grind ?? '').trim();
  const sourceLabel = `${sourceGrinder || '未指定磨豆機'}${sourceSetting ? ` · ${sourceSetting}` : ''}`;
  const targetLabel = `${targetGrinder}${targetSetting ? ` · ${targetSetting}` : ''}`;

  return {
    adapted: true,
    grinder: targetGrinder,
    grind: targetSetting,
    notice: `模板研磨參考：${sourceLabel}。已帶入你的個人預設 ${targetLabel}；不同磨豆機刻度不做數值換算，請依出水速度與風味校準。`
  };
}
