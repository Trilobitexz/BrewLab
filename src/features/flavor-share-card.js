import { formatTemperature, formatWeight } from '../shared/units.js';

function canvasForBrew(brew, weightUnit, temperatureUnit) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1500;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 1200, 1500);
  gradient.addColorStop(0, '#f7f4ec');
  gradient.addColorStop(1, '#e8eee5');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#344b3c';
  context.beginPath();
  context.roundRect(60, 60, 1080, 1380, 34);
  context.fill();
  context.fillStyle = '#dce6d8';
  context.font = '700 28px system-ui, sans-serif';
  context.fillText('BREWLAB  /  BREW NOTES', 110, 135);
  context.fillStyle = '#ffffff';
  context.font = '700 54px system-ui, sans-serif';
  const beanName = String(brew.beanName || '手沖咖啡').slice(0, 24);
  context.fillText(beanName, 110, 270, 980);
  context.fillStyle = '#dce6d8';
  context.font = '30px system-ui, sans-serif';
  context.fillText(`${brew.dripper || '未記錄濾杯'}  ·  ★ ${Number(brew.rating || 0).toFixed(1)} / 5`, 110, 330);
  context.strokeStyle = '#ffffff30';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(110, 385);
  context.lineTo(1090, 385);
  context.stroke();
  const specs = [
    ['粉水比', Number(brew.dose) > 0 ? `1 : ${(Number(brew.water) / Number(brew.dose)).toFixed(1)}` : '—'],
    ['粉量 / 水量', `${formatWeight(brew.dose, weightUnit)}  /  ${formatWeight(brew.water, weightUnit)}`],
    ['水溫', formatTemperature(brew.temp, temperatureUnit)],
    ['沖煮時間', `${Math.floor((Number(brew.time) || 0) / 60)}:${String((Number(brew.time) || 0) % 60).padStart(2, '0')}`]
  ];
  specs.forEach(([label, value], index) => {
    const y = 485 + index * 150;
    context.fillStyle = '#dce6d8';
    context.font = '26px system-ui, sans-serif';
    context.fillText(label, 110, y);
    context.fillStyle = '#ffffff';
    context.font = '600 40px system-ui, sans-serif';
    context.fillText(value, 110, y + 55);
  });
  const tags = (brew.tags || []).slice(0, 5).join('  ·  ');
  context.fillStyle = '#e6c89d';
  context.font = '600 27px system-ui, sans-serif';
  context.fillText(tags ? `風味  ${tags}`.slice(0, 42) : '記錄每一杯，找到喜歡的風味', 110, 1120, 980);
  context.fillStyle = '#dce6d8';
  context.font = '22px system-ui, sans-serif';
  context.fillText('BREWLAB  ·  YOUR PERSONAL BREW JOURNAL', 110, 1340);
  return canvas;
}

export async function shareBrewCard(brew, { share = navigator.share, canShare = navigator.canShare, weightUnit = 'g', temperatureUnit = 'C' } = {}) {
  const canvas = canvasForBrew(brew, weightUnit, temperatureUnit);
  const filename = `brewlab-${String(brew.beanName || 'brew').replace(/[\\/:*?"<>|]/g, '-').slice(0, 28)}.png`;
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('無法產生分享圖片');
  const file = new File([blob], filename, { type: 'image/png' });
  if (share && canShare?.({ files: [file] })) {
    await share({ title: `${brew.beanName}・BrewLab 沖煮紀錄`, text: '我的手沖風味紀錄', files: [file] });
    return 'shared';
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
