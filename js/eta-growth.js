// Wikiの行は「現在のレベルから次のレベルへ」上げる際の費用。
function growthCost(level) {
  const cost = {
    experience: level <= 60 ? 5000000000 : 10000000000,
    seed: level <= 60 ? 300000000 : level <= 80 ? 600000000 : 1000000000,
    holyWater: level <= 20 ? 100 : level <= 40 ? 125 : level <= 60 ? 175 : level <= 70 ? 250 : level <= 80 ? 300 : 500,
    ruinaLapis: level >= 5 && level <= 20 ? 60 : 0,
    ruinaGemma: level >= 21 && level <= 40 ? 25 : 0,
    generoGemma: level >= 41 && level <= 80 ? 30 : level >= 81 ? 40 : 0,
    eonisLapis: level === 20 ? 1 : [40, 60, 80].includes(level) ? 3 : level === 90 ? 5 : 0,
    flower: level >= 81 ? 40 : 0,
    ring: level === 90 ? 1 : 0,
  };
  return cost;
}

const growthLabels = {
  experience: '経験値', seed: 'SEED', holyWater: '経験の聖水',
  ruinaLapis: 'ルイナ・ラピス', ruinaGemma: 'ルイナ・ジェマ',
  generoGemma: 'ジェネロ・ジェマ', eonisLapis: 'エオニス・ラピス',
  flower: 'レイティアの枯れた花', ring: '設計者の指輪',
};

function updateGrowth() {
  const current = numberValue('current-level');
  const target = numberValue('target-level');
  const output = byId('growth-result');
  const rows = byId('growth-rows');
  if (!Number.isInteger(current) || !Number.isInteger(target) ||
      current < 1 || target > 100 || target <= current) {
    output.textContent = '現在レベルは1〜99、目標レベルは現在より大きい100以下の整数にしてください。';
    rows.replaceChildren();
    return;
  }
  const totals = Object.fromEntries(Object.keys(growthLabels).map(key => [key, 0]));
  for (let level = current; level < target; level++) {
    const cost = growthCost(level);
    for (const key of Object.keys(totals)) totals[key] += cost[key];
  }
  output.textContent = `Lv.${current} → Lv.${target}（${target - current}回分）`;
  rows.replaceChildren();
  for (const [key, label] of Object.entries(growthLabels)) {
    if (!totals[key]) continue;
    const row = document.createElement('tr');
    const nameCell = document.createElement('th');
    const valueCell = document.createElement('td');
    nameCell.scope = 'row';
    nameCell.textContent = label;
    valueCell.textContent = formatNumber(totals[key]) + (key === 'experience' || key === 'seed' ? '' : ' 個');
    row.append(nameCell, valueCell);
    rows.appendChild(row);
  }
}

['current-level', 'target-level'].forEach(id => byId(id).addEventListener('input', updateGrowth));
updateGrowth();
