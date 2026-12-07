const byId = id => document.getElementById(id);
const formatNumber = value => new Intl.NumberFormat('ja-JP').format(value);
const numberValue = id => {
  const value = byId(id).value;
  return value === '' ? NaN : Number(value);
};
