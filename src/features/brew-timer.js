export function mountBrewTimer(root, form) {
  const display = root.querySelector('[data-timer-display]');
  const status = root.querySelector('[data-timer-status]');
  const startButton = root.querySelector('[data-timer-start]');
  const stopButton = root.querySelector('[data-timer-stop]');
  const resetButton = root.querySelector('[data-timer-reset]');
  let startedAt = 0;
  let elapsedBeforePause = 0;
  let intervalId = 0;
  let running = false;
  stopButton.disabled = true;

  const elapsedSeconds = () => Math.floor((elapsedBeforePause + (running ? performance.now() - startedAt : 0)) / 1000);
  const paint = () => {
    const seconds = elapsedSeconds();
    display.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    status.textContent = running ? (seconds < 30 ? '悶蒸中' : '悶蒸完成，開始後續注水') : (seconds ? '計時已暫停' : '開始後於 30 秒提醒悶蒸完成');
  };
  const start = () => {
    if (running) {
      elapsedBeforePause += performance.now() - startedAt;
      running = false;
      clearInterval(intervalId);
      intervalId = 0;
      startButton.textContent = '繼續';
    } else {
      startedAt = performance.now();
      running = true;
      stopButton.disabled = false;
      intervalId = window.setInterval(paint, 200);
      startButton.textContent = '暫停';
    }
    paint();
  };
  const stop = () => {
    const seconds = elapsedSeconds();
    clearInterval(intervalId);
    intervalId = 0;
    running = false;
    stopButton.disabled = true;
    const minutes = form.elements.timeMinutes;
    const remainder = form.elements.timeSeconds;
    if (minutes && remainder) {
      minutes.value = Math.floor(seconds / 60);
      remainder.value = seconds % 60;
      minutes.dispatchEvent(new Event('input', { bubbles: true }));
      remainder.dispatchEvent(new Event('input', { bubbles: true }));
    }
    elapsedBeforePause = seconds * 1000;
    startButton.textContent = '繼續計時';
    paint();
    status.textContent = `已將 ${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒填入沖煮時間`;
  };
  const reset = () => {
    clearInterval(intervalId);
    intervalId = 0;
    running = false;
    elapsedBeforePause = 0;
    stopButton.disabled = true;
    startButton.textContent = '開始計時';
    paint();
  };
  startButton.addEventListener('click', start);
  stopButton.addEventListener('click', stop);
  resetButton.addEventListener('click', reset);
  paint();
  return () => {
    clearInterval(intervalId);
    startButton.removeEventListener('click', start);
    stopButton.removeEventListener('click', stop);
    resetButton.removeEventListener('click', reset);
  };
}
