// キャラクターごとの装備種類を追加することで、対象を広げられます。
const slots = [
  ['weapon', '武器'], ['armor', '鎧'], ['sub', 'サブアーム'],
  ['head', '兜'], ['face', '頭'], ['back', '体'], ['hand', '手'], ['foot', '脚'],
];
const statNames = ['突き攻撃', '斬り攻撃', '防御', '魔法攻撃', '魔法防御', '命中', '回避', '敏捷', 'クリティカル'];
const sides = [['current', '現在の装備'], ['ideal', '理想の装備']];
const gearContainer = byId('gear-slots');
const totalsContainer = byId('gear-totals');

function calculateTotals() {
  const totals = {};
  for (const [side] of sides) {
    const sums = Array(statNames.length).fill(0);
    const unknown = Array(statNames.length).fill(false);
    let selected = 0;
    gearContainer.querySelectorAll(`[data-side="${side}"]`).forEach(panel => {
      if (panel.dataset.avatar === 'true') {
        const avatarRows = [...panel.querySelectorAll('[data-avatar-row]')];
        const equipped = avatarRows.filter(row => row.querySelector('input').checked);
        if (!equipped.length) return;
        selected++;
        const base = equipped.length + (equipped.length === 5 ? 10 : 0);
        sums.forEach((_, index) => { sums[index] += base; });
        equipped.forEach(row => {
          const stat = row.querySelector('select').value;
          if (stat !== '') sums[Number(stat)] += 10;
        });
        return;
      }
      const inputs = panel.querySelectorAll('input');
      const manual = panel.dataset.manual === 'true';
      if (manual) {
        if (![...inputs].some(input => input.value !== '')) return;
      } else if (!panel.querySelector('select').value) {
        return;
      }
      selected++;
      inputs.forEach((input, index) => {
        if (manual && input.value === '') return;
        if (input.value === '' || !Number.isFinite(Number(input.value))) unknown[index] = true;
        else sums[index] += Number(input.value);
      });
    });
    totals[side] = sums.map((sum, index) => selected && !unknown[index] ? sum : null);
  }

  totalsContainer.replaceChildren();
  statNames.forEach((name, index) => {
    const row = document.createElement('tr');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = name;
    row.appendChild(heading);
    const current = totals.current[index];
    const ideal = totals.ideal[index];
    const difference = current === null || ideal === null ? null : ideal - current;
    [current, ideal, difference].forEach((value, column) => {
      const cell = document.createElement('td');
      cell.textContent = value === null ? '—' : (column === 2 && value > 0 ? '+' : '') + formatNumber(value);
      row.appendChild(cell);
    });
    totalsContainer.appendChild(row);
  });
}

function createSide(slotId, slotName, side, sideName, categories) {
  const panel = document.createElement('div');
  panel.className = 'gear-side';
  panel.dataset.side = side;
  const label = document.createElement('label');
  label.textContent = sideName;
  const select = document.createElement('select');
  select.dataset.gearSelect = '';
  select.setAttribute('aria-label', `${slotName}の${sideName}`);
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = categories.length ? '装備を選択' : '先に種類を選択';
  select.disabled = categories.length === 0;
  select.appendChild(empty);
  for (const category of categories) {
    const group = document.createElement('optgroup');
    group.label = category;
    const candidates = gearItems
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.slot === slotId && item.category === category);
    candidates.sort((a, b) => {
      const levelDifference = (b.item.level ?? -1) - (a.item.level ?? -1);
      if (levelDifference) return levelDifference;
      const attack = item => Math.max(...[0, 1, 3, 4].map(index => item.stats[index] ?? -1));
      const attackDifference = attack(b.item) - attack(a.item);
      if (attackDifference) return attackDifference;
      return a.item.name.localeCompare(b.item.name, 'ja');
    });
    candidates.forEach(({ item, index }) => {
      const option = document.createElement('option');
      option.value = String(index + 1);
      const level = item.level === null ? 'Lv不明' : `Lv${item.level}`;
      option.textContent = `${level} ${item.name}（魔攻 ${item.stats[3] ?? '?'}・魔防 ${item.stats[4] ?? '?'}）`;
      group.appendChild(option);
    });
    select.appendChild(group);
  }
  label.appendChild(select);
  panel.appendChild(label);

  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = '補正値を確認・編集';
  details.appendChild(summary);
  const grid = document.createElement('div');
  grid.className = 'gear-stats';
  statNames.forEach(name => {
    const statLabel = document.createElement('label');
    statLabel.textContent = name;
    const input = document.createElement('input');
    input.type = 'number';
    input.step = 'any';
    input.setAttribute('aria-label', `${slotName} ${sideName} ${name}`);
    input.disabled = true;
    input.addEventListener('input', calculateTotals);
    statLabel.appendChild(input);
    grid.appendChild(statLabel);
  });
  details.appendChild(grid);
  panel.appendChild(details);

  select.addEventListener('change', () => {
    const item = select.value ? gearItems[Number(select.value) - 1] : null;
    grid.querySelectorAll('input').forEach((input, index) => {
      input.disabled = !item;
      input.value = !item || item.stats[index] === null ? '' : item.stats[index];
    });
    calculateTotals();
  });
  return panel;
}

function addCopyButton(box, slotName, columns) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gear-copy';
  button.textContent = '現在から理想へコピー';
  button.setAttribute('aria-label', `${slotName}の現在の値を理想へコピー`);
  button.addEventListener('click', () => {
    const current = columns.querySelector('[data-side="current"]');
    const ideal = columns.querySelector('[data-side="ideal"]');
    if (current.dataset.avatar === 'true') {
      const sourceRows = current.querySelectorAll('[data-avatar-row]');
      const targetRows = ideal.querySelectorAll('[data-avatar-row]');
      sourceRows.forEach((source, index) => {
        const target = targetRows[index];
        const checked = source.querySelector('input').checked;
        target.querySelector('input').checked = checked;
        const targetSelect = target.querySelector('select');
        targetSelect.value = source.querySelector('select').value;
        targetSelect.disabled = !checked;
      });
    } else {
      if (current.dataset.manual !== 'true') {
        const targetSelect = ideal.querySelector('select');
        targetSelect.value = current.querySelector('select').value;
        targetSelect.dispatchEvent(new Event('change'));
      }
      const currentInputs = current.querySelectorAll('input');
      const idealInputs = ideal.querySelectorAll('input');
      currentInputs.forEach((input, index) => {
        idealInputs[index].value = input.value;
      });
    }
    calculateTotals();
  });
  box.appendChild(button);
}

function createAvatarSide(side, sideName) {
  const panel = document.createElement('div');
  panel.className = 'gear-side';
  panel.dataset.side = side;
  panel.dataset.avatar = 'true';
  const heading = document.createElement('strong');
  heading.textContent = sideName;
  panel.appendChild(heading);
  const parts = ['兜', '頭', '体', 'エフェクト', '脚'];
  for (const part of parts) {
    const row = document.createElement('div');
    row.className = 'avatar-row';
    row.dataset.avatarRow = '';
    const label = document.createElement('label');
    label.className = 'avatar-check';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.setAttribute('aria-label', `${sideName}アバター ${part}を装備`);
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(part));
    row.appendChild(label);
    const select = document.createElement('select');
    select.disabled = true;
    select.setAttribute('aria-label', `${sideName}アバター ${part}の強化`);
    const none = document.createElement('option');
    none.value = '';
    none.textContent = '強化なし';
    select.appendChild(none);
    statNames.forEach((name, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${name} +10`;
      select.appendChild(option);
    });
    checkbox.addEventListener('change', () => {
      select.disabled = !checkbox.checked;
      calculateTotals();
    });
    select.addEventListener('change', calculateTotals);
    row.appendChild(select);
    panel.appendChild(row);
  }
  return panel;
}
// 手入力欄は空欄を0として扱い、すべて空欄なら合計に含めません。
function createManualSide(slotName, side, sideName) {
  const panel = document.createElement('div');
  panel.className = 'gear-side';
  panel.dataset.side = side;
  panel.dataset.manual = 'true';

  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = `${sideName}の補正を入力`;
  details.appendChild(summary);
  const grid = document.createElement('div');
  grid.className = 'gear-stats';
  for (const name of statNames) {
    const label = document.createElement('label');
    label.textContent = name;
    const input = document.createElement('input');
    input.type = 'number';
    input.step = 'any';
    input.placeholder = '0';
    input.setAttribute('aria-label', `${slotName} ${sideName} ${name}`);
    input.addEventListener('input', calculateTotals);
    label.appendChild(input);
    grid.appendChild(label);
  }
  details.appendChild(grid);
  panel.appendChild(details);
  return panel;
}
function renderGear() {
  const categoriesBySlot = characters[byId('character').value];
  gearContainer.replaceChildren();
  for (const [slotId, slotName] of slots) {
    const box = document.createElement('div');
    box.className = 'gear-slot';
    box.dataset.slot = slotId;
    const heading = document.createElement('h3');
    heading.textContent = slotName;
    box.appendChild(heading);
    const columns = document.createElement('div');
    columns.className = 'gear-sides';
    const categories = categoriesBySlot[slotId];
    if (categories.length > 1) {
      const typeLabel = document.createElement('label');
      typeLabel.textContent = `${slotName}の種類`;
      const typeSelect = document.createElement('select');
      typeSelect.dataset.typeSelect = '';
      typeSelect.setAttribute('aria-label', `${slotName}の種類`);
      const empty = document.createElement('option');
      empty.value = '';
      empty.textContent = '種類を選択';
      typeSelect.appendChild(empty);
      const categoryNames = { '魔杖': 'スタッフ（魔杖）', '聖杖': 'ロッド（聖杖）', '戦杖': '戦杖' };
      categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = categoryNames[category] || category;
        typeSelect.appendChild(option);
      });
      typeLabel.appendChild(typeSelect);
      box.appendChild(typeLabel);
      const updateSlot = () => {
        const selected = typeSelect.value ? [typeSelect.value] : [];
        columns.replaceChildren();
        for (const [side, sideName] of sides) {
          columns.appendChild(createSide(slotId, slotName, side, sideName, selected));
        }
        calculateTotals();
      };
      typeSelect.addEventListener('change', updateSlot);
      updateSlot();
    } else {
      for (const [side, sideName] of sides) {
        columns.appendChild(createSide(slotId, slotName, side, sideName, categories));
      }
    }
    box.appendChild(columns);
    addCopyButton(box, slotName, columns);
    gearContainer.appendChild(box);
  }
  const manualSlots = ['レリック', 'カフス', 'エフェクト', '称号'];
  for (const slotName of manualSlots) {
    const box = document.createElement('div');
    box.className = 'gear-slot';
    box.dataset.slot = `manual:${slotName}`;
    const heading = document.createElement('h3');
    heading.textContent = slotName;
    box.appendChild(heading);
    const columns = document.createElement('div');
    columns.className = 'gear-sides';
    for (const [side, sideName] of sides) {
      columns.appendChild(createManualSide(slotName, side, sideName));
    }
    box.appendChild(columns);
    addCopyButton(box, slotName, columns);
    gearContainer.appendChild(box);
  }
  const avatarBox = document.createElement('div');
  avatarBox.className = 'gear-slot';
  avatarBox.dataset.slot = 'avatar';
  const avatarHeading = document.createElement('h3');
  avatarHeading.textContent = 'アバター';
  avatarBox.appendChild(avatarHeading);
  const note = document.createElement('p');
  note.className = 'small';
  note.textContent = '能力値付きの5部位を選択。1部位につき表示中の全能力+1、5部位でさらに+10。強化は各部位で1能力に+10。移動速度は集計対象外です。';
  avatarBox.appendChild(note);
  const avatarColumns = document.createElement('div');
  avatarColumns.className = 'gear-sides';
  for (const [side, sideName] of sides) {
    avatarColumns.appendChild(createAvatarSide(side, sideName));
  }
  avatarBox.appendChild(avatarColumns);
  addCopyButton(avatarBox, 'アバター', avatarColumns);
  gearContainer.appendChild(avatarBox);
  calculateTotals();
}

const characterSelect = byId('character');
for (const name of Object.keys(characters)) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  characterSelect.appendChild(option);
}
characterSelect.value = 'ティチエル';
characterSelect.addEventListener('change', renderGear);
renderGear();
