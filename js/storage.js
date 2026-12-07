// All data stays on this browser unless the user exports it.
const storageKey = 'twcalc.saved-data.v1';
const oneHitIds = ['hp', 'eta-level', 'damage-mode', 'manual-damage', 'hits', 'extra', 'stone-type', 'stone', 'title-type', 'titlebonus', 'sv'];
const growthIds = ['current-level', 'target-level'];
let savedData = { version: 1, gear: { character: '', profiles: {} } };
let storageAvailable = true;
let restoring = false;
let missingEquipment = false;
const storageMessage = document.getElementById('storage-message');

function message(text, isError = false) {
  storageMessage.textContent = text;
  storageMessage.dataset.error = String(isError);
}

function validData(value) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    value.version === 1 && (!value.gear || (typeof value.gear === 'object' &&
    !Array.isArray(value.gear) && typeof value.gear.profiles === 'object' &&
    value.gear.profiles !== null && !Array.isArray(value.gear.profiles))) &&
    (!value.oneHit || (typeof value.oneHit === 'object' && !Array.isArray(value.oneHit))) &&
    (!value.etaGrowth || (typeof value.etaGrowth === 'object' && !Array.isArray(value.etaGrowth)));
}

try {
  const raw = localStorage.getItem(storageKey);
  if (raw !== null) {
    const parsed = JSON.parse(raw);
    if (!validData(parsed)) throw new Error('invalid storage');
    savedData = parsed;
  }
} catch (error) {
  storageAvailable = false;
  message('保存データを読み取れません。自動保存を停止しています。', true);
}
if (!savedData.gear) savedData.gear = { character: '', profiles: {} };

function persist() {
  if (!storageAvailable || restoring) return;
  if (missingEquipment) {
    message('復元できない装備があるため、自動保存を停止しています。保存データを書き出してから、装備データをご確認ください。', true);
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(savedData));
    message('このブラウザーに自動保存しました。');
  } catch (error) {
    storageAvailable = false;
    message('ブラウザーに保存できません。設定や保存容量をご確認ください。', true);
  }
}

function collectFields(ids) {
  return Object.fromEntries(ids.map(id => [id, document.getElementById(id).value]));
}

function restoreFields(ids, values) {
  if (!values || typeof values !== 'object') return;
  // Selects first: their change handlers may update other inputs.
  for (const id of ids) {
    const element = document.getElementById(id);
    if (element.tagName === 'SELECT' && typeof values[id] === 'string') {
      element.value = values[id];
      element.dispatchEvent(new Event('change'));
    }
  }
  for (const id of ids) {
    const element = document.getElementById(id);
    if (element.tagName !== 'SELECT' && typeof values[id] === 'string') element.value = values[id];
  }
}

function itemIdentity(item) {
  return item ? { slot: item.slot, category: item.category, name: item.name, stats: item.stats } : null;
}

function collectGear() {
  const profile = {};
  document.querySelectorAll('#gear-slots > [data-slot]').forEach(box => {
    const state = { type: box.querySelector('[data-type-select]')?.value ?? null, sides: {} };
    box.querySelectorAll('[data-side]').forEach(panel => {
      const side = panel.dataset.side;
      if (panel.dataset.avatar === 'true') {
        state.sides[side] = { avatar: [...panel.querySelectorAll('[data-avatar-row]')].map(row => ({
          checked: row.querySelector('input').checked,
          enhancement: row.querySelector('select').value,
        })) };
      } else {
        const select = panel.querySelector('[data-gear-select]');
        const item = select?.value ? gearItems[Number(select.value) - 1] : null;
        state.sides[side] = {
          item: itemIdentity(item),
          values: [...panel.querySelectorAll('input')].map(input => input.value),
        };
      }
    });
    profile[box.dataset.slot] = state;
  });
  return profile;
}

function restoreGear(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return;
  for (const box of document.querySelectorAll('#gear-slots > [data-slot]')) {
    const state = profile[box.dataset.slot];
    if (!state || typeof state !== 'object') continue;
    const type = box.querySelector('[data-type-select]');
    if (type && typeof state.type === 'string') {
      type.value = state.type;
      if (state.type && type.value !== state.type) missingEquipment = true;
      type.dispatchEvent(new Event('change'));
    }
    for (const panel of box.querySelectorAll('[data-side]')) {
      const side = state.sides?.[panel.dataset.side];
      if (!side || typeof side !== 'object') continue;
      if (panel.dataset.avatar === 'true' && Array.isArray(side.avatar)) {
        panel.querySelectorAll('[data-avatar-row]').forEach((row, index) => {
          const value = side.avatar[index];
          if (!value || typeof value !== 'object') return;
          const check = row.querySelector('input');
          const select = row.querySelector('select');
          check.checked = value.checked === true;
          select.disabled = !check.checked;
          if (typeof value.enhancement === 'string') select.value = value.enhancement;
        });
      } else {
        const select = panel.querySelector('[data-gear-select]');
        if (select && side.item) {
          const key = JSON.stringify(side.item);
          const index = gearItems.findIndex(item => JSON.stringify(itemIdentity(item)) === key);
          if (index < 0) { missingEquipment = true; continue; }
          select.value = String(index + 1);
          if (!select.value) { missingEquipment = true; continue; }
          select.dispatchEvent(new Event('change'));
        }
        if (Array.isArray(side.values)) {
          panel.querySelectorAll('input').forEach((input, index) => {
            if (typeof side.values[index] === 'string') input.value = side.values[index];
          });
        }
      }
    }
  }
  calculateTotals();
}

const isGear = !!document.getElementById('gear-slots');
const isOneHit = !!document.getElementById('hit-result');
const isGrowth = !!document.getElementById('growth-result');
restoring = true;
if (isGear) {
  const character = savedData.gear.character;
  if (character && Object.hasOwn(characters, character)) {
    document.getElementById('character').value = character;
    renderGear();
    restoreGear(savedData.gear.profiles[character]);
  } else if (character) missingEquipment = true;
} else if (isOneHit) {
  restoreFields(oneHitIds, savedData.oneHit);
  updateOneHit();
} else if (isGrowth) {
  restoreFields(growthIds, savedData.etaGrowth);
  updateGrowth();
}
restoring = false;
if (storageAvailable && !missingEquipment) message('入力内容はこのブラウザーに自動保存されます。');
if (missingEquipment) message('保存された装備を一部復元できません。元データを守るため自動保存を停止しています。', true);

function savePage() {
  if (restoring || !storageAvailable || missingEquipment) return;
  if (isGear) {
    const character = document.getElementById('character').value;
    savedData.gear.character = character;
    savedData.gear.profiles[character] = collectGear();
  } else if (isOneHit) savedData.oneHit = collectFields(oneHitIds);
  else if (isGrowth) savedData.etaGrowth = collectFields(growthIds);
  persist();
}

document.addEventListener('input', event => {
  if (event.target.matches('input, select')) savePage();
});
document.addEventListener('change', event => {
  if (isGear && event.target.id === 'character' && !restoring) {
    restoring = true;
    restoreGear(savedData.gear.profiles[event.target.value]);
    restoring = false;
    if (missingEquipment) message('\u4fdd\u5b58\u3055\u308c\u305f\u88c5\u5099\u3092\u4e00\u90e8\u5fa9\u5143\u3067\u304d\u307e\u305b\u3093\u3002\u5143\u30c7\u30fc\u30bf\u3092\u5b88\u308b\u305f\u3081\u81ea\u52d5\u4fdd\u5b58\u3092\u505c\u6b62\u3057\u3066\u3044\u307e\u3059\u3002', true);
  }
  if (event.target.matches('input, select')) savePage();
});
document.addEventListener('click', event => {
  if (event.target.closest('.gear-copy')) savePage();
});

document.getElementById('export-data').addEventListener('click', () => {
  if (!storageAvailable) {
    message('保存データを読み取れないため書き出せません。', true);
    return;
  }
  const blob = new Blob([JSON.stringify(savedData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'twcalc-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message('保存データを書き出しました。');
});

document.getElementById('import-data').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('file too large');
    const imported = JSON.parse(await file.text());
    if (!validData(imported)) throw new Error('invalid data');
    if (!confirm('現在の保存データを、このファイルの内容で上書きします。よろしいですか？')) return;
    localStorage.setItem(storageKey, JSON.stringify(imported));
    location.reload();
  } catch (error) {
    message('読み込みに失敗しました。TW冒険サポートの保存ファイルとブラウザーの保存設定をご確認ください。', true);
  } finally {
    event.target.value = '';
  }
});
