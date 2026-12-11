import { formatTemperature, formatWeight } from '../shared/units.js';
import { formatFlavorTag } from './sensory-descriptor-picker.js';
import { getLocale, translateText } from './i18n.js';

function canvasForBrew(brew, weightUnit, temperatureUnit) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1500;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('目前瀏覽器無法建立圖片畫布');
  const gradient = context.createLinearGradient(0, 0, 1200, 1500);
  gradient.addColorStop(0, '#f7f4ec');
  gradient.addColorStop(1, '#e8eee5');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#344b3c';
  context.beginPath();
  if (typeof context.roundRect === 'function') context.roundRect(60, 60, 1080, 1380, 34);
  else {
    const x = 60, y = 60, width = 1080, height = 1380, radius = 34;
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.quadraticCurveTo(x + width, y, x + width, y + radius);
    context.lineTo(x + width, y + height - radius);
    context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    context.lineTo(x + radius, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
  }
  context.fill();
  context.fillStyle = '#dce6d8';
  context.font = '700 28px system-ui, sans-serif';
  context.fillText('BREWLAB  /  BREW NOTES', 110, 135);
  context.fillStyle = '#ffffff';
  context.font = '700 54px system-ui, sans-serif';
  const beanName = String(brew.beanName || (getLocale() === 'en-US' ? 'Pour-over coffee' : '手沖咖啡')).slice(0, 24);
  context.fillText(beanName, 110, 270, 980);
  context.fillStyle = '#dce6d8';
  context.font = '30px system-ui, sans-serif';
  context.fillText(`${brew.dripper || translateText('未記錄濾杯')}  ·  ★ ${Number(brew.rating || 0).toFixed(1)} / 5`, 110, 330);
  context.strokeStyle = '#ffffff30';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(110, 385);
  context.lineTo(1090, 385);
  context.stroke();
  const specs = [
    [translateText('粉水比'), Number(brew.dose) > 0 ? `1 : ${(Number(brew.water) / Number(brew.dose)).toFixed(1)}` : '—'],
    [translateText('粉量 / 水量'), `${formatWeight(brew.dose, weightUnit)}  /  ${formatWeight(brew.water, weightUnit)}`],
    [translateText('水溫'), formatTemperature(brew.temp, temperatureUnit)],
    [translateText('沖煮時間'), `${Math.floor((Number(brew.time) || 0) / 60)}:${String((Number(brew.time) || 0) % 60).padStart(2, '0')}`]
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
  const tags = (brew.tags || []).slice(0, 5).map(formatFlavorTag).join('  ·  ');
  context.fillStyle = '#e6c89d';
  context.font = '600 27px system-ui, sans-serif';
  context.fillText(tags ? `${translateText('風味')}  ${tags}`.slice(0, 42) : translateText('記錄每一杯，找到喜歡的風味'), 110, 1120, 980);
  context.fillStyle = '#dce6d8';
  context.font = '22px system-ui, sans-serif';
  context.fillText('BREWLAB  ·  YOUR PERSONAL BREW JOURNAL', 110, 1340);
  return canvas;
}

export async function shareBrewCard(brew, { share = navigator.share, canShare = navigator.canShare, weightUnit = 'g', temperatureUnit = 'C' } = {}) {
  const canvas = canvasForBrew(brew, weightUnit, temperatureUnit);
  const filename = `brewlab-${String(brew.beanName || 'brew').replace(/[\\/:*?"<>|]/g, '-').slice(0, 28)}.png`;
  const canShareFiles = typeof canShare === 'function' && typeof share === 'function' && typeof File === 'function'
    ? canShare.bind(navigator)
    : null;
  if (canShareFiles) {
    let supported = false;
    try { supported = canShareFiles({ files: [new File([], filename, { type: 'image/png' })] }); }
    catch { supported = false; }
    if (supported) {
      const dataUrl = canvas.toDataURL('image/png');
      const encoded = dataUrl.slice(dataUrl.indexOf(',') + 1);
      const binary = atob(encoded);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
      const file = new File([bytes], filename, { type: 'image/png' });
      try {
        const sharePromise = share.call(navigator, { title: `${brew.beanName || translateText('手沖咖啡')} · BrewLab ${translateText('沖煮紀錄')}`, text: translateText('我的手沖風味紀錄'), files: [file] });
        await sharePromise;
        return 'shared';
      } catch (error) {
        if (error?.name === 'AbortError') return 'cancelled';
      }
    }
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('無法產生分享圖片');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
