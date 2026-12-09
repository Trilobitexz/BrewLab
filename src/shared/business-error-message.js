const BUSINESS_ERROR_MESSAGES = Object.freeze({
  'bean-invalid': '咖啡豆資料格式不正確。',
  'bean-id-invalid': '咖啡豆識別資料不正確，請重新整理後再試。',
  'bean-id-exists': '這筆咖啡豆資料已存在，請重新整理豆單。',
  'bean-name-required': '請輸入咖啡豆名稱。',
  'bean-field-invalid': '咖啡豆資料超過欄位長度限制。',
  'bean-roast-date-invalid': '請輸入有效的烘焙日期。',
  'bean-changes-invalid': '咖啡豆修改內容不正確。',
  'bean-collection-invalid': '咖啡豆資料暫時無法讀取，請重新整理後再試。',
  'bean-not-found': '找不到可編輯的使用中豆款。',
  'bean-update-invalid': '咖啡豆資料無法保存，請檢查欄位內容。',
  'bean-already-archived': '這款豆子已封存。',
  'bean-already-active': '這款豆子已在使用中。',
  'recipe-invalid': '沖煮模板資料格式不正確。',
  'recipe-id-invalid': '沖煮模板識別資料不正確。',
  'recipe-name-required': '請輸入模板名稱。',
  'recipe-dripper-required': '請選擇濾杯。',
  'recipe-field-invalid': '模板文字欄位超過長度限制。',
  'recipe-dose-invalid': '粉量需大於 0 且不超過 100 g。',
  'recipe-water-invalid': '水量需大於 0 且不超過 5000 g。',
  'recipe-temperature-invalid': '水溫需介於 50–100°C。',
  'recipe-time-invalid': '沖煮時間需介於 1–7200 秒。',
  'recipe-source-url-invalid': '來源網址需使用有效的 HTTPS 網址。',
  'recipe-bean-not-found': '找不到關聯的咖啡豆，請重新選擇。',
  'recipe-bean-archived': '關聯豆款已封存，請選擇其他豆款。',
  'bean-unavailable': '請選擇仍在使用中的咖啡豆。',
  'flavor-tags-limit': '風味標籤最多新增 10 項，每項不超過 80 字。',
  'brew-count': '請選擇 2 到 20 筆沖煮紀錄。',
  'same-bean-required': '實驗紀錄必須屬於同一款咖啡豆。',
  'baseline-required': '請選擇實驗組內的一杯作為基準。',
  'name-required': '請填寫實驗名稱。',
  'experiment-field-invalid': '實驗名稱或備註超過欄位長度限制。'
});

export function businessErrorMessage(code, fallback = '資料無法保存，請檢查內容後重試。') {
  return BUSINESS_ERROR_MESSAGES[String(code ?? '')] ?? fallback;
}
