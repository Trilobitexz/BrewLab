import { initialBeans, initialRecipes, initialBrews } from './data/demo-data.js';
import { loadValue, saveValue } from './core/storage.js';
import { escapeHtml, fmtDate, fmtLong, fmtTime, ratio } from './shared/format.js';
import { formatTemperature, formatWeight, fromTemperatureInput, fromWeightInput, temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from './shared/units.js';
import { normalizePreferences } from './shared/preferences.js';
import { brewParameters, latestBrewForBean, resolveBrewDefaults } from './core/brew-defaults.js';
import { buildLocalImportPlan } from './core/local-import.mjs';
import { applyCloudOutbox, completeCloudOperation, enqueueCloudOperation, readCloudOutbox } from './core/cloud-outbox.mjs';
import { mergeCuratedRecipes } from './core/recipe-library.mjs';
import { isFirebaseConfigured } from './core/firebase-config.js';
import { coffeeKnowledge, coffeeComparisons, coffeeGlossary, knowledgeBasisByTitle, knowledgeCategories, learningPath, knowledgeReviewedDate, knowledgeSources } from './data/coffee-knowledge.js';
import { brewRadarSvg, hasSensoryRatings, roastAge, sensoryDimensions } from './features/brew-insights.js';
import { renderBrewComparison } from './features/brew-comparison.js';
import { mountBrewTimer } from './features/brew-timer.js';
import { BODUM_GRINDER_NAME, DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder, mountBodumGrinderDial, renderBodumGrinderDial } from './features/bodum-grinder-dial.js';
import { resolveTemplateGrinder } from './features/grinder-adaptation.js';
import { exportBrewsCsv, exportJsonBackup, parseBackupText } from './features/data-export.js';
import { EXPERIMENT_VARIABLES, normalizeExperiment, renderExperimentCards } from './features/brew-experiments.js';
import { renderFlavorAnalysis } from './features/flavor-analysis.js';
import { shareBrewCard } from './features/flavor-share-card.js';
import { renderBrewHistoryRows } from './features/brew-history-view.js';
import { renderBrewDetail } from './features/brew-detail-view.js';
import { renderBrewForm } from './features/brew-form-view.js';
import { mountBrewSimulation, renderBrewSimulation } from './features/brew-simulator.js';
import { renderBrewActivityChart } from './features/brew-activity-chart.js';

const hasSavedLocalData=(()=>{try{return ['beans','recipes','brews','experiments'].some(key=>localStorage.getItem(`brewlab-${key}`)!==null)}catch{return true}})();
function loadRecipes(){
  const saved=loadValue('recipes',initialRecipes);
  try{
    const migrationKey='brewlab-curated-recipes-v1';
    if(localStorage.getItem(migrationKey)==='complete')return Array.isArray(saved)?saved:initialRecipes;
    const migrated=mergeCuratedRecipes(saved,initialRecipes.filter(recipe=>recipe.sourceUrl));
    if(!Array.isArray(saved)||migrated.length!==(Array.isArray(saved)?saved.length:0))saveValue('recipes',migrated);
    localStorage.setItem(migrationKey,'complete');
    return migrated;
  }catch{return Array.isArray(saved)?saved:initialRecipes}
}
function readSavedLocalData(){const read=(key,fallback)=>{try{const raw=localStorage.getItem(`brewlab-${key}`);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}};const beans=read('beans',[]),recipes=read('recipes',[]),brews=read('brews',[]),experiments=read('experiments',[]),preferences=read('settings',null);return{beans:Array.isArray(beans)?beans:[],recipes:Array.isArray(recipes)?recipes:[],brews:Array.isArray(brews)?brews:[],experiments:Array.isArray(experiments)?experiments:[],preferences:preferences&&typeof preferences==='object'&&!Array.isArray(preferences)?preferences:null}}
let beans=loadValue('beans',initialBeans),recipes=loadRecipes(),brews=loadValue('brews',initialBrews),experiments=loadValue('experiments',[]),ratingValue=5,knowledgeCategory='全部',knowledgeBookmarks=loadValue('knowledgeBookmarks',[]),knowledgeProgress=loadValue('knowledgeProgress',[]),knowledgeBookmarksOnly=false,knowledgeComparison='roast',localDemoPreview=!hasSavedLocalData,canImportDemoData=false,backupImportPlan=null;
const DEFAULT_PREFERENCES={locale:'zh-TW',timezone:'Asia/Taipei',weightUnit:'g',temperatureUnit:'C',dose:15,water:240,temp:92,time:165,dripper:'Hario V60',grinder:BODUM_GRINDER_NAME,grind:`${DEFAULT_BODUM_GRIND_LEVEL}/12`};
function normalizeBrewPreferences(values){const normalized=normalizePreferences(values,DEFAULT_PREFERENCES);normalized.grinder=String(normalized.grinder||'').trim()||DEFAULT_PREFERENCES.grinder;if(!String(normalized.grind||'').trim()&&isBodumGrinder(normalized.grinder))normalized.grind=DEFAULT_PREFERENCES.grind;return normalized}
let preferences=normalizeBrewPreferences(loadValue('settings',DEFAULT_PREFERENCES));
let currentUser=null,authController=null,cloudRepository=null,localSnapshot=null,authInitError=false,localImportPlan=null,canImportLocalData=false,showArchivedBeans=false,authHydratedUid=null,cloudLoadState='signed-out',cloudLoadError='',cloudLoadAttempt=0,cloudWriteError='',cloudWritePending=0,lastCloudWriteAt='',cloudFlushPromise=null;
let selectedBrewIds=[],timerCleanup=null,simulationCleanup=null,grinderDialCleanup=null,settingsDialCleanup=null;
const seedIds={beans:new Set(initialBeans.map(x=>x.id)),recipes:new Set(initialRecipes.map(x=>x.id)),brews:new Set(initialBrews.map(x=>x.id))};
function persist(){if(currentUser)return;saveValue('beans',beans);saveValue('recipes',recipes);saveValue('brews',brews);saveValue('experiments',experiments);localDemoPreview=false;updateDemoPrompts()}
function blockEditsUntilCloudIsReady(event){if(!currentUser||authHydratedUid===currentUser.uid)return false;event.preventDefault();event.stopImmediatePropagation();showToast('雲端資料尚未載入，這項修改不會保存；請先到設定重新載入資料。');return true}
document.addEventListener('submit',event=>blockEditsUntilCloudIsReady(event),true);
document.addEventListener('click',event=>{const button=event.target.closest('button[onclick], [data-brewlab-action]');if(button&&(/(deleteBrew|deleteBean|deleteRecipe|deleteExperiment|archiveBean|restoreBean)/.test(button.getAttribute('onclick')||'')||['delete-brew','delete-recipe','archive-bean','restore-bean'].includes(button.dataset.brewlabAction)))blockEditsUntilCloudIsReady(event)},true);
function activeBeans(){return beans.filter(bean=>!bean.archivedAt)}
function beanById(id){return beans.find(b=>b.id===id&&!b.archivedAt)}
function recipeBeanLabel(recipe){const bean=beans.find(item=>item.id===recipe.beanId);return bean?`${escapeHtml(bean.name)}${bean.archivedAt?'（已封存）':''}`:'通用模板'}
function updateDemoPrompts(){const preview=document.getElementById('demo-preview-note'),importCard=document.getElementById('demo-import-card'),localImportCard=document.getElementById('local-import-card');if(preview)preview.hidden=Boolean(currentUser)||!localDemoPreview;if(importCard)importCard.hidden=!currentUser||!canImportDemoData;if(localImportCard){localImportCard.hidden=!currentUser||!canImportLocalData;const counts=localImportPlan?.counts;if(counts){const summary=document.getElementById('local-import-summary');if(summary)summary.textContent=`準備新增：${counts.beans} 款豆子、${counts.recipes} 組模板、${counts.brews} 筆沖煮、${counts.experiments||0} 組實驗${counts.settings?'，以及本機偏好設定':''}。${counts.duplicates} 筆重複資料會略過；${counts.rekeyed} 筆 ID 衝突會重新編號並保留資料關聯；${counts.invalid} 筆無效資料會略過。既有雲端資料與偏好不會被覆寫。`}}updateConnectivityStatus()}
function updateConnectivityStatus(){const banner=document.getElementById('offline-banner');if(!banner)return;const cloudError=Boolean(currentUser&&cloudLoadState==='error'),queued=currentUser?readCloudOutbox(currentUser.uid).length:0;banner.hidden=Boolean(navigator.onLine)&&!cloudError&&!queued;banner.textContent=cloudError?'雖然已登入，但雲端資料尚未載入；目前無法安全保存修改。請前往設定查看原因並重新載入。':queued&&!navigator.onLine?`目前離線：${queued} 筆修改已保存在此裝置，連線後會自動同步。可先匯出備份。`:queued?`有 ${queued} 筆修改保存在此裝置等待同步；可在設定中重試。` : currentUser?'目前已連線，雲端資料會在確認登入後同步。':'目前離線：本機資料可繼續記錄；Google 登入與雲端同步需要網路。'}
function navigate(page){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+page));document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page));if(page==='history')renderHistory();if(page==='beans')renderBeans();if(page==='recipes')renderRecipes();if(page==='knowledge'){renderKnowledge();renderKnowledgeExperience()}if(page==='settings')renderSettings();window.scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('click',event=>{const button=event.target.closest('[data-page], [data-navigate-page]');if(button)navigate(button.dataset.page||button.dataset.navigatePage)});
document.querySelector('.brand')?.addEventListener('click',event=>{event.preventDefault();navigate('home')});
document.getElementById('knowledge-tabs')?.addEventListener('click',event=>{const button=event.target.closest('[data-knowledge-panel]');if(button)selectKnowledgePanel(button.dataset.knowledgePanel)});
document.addEventListener('click',event=>{const button=event.target.closest('[data-knowledge-bookmark]');if(button)toggleKnowledgeBookmark(Number(button.dataset.knowledgeBookmark))});
document.addEventListener('change',event=>{if(event.target.matches('[data-learning-step]'))toggleLearningStep(Number(event.target.dataset.learningStep))});
window.addEventListener('online',()=>{updateConnectivityStatus();void flushCloudOutbox()});
window.addEventListener('offline',updateConnectivityStatus);
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-brewlab-action]');
  if(!button)return;
  const {brewlabAction:action,recordId}=button.dataset;
  if(action==='apply-recipe')openBrew(recordId);
  else if(action==='simulate-recipe')openBrewSimulation(recordId);
  else if(action==='edit-recipe')editRecipeDetails(recordId);
  else if(action==='delete-recipe')deleteRecipe(recordId);
  else if(action==='edit-bean')editBeanDetails(recordId);
  else if(action==='archive-bean')deleteBean(recordId);
  else if(action==='restore-bean')restoreBean(recordId);
  else if(action==='edit-brew')editBrew(recordId);
  else if(action==='delete-brew')deleteBrew(recordId);
});
document.addEventListener('submit',event=>{
  const form=event.target;
  if(form.matches('[data-edit-brew-id]'))saveBrew(event,form.dataset.editBrewId);
  else if(form.matches('[data-edit-bean-id]'))saveBeanEdits(event,form.dataset.editBeanId);
  else if(form.matches('[data-edit-recipe-id]'))saveRecipeEdits(event,form.dataset.editRecipeId);
});
function renderHome(){document.getElementById('brew-activity-chart').innerHTML=renderBrewActivityChart(brews,{timeZone:preferences.timezone});let avg=brews.length?(brews.reduce((n,b)=>n+(+b.rating||0),0)/brews.length).toFixed(1):'—';document.getElementById('stats').innerHTML=`<div class="stat"><div class="stat-top">累積沖煮<span class="stat-icon">◷</span></div><div class="stat-value">${brews.length}<small style="font-size:12px;font-weight:500"> 杯</small></div><div class="stat-note">每杯都是新的風味筆記</div></div><div class="stat"><div class="stat-top">個人喜好平均<span class="stat-icon">☆</span></div><div class="stat-value">${avg}<small style="font-size:12px;font-weight:500"> / 5</small></div><div class="stat-note">依你自己的喜好評分</div></div><button class="stat stat-link" type="button" data-navigate-page="beans" aria-label="豆款收藏，${activeBeans().length} 款，前往咖啡豆"><span class="stat-top">豆款收藏<span class="stat-icon">◉</span></span><span class="stat-value">${activeBeans().length}<small style="font-size:12px;font-weight:500"> 款</small></span><span class="stat-note">每一款都有自己的風味　→ 查看豆款</span></button><button class="stat stat-link" type="button" data-navigate-page="recipes" aria-label="沖煮模板，${recipes.length} 組，前往模板"><span class="stat-top">沖煮模板<span class="stat-icon">▤</span></span><span class="stat-value">${recipes.length}<small style="font-size:12px;font-weight:500"> 組</small></span><span class="stat-note">一鍵套用熟悉參數　→ 查看模板</span></button>`;
document.getElementById('recent-list').innerHTML=brews.slice().sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,4).map(b=>`<div class="brew-item" data-brew-id="${escapeHtml(b.id)}" tabindex="0" role="button" aria-label="查看 ${escapeHtml(b.beanName)} 沖煮詳情"><div class="bean-avatar">☕</div><div><div class="brew-title">${escapeHtml(b.beanName)}</div><div class="brew-meta">${fmtDate(b.date,preferences.timezone)}　·　${escapeHtml(b.dripper)}　·　${formatWeight(b.dose,preferences.weightUnit)} / ${formatWeight(b.water,preferences.weightUnit)}　·　${formatDuration(b.time)}</div></div><div class="brew-rating">★ ${Number(b.rating||0).toFixed(1)}</div></div>`).join('')||'<div class="empty">還沒有沖煮紀錄，開始記下第一杯吧。</div>';
document.getElementById('mini-recipes').innerHTML=recipes.slice(0,3).map(r=>`<div class="template-row"><div><div class="template-name">${escapeHtml(r.name)}</div><div class="template-detail">${formatWeight(r.dose,preferences.weightUnit)} · ${formatTemperature(r.temp,preferences.temperatureUnit)} · ${escapeHtml(r.dripper)}</div></div><button class="btn btn-quiet btn-small" data-brewlab-action="apply-recipe" data-record-id="${escapeHtml(r.id)}">套用</button></div>`).join('')||'<div class="empty">建立你的第一個模板。</div>';updateDemoPrompts()}
document.getElementById('recent-list').addEventListener('click',event=>{const item=event.target.closest('[data-brew-id]');if(item)openBrewDetails(item.dataset.brewId)});
document.getElementById('recent-list').addEventListener('keydown',event=>{const item=event.target.closest('[data-brew-id]');if(item&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openBrewDetails(item.dataset.brewId)}});
document.getElementById('history-body').addEventListener('click',event=>{if(event.target.closest('.brew-compare-select'))return;const row=event.target.closest('tr[data-brew-id]');if(row)openBrewDetails(row.dataset.brewId)});
document.getElementById('history-body').addEventListener('change',event=>{const input=event.target.closest('.brew-compare-select');if(!input)return;const id=input.value;if(input.checked){selectedBrewIds=selectedBrewIds.filter(value=>value!==id);selectedBrewIds.push(id);if(selectedBrewIds.length>2)selectedBrewIds.shift()}else selectedBrewIds=selectedBrewIds.filter(value=>value!==id);renderHistory()});
document.getElementById('flavor-analysis')?.addEventListener('change',event=>{if(event.target.id==='analysis-bean-filter')document.getElementById('flavor-analysis').innerHTML=renderFlavorAnalysis(brews,beans,event.target.value)});
document.getElementById('experiment-list')?.addEventListener('click',event=>{const button=event.target.closest('[data-delete-experiment]');if(!button)return;if(blockEditsUntilCloudIsReady(event))return;deleteExperiment(button.dataset.deleteExperiment)});
document.addEventListener('click',event=>{const retryButton=event.target.closest('[data-retry-cloud]');if(retryButton){if(cloudLoadState==='error')void retryCloudLoad(retryButton);else void flushCloudOutbox();return}const button=event.target.closest('[data-share-brew]');if(!button)return;const brew=brews.find(item=>String(item.id)===button.dataset.shareBrew);if(!brew)return;button.disabled=true;void shareBrewCard(brew,{weightUnit:preferences.weightUnit,temperatureUnit:preferences.temperatureUnit}).then(result=>{if(result==='shared')showToast('風味分享卡已開啟分享');else if(result==='downloaded')showToast('風味分享卡 PNG 已下載')}).catch(error=>{console.error('BrewLab flavor card failed',error);showToast('分享卡產生失敗；請確認瀏覽器支援圖片分享或下載')}).finally(()=>{button.disabled=false})});
document.addEventListener('focusin',event=>{if(event.target instanceof HTMLInputElement&&event.target.type==='number'){requestAnimationFrame(()=>event.target.select())}});
function renderHistory(){
  selectedBrewIds=selectedBrewIds.filter(id=>brews.some(brew=>String(brew.id)===id)).slice(-2);
  const analysis=document.getElementById('flavor-analysis');if(analysis)analysis.innerHTML=renderFlavorAnalysis(brews,beans,document.getElementById('analysis-bean-filter')?.value||'');
  const query=(document.getElementById('history-search')?.value||'').toLowerCase(),drip=document.getElementById('filter-dripper')?.value||'',period=document.getElementById('filter-time')?.value||'all';
  const cutoff=period==='all'?0:Date.now()-Number(period)*86400000;
  const rows=brews.filter(b=>(!query||`${b.beanName} ${(b.tags||[]).join(' ')} ${b.note||''}`.toLowerCase().includes(query))&&(!drip||b.dripper===drip)&&new Date(b.date).getTime()>=cutoff).sort((a,b)=>new Date(b.date)-new Date(a.date));
  document.getElementById('record-count').textContent=`${rows.length} 筆紀錄`;
  const filter=document.getElementById('filter-dripper');
  if(filter&&!filter.dataset.ready){[...new Set(brews.map(b=>b.dripper).filter(Boolean))].forEach(value=>filter.insertAdjacentHTML('beforeend',`<option>${escapeHtml(value)}</option>`));filter.dataset.ready='1'}
  document.getElementById('history-body').innerHTML=renderBrewHistoryRows(rows,selectedBrewIds,preferences.timezone,preferences.weightUnit,preferences.temperatureUnit);
  document.getElementById('brew-compare-slot').innerHTML=renderBrewComparison(brews,selectedBrewIds,preferences.weightUnit,preferences.temperatureUnit);
  const experimentList=document.getElementById('experiment-list');if(experimentList)experimentList.innerHTML=renderExperimentCards(experiments,brews,{timeZone:preferences.timezone,temperatureUnit:preferences.temperatureUnit});
}
function renderExperimentBrewChoices(beanId){
  const list=document.getElementById('experiment-brew-choices'),baseline=document.getElementById('experiment-baseline');
  if(!list||!baseline)return;
  const available=brews.filter(brew=>String(brew.beanId||brew.beanName)===String(beanId));
  list.innerHTML=available.map((brew,index)=>`<label class="experiment-choice"><input type="checkbox" name="experimentBrew" value="${escapeHtml(brew.id)}" ${index<2?'checked':''} onchange="updateExperimentBaseline()"><span><strong>${escapeHtml(brew.beanName)}</strong><small>${fmtDate(brew.date,preferences.timezone)} ${fmtTime(brew.date,preferences.timezone)} · ${escapeHtml(brew.dripper)} · ${formatTemperature(brew.temp,preferences.temperatureUnit)} · ★ ${Number(brew.rating||0).toFixed(1)}</small></span></label>`).join('')||'<p class="analysis-empty">這款豆目前沒有沖煮紀錄。</p>';
  updateExperimentBaseline();
}
function updateExperimentBaseline(){
  const baseline=document.getElementById('experiment-baseline');if(!baseline)return;
  const selected=[...document.querySelectorAll('[name="experimentBrew"]:checked')];
  baseline.innerHTML=selected.map((input,index)=>{const brew=brews.find(item=>String(item.id)===input.value);return brew?`<option value="${escapeHtml(brew.id)}" ${index===0?'selected':''}>${escapeHtml(brew.beanName)} · ${fmtDate(brew.date,preferences.timezone)} ${fmtTime(brew.date,preferences.timezone)}</option>`:''}).join('')||'<option value="">先選擇至少兩杯</option>';
}
function openExperiment(){
  const grouped=new Map();
  for(const brew of brews){const key=String(brew.beanId||brew.beanName);grouped.set(key,(grouped.get(key)||0)+1)}
  const eligible=[...grouped].filter(([,count])=>count>=2);
  if(!eligible.length){showToast('至少要有同一款豆的兩筆沖煮紀錄，才能建立實驗');return}
  const defaultBean=eligible.find(([key])=>selectedBrewIds.some(id=>brews.find(brew=>String(brew.id)===id)?.beanId===key))?.[0]||eligible[0][0];
  const beanOptions=eligible.map(([id])=>{const brew=brews.find(item=>String(item.beanId||item.beanName)===id);return `<option value="${escapeHtml(id)}" ${id===defaultBean?'selected':''}>${escapeHtml(brew?.beanName||id)}（${grouped.get(id)} 筆）</option>`}).join('');
  openModal(`<div class="modal-head"><div><h2>建立沖煮實驗</h2><p>先選一款豆，再選擇至少兩杯紀錄；設定基準杯後查看差異。</p></div><button class="close" onclick="closeModal()" aria-label="關閉">×</button></div><form class="form" onsubmit="saveExperiment(event)"><div class="form-grid"><div class="field full"><label for="experiment-name">實驗名稱</label><input id="experiment-name" name="name" required maxlength="120" placeholder="例如 同一款豆，只改水溫"></div><div class="field"><label for="experiment-variable">主要變因</label><select id="experiment-variable" name="variable">${EXPERIMENT_VARIABLES.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></div><div class="field"><label for="experiment-bean">比較同款豆</label><select id="experiment-bean" onchange="renderExperimentBrewChoices(this.value)">${beanOptions}</select></div><div class="field full"><label>參與紀錄</label><div id="experiment-brew-choices" class="experiment-choices"></div><small class="field-hint">最多選 20 杯；建議保持粉量、濾杯等條件一致，避免一次改動多個變因。</small></div><div class="field full"><label for="experiment-baseline">基準杯</label><select id="experiment-baseline" name="baselineBrewId" required></select></div><div class="field full"><label>實驗備註 <span>選填</span></label><textarea name="notes" maxlength="2000" placeholder="記下本次想觀察的差異與控制條件"></textarea></div></div><div class="modal-actions"><button type="button" class="btn btn-light" onclick="closeModal()">取消</button><button class="btn btn-primary">建立並查看結果</button></div></form>`);
  renderExperimentBrewChoices(defaultBean);
}
function saveExperiment(event){
  event.preventDefault();const data=new FormData(event.target),brewIds=[...new Set(data.getAll('experimentBrew').map(String))];
  if(brewIds.length<2||brewIds.length>20){showToast('請選擇 2 到 20 筆沖煮紀錄');return}
  const selected=brews.filter(brew=>brewIds.includes(String(brew.id))),beanKeys=new Set(selected.map(brew=>String(brew.beanId||brew.beanName)));
  if(selected.length!==brewIds.length||beanKeys.size!==1){showToast('實驗紀錄必須屬於同一款咖啡豆');return}
  const record=normalizeExperiment({id:`experiment-${globalThis.crypto?.randomUUID?.()||Date.now()}`,name:String(data.get('name')||'').trim(),variable:String(data.get('variable')||'other'),baselineBrewId:String(data.get('baselineBrewId')||brewIds[0]),brewIds,notes:String(data.get('notes')||'').trim()},brews);
  if(!record.name){showToast('請填寫實驗名稱');return}
  experiments.unshift(record);persist();void syncCloudRecord('experiments',record);closeModal();renderAll();showToast('沖煮實驗已建立');
}
function deleteExperiment(id){
  const experiment=experiments.find(item=>String(item.id)===String(id));if(!experiment)return;
  if(!window.confirm(`刪除「${experiment.name}」實驗分組？沖煮紀錄本身會保留。`))return;
  experiments=experiments.filter(item=>String(item.id)!==String(id));persist();void deleteCloudRecord('experiments',id);renderHistory();showToast('實驗分組已刪除，沖煮紀錄仍保留');
}
function openBrewDetails(id){
  const brew=brews.find(item=>item.id===id);
  if(!brew)return;
  const sameBean=item=>brew.beanId?item.beanId===brew.beanId:item.beanName===brew.beanName;
  const previous=brews.filter(item=>item.id!==brew.id&&sameBean(item)&&new Date(item.date)<new Date(brew.date)).sort((a,b)=>new Date(b.date)-new Date(a.date))[0]||null;
  const hasCurrentRatings=hasSensoryRatings(brew),hasPreviousRatings=hasSensoryRatings(previous);
  const comparison=hasCurrentRatings
    ?`<div class="radar-layout">${brewRadarSvg(brew,hasPreviousRatings?previous:null)}<div class="radar-legend"><span><i class="radar-key current"></i>本次・${fmtDate(brew.date,preferences.timezone)}</span>${previous?hasPreviousRatings?`<span><i class="radar-key previous"></i>前次・${fmtDate(previous.date,preferences.timezone)}</span>`:'<span class="radar-note">前次紀錄尚無完整感官評分</span>':'<span class="radar-note">尚無更早的同豆紀錄可比較</span>'}</div></div>`
    :'<div class="radar-empty">這筆較早的紀錄沒有完整的四項感官分數；後續新增的紀錄會提供風味雷達圖。</div>';
  const sensoryValues=hasCurrentRatings?sensoryDimensions.map(([key,label])=>`<div><span>${label}</span><strong>${Number(brew[key])} <small>/ 5</small></strong></div>`).join(''):'';
  const tags=(brew.tags||[]).map(tag=>`<span class="tag">${escapeHtml(tag)}</span>`).join('');
  const time=formatDuration(brew.time);
  openModal(renderBrewDetail({brew,date:fmtLong(brew.date,preferences.timezone),clockTime:fmtTime(brew.date,preferences.timezone),ratio:ratio(brew.dose,brew.water),duration:time,radar:comparison,sensoryValues,tags,hasPreviousComparison:Boolean(previous&&hasPreviousRatings&&hasCurrentRatings),weightUnit:preferences.weightUnit,temperatureUnit:preferences.temperatureUnit}));
}
function renderBeans(){
  const query=(document.getElementById('bean-search')?.value||'').toLowerCase();
  const list=beans.filter(bean=>Boolean(bean.archivedAt)===showArchivedBeans&&`${bean.name} ${bean.origin||''} ${bean.process||''}`.toLowerCase().includes(query));
  const count=document.getElementById('bean-count');
  const toggle=document.getElementById('show-archived-beans');
  if(count)count.textContent=`${list.length} 款${showArchivedBeans?'已封存':'豆子'}`;
  if(toggle){const archivedCount=beans.filter(bean=>bean.archivedAt).length;toggle.textContent=showArchivedBeans?`查看使用中豆款（${activeBeans().length}）`:`查看已封存（${archivedCount}）`;toggle.setAttribute('aria-pressed',String(showArchivedBeans))}
  const grid=document.getElementById('bean-grid');
  if(!grid)return;
  grid.innerHTML=list.map(bean=>{
    const age=roastAge(bean);
    const action=showArchivedBeans
      ?`<button class="btn btn-light btn-small" data-brewlab-action="restore-bean" data-record-id="${escapeHtml(bean.id)}">恢復豆款</button>`
      :`<button class="btn btn-quiet btn-small" aria-label="編輯 ${escapeHtml(bean.name)}" data-brewlab-action="edit-bean" data-record-id="${escapeHtml(bean.id)}">•••</button>`;
    return `<article class="card bean-card ${showArchivedBeans?'bean-card-archived':''}"><div class="bean-card-top"><div class="bean-status-group"><span class="pill">${showArchivedBeans?'已封存':escapeHtml(bean.roastLevel||'尚未設定烘焙度')}</span>${showArchivedBeans?'':`<span class="roast-status ${age.tone}">${escapeHtml(age.label)}</span>`}</div>${action}</div><div class="bean-avatar" style="margin-top:14px">☕</div><div class="bean-title">${escapeHtml(bean.name)}</div><div class="bean-origin">${escapeHtml(bean.roaster||'')}　${escapeHtml(bean.origin||'產區未填寫')}</div><div class="bean-tags">${[bean.process,bean.flavorNotes].filter(Boolean).map(tag=>`<span class="tag">${escapeHtml(tag)}</span>`).join('')||'<span class="tag">可補充風味資料</span>'}</div><div class="bean-foot"><span>烘焙日期　${bean.roastDate?fmtDate(bean.roastDate,preferences.timezone):'未記錄'}</span><span>${brews.filter(brew=>brew.beanId===bean.id).length} 次沖煮</span></div></article>`
  }).join('')||`<div class="empty">${showArchivedBeans?'目前沒有已封存的咖啡豆':'還沒有咖啡豆資料'}</div>`;
}
function toggleArchivedBeans(){showArchivedBeans=!showArchivedBeans;renderBeans()}
function renderRecipeReferences(recipe){
  const references=[{title:recipe.sourceTitle,url:recipe.sourceUrl},{title:recipe.relatedSourceTitle,url:recipe.relatedSourceUrl}].filter(item=>item.title&&typeof item.url==='string'&&item.url.startsWith('https://'));
  const links=references.map(item=>`<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)} ↗</a>`).join('');
  const steps=String(recipe.brewSteps||'').split(/\r?\n/).filter(Boolean).map(step=>`<li>${escapeHtml(step)}</li>`).join('');
  return `<details class="recipe-method"><summary>沖煮步驟與來源</summary>${steps?`<ol class="recipe-steps">${steps}</ol>`:'<p class="recipe-source-note">尚未補充分段步驟。</p>'}${recipe.sourceNote?`<p class="recipe-source-note">${escapeHtml(recipe.sourceNote)}</p>`:''}<div class="recipe-sources">${links||'<span>自訂模板尚未附來源</span>'}</div></details>`;
}
function recipeSourceFields(recipe={}){return `<div class="section-label full">步驟與來源（選填）</div><div class="field full"><label>沖煮步驟 <span>每行一段</span></label><textarea name="brewSteps" maxlength="2400" placeholder="例如 00:00｜注水至累計 50 g">${escapeHtml(recipe.brewSteps||'')}</textarea></div><div class="field"><label>主要來源標題</label><input name="sourceTitle" maxlength="160" value="${escapeHtml(recipe.sourceTitle||'')}" placeholder="影片或文章名稱"></div><div class="field"><label>主要來源網址</label><input name="sourceUrl" type="url" pattern="https://.+" maxlength="500" value="${escapeHtml(recipe.sourceUrl||'')}" placeholder="https://…"></div><div class="field"><label>補充來源標題 <span>選填</span></label><input name="relatedSourceTitle" maxlength="160" value="${escapeHtml(recipe.relatedSourceTitle||'')}" placeholder="延伸參考"></div><div class="field"><label>補充來源網址 <span>選填</span></label><input name="relatedSourceUrl" type="url" pattern="https://.+" maxlength="500" value="${escapeHtml(recipe.relatedSourceUrl||'')}" placeholder="https://…"></div><div class="field full"><label>來源依據與參數註記</label><textarea name="sourceNote" maxlength="2000" placeholder="說明原始參數、換算值或尚未核實之處">${escapeHtml(recipe.sourceNote||'')}</textarea></div>`}
function renderRecipes(){document.getElementById('recipe-grid').innerHTML=recipes.map(r=>{const id=escapeHtml(r.id);return `<article class="card recipe-card"><div class="bean-card-top"><span class="pill">${recipeBeanLabel(r)}</span><button class="btn btn-quiet btn-small" data-brewlab-action="edit-recipe" data-record-id="${id}">•••</button></div><div class="bean-avatar" style="margin-top:14px">◉</div><h3>${escapeHtml(r.name)}</h3><div class="sub">${escapeHtml(r.dripper)}</div><div class="specs"><div>粉量<strong>${formatWeight(r.dose,preferences.weightUnit)}</strong></div><div>水量<strong>${formatWeight(r.water,preferences.weightUnit)}</strong></div><div>水溫<strong>${formatTemperature(r.temp,preferences.temperatureUnit)}</strong></div><div>粉水比<strong>1 : ${ratio(r.dose,r.water)}</strong></div><div>總時間<strong>${formatDuration(r.time)}</strong></div><div>研磨設定<strong>${escapeHtml(r.grind||'未設定')}</strong></div></div>${renderRecipeReferences(r)}<div class="recipe-foot"><button class="btn btn-light btn-small" data-brewlab-action="apply-recipe" data-record-id="${id}">套用模板</button><button class="btn btn-quiet btn-small" data-brewlab-action="simulate-recipe" data-record-id="${id}">手沖模擬</button><button class="btn btn-quiet btn-small" data-brewlab-action="edit-recipe" data-record-id="${id}">編輯</button></div></article>`}).join('')||'<div class="empty">建立你的第一個模板。</div>'}
function renderKnowledge(){
  const search=(document.getElementById('knowledge-search')?.value||'').trim().toLocaleLowerCase();
  const categories=document.getElementById('knowledge-categories');
  if(categories)categories.innerHTML=knowledgeCategories.map(category=>`<button type="button" class="knowledge-chip ${knowledgeCategory===category?'active':''}" onclick="selectKnowledgeCategory('${category}')" aria-pressed="${knowledgeCategory===category}">${category}</button>`).join('');
  const articles=coffeeKnowledge.map((article,index)=>({article,index})).filter(({article,index})=>(knowledgeCategory==='全部'||article.category===knowledgeCategory)&&(!knowledgeBookmarksOnly||knowledgeBookmarks.includes(index))&&(!search||`${article.title} ${article.category} ${article.summary} ${article.points.join(' ')} ${article.tags.join(' ')}`.toLocaleLowerCase().includes(search)));
  const grid=document.getElementById('knowledge-grid');
  if(grid)grid.innerHTML=articles.map(({article,index})=>`<details class="knowledge-card" id="knowledge-article-${index}"><summary><span class="knowledge-card-top"><span class="pill">${article.category}</span><span class="knowledge-card-tools"><span class="evidence-badge">${knowledgeBasisByTitle[article.title]||'基礎概念整理'}</span><span class="knowledge-toggle" aria-hidden="true">＋</span></span></span><strong>${article.title}</strong><span class="knowledge-summary">${article.summary}</span><span class="knowledge-tags">${article.tags.slice(0,4).map(tag=>`<span class="tag">${tag}</span>`).join('')}</span></summary><button type="button" class="knowledge-bookmark ${knowledgeBookmarks.includes(index)?'saved':''}" data-knowledge-bookmark="${index}" aria-label="${knowledgeBookmarks.includes(index)?'取消收藏':'收藏'}：${article.title}">${knowledgeBookmarks.includes(index)?'★ 已收藏':'☆ 收藏文章'}</button><div class="knowledge-detail"><ul>${article.points.map(point=>`<li>${point}</li>`).join('')}</ul><div class="knowledge-card-sources">來源：${article.sources.map(sourceIndex=>`<a href="${knowledgeSources[sourceIndex].url}" target="_blank" rel="noopener noreferrer">${knowledgeSources[sourceIndex].label}</a>`).join('　·　')}</div></div></details>`).join('')||'<div class="empty knowledge-empty">沒有找到相關內容，試試其他關鍵字或分類。</div>';
  const note=document.getElementById('knowledge-result-note');if(note)note.textContent=`${articles.length} 篇知識${search?'符合搜尋':''}${knowledgeBookmarksOnly?'（收藏）':''}`;
  const bookmarkFilter=document.getElementById('knowledge-bookmarks-filter');if(bookmarkFilter){bookmarkFilter.classList.toggle('active',knowledgeBookmarksOnly);bookmarkFilter.textContent=knowledgeBookmarksOnly?'顯示全部文章　←':'只看收藏　☆'}
  const sources=document.getElementById('knowledge-sources');if(sources)sources.innerHTML=knowledgeSources.map(source=>`<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.label}<span aria-hidden="true">↗</span></a>`).join('');
  const sourceUpdate=document.querySelector('.knowledge-sources p');if(sourceUpdate)sourceUpdate.textContent=`研究、官方資料與實務建議會分開標示；整理與查閱日期：${knowledgeReviewedDate}。`
}
function selectKnowledgeCategory(category){knowledgeCategory=category;renderKnowledge()}
function selectKnowledgePanel(name,scroll=true){
  if(!['quick','browse','learn'].includes(name))return;
  document.querySelectorAll('[data-knowledge-panel]').forEach(button=>{const active=button.dataset.knowledgePanel===name;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});
  document.querySelectorAll('.knowledge-panel').forEach(panel=>{const active=panel.id===`knowledge-panel-${name}`;panel.hidden=!active;panel.classList.toggle('active',active)});
  if(scroll)document.getElementById('knowledge-tabs')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function toggleKnowledgeBookmarkFilter(){knowledgeBookmarksOnly=!knowledgeBookmarksOnly;knowledgeCategory='全部';renderKnowledge()}
function toggleKnowledgeBookmark(index){knowledgeBookmarks=knowledgeBookmarks.includes(index)?knowledgeBookmarks.filter(item=>item!==index):[...knowledgeBookmarks,index];saveValue('knowledgeBookmarks',knowledgeBookmarks);renderKnowledge()}
function renderKnowledgeExperience(){renderTroubleshooter();renderKnowledgeRecommendations();renderLearningPath();renderGlossary();renderComparisons()}
function renderTroubleshooter(){
  const symptom=document.getElementById('brew-symptom')?.value||'sour';
  const advice={
    sour:{title:'先分辨「明亮」還是「尖銳空薄」',reason:'果酸可能是咖啡本身的風味；如果同時覺得空薄、甜感低，才值得測試萃取方向。',trial:'下一杯只把研磨調細一小格，其他參數與注水方式維持不變。',observe:'比較甜感、酸質是否更圓潤，以及粉床流速有沒有明顯變慢。'},
    bitter:{title:'苦味可能來自豆子、烘焙、濃度或萃取',reason:'苦不必然表示過萃；深焙、較高飲品濃度或長時間保溫也可能讓苦味更明顯。',trial:'若這杯同時流得慢或有乾澀感，下一杯只把研磨調粗一小格。',observe:'看乾燥感和尾韻是否減少；若豆子本身是深焙，也先記下烘焙度作為判讀線索。'},
    weak:{title:'先確認是「濃度淡」還是風味萃取不足',reason:'水感通常和飲品濃度有關；酸薄或甜感不足則可能還有萃取因素。先不要同時改研磨和粉水比。',trial:'固定粉量，下一杯把沖煮水量減少約 5%，其餘保持相同。',observe:'若風味變得合適，主要是濃度偏淡；若仍尖酸或空薄，再另一次測試研磨。'},
    strong:{title:'太濃不等於萃取過多',reason:'濃度和萃取率是不同概念；若味道方向喜歡、只是口感太重，可以先調整飲品濃度。',trial:'下一杯維持粉量和萃取方式，將沖煮水量增加約 5%。',observe:'比較整體濃淡是否改善，並留意甜感和風味清晰度。'},
    fast:{title:'流速快只是線索，先排除操作差異',reason:'研磨、粉量、注水位置、攪動和濾紙貼合都可能影響流速。',trial:'確認其他操作照舊後，下一杯只把研磨調細一小格。',observe:'記錄總時間與入口變化；如果流速變慢但更乾澀，就退回原設定。'},
    slow:{title:'流速慢可能是研磨或粉床阻力增加',reason:'細粉、研磨太細、攪動較多或濾紙堵塞都可能拖慢流速。',trial:'下一杯只把研磨調粗一小格，並維持原本注水方式。',observe:'比較總時間和乾苦感；不要只追求某個固定秒數。'},
    uneven:{title:'先讓水流和粉床更一致',reason:'粉床局部結塊、注水集中或攪動不一致，都可能造成每杯或每一口的差異。',trial:'下一杯只固定注水高度與位置，採均勻繞圈，先不改研磨和水溫。',observe:'觀察粉床是否較平整、流速是否穩定，再比較風味是否一致。'}
  }[symptom];
  const result=document.getElementById('troubleshooter-result');if(result)result.innerHTML=`<div class="troubleshooter-kicker">可能方向｜不是確診</div><h3>${advice.title}</h3><p>${advice.reason}</p><div class="troubleshooter-trial"><span>這次只試一個變因</span><strong>${advice.trial}</strong></div><div class="troubleshooter-observe"><b>下一杯留意：</b>${advice.observe}</div><a href="${knowledgeSources[1].url}" target="_blank" rel="noopener noreferrer">閱讀 SCA 沖煮調整說明　↗</a>`;
  const context=document.getElementById('troubleshooter-brew-context');
  const latest=brews.slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
  if(context)context.textContent=latest?`${latest.beanName||'咖啡豆'} · ${latest.dripper||'沖煮方式未填'} · ${formatWeight(latest.dose,preferences.weightUnit)} / ${formatWeight(latest.water,preferences.weightUnit)}`:'尚無沖煮紀錄';
}
function articleIndex(title){return coffeeKnowledge.findIndex(article=>article.title===title)}
function renderKnowledgeRecommendations(){
  const target=document.getElementById('knowledge-recommendations');if(!target)return;
  const picks=[];const add=(title,reason)=>{const index=articleIndex(title);if(index>=0&&!picks.some(item=>item.index===index))picks.push({index,reason})};
  const recentBeans=beans.slice(0,3);
  recentBeans.forEach(bean=>{
    const process=String(bean.process||'');const roast=String(bean.roastLevel||'');
    if(/水洗/.test(process))add('水洗處理法',`${bean.name}：依處理法欄位推薦`);
    if(/日曬|蜜/.test(process))add('日曬與蜜處理',`${bean.name}：依處理法欄位推薦`);
    if(/厭氧|發酵/.test(process))add('厭氧與特殊發酵處理',`${bean.name}：依處理法欄位推薦`);
    if(/淺焙|中焙|深焙/.test(roast))add('淺焙、中焙、深焙的差異',`${bean.name}：了解 ${roast} 的沖煮起點`);
  });
  const latest=brews.slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
  if(latest){add('粉水比：咖啡有多濃的起點',`最近沖煮：${formatWeight(latest.dose,preferences.weightUnit)} 粉 / ${formatWeight(latest.water,preferences.weightUnit)} 水`);add('如何有系統地調整一杯咖啡',`從 ${latest.dripper||'最近一次沖煮'} 的紀錄開始比較`)}
  if(!picks.length){add('咖啡樹的主要物種：阿拉比卡與羅布斯塔','先建立咖啡豆的基本概念');add('手沖濾杯：以注水控制流速','了解沖煮方法')}
  target.innerHTML=picks.length?picks.slice(0,5).map(item=>{const article=coffeeKnowledge[item.index];return `<button type="button" class="recommendation-card" onclick="openKnowledgeArticle(${item.index})"><span class="pill">${article.category}</span><strong>${article.title}</strong><span>${item.reason}</span><b>閱讀文章　→</b></button>`}).join(''):'<div class="knowledge-empty-note">先新增咖啡豆或沖煮紀錄，這裡就會依照已填資訊推薦相關知識。</div>';
}
function renderLearningPath(){
  const target=document.getElementById('learning-path');if(!target)return;
  target.innerHTML=learningPath.map((step,index)=>{const articleIndexValue=articleIndex(step.articleTitle);const done=knowledgeProgress.includes(index);return `<article class="learning-step ${done?'done':''}"><label class="learning-check"><input type="checkbox" data-learning-step="${index}" ${done?'checked':''}><span aria-hidden="true">${done?'✓':index+1}</span></label><div class="learning-step-copy"><span>第 ${index+1} 步</span><strong>${step.title}</strong><p>${step.description}</p><button type="button" onclick="openKnowledgeArticle(${articleIndexValue})">開始閱讀　→</button></div></article>`}).join('');
  const label=document.getElementById('knowledge-progress-label');if(label)label.textContent=`${knowledgeProgress.length} / ${learningPath.length} 完成`;
}
function renderGlossary(){
  const target=document.getElementById('glossary-grid');if(!target)return;
  const query=(document.getElementById('glossary-search')?.value||'').trim().toLocaleLowerCase();
  const entries=coffeeGlossary.filter(item=>`${item.term} ${item.definition}`.toLocaleLowerCase().includes(query));
  target.innerHTML=entries.map(item=>`<article class="glossary-card"><strong>${item.term}</strong><p>${item.definition}</p><button type="button" onclick="searchKnowledgeForTerm('${item.query}')">看相關文章　→</button></article>`).join('')||'<div class="knowledge-empty-note">找不到這個詞，試試縮短關鍵字。</div>';
}
function renderComparisons(){
  const tabs=document.getElementById('comparison-tabs'),display=document.getElementById('comparison-display');if(!tabs||!display)return;
  tabs.innerHTML=coffeeComparisons.map(item=>`<button type="button" class="knowledge-chip ${knowledgeComparison===item.id?'active':''}" onclick="selectKnowledgeComparison('${item.id}')">${item.label}</button>`).join('');
  const comparison=coffeeComparisons.find(item=>item.id===knowledgeComparison)||coffeeComparisons[0];
  const visual=knowledgeComparison==='roast'?'<div class="roast-spectrum" role="img" aria-label="烘焙度從淺到深的連續光譜"><span>淺焙</span><span>中焙</span><span>深焙</span></div>':`<div class="comparison-visual">${comparison.rows.map(row=>`<span><b>${row[0]}</b>${row[1]}</span>`).join('')}</div>`;
  display.innerHTML=`<h3>${comparison.title}</h3><p>${comparison.note}</p>${visual}<div class="comparison-table-wrap"><table class="comparison-table"><thead><tr>${comparison.headers.map(header=>`<th>${header}</th>`).join('')}</tr></thead><tbody>${comparison.rows.map(row=>`<tr>${row.map((cell,index)=>index===0?`<th scope="row">${cell}</th>`:`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="comparison-sources">參考：${comparison.sourceIndexes.map(index=>`<a href="${knowledgeSources[index].url}" target="_blank" rel="noopener noreferrer">${knowledgeSources[index].label}</a>`).join('　·　')}</div>`;
}
function selectKnowledgeComparison(id){knowledgeComparison=id;renderComparisons()}
function toggleLearningStep(index){knowledgeProgress=knowledgeProgress.includes(index)?knowledgeProgress.filter(item=>item!==index):[...knowledgeProgress,index];saveValue('knowledgeProgress',knowledgeProgress);renderLearningPath()}
function searchKnowledgeForTerm(query){selectKnowledgePanel('browse',false);const search=document.getElementById('knowledge-search');if(search)search.value=query;knowledgeCategory='全部';knowledgeBookmarksOnly=false;renderKnowledge();document.getElementById('knowledge-library')?.scrollIntoView({behavior:'smooth'});}
function openKnowledgeArticle(index){if(index<0||index>=coffeeKnowledge.length)return;selectKnowledgePanel('browse',false);knowledgeCategory='全部';knowledgeBookmarksOnly=false;const search=document.getElementById('knowledge-search');if(search)search.value='';renderKnowledge();const card=document.getElementById(`knowledge-article-${index}`);if(card){card.open=true;card.scrollIntoView({behavior:'smooth',block:'center'})}}
function formatDuration(totalSeconds){const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}
function durationFields(totalSeconds,prefix='time',label='總沖煮時間'){
  const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0)),minutes=Math.floor(seconds/60),remainder=seconds%60;
  return `<div class="field duration-field"><label>${label}</label><div class="duration-inputs"><label><input name="${prefix}Minutes" type="number" min="0" max="999" value="${minutes}" required aria-label="${label}分鐘"><span>分</span></label><label><input name="${prefix}Seconds" type="number" min="0" max="59" value="${remainder}" required aria-label="${label}秒"><span>秒</span></label></div></div>`;
}
function recipeParameterFields(parameters={}){
  const weightUnit=preferences.weightUnit,temperatureUnit=preferences.temperatureUnit;
  const dose=parameters.dose??preferences.dose,water=parameters.water??preferences.water,temp=parameters.temp??preferences.temp;
  const doseMinimum=weightUnit==='oz'?'0.001':'0.1',waterMinimum=weightUnit==='oz'?'0.001':'1';
  const temperatureBounds=temperatureInputBounds(temperatureUnit);
  return `<div class="field"><label>咖啡粉量 <span>${weightUnit}</span></label><input name="dose" type="number" min="${doseMinimum}" step="${weightInputStep(weightUnit,'dose')}" required value="${toWeightInput(dose,weightUnit)}"></div><div class="field"><label>總水量 <span>${weightUnit}</span></label><input name="water" type="number" min="${waterMinimum}" step="${weightInputStep(weightUnit,'water')}" required value="${toWeightInput(water,weightUnit)}"></div><div class="field"><label>水溫 <span>°${temperatureUnit}</span></label><input name="temp" type="number" min="${temperatureBounds.min}" max="${temperatureBounds.max}" step="${temperatureBounds.step}" required value="${toTemperatureInput(temp,temperatureUnit)}"></div>`;
}
function readDuration(form,prefix='time'){return Number(form.elements[`${prefix}Minutes`]?.value||0)*60+Number(form.elements[`${prefix}Seconds`]?.value||0)}
function writeDuration(form,totalSeconds,prefix='time'){if(!form)return;const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0));if(form.elements[`${prefix}Minutes`])form.elements[`${prefix}Minutes`].value=Math.floor(seconds/60);if(form.elements[`${prefix}Seconds`])form.elements[`${prefix}Seconds`].value=seconds%60}
function openModal(content){timerCleanup?.();timerCleanup=null;simulationCleanup?.();simulationCleanup=null;grinderDialCleanup?.();grinderDialCleanup=null;const modal=document.getElementById('modal');modal.classList.remove('brew-simulation-modal');modal.innerHTML=content;modal.querySelectorAll('form').forEach(form=>{if(form.elements.dose)form.elements.dose.min=preferences.weightUnit==='oz'?'0.001':'0.1';if(form.elements.water)form.elements.water.min=preferences.weightUnit==='oz'?'0.001':'1'});document.getElementById('modal-backdrop').classList.add('open')}function closeModal(){timerCleanup?.();timerCleanup=null;simulationCleanup?.();simulationCleanup=null;grinderDialCleanup?.();grinderDialCleanup=null;document.getElementById('modal').classList.remove('brew-simulation-modal');document.getElementById('modal-backdrop').classList.remove('open')}function backdropClose(e){if(e.target.id==='modal-backdrop')closeModal()}
function openBrewSimulation(recipeId){const recipe=recipes.find(item=>String(item.id)===String(recipeId));if(!recipe)return;openModal(renderBrewSimulation(recipe));document.getElementById('modal').classList.add('brew-simulation-modal');simulationCleanup=mountBrewSimulation(document.getElementById('brew-simulation'),recipe)}
function openBrew(recipeId=''){
  const recipe=recipes.find(x=>x.id===recipeId);
  const availableBeans=activeBeans();
  const defaultBeanId=(recipe?.beanId&&beanById(recipe.beanId)?recipe.beanId:availableBeans[0]?.id)||'';
  const r=resolveBrewDefaults({brews,beanId:defaultBeanId,preferences,recipe});
  const beanOptions=availableBeans.map(b=>`<option value="${escapeHtml(b.id)}" ${defaultBeanId===b.id?'selected':''}>${escapeHtml(b.name)}</option>`).join('');
  const beanPlaceholder=availableBeans.length?'':'<option value="" disabled selected>請先新增或恢復咖啡豆</option>';
  const recipeHint=recipe?.beanId&&beans.some(bean=>bean.id===recipe.beanId&&bean.archivedAt)?'已套用參數；原適用豆款已封存，請選擇本次豆款':recipe?'已套用沖煮模板':latestBrewForBean(brews,defaultBeanId)?'已帶入這款豆上次的參數':'使用基本設定預設值';
  ratingValue=5;
  openModal(renderBrewForm({availableBeans,recipes,defaultBeanId,beanPlaceholder,parameters:r,preferences,recipeHint,ratingValue,sensoryDimensions,selectedRecipeId:recipeId}));
  if(recipe){const grinderNotice=applyTemplateGrinder(recipe);if(grinderNotice)document.getElementById('brew-default-hint').textContent=grinderNotice}
  grinderDialCleanup=mountBodumGrinderDial(document.querySelector('#modal [data-grinder-dial-host]'),document.querySelector('#brew-grinder'),document.querySelector('#brew-grind'));
  timerCleanup=mountBrewTimer(document.querySelector('.timer-card'),document.querySelector('#modal form'),recipe,recipes);
  document.getElementById('brew-bean').addEventListener('change',e=>{
    if(e.target.value==='__new'){
      const name=prompt('輸入咖啡豆名稱'),cleanName=name?.trim();
      if(cleanName){const b={id:'b'+Date.now(),name:cleanName,roaster:'',origin:'',process:'',roastLevel:'',roastDate:'',flavorNotes:'',note:''};beans.unshift(b);persist();void syncCloudRecord('beans',b);e.target.insertAdjacentHTML('afterbegin',`<option value="${b.id}" selected>${escapeHtml(b.name)}</option>`);e.target.value=b.id;applyBrewParameters(preferences);renderHome()}
      else e.target.value='';
      return;
    }
    const previous=latestBrewForBean(brews,e.target.value);
    applyBrewParameters(previous||preferences);
    document.getElementById('brew-recipe').value='';
    document.getElementById('brew-default-hint').textContent=previous?'已帶入這款豆上次的參數':'這款豆尚無紀錄，使用基本設定預設值';
  });
}
function applyBrewParameters(source){const form=document.querySelector('#modal form');if(!form)return;const parameters=brewParameters(source,preferences);Object.entries(parameters).forEach(([name,value])=>{if(name==='time')writeDuration(form,value);else if(form.elements[name]){form.elements[name].value=name==='dose'||name==='water'?toWeightInput(value,preferences.weightUnit):name==='temp'?toTemperatureInput(value,preferences.temperatureUnit):value;if(name==='grinder'||name==='grind')form.elements[name].dispatchEvent(new Event('input',{bubbles:true}))}});updateRatio()}
function applyTemplateGrinder(recipe){const adaptation=resolveTemplateGrinder(recipe,preferences);if(!adaptation.adapted)return '';const form=document.querySelector('#modal form');form.elements.grinder.value=adaptation.grinder;form.elements.grind.value=adaptation.grind;form.elements.grinder.dispatchEvent(new Event('input',{bubbles:true}));form.elements.grind.dispatchEvent(new Event('input',{bubbles:true}));return adaptation.notice}
function applyRecipe(id){let r;if(id==='__last'){const beanId=document.getElementById('brew-bean')?.value;r=latestBrewForBean(brews,beanId)||brews.slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0]||preferences}else r=recipes.find(x=>x.id===id);if(!r)return;const linkedBean=r.beanId?beanById(r.beanId):null;if(linkedBean)document.getElementById('brew-bean').value=linkedBean.id;applyBrewParameters(r);const grinderNotice=id==='__last'?'':applyTemplateGrinder(r);const linkedBeanUnavailable=r.beanId&&!linkedBean;document.getElementById('brew-default-hint').textContent=grinderNotice?`${linkedBeanUnavailable?'原適用豆款已封存或不存在，請選擇本次豆款。':''}${grinderNotice}`:linkedBeanUnavailable?'已套用參數；原適用豆款已封存或不存在，請選擇本次豆款':id==='__last'?'已沿用最近一次沖煮參數':'已套用沖煮模板'}
function updateRatio(){let f=document.querySelector('#modal form');if(!f)return;document.getElementById('ratio-value').textContent='1 : '+ratio(fromWeightInput(f.elements.dose.value,preferences.weightUnit),fromWeightInput(f.elements.water.value,preferences.weightUnit))}function setRating(n){ratingValue=n;document.querySelectorAll('#rating-control button').forEach((b,i)=>b.classList.toggle('selected',i<n))}
function parseFlavorTags(value){return String(value||'').split(/[，,]/).map(tag=>tag.trim()).filter(Boolean)}
function flavorTagsWithinLimits(tags){return tags.length<=10&&tags.every(tag=>[...tag].length<=80)}
function saveBrew(e,id=''){
  e.preventDefault();
  const form=e.target,data=new FormData(form),existing=id?brews.find(item=>item.id===id):null,bean=beans.find(item=>item.id===data.get('beanId'));
  if(!bean||(!existing&&bean.archivedAt))return;
  const tags=parseFlavorTags(data.get('tags'));
  const tagsUnchanged=Array.isArray(existing?.tags)&&tags.length===existing.tags.length&&tags.every((tag,index)=>tag===String(existing.tags[index]??'').trim());
  if(!flavorTagsWithinLimits(tags)&&!tagsUnchanged){showToast('風味標籤最多 10 項，每項請控制在 80 字內');return}
  const record={...(existing||{}),id:existing?.id||'x'+Date.now(),beanId:bean.id,beanName:bean.name,date:existing?.date||new Date().toISOString(),dose:fromWeightInput(data.get('dose'),preferences.weightUnit),water:fromWeightInput(data.get('water'),preferences.weightUnit),temp:fromTemperatureInput(data.get('temp'),preferences.temperatureUnit),grinder:String(data.get('grinder')||''),grind:String(data.get('grind')||''),dripper:String(data.get('dripper')||''),time:readDuration(form),rating:ratingValue,acidity:Number(data.get('acidity')),sweetness:Number(data.get('sweetness')),bitterness:Number(data.get('bitterness')),body:Number(data.get('body')),tags,note:String(data.get('note')||'')};
  if(existing)brews=brews.map(item=>item.id===id?record:item);else brews.unshift(record);
  persist();void syncCloudRecord('brews',record);closeModal();renderAll();showToast(existing?'沖煮紀錄已更新':'沖煮紀錄已保存');navigate('history')
}
function editBrew(id){
  const brew=brews.find(item=>item.id===id);if(!brew)return;
  const selectableBeans=beans.filter(bean=>!bean.archivedAt||bean.id===brew.beanId);
  const beanOptions=selectableBeans.map(bean=>`<option value="${escapeHtml(bean.id)}" ${bean.id===brew.beanId?'selected':''}>${escapeHtml(bean.name)}${bean.archivedAt?'（已封存）':''}</option>`).join('');
  const weightUnit=preferences.weightUnit,temperatureUnit=preferences.temperatureUnit,temperatureBounds=temperatureInputBounds(temperatureUnit),doseMinimum=weightUnit==='oz'?'0.001':'0.1',waterMinimum=weightUnit==='oz'?'0.001':'1';
  ratingValue=Math.min(5,Math.max(1,Number(brew.rating)||5));
  openModal(`<div class="modal-head"><div><h2>編輯沖煮紀錄</h2><p>${fmtLong(brew.date,preferences.timezone)}・${fmtTime(brew.date,preferences.timezone)}（原紀錄時間保留）</p></div><button class="close" onclick="closeModal()" aria-label="關閉">×</button></div><form class="form" data-edit-brew-id="${escapeHtml(id)}"><div class="form-grid"><div class="field full"><label>咖啡豆</label><select name="beanId" required>${beanOptions}</select></div><div class="section-label">沖煮參數</div><div class="field"><label>咖啡粉量 <span>${weightUnit}</span></label><input name="dose" type="number" min="0.01" step="${weightInputStep(weightUnit,'dose')}" value="${toWeightInput(brew.dose,weightUnit)}" required></div><div class="field"><label>總水量 <span>${weightUnit}</span></label><input name="water" type="number" min="0.01" step="${weightInputStep(weightUnit,'water')}" value="${toWeightInput(brew.water,weightUnit)}" required></div><div class="field"><label>水溫 <span>°${temperatureUnit}</span></label><input name="temp" type="number" min="${temperatureBounds.min}" max="${temperatureBounds.max}" step="${temperatureBounds.step}" value="${toTemperatureInput(brew.temp,temperatureUnit)}" required></div><div class="field"><label>濾杯</label><input name="dripper" maxlength="80" value="${escapeHtml(brew.dripper||'')}" required></div>${durationFields(brew.time)}<div class="field"><label>磨豆機 <span>選填</span></label><input name="grinder" maxlength="120" value="${escapeHtml(brew.grinder||'')}"></div><div class="field"><label>研磨設定 <span>選填</span></label><input name="grind" maxlength="120" value="${escapeHtml(brew.grind||'')}"></div><div class="section-label">品飲結果</div><div class="field"><label>個人喜好評分 <span>1 不喜歡 · 5 很喜歡</span></label><div class="rating-control" id="rating-control">${[1,2,3,4,5].map(n=>`<button type="button" class="${n<=ratingValue?'selected':''}" onclick="setRating(${n})" aria-label="${n} 分">★</button>`).join('')}</div></div><div class="section-label">感官強度 <span>自評 1（低）到 5（高）</span></div>${sensoryDimensions.map(([key,label])=>{const value=Math.min(5,Math.max(1,Number(brew[key])||3));return `<div class="field sensory-field"><label for="sensory-${key}">${label}</label><div class="sensory-input"><input id="sensory-${key}" name="${key}" type="range" min="1" max="5" step="1" value="${value}" oninput="this.nextElementSibling.value=this.value"><output>${value}</output></div></div>`}).join('')}<div class="field"><label>風味描述 <span>選填</span></label><input name="tags" maxlength="900" value="${escapeHtml((brew.tags||[]).join('，'))}" placeholder="以逗號分隔；最多 10 項"></div><div class="field full"><label>品飲筆記 <span>選填</span></label><textarea name="note" maxlength="3000">${escapeHtml(brew.note||'')}</textarea></div></div><div class="modal-actions"><button type="button" class="btn btn-light" onclick="closeModal()">取消</button><button class="btn btn-primary">儲存修改</button></div></form>`);
}
function deleteBrew(id){
  const brew=brews.find(item=>item.id===id);if(!brew)return;
  if(!window.confirm(`確定刪除「${brew.beanName}」這筆沖煮紀錄？此操作無法復原。`))return;
  brews=brews.filter(item=>item.id!==id);const affected=experiments.filter(item=>(item.brewIds||[]).map(String).includes(String(id)));for(const experiment of affected){experiment.brewIds=experiment.brewIds.filter(value=>String(value)!==String(id));if(experiment.brewIds.length<2){experiments=experiments.filter(item=>item.id!==experiment.id);void deleteCloudRecord('experiments',experiment.id)}else{if(String(experiment.baselineBrewId)===String(id))experiment.baselineBrewId=experiment.brewIds[0];void syncCloudRecord('experiments',experiment)}}persist();void deleteCloudRecord('brews',id);closeModal();renderAll();showToast('沖煮紀錄已刪除；相關實驗已同步調整');
}
function openBean(){openModal(`<div class="modal-head"><div><h2>新增咖啡豆</h2><p>先記下豆名，其餘資料可以之後補齊。</p></div><button class="close" onclick="closeModal()">×</button></div><form class="form" onsubmit="saveBean(event)"><div class="form-grid"><div class="field full"><label>咖啡豆名稱 <span>必填</span></label><input name="name" maxlength="120" required placeholder="例如 衣索比亞 谷吉・烏拉嘎"></div><div class="field"><label>烘豆商 <span>選填</span></label><input name="roaster" maxlength="120" placeholder="烘豆品牌"></div><div class="field"><label>產區 <span>選填</span></label><input name="origin" maxlength="160" placeholder="國家、產區"></div><div class="field"><label>處理法 <span>選填</span></label><input name="process" maxlength="120" placeholder="日曬、水洗…"></div><div class="field"><label>烘焙度 <span>選填</span></label><select name="roastLevel"><option value="">尚未設定</option><option>淺焙</option><option>淺中焙</option><option>中焙</option><option>中深焙</option><option>深焙</option></select></div><div class="field"><label>烘焙日期 <span>選填</span></label><input name="roastDate" type="date"></div><div class="field full"><label>風味描述 <span>選填</span></label><input name="flavorNotes" maxlength="500" placeholder="例如 莓果、可可、柑橘"></div></div><div class="modal-actions"><button type="button" class="btn btn-light" onclick="closeModal()">取消</button><button class="btn btn-primary">保存豆款</button></div></form>`)}
function saveBean(e){e.preventDefault();let d=new FormData(e.target);beans.unshift({id:'b'+Date.now(),name:d.get('name'),roaster:d.get('roaster'),origin:d.get('origin'),process:d.get('process'),roastLevel:d.get('roastLevel'),roastDate:d.get('roastDate'),flavorNotes:d.get('flavorNotes'),note:''});persist();void syncCloudRecord('beans',beans[0]);closeModal();renderAll();showToast('咖啡豆已加入豆單')}
function editBean(id){editBeanDetails(id)}
function deleteBean(id){
  const bean=beans.find(item=>item.id===id);
  if(!bean||bean.archivedAt)return;
  if(!window.confirm(`封存「${bean.name}」？沖煮紀錄會保留，你之後可以恢復這款豆子。`))return;
  bean.archivedAt=new Date().toISOString();
  persist();void syncCloudRecord('beans',bean);closeModal();renderAll();showToast('咖啡豆已封存；歷史沖煮紀錄仍保留');
}
function restoreBean(id){
  const bean=beans.find(item=>item.id===id);
  if(!bean?.archivedAt)return;
  bean.archivedAt=null;
  showArchivedBeans=false;persist();void syncCloudRecord('beans',bean);renderAll();showToast('咖啡豆已恢復');
}
function openRecipe(){openModal(`<div class="modal-head"><div><h2>建立沖煮模板</h2><p>把測試成功的參數保存下來，隨時套用。</p></div><button class="close" onclick="closeModal()">×</button></div><form class="form" onsubmit="saveRecipe(event)"><div class="form-grid"><div class="field full"><label>模板名稱 <span>必填</span></label><input name="name" maxlength="120" required placeholder="例如 清透明亮・V60"></div>${recipeParameterFields()}${durationFields(preferences.time)}<div class="field"><label>濾杯</label><input name="dripper" maxlength="80" required placeholder="例如 Hario V60"></div><div class="field"><label>適用豆款 <span>選填</span></label><select name="beanId"><option value="">通用模板</option>${activeBeans().map(b=>`<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('')}</select></div><div class="field"><label>磨豆機 <span>選填</span></label><input name="grinder" maxlength="120" placeholder="磨豆機名稱" value="${escapeHtml(preferences.grinder)}"></div><div class="field"><label>研磨設定 <span>選填</span></label><input name="grind" maxlength="120" placeholder="刻度或描述" value="${escapeHtml(preferences.grind)}"></div>${recipeSourceFields()}</div><div class="modal-actions"><button type="button" class="btn btn-light" onclick="closeModal()">取消</button><button class="btn btn-primary">保存模板</button></div></form>`)}
function saveRecipe(e){e.preventDefault();let d=new FormData(e.target);recipes.unshift({id:'r'+Date.now(),name:d.get('name'),dose:fromWeightInput(d.get('dose'),preferences.weightUnit),water:fromWeightInput(d.get('water'),preferences.weightUnit),temp:fromTemperatureInput(d.get('temp'),preferences.temperatureUnit),time:readDuration(e.target),dripper:d.get('dripper'),beanId:d.get('beanId'),grinder:d.get('grinder'),grind:d.get('grind'),brewSteps:String(d.get('brewSteps')||'').trim(),sourceTitle:String(d.get('sourceTitle')||'').trim(),sourceUrl:String(d.get('sourceUrl')||'').trim(),relatedSourceTitle:String(d.get('relatedSourceTitle')||'').trim(),relatedSourceUrl:String(d.get('relatedSourceUrl')||'').trim(),sourceNote:String(d.get('sourceNote')||'').trim()});persist();void syncCloudRecord('recipes',recipes[0]);closeModal();renderAll();showToast('沖煮模板已保存')}
function editRecipe(id){editRecipeDetails(id)}function deleteRecipe(id){recipes=recipes.filter(r=>r.id!==id);persist();void deleteCloudRecord('recipes',id);closeModal();renderAll();showToast('模板已刪除')}
function updateSettingsUnits(){const form=document.getElementById('settings-form');if(!form)return;const previousWeight=form.dataset.weightUnit||'g',previousTemperature=form.dataset.temperatureUnit||'C',weightUnit=form.elements.weightUnit.value,temperatureUnit=form.elements.temperatureUnit.value;if(previousWeight!==weightUnit){form.elements.dose.value=toWeightInput(fromWeightInput(form.elements.dose.value,previousWeight),weightUnit);form.elements.water.value=toWeightInput(fromWeightInput(form.elements.water.value,previousWeight),weightUnit)}if(previousTemperature!==temperatureUnit)form.elements.temp.value=toTemperatureInput(fromTemperatureInput(form.elements.temp.value,previousTemperature),temperatureUnit);form.dataset.weightUnit=weightUnit;form.dataset.temperatureUnit=temperatureUnit;document.getElementById('settings-dose-unit').textContent=weightUnit;document.getElementById('settings-water-unit').textContent=weightUnit;document.getElementById('settings-temperature-unit-label').textContent=`°${temperatureUnit}`;for(const [name,precision] of [['dose','dose'],['water','water']]){form.elements[name].min=weightUnit==='oz'?'0.001':precision==='dose'?'0.1':'1';form.elements[name].step=weightInputStep(weightUnit,precision)}const bounds=temperatureInputBounds(temperatureUnit);form.elements.temp.min=bounds.min;form.elements.temp.max=bounds.max;form.elements.temp.step=bounds.step}
function renderSettings(){const form=document.getElementById('settings-form');if(!form)return;settingsDialCleanup?.();for(const [key,value] of Object.entries(preferences)){if(form.elements[key])form.elements[key].value=value??''}form.elements.dose.value=toWeightInput(preferences.dose,preferences.weightUnit);form.elements.water.value=toWeightInput(preferences.water,preferences.weightUnit);form.elements.temp.value=toTemperatureInput(preferences.temp,preferences.temperatureUnit);form.dataset.weightUnit=preferences.weightUnit;form.dataset.temperatureUnit=preferences.temperatureUnit;updateSettingsUnits();writeDuration(form,preferences.time);const dialHost=form.querySelector('[data-grinder-dial-host]');if(dialHost){dialHost.innerHTML=renderBodumGrinderDial();settingsDialCleanup=mountBodumGrinderDial(dialHost,form.elements.grinder,form.elements.grind)}}
function exportBackup(){exportJsonBackup({beans,recipes,brews,experiments,preferences});showToast('JSON 備份已下載')}
function exportRecordsCsv(){exportBrewsCsv(brews);showToast('沖煮紀錄 CSV 已下載')}
async function previewBackup(event){
  const input=event.target,file=input.files?.[0],preview=document.getElementById('backup-import-preview');if(!file||!preview)return;
  backupImportPlan=null;preview.hidden=false;preview.textContent='正在檢查備份檔…';
  try{
    if(file.size>15*1024*1024)throw new Error('備份檔超過 15 MB，請先確認檔案來源或分批匯入。');
    const backup=parseBackupText(await file.text());
    let existing;
    if(currentUser){
      if(authHydratedUid!==currentUser.uid||cloudLoadState!=='ready')throw new Error('雲端資料尚未完成載入，請載入完成後再還原備份。');
      const names=['beans','recipes','brews','experiments','settings'],values=await Promise.all(names.map(name=>cloudRepository.listUserRecords(currentUser.uid,name)));
      existing=Object.fromEntries(names.map((name,index)=>[name,values[index]]));
    }else{
      existing={beans,recipes,brews,experiments,settings:localStorage.getItem('brewlab-settings')?[preferences]:[]};
    }
    const plan=buildLocalImportPlan(backup.data,existing,{});
    backupImportPlan={plan,mode:currentUser?'cloud':'local',fileName:file.name,exportedAt:backup.exportedAt};
    const counts=plan.counts,total=counts.beans+counts.recipes+counts.brews+(counts.experiments||0)+counts.settings;
    preview.innerHTML=`<div><strong>備份檢查完成 · ${escapeHtml(file.name)}</strong><p>${backup.exportedAt?`備份時間 ${escapeHtml(fmtLong(backup.exportedAt,preferences.timezone))} · `:''}將新增 ${counts.beans} 款豆、${counts.recipes} 組模板、${counts.brews} 筆沖煮、${counts.experiments||0} 組實驗${counts.settings?'與偏好設定':''}。${counts.duplicates} 筆重複項目略過，${counts.rekeyed} 個識別碼衝突會重新編號，${counts.invalid} 筆無效項目略過。</p><p class="local-import-note">匯入模式：${currentUser?'目前登入帳號的 Firestore':'此瀏覽器本機資料'}。只新增可匯入內容；現有資料不會被覆寫。已匯入的部分若遇到網路中斷，再次預覽會略過相同項目。</p><div class="backup-preview-actions"><button type="button" class="btn btn-primary" onclick="confirmRestoreBackup()" ${total?'':'disabled'}>${total?'確認新增資料':'沒有可新增項目'}</button><button type="button" class="btn btn-light" onclick="cancelBackupPreview()">取消</button></div></div>`;
  }catch(error){backupImportPlan=null;preview.innerHTML=`<p class="backup-error">${escapeHtml(error.message||'備份檢查失敗。')}</p><button type="button" class="btn btn-light btn-small" onclick="cancelBackupPreview()">關閉</button>`;}
}
function cancelBackupPreview(){backupImportPlan=null;const preview=document.getElementById('backup-import-preview'),input=document.getElementById('backup-file');if(preview){preview.hidden=true;preview.replaceChildren()}if(input)input.value=''}
async function confirmRestoreBackup(){
  if(!backupImportPlan)return;
  const {plan,mode}=backupImportPlan,button=document.querySelector('#backup-import-preview [onclick="confirmRestoreBackup()"]');if(button){button.disabled=true;button.textContent='正在安全新增…'}
  try{
    if(mode==='cloud'){
      if(!currentUser||authHydratedUid!==currentUser.uid)throw new Error('帳號狀態已變更，請重新載入資料並預覽備份。');
      await cloudRepository.importLocalData(currentUser.uid,plan);
      const names=['beans','recipes','brews','experiments','settings'],values=await Promise.all(names.map(name=>cloudRepository.listUserRecords(currentUser.uid,name)));
      [beans,recipes,brews,experiments]=values.slice(0,4);recipes=[...recipes,...initialRecipes.filter(starter=>!recipes.some(record=>record.id===starter.id))];preferences=normalizeBrewPreferences(values[4][0],DEFAULT_PREFERENCES);
    }else{
      beans=[...beans,...plan.beans];recipes=[...recipes,...plan.recipes];brews=[...brews,...plan.brews];experiments=[...experiments,...plan.experiments];
      if(plan.preferences)preferences=normalizeBrewPreferences(plan.preferences,DEFAULT_PREFERENCES);
      persist();if(plan.preferences)saveValue('settings',preferences);
    }
    cancelBackupPreview();renderAll();renderSettings();showToast('備份資料已安全新增；既有紀錄沒有被覆寫');
  }catch(error){if(button){button.disabled=false;button.textContent='重試新增資料'}showToast(`備份還原未完成：${error.message||'請重新檢查連線並預覽'}`);console.error('BrewLab backup restore failed',error)}
}
function saveSettings(e){e.preventDefault();const data=new FormData(e.target),weightUnit=String(data.get('weightUnit')),temperatureUnit=String(data.get('temperatureUnit'));preferences=normalizeBrewPreferences({locale:'zh-TW',timezone:String(data.get('timezone')),weightUnit,temperatureUnit,dose:fromWeightInput(data.get('dose'),weightUnit),water:fromWeightInput(data.get('water'),weightUnit),temp:fromTemperatureInput(data.get('temp'),temperatureUnit),time:readDuration(e.target),dripper:String(data.get('dripper')).trim(),grinder:String(data.get('grinder')).trim(),grind:String(data.get('grind')).trim()},DEFAULT_PREFERENCES);saveValue('settings',preferences);void syncCloudRecord('settings',{id:'preferences',...preferences});renderAll();renderSettings();showToast('基本設定已儲存')}
let toastTimer;function showToast(msg){let t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}function renderAll(){renderHome();renderHistory();renderBeans();renderRecipes();renderKnowledge();renderKnowledgeExperience();document.getElementById('today-label').textContent=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:preferences.timezone}).format(new Date())}renderAll();
// The HTML prototype uses declarative handlers; expose only those handlers through one named bridge.
window.BrewLab=Object.freeze({navigate,renderHistory,renderBeans,renderRecipes,renderKnowledge,renderTroubleshooter,renderGlossary,selectKnowledgePanel,selectKnowledgeCategory,selectKnowledgeComparison,toggleKnowledgeBookmarkFilter,searchKnowledgeForTerm,openKnowledgeArticle,openBrew,openBrewSimulation,openBrewDetails,openBean,openRecipe,openExperiment,renderExperimentBrewChoices,updateExperimentBaseline,saveExperiment,deleteExperiment,saveSettings,updateSettingsUnits,backdropClose,showToast,closeModal,applyRecipe,updateRatio,setRating,saveBrew,editBrew,deleteBrew,saveBean,editBean,deleteBean,archiveBean:deleteBean,restoreBean,toggleArchivedBeans,saveRecipe,editRecipe,deleteRecipe,toggleAuth,importDemoData,importLocalData,exportBackup,exportRecordsCsv,previewBackup,confirmRestoreBackup,cancelBackupPreview});
for(const [name,handler] of Object.entries(window.BrewLab))window[name]=handler;

function cloneLocalSnapshot(){return JSON.parse(JSON.stringify({beans,recipes,brews,experiments,preferences,localDemoPreview,localImportData:readSavedLocalData()}))}
function restoreLocalSnapshot(){if(!localSnapshot)return;beans=localSnapshot.beans;recipes=localSnapshot.recipes;brews=localSnapshot.brews;experiments=localSnapshot.experiments||[];preferences=normalizeBrewPreferences(localSnapshot.preferences,DEFAULT_PREFERENCES);localDemoPreview=localSnapshot.localDemoPreview;localSnapshot=null;canImportDemoData=false;canImportLocalData=false;localImportPlan=null;authHydratedUid=null;renderAll();renderSettings()}
function describeCloudLoadError(error){
  const code=String(error?.code||'');
  const details=String(error?.message||'');
  const combined=`${code} ${details}`;
  const collections=error?.failedCollections?.length?`（讀取：${error.failedCollections.join('、')}）`:'';
  if(/API_KEY_HTTP_REFERRER_BLOCKED|referrer.*blocked|referer.*blocked/i.test(combined))return 'Google Cloud API Key 封鎖了目前網站網址。請在允許的 HTTP referrer 加入目前使用的 BrewLab 網址；本機預覽也需要另外允許 localhost。';
  if(/API_KEY_SERVICE_BLOCKED|service.*blocked/i.test(combined))return 'Google Cloud API Key 尚未允許 Firestore 使用。請確認 API 限制包含 Cloud Firestore API 與 Cloud Datastore API。';
  if(/API_KEY_INVALID|api key not valid|invalid-api-key/i.test(combined))return 'Firebase Web API Key 無效或未對應目前專案。請確認 src/core/firebase-config.js 的 Web App 設定。';
  if(code==='permission-denied'||/missing or insufficient permissions/i.test(details))return `Firestore 規則拒絕讀取目前帳號的資料${collections}。請確認已部署的規則允許登入者讀取 users/{自己的 UID} 下的資料。`;
  if(code==='unauthenticated')return 'Firebase 登入憑證已失效。請登出後重新登入，再重試雲端載入。';
  if(['unavailable','deadline-exceeded','network-request-failed'].includes(code)||/network|offline|timed out/i.test(details))return '目前無法連線到 Firebase。請確認網路正常後重試。';
  if(code==='failed-precondition')return 'Firestore 前置條件未滿足。請確認 Firebase 專案與資料庫設定。';
  return `Firebase 讀取${collections}失敗${code?`（${code}）`:''}。請重試；若仍失敗，提供這個錯誤代碼即可協助定位。`;
}
function updateAuthUI(user){
  const button=document.getElementById('auth-button'),avatar=document.getElementById('auth-avatar');
  const title=document.getElementById('data-mode-title'),description=document.getElementById('data-mode-description');
  const queued=user?readCloudOutbox(user.uid).length:0;
  let retryButton=document.querySelector('[data-retry-cloud]');
  if(!retryButton){const card=document.querySelector('.data-mode-card');if(card){retryButton=document.createElement('button');retryButton.type='button';retryButton.className='btn btn-light sync-retry-button';retryButton.dataset.retryCloud='';retryButton.textContent='重新載入雲端資料';retryButton.hidden=true;card.append(retryButton)}}
  if(button){button.disabled=authInitError||!isFirebaseConfigured();button.textContent=user?'登出同步':'使用 Google 登入'}
  if(avatar){const name=user?.displayName?.trim()||'';avatar.textContent=name?name[0].toUpperCase():'B';avatar.title=user?.email||'本機資料'}
  if(title)title.textContent=!user?'本機儲存':cloudLoadState==='loading'?'正在載入雲端資料…':cloudLoadState==='error'?'雲端資料載入失敗':cloudWriteError?'同步待處理':queued?'有修改等待同步':cloudWritePending?'正在同步修改…':'Firebase 雲端同步';
  if(description){description.setAttribute('aria-live','polite');description.textContent=!user?'目前保存在這個瀏覽器；登入 Google 帳號後才能跨裝置同步。':cloudLoadState==='loading'?'已登入，正在安全載入帳號資料。':cloudLoadState==='error'?cloudLoadError:cloudWriteError?`${cloudWriteError}待同步資料已保存在此裝置的帳號專屬佇列，可稍後重試。`:queued?`${queued} 筆修改已保存在此裝置，待同步至目前登入帳號。恢復網路後會自動重試。`:cloudWritePending?'修改送出中，請稍候再離開。':`已載入此帳號的豆款、模板、沖煮紀錄、實驗與偏好。${lastCloudWriteAt?`最後確認寫入 ${fmtDate(lastCloudWriteAt,preferences.timezone)} ${fmtTime(lastCloudWriteAt,preferences.timezone)}。`:'尚無本工作階段的寫入。'}`}
  if(retryButton){retryButton.hidden=!user||(cloudLoadState!=='error'&&!queued);retryButton.disabled=cloudLoadState==='loading'||Boolean(cloudWritePending);retryButton.textContent=cloudLoadState==='loading'?'正在載入…':cloudLoadState==='error'?'重新載入雲端資料':queued?`重試同步（${queued}）`:'重新同步'}
  updateConnectivityStatus();
}
async function handleFirebaseUser(user,{force=false,notify=true}={}){
  if(!user){cloudLoadAttempt++;authHydratedUid=null;cloudLoadState='signed-out';cloudLoadError='';const hadUser=Boolean(currentUser);currentUser=null;updateAuthUI(null);if(hadUser)restoreLocalSnapshot();return}
  if(currentUser?.uid===user.uid&&authHydratedUid===user.uid&&!force){updateAuthUI(user);return}
  if(!localSnapshot)localSnapshot=cloneLocalSnapshot();
  localDemoPreview=false;canImportDemoData=false;
  currentUser=user;cloudLoadState='loading';cloudLoadError='';authHydratedUid=null;const attempt=++cloudLoadAttempt;updateAuthUI(user);
  try{
    cloudRepository=await import('./infrastructure/firebase/user-data-repository.js');
    const names=['beans','recipes','brews','experiments','settings'];
    const results=await Promise.allSettled(names.map(name=>cloudRepository.listUserRecords(user.uid,name)));
    if(attempt!==cloudLoadAttempt||currentUser?.uid!==user.uid)return;
    const failed=results.flatMap((result,index)=>result.status==='rejected'?[names[index]]:[]);
    if(failed.length){const cause=results[results.findIndex(result=>result.status==='rejected')].reason;const error=new Error(cause?.message||'Firebase 讀取失敗',{cause});error.code=cause?.code;error.failedCollections=failed;throw error}
    const [cloudBeans,cloudRecipes,cloudBrews,cloudExperiments,cloudSettings]=results.map(result=>result.value);
    const visibleData=applyCloudOutbox({beans:cloudBeans,recipes:cloudRecipes,brews:cloudBrews,experiments:cloudExperiments,settings:cloudSettings},readCloudOutbox(user.uid));
    localImportPlan=buildLocalImportPlan(localSnapshot?.localImportData,visibleData,{beans:initialBeans,recipes:initialRecipes,brews:initialBrews});
    canImportLocalData=localImportPlan.hasChanges;
    canImportDemoData=visibleData.beans.length===0&&visibleData.recipes.length===0&&visibleData.brews.length===0&&!canImportLocalData;
    beans=visibleData.beans;
    recipes=[...visibleData.recipes,...initialRecipes.filter(starter=>!visibleData.recipes.some(record=>record.id===starter.id))];
    brews=visibleData.brews;
    experiments=visibleData.experiments;
    preferences=normalizeBrewPreferences(visibleData.settings[0],DEFAULT_PREFERENCES);
    authHydratedUid=user.uid;cloudLoadState='ready';renderAll();renderSettings();updateAuthUI(user);void flushCloudOutbox();if(notify)showToast('已連接 Firebase，雲端資料載入完成');
  }catch(error){if(attempt!==cloudLoadAttempt||currentUser?.uid!==user.uid)return;cloudLoadState='error';cloudLoadError=describeCloudLoadError(error);updateAuthUI(user);renderSettings();showToast('已登入，但雲端資料載入失敗；請到設定查看原因並重試');console.error('BrewLab Firebase sync failed',error)}
}
async function retryCloudLoad(button){if(!currentUser||cloudLoadState==='loading')return;if(button)button.disabled=true;try{await handleFirebaseUser(currentUser,{force:true,notify:false})}finally{if(button&&button.isConnected)button.disabled=cloudLoadState==='loading'}}
async function initializeFirebaseAuth(){
  if(authController||authInitError)return;
  if(!isFirebaseConfigured()){authInitError=true;updateAuthUI(null);return}
  try{const {createAuthController}=await import('./features/auth/auth-controller.js');authController=await createAuthController(handleFirebaseUser);authInitError=!authController.configured;updateAuthUI(currentUser)}
  catch(error){authInitError=true;updateAuthUI(null);showToast('Firebase 登入服務暫時無法載入');console.error('BrewLab Firebase Auth failed',error)}
}
async function toggleAuth(){
  if(!authController&&!authInitError)await initializeFirebaseAuth();
  if(!authController?.configured){showToast('Firebase 登入服務尚未就緒');return}
  try{if(currentUser)await authController.signOut();else await authController.signIn()}
  catch(error){showToast(error?.code==='auth/unauthorized-domain'?'請先將 BrewLab 網站網域加入 Firebase 授權網域':'Google 登入失敗，請稍後再試');console.error('BrewLab sign-in failed',error)}
}
async function importDemoData(){if(!currentUser||!canImportDemoData||authHydratedUid!==currentUser.uid)return;const button=document.querySelector('#demo-import-card button');if(button){button.disabled=true;button.textContent='正在匯入…'};try{await cloudRepository.importStarterData(currentUser.uid,{beans:initialBeans,recipes:initialRecipes,brews:initialBrews});beans=JSON.parse(JSON.stringify(initialBeans));recipes=JSON.parse(JSON.stringify(initialRecipes));brews=JSON.parse(JSON.stringify(initialBrews));canImportDemoData=false;localDemoPreview=false;renderAll();showToast('範例豆單與沖煮紀錄已匯入雲端')}catch(error){try{const [cloudBeans,cloudRecipes,cloudBrews]=await Promise.all(['beans','recipes','brews'].map(name=>cloudRepository.listUserRecords(currentUser.uid,name)));beans=cloudBeans;recipes=[...cloudRecipes,...initialRecipes.filter(starter=>!cloudRecipes.some(record=>record.id===starter.id))];brews=cloudBrews;canImportDemoData=cloudBeans.length===0&&cloudRecipes.length===0&&cloudBrews.length===0;renderAll()}catch{}showToast('範例匯入未完成；已重新載入雲端資料，請確認後重試');console.error('BrewLab demo import failed',error)}finally{if(button){button.disabled=false;button.textContent='一鍵匯入範例資料'}updateDemoPrompts()}}
async function importLocalData(){
  if(!currentUser||!canImportLocalData||authHydratedUid!==currentUser.uid||!localImportPlan)return;
  const counts=localImportPlan.counts;
   const total=counts.beans+counts.recipes+counts.brews+(counts.experiments||0)+counts.settings;
  if(!window.confirm(`將新增 ${total} 筆資料至目前登入的 Firebase 帳號。${counts.duplicates} 筆重複資料會略過，${counts.rekeyed} 個衝突 ID 會重新編號。雲端偏好和已存在資料不會被覆寫；本機資料會保留。確定繼續？`))return;
  const button=document.querySelector('#local-import-card button');
  if(button){button.disabled=true;button.textContent='正在安全匯入…'}
  try{
    await cloudRepository.importLocalData(currentUser.uid,localImportPlan);
     const [cloudBeans,cloudRecipes,cloudBrews,cloudExperiments,cloudSettings]=await Promise.all(['beans','recipes','brews','experiments','settings'].map(name=>cloudRepository.listUserRecords(currentUser.uid,name)));
     beans=cloudBeans;recipes=[...cloudRecipes,...initialRecipes.filter(starter=>!cloudRecipes.some(record=>record.id===starter.id))];brews=cloudBrews;experiments=cloudExperiments;preferences=normalizeBrewPreferences(cloudSettings[0],DEFAULT_PREFERENCES);
     localImportPlan=buildLocalImportPlan(localSnapshot?.localImportData,{beans:cloudBeans,recipes:cloudRecipes,brews:cloudBrews,experiments:cloudExperiments,settings:cloudSettings},{beans:initialBeans,recipes:initialRecipes,brews:initialBrews});
     canImportLocalData=localImportPlan.hasChanges;canImportDemoData=cloudBeans.length===0&&cloudRecipes.length===0&&cloudBrews.length===0&&cloudExperiments.length===0&&!canImportLocalData;
    renderAll();renderSettings();updateDemoPrompts();showToast('本機資料已新增至雲端；本機備份仍保留');
  }catch(error){
    try{
       const [cloudBeans,cloudRecipes,cloudBrews,cloudExperiments,cloudSettings]=await Promise.all(['beans','recipes','brews','experiments','settings'].map(name=>cloudRepository.listUserRecords(currentUser.uid,name)));
       localImportPlan=buildLocalImportPlan(localSnapshot?.localImportData,{beans:cloudBeans,recipes:cloudRecipes,brews:cloudBrews,experiments:cloudExperiments,settings:cloudSettings},{beans:initialBeans,recipes:initialRecipes,brews:initialBrews});canImportLocalData=localImportPlan.hasChanges;
       beans=cloudBeans;recipes=[...cloudRecipes,...initialRecipes.filter(starter=>!cloudRecipes.some(record=>record.id===starter.id))];brews=cloudBrews;experiments=cloudExperiments;preferences=normalizeBrewPreferences(cloudSettings[0],DEFAULT_PREFERENCES);renderAll();renderSettings();
    }catch{}
    showToast('本機資料匯入未完成；已更新預覽，確認雲端資料後可重試');console.error('BrewLab local data import failed',error);
  }finally{if(button){button.disabled=false;button.textContent='檢視並匯入'}updateDemoPrompts()}
}
async function flushCloudOutbox(){
  if(cloudFlushPromise)return cloudFlushPromise;
  const userId=currentUser?.uid;
  if(!userId||!cloudRepository||authHydratedUid!==userId)return;
  if(!navigator.onLine){updateAuthUI(currentUser);return}
  if(!readCloudOutbox(userId).length){cloudWriteError='';updateAuthUI(currentUser);return}
  cloudFlushPromise=(async()=>{
    cloudWritePending++;cloudWriteError='';updateAuthUI(currentUser);
    try{
      while(currentUser?.uid===userId&&authHydratedUid===userId&&navigator.onLine){
        const operation=readCloudOutbox(userId)[0];
        if(!operation)break;
        if(operation.type==='upsert')await cloudRepository.upsertUserRecord(userId,operation.collection,operation.recordId,operation.record);
        else await cloudRepository.deleteUserRecord(userId,operation.collection,operation.recordId);
        completeCloudOperation(userId,operation);
        lastCloudWriteAt=new Date().toISOString();
      }
      const remaining=readCloudOutbox(userId).length;
      cloudWriteError=remaining?`${remaining} 筆修改尚未同步。`:'';
    }catch(error){
      const remaining=readCloudOutbox(userId).length;
      cloudWriteError=`${remaining||1} 筆修改尚未同步。`;
      showToast('雲端同步暫時失敗；修改已保存在此裝置，可稍後重試');
      console.error('BrewLab cloud outbox flush failed',error);
    }finally{
      cloudWritePending=Math.max(0,cloudWritePending-1);
      if(currentUser?.uid===userId)updateAuthUI(currentUser);
    }
  })();
  try{return await cloudFlushPromise}
  finally{
    cloudFlushPromise=null;
    if(currentUser?.uid&&currentUser.uid!==userId&&authHydratedUid===currentUser.uid&&readCloudOutbox(currentUser.uid).length)queueMicrotask(()=>void flushCloudOutbox());
  }
}
async function syncCloudRecord(collectionName,record){
  if(!currentUser||!cloudRepository||authHydratedUid!==currentUser.uid)return;
  const userId=currentUser.uid,recordId=collectionName==='settings'?'preferences':String(record.id);
  try{enqueueCloudOperation(userId,{type:'upsert',collection:collectionName,recordId,record})}
  catch(error){
    cloudWriteError='無法在此裝置保存待同步修改；若雲端寫入也失敗，請立即匯出備份。';updateAuthUI(currentUser);showToast('本機待同步佇列無法保存，正在直接嘗試寫入雲端');
    cloudWritePending++;updateAuthUI(currentUser);
    try{await cloudRepository.upsertUserRecord(userId,collectionName,recordId,record);lastCloudWriteAt=new Date().toISOString();cloudWriteError=''}
    catch(writeError){showToast('雲端寫入也失敗；資料目前只在畫面中，請立即匯出備份');console.error('BrewLab direct cloud write failed',writeError)}
    finally{cloudWritePending=Math.max(0,cloudWritePending-1);if(currentUser?.uid===userId)updateAuthUI(currentUser)}
    console.error('BrewLab could not persist cloud outbox entry',error);return;
  }
  updateAuthUI(currentUser);await flushCloudOutbox();
}
async function deleteCloudRecord(collectionName,recordId){
  if(!currentUser||!cloudRepository||authHydratedUid!==currentUser.uid)return;
  const userId=currentUser.uid;
  try{enqueueCloudOperation(userId,{type:'delete',collection:collectionName,recordId:String(recordId)})}
  catch(error){cloudWriteError='無法在此裝置保存待同步刪除；請維持網路並確認操作狀態。';showToast('本機待同步佇列無法保存，刪除尚未同步');updateAuthUI(currentUser);console.error('BrewLab could not persist cloud delete',error);return}
  updateAuthUI(currentUser);await flushCloudOutbox();
}
function editBeanDetails(id){
  const bean=beanById(id);
  if(!bean)return;
  const levels=['淺焙','淺中焙','中焙','中深焙','深焙'];
  const levelOptions='<option value="">尚未設定</option>'+levels.map(level=>'<option value="'+escapeHtml(level)+'" '+(bean.roastLevel===level?'selected':'')+'>'+escapeHtml(level)+'</option>').join('');
  openModal('<div class="modal-head"><div><h2>編輯咖啡豆</h2><p>可先填已知資料，其餘欄位之後再補。</p></div><button class="close" onclick="BrewLab.closeModal()">×</button></div>'+
    '<form class="form" data-edit-bean-id="'+escapeHtml(id)+'"><div class="form-grid">'+
    '<div class="field full"><label>咖啡豆名稱 <span>必填</span></label><input name="name" maxlength="120" required value="'+escapeHtml(bean.name||'')+'"></div>'+
    '<div class="field"><label>烘豆商 <span>選填</span></label><input name="roaster" maxlength="120" value="'+escapeHtml(bean.roaster||'')+'"></div>'+
    '<div class="field"><label>產區 <span>選填</span></label><input name="origin" maxlength="160" value="'+escapeHtml(bean.origin||'')+'"></div>'+
    '<div class="field"><label>處理法 <span>選填</span></label><input name="process" maxlength="120" value="'+escapeHtml(bean.process||'')+'"></div>'+
    '<div class="field"><label>烘焙度 <span>選填</span></label><select name="roastLevel">'+levelOptions+'</select></div>'+
    '<div class="field"><label>烘焙日期 <span>選填</span></label><input name="roastDate" type="date" value="'+escapeHtml(bean.roastDate||'')+'"></div>'+
    '<div class="field full"><label>風味描述 <span>選填</span></label><input name="flavorNotes" maxlength="500" value="'+escapeHtml(bean.flavorNotes||'')+'"></div>'+
    '<div class="field full"><label>備註 <span>選填</span></label><textarea name="note" maxlength="2000">'+escapeHtml(bean.note||'')+'</textarea></div>'+
    '</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="archive-bean" data-record-id="'+escapeHtml(id)+'">封存豆款</button><button type="button" class="btn btn-light" onclick="BrewLab.closeModal()">取消</button><button class="btn btn-primary">儲存資料</button></div></form>');
}
function saveBeanEdits(event,id){
  event.preventDefault();
  const bean=beanById(id);
  if(!bean)return;
  const data=new FormData(event.target);
  Object.assign(bean,{name:String(data.get('name')).trim(),roaster:String(data.get('roaster')||'').trim(),origin:String(data.get('origin')||'').trim(),process:String(data.get('process')||'').trim(),roastLevel:String(data.get('roastLevel')||''),roastDate:String(data.get('roastDate')||''),flavorNotes:String(data.get('flavorNotes')||'').trim(),note:String(data.get('note')||'').trim()});
  persist();void syncCloudRecord('beans',bean);closeModal();renderAll();showToast('咖啡豆資料已更新');
}
function editRecipeDetails(id){
  const recipe=recipes.find(item=>item.id===id);
  if(!recipe)return;
  const beanOptions='<option value="">通用模板</option>'+activeBeans().map(bean=>'<option value="'+escapeHtml(bean.id)+'" '+(recipe.beanId===bean.id?'selected':'')+'>'+escapeHtml(bean.name)+'</option>').join('');
  openModal('<div class="modal-head"><div><h2>編輯沖煮模板</h2><p>更新後的新參數會套用在下次沖煮。</p></div><button class="close" onclick="BrewLab.closeModal()">×</button></div>'+
    '<form class="form" data-edit-recipe-id="'+escapeHtml(id)+'"><div class="form-grid">'+
    '<div class="field full"><label>模板名稱 <span>必填</span></label><input name="name" maxlength="120" required value="'+escapeHtml(recipe.name||'')+'"></div>'+
    recipeParameterFields(recipe)+
    durationFields(recipe.time)+
    '<div class="field"><label>濾杯</label><input name="dripper" maxlength="80" required value="'+escapeHtml(recipe.dripper||'')+'"></div>'+
    '<div class="field"><label>適用豆款 <span>選填</span></label><select name="beanId">'+beanOptions+'</select></div>'+
    '<div class="field"><label>磨豆機 <span>選填</span></label><input name="grinder" maxlength="120" value="'+escapeHtml(recipe.grinder||'')+'"></div>'+
    '<div class="field"><label>研磨設定 <span>選填</span></label><input name="grind" maxlength="120" value="'+escapeHtml(recipe.grind||'')+'"></div>'+
    recipeSourceFields(recipe)+
    '</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="delete-recipe" data-record-id="'+escapeHtml(id)+'">刪除模板</button><button type="button" class="btn btn-light" onclick="BrewLab.closeModal()">取消</button><button class="btn btn-primary">儲存模板</button></div></form>');
}
function saveRecipeEdits(event,id){
  event.preventDefault();
  const recipe=recipes.find(item=>item.id===id);
  if(!recipe)return;
  const data=new FormData(event.target);
  Object.assign(recipe,{name:String(data.get('name')).trim(),dose:fromWeightInput(data.get('dose'),preferences.weightUnit),water:fromWeightInput(data.get('water'),preferences.weightUnit),temp:fromTemperatureInput(data.get('temp'),preferences.temperatureUnit),time:readDuration(event.target),dripper:String(data.get('dripper')).trim(),beanId:String(data.get('beanId')||''),grinder:String(data.get('grinder')||'').trim(),grind:String(data.get('grind')||'').trim(),brewSteps:String(data.get('brewSteps')||'').trim(),sourceTitle:String(data.get('sourceTitle')||'').trim(),sourceUrl:String(data.get('sourceUrl')||'').trim(),relatedSourceTitle:String(data.get('relatedSourceTitle')||'').trim(),relatedSourceUrl:String(data.get('relatedSourceUrl')||'').trim(),sourceNote:String(data.get('sourceNote')||'').trim()});
  persist();void syncCloudRecord('recipes',recipe);closeModal();renderAll();showToast('沖煮模板已更新');
}
window.BrewLab=Object.freeze({...window.BrewLab,editBean:editBeanDetails,editRecipe:editRecipeDetails,saveBeanEdits,saveRecipeEdits});
for(const [name,handler] of Object.entries(window.BrewLab))window[name]=handler;
function registerServiceWorker(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  const scriptUrl=new URL('../sw.js',import.meta.url);
  const scopeUrl=new URL('../',import.meta.url);
  navigator.serviceWorker.register(scriptUrl,{scope:scopeUrl.pathname}).catch(error=>console.warn('BrewLab offline shell could not be registered',error));
}
registerServiceWorker();
updateConnectivityStatus();
initializeFirebaseAuth();
