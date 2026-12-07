// 各エタレベルの最大ダメージ。公式の2025年・2026年更新値。
function damageCap(level) {
  if (level <= 4) return 3080000 + 80000 * level;
  if (level <= 20) return 3000000 + 100000 * level;
  if (level <= 40) return 1500000 + 200000 * level;
  if (level <= 60) return 10000000 + 250000 * (level - 40);
  if (level <= 80) return 15500000 + 300000 * (level - 60);
  if (level <= 90) return 22000000 + 350000 * (level - 80);
  return 26000000 + 350000 * (level - 90);
}
