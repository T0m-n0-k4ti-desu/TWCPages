function updateOneHit() {
  const level = numberValue('eta-level');
  const hp = numberValue('hp');
  const hits = numberValue('hits');
  const extra = numberValue('extra');
  const stoneType = byId('stone-type').value;
  const titleType = byId('title-type').value;
  const stone = stoneType === 'none' ? 0 : numberValue('stone');
  const title = titleType === 'none' ? 0 : titleType === 'lord' ? 15 : numberValue('titlebonus');
  const bonuses = [stone, title, numberValue('sv')];
  const stoneLimits = stoneType === 'true' ? [35, 48] : [30, 45];
  byId('stone-field').hidden = stoneType === 'none';
  byId('title-field').hidden = titleType !== 'custom';
  const manual = byId('damage-mode').value === 'manual';
  const manualDamage = numberValue('manual-damage');
  byId('manual-damage-field').hidden = !manual;

  if (stoneType !== 'none' &&
      (!Number.isInteger(stone) || stone < stoneLimits[0] || stone > stoneLimits[1])) {
    byId('hit-result').textContent = `強化石の補正は${stoneLimits[0]}〜${stoneLimits[1]}%の整数を入力してください。`;
    return;
  }
  if (!Number.isInteger(level) || level < 1 || level > 100 ||
      !Number.isFinite(hp) || hp <= 0 || !Number.isInteger(hits) || hits < 1 ||
      !Number.isFinite(extra) || extra < 0 ||
      bonuses.some(value => !Number.isFinite(value) || value < 0) ||
      (manual && (!Number.isFinite(manualDamage) || manualDamage < 0))) {
    byId('hit-result').textContent = '有効な値をすべて入力してください。';
    return;
  }

  const cap = damageCap(level);
  const perHit = manual ? Math.min(manualDamage, cap) : cap;
  const rate = bonuses.reduce((sum, value) => sum + value, 0) / 100;
  const calculate = damage => {
    const base = damage * hits + extra;
    return base + Math.floor(base * rate);
  };
  const total = calculate(perHit);
  const verdict = total >= hp ? 'ワンパン可能' : 'ワンパン不可';
  let message = `Lv.${level} の上限：${formatNumber(cap)} ／ 1段：${formatNumber(perHit)} ／ 合計：${formatNumber(total)} ／ ${verdict}`;
  if (!manual) {
    let required = null;
    for (let candidate = 1; candidate <= 100; candidate++) {
      if (calculate(damageCap(candidate)) >= hp) {
        required = candidate;
        break;
      }
    }
    message += required === null
      ? '。上限ダメージでもLv.100までに到達しません。'
      : `。全段が上限に届く場合の必要レベル：Lv.${required}〜`;
  } else if (manualDamage > cap) {
    message += '。入力値は上限に制限しました。';
  }
  byId('hit-result').textContent = message;
}

['eta-level', 'hp', 'hits', 'extra', 'stone', 'titlebonus', 'sv', 'manual-damage'].forEach(id => {
  byId(id).addEventListener('input', updateOneHit);
});
byId('damage-mode').addEventListener('change', updateOneHit);
byId('title-type').addEventListener('change', updateOneHit);
byId('stone-type').addEventListener('change', () => {
  const type = byId('stone-type').value;
  if (type !== 'none') {
    const [min, max] = type === 'true' ? [35, 48] : [30, 45];
    const input = byId('stone');
    input.min = min;
    input.max = max;
    byId('stone-range').textContent = `${min}〜${max}%`;
    if (input.value === '' || !Number.isInteger(Number(input.value)) || Number(input.value) < min || Number(input.value) > max) {
      input.value = min;
    }
  }
  updateOneHit();
});
updateOneHit();
