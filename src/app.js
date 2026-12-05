import { initialBeans, initialRecipes, initialBrews } from './data/demo-data.js';
import { loadValue, saveValue } from './core/storage.js';
import { escapeHtml, fmtDate, fmtLong, fmtTime, ratio } from './shared/format.js';
import { formatTemperature, formatWeight, fromTemperatureInput, fromWeightInput, temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from './shared/units.js';
import { normalizePreferences } from './shared/preferences.js';
import { brewParameters, latestBrewForBean, resolveBrewDefaults } from './core/brew-defaults.js';
import { buildLocalImportPlan } from './core/local-import.mjs';
import { createAccountSessionService } from './application/account-session-service.mjs';
import { createCloudSyncService } from './application/cloud-sync-service.mjs';
import { createBrewRecordService } from './application/brew-record-service.mjs';
import { createCatalogService } from './application/catalog-service.mjs';
import { createCatalogController } from './features/catalog-controller.js';
import { mergeCuratedRecipes } from './core/recipe-library.mjs';
import { coffeeKnowledge, coffeeComparisons, coffeeGlossary, knowledgeBasisByTitle, knowledgeCategories, learningPath, knowledgeReviewedDate, knowledgeSources } from './data/coffee-knowledge.js';
import { brewRadarSvg, hasSensoryRatings, sensoryDimensions } from './features/brew-insights.js';
import { mountBrewTimer } from './features/brew-timer.js';
import { BODUM_GRINDER_NAME, DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder, mountBodumGrinderDial, renderBodumGrinderDial } from './features/bodum-grinder-dial.js';
import { resolveTemplateGrinder } from './features/grinder-adaptation.js';
import { EXPERIMENT_VARIABLES, normalizeExperiment } from './features/brew-experiments.js';
import { shareBrewCard } from './features/flavor-share-card.js';
import { renderBrewDetail } from './features/brew-detail-view.js';
import { renderBrewForm } from './features/brew-form-view.js';
import { createBrewHistoryController } from './features/brew-history-controller.js';
import { mountBrewSimulation, renderBrewSimulation } from './features/brew-simulator.js';
import { createDashboardController } from './features/dashboard-controller.js';
import { createSettingsController } from './features/settings-controller.js';
import { createKnowledgeController } from './features/knowledge-controller.js';
import { createAccountStatusController } from './features/account-status-controller.js';
import { createDataManagementController } from './features/data-management-controller.js';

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
let beans=loadValue('beans',initialBeans),recipes=loadRecipes(),brews=loadValue('brews',initialBrews),experiments=loadValue('experiments',[]),ratingValue=5,localDemoPreview=!hasSavedLocalData,canImportDemoData=false;
const DEFAULT_PREFERENCES={locale:'zh-TW',timezone:'Asia/Taipei',weightUnit:'g',temperatureUnit:'C',dose:15,water:240,temp:92,time:165,dripper:'Hario V60',grinder:BODUM_GRINDER_NAME,grind:`${DEFAULT_BODUM_GRIND_LEVEL}/12`};
function normalizeBrewPreferences(values){const normalized=normalizePreferences(values,DEFAULT_PREFERENCES);normalized.grinder=String(normalized.grinder||'').trim()||DEFAULT_PREFERENCES.grinder;if(!String(normalized.grind||'').trim()&&isBodumGrinder(normalized.grinder))normalized.grind=DEFAULT_PREFERENCES.grind;return normalized}
let preferences=normalizeBrewPreferences(loadValue('settings',DEFAULT_PREFERENCES));
const knowledgeController=createKnowledgeController({
  document,
  articles:coffeeKnowledge,
  comparisons:coffeeComparisons,
  glossary:coffeeGlossary,
  basisByTitle:knowledgeBasisByTitle,
  categories:knowledgeCategories,
  learningPath,
  reviewedDate:knowledgeReviewedDate,
  sources:knowledgeSources,
  getBeans:()=>beans,
  getBrews:()=>brews,
  getPreferences:()=>preferences,
  formatWeight,
  escapeHtml,
  readValue:loadValue,
  saveValue
});
knowledgeController.bind();
let currentUser=null,localSnapshot=null,authInitError=false,authInitialized=false,localImportPlan=null,canImportLocalData=false,authHydratedUid=null,cloudLoadState='signed-out',cloudLoadError='',cloudWriteError='',cloudPersistenceWarning='',cloudVolatilePendingCount=0,cloudWritePending=0,lastCloudWriteAt='';
let timerCleanup=null,simulationCleanup=null,grinderDialCleanup=null;
const cloudSyncService=createCloudSyncService({storage:localStorage,onStateChange(userId,state){if(currentUser?.uid!==userId)return;cloudWritePending=state.pendingWrites;cloudPersistenceWarning=state.persistenceWarning;cloudVolatilePendingCount=state.volatileOnlyPendingCount;cloudWriteError=state.error||state.persistenceWarning||(state.pendingCount?`${state.pendingCount} 筆修改尚未同步。`:'');lastCloudWriteAt=state.lastWriteAt||lastCloudWriteAt;updateAuthUI(currentUser)}});
const accountSessionService=createAccountSessionService({
  loadRepository:()=>import('./infrastructure/firebase/user-data-repository.js'),
  loadAuthController:()=>import('./features/auth/auth-controller.js'),
  syncService:cloudSyncService,
  buildImportPlan:buildLocalImportPlan,
  captureLocalSnapshot(){if(!localSnapshot)localSnapshot=cloneLocalSnapshot()},
  getLocalImportData:()=>localSnapshot?.localImportData??readSavedLocalData(),
  getInitialData:()=>({beans:initialBeans,recipes:initialRecipes,brews:initialBrews}),
  onStateChange:applyAccountSessionState
});
window.addEventListener('beforeunload',event=>{if(cloudSyncService.hasEphemeralPending()){event.preventDefault();event.returnValue=''}});
const seedIds={beans:new Set(initialBeans.map(x=>x.id)),recipes:new Set(initialRecipes.map(x=>x.id)),brews:new Set(initialBrews.map(x=>x.id))};
function persist(){if(currentUser)return;saveValue('beans',beans);saveValue('recipes',recipes);saveValue('brews',brews);saveValue('experiments',experiments);localDemoPreview=false;updateDemoPrompts()}
const brewRecordService=createBrewRecordService({
  getBrews:()=>brews,
  setBrews:value=>{brews=value},
  getExperiments:()=>experiments,
  setExperiments:value=>{experiments=value},
  persistLocal:persist,
  syncBrew:record=>syncCloudRecord('brews',record),
  deleteBrew:id=>deleteCloudRecord('brews',id),
  syncExperiment:record=>syncCloudRecord('experiments',record),
  deleteExperiment:id=>deleteCloudRecord('experiments',id)
});
const catalogService=createCatalogService({
  getBeans:()=>beans,
  setBeans:value=>{beans=value},
  getRecipes:()=>recipes,
  setRecipes:value=>{recipes=value},
  persistLocal:persist,
  syncBean:record=>syncCloudRecord('beans',record),
  syncRecipe:record=>syncCloudRecord('recipes',record),
  deleteRecipe:id=>deleteCloudRecord('recipes',id)
});
const catalogController=createCatalogController({
  document,
  getBeans:()=>beans,
  getRecipes:()=>recipes,
  getBrews:()=>brews,
  getPreferences:()=>preferences,
  catalogService,
  openModal,
  closeModal,
  renderAll,
  renderDurationFields:durationFields,
  readDuration,
  formatDate:fmtDate,
  toast:showToast,
  applyRecipe:openBrew,
  simulateRecipe:openBrewSimulation
});
catalogController.bind();
const dashboardController=createDashboardController({
  document,
  getBrews:()=>brews,
  getBeans:()=>beans,
  getRecipes:()=>recipes,
  getPreferences:()=>preferences,
  formatWeight,
  formatTemperature,
  formatDuration,
  formatDate:fmtDate,
  openBrewDetails,
  afterRender:updateDemoPrompts
});
dashboardController.bind();
const settingsController=createSettingsController({
  document,
  getPreferences:()=>preferences,
  normalizePreferences:normalizeBrewPreferences,
  defaultPreferences:DEFAULT_PREFERENCES,
  readDuration,
  writeDuration,
  savePreferences:value=>{
    preferences=value;
    saveValue('settings',preferences);
    void syncCloudRecord('settings',{id:'preferences',...preferences});
    renderAll();
  },
  showToast
});
settingsController.bind();
const accountStatusController=createAccountStatusController({
  document,
  getState:()=>({
    user:currentUser,
    authInitError,
    online:navigator.onLine,
    cloudLoadState,
    cloudLoadError,
    cloudWriteError,
    cloudPersistenceWarning,
    cloudWritePending,
    volatilePendingCount:cloudVolatilePendingCount,
    pendingCount:currentUser?cloudSyncService.pendingCount(currentUser.uid):0,
    lastCloudWriteAt,
    timezone:preferences.timezone
  }),
  retryCloudLoad,
  flushCloudOutbox,
  formatDate:fmtDate,
  formatTime:fmtTime
});
accountStatusController.bind();
const dataManagementController=createDataManagementController({
  document,
  getData:()=>({beans,recipes,brews,experiments,preferences}),
  getImportOptions:()=>({
    user:currentUser,
    hydratedUid:authHydratedUid,
    cloudLoadState,
    localDemoPreview,
    canImportDemoData,
    canImportLocalData,
    localImportPlan
  }),
  getLocalRecords:()=>{
    const localData=readSavedLocalData();
    return {...localData,settings:localStorage.getItem('brewlab-settings')?[preferences]:[]};
  },
  listCloudRecords:()=>accountSessionService.listCloudRecords(),
  buildImportPlan:(data,existing)=>buildLocalImportPlan(data,existing,{}),
  restoreBackup:async({plan,mode})=>{
    if(mode==='cloud'){
      if(!currentUser||authHydratedUid!==currentUser.uid)throw new Error('帳號狀態已變更，請重新載入資料並預覽備份。');
      await accountSessionService.importLocalData(plan);
      return;
    }
    beans=[...beans,...plan.beans];recipes=[...recipes,...plan.recipes];brews=[...brews,...plan.brews];experiments=[...experiments,...plan.experiments];
    if(plan.preferences)preferences=normalizeBrewPreferences(plan.preferences,DEFAULT_PREFERENCES);
    persist();if(plan.preferences)saveValue('settings',preferences);
  },
  importLocalRecords:plan=>accountSessionService.importLocalData(plan),
  confirmDialog:message=>window.confirm(message),
  formatBackupDate:fmtLong,
  toast:showToast,
  afterRestore:()=>{renderAll();settingsController.render()},
  logError:(message,error)=>console.error(message,error)
});
dataManagementController.bind();
function blockEditsUntilCloudIsReady(event){if(!currentUser||authHydratedUid===currentUser.uid)return false;event.preventDefault();event.stopImmediatePropagation();showToast('雲端資料尚未載入，這項修改不會保存；請先到設定重新載入資料。');return true}
document.addEventListener('submit',event=>blockEditsUntilCloudIsReady(event),true);
document.addEventListener('click',event=>{const button=event.target.closest('button[onclick], [data-brewlab-action]');if(button&&(/(deleteBrew|deleteBean|deleteRecipe|deleteExperiment|archiveBean|restoreBean)/.test(button.getAttribute('onclick')||'')||['delete-brew','delete-recipe','archive-bean','restore-bean'].includes(button.dataset.brewlabAction)))blockEditsUntilCloudIsReady(event)},true);
const brewHistoryController=createBrewHistoryController({
  document,
  getBrews:()=>brews,
  getBeans:()=>beans,
  getExperiments:()=>experiments,
  getPreferences:()=>preferences,
  openBrewDetails,
  deleteExperiment,
  allowExperimentDeletion:event=>!blockEditsUntilCloudIsReady(event)
});
brewHistoryController.bind();
function renderHistory(){brewHistoryController.render()}
function activeBeans(){return beans.filter(bean=>!bean.archivedAt)}
function beanById(id){return beans.find(b=>b.id===id&&!b.archivedAt)}
function updateDemoPrompts(){dataManagementController.renderImportOptions()}
function navigate(page){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+page));document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page));if(page==='history')renderHistory();if(page==='beans')catalogController.renderBeans();if(page==='recipes')catalogController.renderRecipes();if(page==='knowledge'){knowledgeController.renderLibrary();knowledgeController.renderExperience()}if(page==='settings')settingsController.render();window.scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('click',event=>{const button=event.target.closest('[data-page], [data-navigate-page]');if(button)navigate(button.dataset.page||button.dataset.navigatePage)});
document.querySelector('.brand')?.addEventListener('click',event=>{event.preventDefault();navigate('home')});
window.addEventListener('online',()=>{accountStatusController.render();void flushCloudOutbox()});
window.addEventListener('offline',()=>accountStatusController.render());
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-brewlab-action]');
  if(!button)return;
  const {brewlabAction:action,recordId}=button.dataset;
  if(action==='edit-brew')editBrew(recordId);
  else if(action==='delete-brew')deleteBrew(recordId);
});
document.addEventListener('submit',event=>{
  const form=event.target;
  if(form.matches('[data-edit-brew-id]'))saveBrew(event,form.dataset.editBrewId);
});
document.addEventListener('click',event=>{const button=event.target.closest('[data-share-brew]');if(!button)return;const brew=brews.find(item=>String(item.id)===button.dataset.shareBrew);if(!brew)return;button.disabled=true;void shareBrewCard(brew,{weightUnit:preferences.weightUnit,temperatureUnit:preferences.temperatureUnit}).then(result=>{if(result==='shared')showToast('風味分享卡已開啟分享');else if(result==='downloaded')showToast('風味分享卡 PNG 已下載')}).catch(error=>{console.error('BrewLab flavor card failed',error);showToast('分享卡產生失敗；請確認瀏覽器支援圖片分享或下載')}).finally(()=>{button.disabled=false})});
document.addEventListener('focusin',event=>{if(event.target instanceof HTMLInputElement&&event.target.type==='number'){requestAnimationFrame(()=>event.target.select())}});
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
  const selectedBrewIds=brewHistoryController.selectedIds();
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
function formatDuration(totalSeconds){const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}
function durationFields(totalSeconds,prefix='time',label='總沖煮時間'){
  const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0)),minutes=Math.floor(seconds/60),remainder=seconds%60;
  return `<div class="field duration-field"><label>${label}</label><div class="duration-inputs"><label><input name="${prefix}Minutes" type="number" min="0" max="999" value="${minutes}" required aria-label="${label}分鐘"><span>分</span></label><label><input name="${prefix}Seconds" type="number" min="0" max="59" value="${remainder}" required aria-label="${label}秒"><span>秒</span></label></div></div>`;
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
      if(cleanName){const b={id:'b'+Date.now(),name:cleanName,roaster:'',origin:'',process:'',roastLevel:'',roastDate:'',flavorNotes:'',note:''};const result=catalogService.createBean(b);if(!result.ok){showToast('咖啡豆資料無法保存');e.target.value='';return}void result.syncPromise;e.target.insertAdjacentHTML('afterbegin',`<option value="${escapeHtml(b.id)}" selected>${escapeHtml(b.name)}</option>`);e.target.value=b.id;applyBrewParameters(preferences);dashboardController.render()}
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
function saveBrew(e,id=''){
  e.preventDefault();
  const form=e.target,data=new FormData(form),existing=id?brews.find(item=>item.id===id):null,bean=beans.find(item=>item.id===data.get('beanId'));
  const tags=parseFlavorTags(data.get('tags'));
  const record={...(existing||{}),id:existing?.id||'x'+Date.now(),beanId:bean?.id||'',beanName:bean?.name||'',date:existing?.date||new Date().toISOString(),dose:fromWeightInput(data.get('dose'),preferences.weightUnit),water:fromWeightInput(data.get('water'),preferences.weightUnit),temp:fromTemperatureInput(data.get('temp'),preferences.temperatureUnit),grinder:String(data.get('grinder')||''),grind:String(data.get('grind')||''),dripper:String(data.get('dripper')||''),time:readDuration(form),rating:ratingValue,acidity:Number(data.get('acidity')),sweetness:Number(data.get('sweetness')),bitterness:Number(data.get('bitterness')),body:Number(data.get('body')),tags,note:String(data.get('note')||'')};
  const result=brewRecordService.save(record,{bean,existing});
  if(!result.ok){if(result.reason==='flavor-tags-limit')showToast('風味標籤最多 10 項，每項請控制在 80 字內');return}
  void result.syncPromise;closeModal();renderAll();showToast(existing?'沖煮紀錄已更新':'沖煮紀錄已保存');navigate('history')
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
  const result=brewRecordService.remove(id);if(!result.ok)return;
  result.syncPromises.forEach(promise=>void promise);closeModal();renderAll();showToast('沖煮紀錄已刪除；相關實驗已同步調整');
}
let toastTimer;function showToast(msg){let t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}function renderAll(){dashboardController.render();renderHistory();catalogController.renderBeans();catalogController.renderRecipes();knowledgeController.renderLibrary();knowledgeController.renderExperience();document.getElementById('today-label').textContent=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:preferences.timezone}).format(new Date())}renderAll();
// The HTML prototype uses declarative handlers; expose only those handlers through one named bridge.
window.BrewLab=Object.freeze({navigate,renderHistory,renderBeans:catalogController.renderBeans,renderRecipes:catalogController.renderRecipes,renderKnowledge:knowledgeController.renderLibrary,renderTroubleshooter:knowledgeController.renderTroubleshooter,renderGlossary:knowledgeController.renderGlossary,selectKnowledgePanel:knowledgeController.selectPanel,selectKnowledgeCategory:knowledgeController.selectCategory,selectKnowledgeComparison:knowledgeController.selectComparison,toggleKnowledgeBookmarkFilter:knowledgeController.toggleBookmarkFilter,searchKnowledgeForTerm:knowledgeController.searchForTerm,openKnowledgeArticle:knowledgeController.openArticle,openBrew,openBrewSimulation,openBrewDetails,openBean:catalogController.openBean,openRecipe:catalogController.openRecipe,openExperiment,renderExperimentBrewChoices,updateExperimentBaseline,saveExperiment,deleteExperiment,saveSettings:settingsController.save,updateSettingsUnits:settingsController.updateUnits,backdropClose,showToast,closeModal,applyRecipe,updateRatio,setRating,saveBrew,editBrew,deleteBrew,editBean:catalogController.editBean,editRecipe:catalogController.editRecipe,deleteRecipe:catalogController.deleteRecipe,archiveBean:catalogController.archiveBean,restoreBean:catalogController.restoreBean,toggleArchivedBeans:catalogController.toggleArchivedBeans,toggleAuth,importDemoData,importLocalData:dataManagementController.importLocalData,exportBackup:dataManagementController.exportBackup,exportRecordsCsv:dataManagementController.exportRecordsCsv,previewBackup:dataManagementController.previewBackup,confirmRestoreBackup:dataManagementController.confirmRestoreBackup,cancelBackupPreview:dataManagementController.cancelBackupPreview});
for(const [name,handler] of Object.entries(window.BrewLab))window[name]=handler;

function cloneLocalSnapshot(){return JSON.parse(JSON.stringify({beans,recipes,brews,experiments,preferences,localDemoPreview,localImportData:readSavedLocalData()}))}
function restoreLocalSnapshot(){if(!localSnapshot)return;beans=localSnapshot.beans;recipes=localSnapshot.recipes;brews=localSnapshot.brews;experiments=localSnapshot.experiments||[];preferences=normalizeBrewPreferences(localSnapshot.preferences,DEFAULT_PREFERENCES);localDemoPreview=localSnapshot.localDemoPreview;localSnapshot=null;canImportDemoData=false;canImportLocalData=false;localImportPlan=null;authHydratedUid=null;renderAll();settingsController.render()}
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
function updateAuthUI(){accountStatusController.render()}
function applyAccountSessionState(state,event){
  currentUser=state.user;authHydratedUid=state.hydratedUid;cloudLoadState=state.status;cloudLoadError=state.error?describeCloudLoadError(state.error):'';localImportPlan=state.localImportPlan;canImportLocalData=state.canImportLocalData;canImportDemoData=state.canImportDemoData;
  if(event.type==='loading'){
    localDemoPreview=false;canImportDemoData=false;
    if(event.accountChanged){beans=[];recipes=[];brews=[];experiments=[];preferences=normalizeBrewPreferences(null,DEFAULT_PREFERENCES);renderAll();settingsController.render()}
    const syncState=cloudSyncService.getState(state.user.uid);cloudWritePending=syncState.pendingWrites;cloudPersistenceWarning=syncState.persistenceWarning;cloudVolatilePendingCount=syncState.volatileOnlyPendingCount;cloudWriteError=syncState.error||syncState.persistenceWarning||(syncState.pendingCount?`${syncState.pendingCount} 筆修改尚未同步。`:'');lastCloudWriteAt=syncState.lastWriteAt;
  }
  if(['ready','local-imported','demo-imported','import-reconciled'].includes(event.type)){
    beans=state.data.beans;recipes=state.data.recipes;brews=state.data.brews;experiments=state.data.experiments;preferences=normalizeBrewPreferences(state.data.settings[0],DEFAULT_PREFERENCES);
    renderAll();settingsController.render();updateDemoPrompts();if(event.type==='ready')void flushCloudOutbox();
  }
  if(event.type==='signed-out'){
    cloudWriteError='';cloudPersistenceWarning='';cloudVolatilePendingCount=0;cloudWritePending=0;lastCloudWriteAt='';
    if(event.hadUser)restoreLocalSnapshot();
  }
  updateAuthUI(currentUser);
  if(event.type==='error'){settingsController.render();showToast('已登入，但雲端資料載入失敗；請到設定查看原因並重試');console.error('BrewLab Firebase sync failed',state.error)}
}
async function handleFirebaseUser(user,{force=false,notify=true}={}){const state=await accountSessionService.handleUser(user,{force});if(user&&state.status==='ready'&&notify)showToast('已連接 Firebase，雲端資料載入完成')}
async function retryCloudLoad(button){if(!currentUser||cloudLoadState==='loading')return;if(button)button.disabled=true;try{await accountSessionService.retry()}finally{if(button&&button.isConnected)button.disabled=cloudLoadState==='loading'}}
async function initializeFirebaseAuth(){
  if(authInitialized||authInitError)return;
  try{authInitError=!await accountSessionService.initializeAuth(handleFirebaseUser);authInitialized=true;updateAuthUI(currentUser)}
  catch(error){authInitError=true;authInitialized=true;updateAuthUI(null);showToast('Firebase 登入服務暫時無法載入');console.error('BrewLab Firebase Auth failed',error)}
}
async function toggleAuth(){
  if(!authInitialized&&!authInitError)await initializeFirebaseAuth();
  if(authInitError){showToast('Firebase 登入服務尚未就緒');return}
  try{if(currentUser){const volatile=cloudSyncService.getState(currentUser.uid).volatileOnlyPendingCount;if(volatile&&!window.confirm(`${volatile} 筆修改尚未安全寫入瀏覽器儲存空間。若雲端同步失敗，登出後仍需重新登入同一帳號才能重試；建議先保持登入並稍後重試。仍要登出嗎？`))return;await accountSessionService.signOut()}else await accountSessionService.signIn()}
  catch(error){showToast(error?.code==='auth/unauthorized-domain'?'請先將 BrewLab 網站網域加入 Firebase 授權網域':'Google 登入失敗，請稍後再試');console.error('BrewLab sign-in failed',error)}
}
async function importDemoData(){if(!currentUser||!canImportDemoData||authHydratedUid!==currentUser.uid)return;const button=document.querySelector('#demo-import-card button');if(button){button.disabled=true;button.textContent='正在匯入…'};try{await accountSessionService.importStarterData({beans:initialBeans,recipes:initialRecipes,brews:initialBrews});localDemoPreview=false;showToast('範例豆單與沖煮紀錄已匯入雲端')}catch(error){showToast('範例匯入未完成；已重新載入雲端資料，請確認後重試');console.error('BrewLab demo import failed',error)}finally{if(button){button.disabled=false;button.textContent='一鍵匯入範例資料'}updateDemoPrompts()}}
async function flushCloudOutbox(){
  return accountSessionService.flush();
}
async function syncCloudRecord(collectionName,record){
  if(!currentUser||authHydratedUid!==currentUser.uid)return;
  const {queued,state}=await accountSessionService.enqueueUpsert(collectionName,record);
  updateAuthUI(currentUser);
  if(state?.error)showToast(queued.durable?'雲端同步暫時失敗；修改已保存在此裝置，可稍後重試':'儲存空間不可用；資料暫存在此分頁，請保持頁面並匯出備份');
}
async function deleteCloudRecord(collectionName,recordId){
  if(!currentUser||authHydratedUid!==currentUser.uid)return;
  await accountSessionService.enqueueDelete(collectionName,recordId);
  updateAuthUI(currentUser);
  const state=cloudSyncService.getState(currentUser.uid);
  if(state?.error)showToast(state.volatilePendingCount?'刪除暫存在此分頁；請保持頁面並匯出備份':'刪除已保存在此裝置，雲端稍後重試');
}
function registerServiceWorker(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  const scriptUrl=new URL('../sw.js',import.meta.url);
  const scopeUrl=new URL('../',import.meta.url);
  navigator.serviceWorker.register(scriptUrl,{scope:scopeUrl.pathname}).catch(error=>console.warn('BrewLab offline shell could not be registered',error));
}
registerServiceWorker();
accountStatusController.render();
dataManagementController.renderImportOptions();
initializeFirebaseAuth();
