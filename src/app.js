import { initialBeans, initialRecipes, initialBrews } from './data/demo-data.js';
import { loadValue, saveValue } from './core/storage.js';
import { escapeHtml, fmtDate, fmtLong, fmtTime } from './shared/format.js';
import { formatTemperature, formatWeight } from './shared/units.js';
import { normalizePreferences } from './shared/preferences.js';
import { buildLocalImportPlan } from './core/local-import.mjs';
import { createAccountSessionService } from './application/account-session-service.mjs';
import { createCloudSyncService } from './application/cloud-sync-service.mjs';
import { createBrewRecordService } from './application/brew-record-service.mjs';
import { createBrewExperimentService } from './application/brew-experiment-service.mjs';
import { createCatalogService } from './application/catalog-service.mjs';
import { createCatalogController } from './features/catalog-controller.js';
import { mergeCuratedRecipes } from './core/recipe-library.mjs';
import { coffeeKnowledge, coffeeComparisons, coffeeGlossary, knowledgeBasisByTitle, knowledgeCategories, learningPath, knowledgeReviewedDate, knowledgeSources } from './data/coffee-knowledge.js';
import { BODUM_GRINDER_NAME, DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder } from './features/bodum-grinder-dial.js';
import { shareBrewCard } from './features/flavor-share-card.js';
import { createBrewRecordController } from './features/brew-record-controller.js';
import { createBrewExperimentController } from './features/brew-experiment-controller.js';
import { createBrewHistoryController } from './features/brew-history-controller.js';
import { mountBrewSimulation, renderBrewSimulation } from './features/brew-simulator.js';
import { createDashboardController } from './features/dashboard-controller.js';
import { createSettingsController } from './features/settings-controller.js';
import { createKnowledgeController } from './features/knowledge-controller.js';
import { createAccountStatusController } from './features/account-status-controller.js';
import { createDataManagementController } from './features/data-management-controller.js';
import { createAccountSessionController } from './features/account-session-controller.js';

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
let brewRecordController=null,brewExperimentController=null,accountSessionController=null;
const cloudSyncService=createCloudSyncService({storage:localStorage,onStateChange(userId,state){if(currentUser?.uid!==userId)return;cloudWritePending=state.pendingWrites;cloudPersistenceWarning=state.persistenceWarning;cloudVolatilePendingCount=state.volatileOnlyPendingCount;cloudWriteError=state.error||state.persistenceWarning||(state.pendingCount?`${state.pendingCount} 筆修改尚未同步。`:'');lastCloudWriteAt=state.lastWriteAt||lastCloudWriteAt;updateAuthUI(currentUser)}});
const accountSessionService=createAccountSessionService({
  loadRepository:()=>import('./infrastructure/firebase/user-data-repository.js'),
  loadAuthController:()=>import('./features/auth/auth-controller.js'),
  syncService:cloudSyncService,
  buildImportPlan:buildLocalImportPlan,
  captureLocalSnapshot(){if(!localSnapshot)localSnapshot=cloneLocalSnapshot()},
  getLocalImportData:()=>localSnapshot?.localImportData??readSavedLocalData(),
  getInitialData:()=>({beans:initialBeans,recipes:initialRecipes,brews:initialBrews}),
  onStateChange:(state,event)=>accountSessionController?.applyState(state,event)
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
const brewExperimentService=createBrewExperimentService({
  getBrews:()=>brews,
  getExperiments:()=>experiments,
  setExperiments:value=>{experiments=value},
  persistLocal:persist,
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
  applyRecipe:(...args)=>brewRecordController.open(...args),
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
  openBrewDetails:(...args)=>brewRecordController.openDetails(...args),
  isCloudLoading:()=>Boolean(currentUser&&cloudLoadState==='loading'),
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
  retryCloudLoad:(...args)=>accountSessionController?.retryCloudLoad(...args),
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
document.addEventListener('click',event=>{const button=event.target.closest('button[onclick], [data-brewlab-action], [data-delete-experiment]');if(button&&(/(deleteBrew|deleteBean|deleteRecipe|deleteExperiment|archiveBean|restoreBean)/.test(button.getAttribute('onclick')||'')||['delete-brew','delete-recipe','archive-bean','restore-bean'].includes(button.dataset.brewlabAction)||button.hasAttribute('data-delete-experiment')))blockEditsUntilCloudIsReady(event)},true);
const brewHistoryController=createBrewHistoryController({
  document,
  getBrews:()=>brews,
  getBeans:()=>beans,
  getExperiments:()=>experiments,
  getPreferences:()=>preferences,
  openBrewDetails:(...args)=>brewRecordController.openDetails(...args)
});
brewHistoryController.bind();
brewRecordController=createBrewRecordController({
  document,
  getBrews:()=>brews,
  getBeans:()=>beans,
  getRecipes:()=>recipes,
  getPreferences:()=>preferences,
  getRating:()=>ratingValue,
  setRatingState:value=>{ratingValue=value},
  brewRecordService,
  catalogService,
  openModal,
  closeModal,
  renderAll,
  navigate,
  onBeanCreated:()=>dashboardController.render(),
  toast:showToast,
  confirmDialog:message=>window.confirm(message),
  promptText:message=>window.prompt(message),
  setTimerCleanup:cleanup=>{timerCleanup=cleanup},
  setDialCleanup:cleanup=>{grinderDialCleanup=cleanup}
});
brewRecordController.bind();
brewExperimentController=createBrewExperimentController({
  document,
  getBrews:()=>brews,
  getPreferences:()=>preferences,
  experimentService:brewExperimentService,
  selectedBrewIds:()=>brewHistoryController.selectedIds(),
  openModal,
  closeModal,
  renderAll,
  renderHistory,
  toast:showToast,
  confirmDialog:message=>window.confirm(message),
  allowEdit:event=>!blockEditsUntilCloudIsReady(event)
});
brewExperimentController.bind();
function renderHistory(){brewHistoryController.render()}
function updateDemoPrompts(){dataManagementController.renderImportOptions()}
function navigate(page){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+page));document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page));if(page==='history')renderHistory();if(page==='beans')catalogController.renderBeans();if(page==='recipes')catalogController.renderRecipes();if(page==='knowledge'){knowledgeController.renderLibrary();knowledgeController.renderExperience()}if(page==='settings')settingsController.render();window.scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('click',event=>{const button=event.target.closest('[data-page], [data-navigate-page]');if(button)navigate(button.dataset.page||button.dataset.navigatePage)});
document.querySelector('.brand')?.addEventListener('click',event=>{event.preventDefault();navigate('home')});
window.addEventListener('online',()=>{accountStatusController.render();void flushCloudOutbox()});
window.addEventListener('offline',()=>accountStatusController.render());
document.addEventListener('click',event=>{const button=event.target.closest('[data-share-brew]');if(!button)return;const brew=brews.find(item=>String(item.id)===button.dataset.shareBrew);if(!brew)return;button.disabled=true;void shareBrewCard(brew,{weightUnit:preferences.weightUnit,temperatureUnit:preferences.temperatureUnit}).then(result=>{if(result==='shared')showToast('風味分享卡已開啟分享');else if(result==='downloaded')showToast('風味分享卡 PNG 已下載')}).catch(error=>{console.error('BrewLab flavor card failed',error);showToast('分享卡產生失敗；請確認瀏覽器支援圖片分享或下載')}).finally(()=>{button.disabled=false})});
document.addEventListener('focusin',event=>{if(event.target instanceof HTMLInputElement&&event.target.type==='number'){requestAnimationFrame(()=>event.target.select())}});
function formatDuration(totalSeconds){const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}
function durationFields(totalSeconds,prefix='time',label='總沖煮時間'){
  const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0)),minutes=Math.floor(seconds/60),remainder=seconds%60;
  return `<div class="field duration-field"><label>${label}</label><div class="duration-inputs"><label><input name="${prefix}Minutes" type="number" min="0" max="999" value="${minutes}" required aria-label="${label}分鐘"><span>分</span></label><label><input name="${prefix}Seconds" type="number" min="0" max="59" value="${remainder}" required aria-label="${label}秒"><span>秒</span></label></div></div>`;
}
function readDuration(form,prefix='time'){return Number(form.elements[`${prefix}Minutes`]?.value||0)*60+Number(form.elements[`${prefix}Seconds`]?.value||0)}
function writeDuration(form,totalSeconds,prefix='time'){if(!form)return;const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0));if(form.elements[`${prefix}Minutes`])form.elements[`${prefix}Minutes`].value=Math.floor(seconds/60);if(form.elements[`${prefix}Seconds`])form.elements[`${prefix}Seconds`].value=seconds%60}
function openModal(content){timerCleanup?.();timerCleanup=null;simulationCleanup?.();simulationCleanup=null;grinderDialCleanup?.();grinderDialCleanup=null;const modal=document.getElementById('modal');modal.classList.remove('brew-simulation-modal');modal.innerHTML=content;modal.querySelectorAll('form').forEach(form=>{if(form.elements.dose)form.elements.dose.min=preferences.weightUnit==='oz'?'0.001':'0.1';if(form.elements.water)form.elements.water.min=preferences.weightUnit==='oz'?'0.001':'1'});document.getElementById('modal-backdrop').classList.add('open')}function closeModal(){timerCleanup?.();timerCleanup=null;simulationCleanup?.();simulationCleanup=null;grinderDialCleanup?.();grinderDialCleanup=null;document.getElementById('modal').classList.remove('brew-simulation-modal');document.getElementById('modal-backdrop').classList.remove('open')}function backdropClose(e){if(e.target.id==='modal-backdrop')closeModal()}
function openBrewSimulation(recipeId){const recipe=recipes.find(item=>String(item.id)===String(recipeId));if(!recipe)return;openModal(renderBrewSimulation(recipe));document.getElementById('modal').classList.add('brew-simulation-modal');simulationCleanup=mountBrewSimulation(document.getElementById('brew-simulation'),recipe)}
let toastTimer;function showToast(msg){let t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}function renderAll(){dashboardController.render();renderHistory();catalogController.renderBeans();catalogController.renderRecipes();knowledgeController.renderLibrary();knowledgeController.renderExperience();document.getElementById('today-label').textContent=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:preferences.timezone}).format(new Date())}renderAll();
// The HTML prototype uses declarative handlers; expose only those handlers through one named bridge.
window.BrewLab=Object.freeze({
  navigate,renderHistory,
  renderBeans:catalogController.renderBeans,renderRecipes:catalogController.renderRecipes,
  renderKnowledge:knowledgeController.renderLibrary,renderTroubleshooter:knowledgeController.renderTroubleshooter,
  renderGlossary:knowledgeController.renderGlossary,selectKnowledgePanel:knowledgeController.selectPanel,
  selectKnowledgeCategory:knowledgeController.selectCategory,selectKnowledgeComparison:knowledgeController.selectComparison,
  toggleKnowledgeBookmarkFilter:knowledgeController.toggleBookmarkFilter,searchKnowledgeForTerm:knowledgeController.searchForTerm,
  openKnowledgeArticle:knowledgeController.openArticle,
  openBrew:brewRecordController.open,openBrewDetails:brewRecordController.openDetails,openBrewSimulation,
  openBean:catalogController.openBean,openRecipe:catalogController.openRecipe,
  openExperiment:brewExperimentController.open,renderExperimentBrewChoices:brewExperimentController.renderBrewChoices,
  updateExperimentBaseline:brewExperimentController.updateBaseline,saveExperiment:brewExperimentController.save,
  deleteExperiment:brewExperimentController.remove,
  saveSettings:settingsController.save,updateSettingsUnits:settingsController.updateUnits,
  backdropClose,showToast,closeModal,applyRecipe:brewRecordController.applyRecipe,
  updateRatio:brewRecordController.updateRatio,setRating:brewRecordController.setRating,
  saveBrew:brewRecordController.save,editBrew:brewRecordController.edit,deleteBrew:brewRecordController.remove,
  editBean:catalogController.editBean,editRecipe:catalogController.editRecipe,deleteRecipe:catalogController.deleteRecipe,
  archiveBean:catalogController.archiveBean,restoreBean:catalogController.restoreBean,
  toggleArchivedBeans:catalogController.toggleArchivedBeans,
  toggleAuth:(...args)=>accountSessionController.toggleAuth(...args),importDemoData:(...args)=>accountSessionController.importDemoData(...args),
  importLocalData:dataManagementController.importLocalData,exportBackup:dataManagementController.exportBackup,
  exportRecordsCsv:dataManagementController.exportRecordsCsv,previewBackup:dataManagementController.previewBackup,
  confirmRestoreBackup:dataManagementController.confirmRestoreBackup,cancelBackupPreview:dataManagementController.cancelBackupPreview
});for(const [name,handler] of Object.entries(window.BrewLab))window[name]=handler;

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
accountSessionController=createAccountSessionController({
  service:accountSessionService,
  getCurrentUser:()=>currentUser,
  getAuthFlags:()=>({initialized:authInitialized,error:authInitError,loadState:cloudLoadState}),
  setAuthFlags:({initialized,error})=>{authInitialized=initialized;authInitError=error},
  setSessionState:state=>{currentUser=state.user;authHydratedUid=state.hydratedUid;cloudLoadState=state.status;cloudLoadError=state.error;localImportPlan=state.localImportPlan;canImportLocalData=state.canImportLocalData;canImportDemoData=state.canImportDemoData},
  setLoadingState:()=>{localDemoPreview=false;canImportDemoData=false},
  clearAccountData:()=>{beans=[];recipes=[];brews=[];experiments=[];preferences=normalizeBrewPreferences(null,DEFAULT_PREFERENCES);renderAll();settingsController.render()},
  installAccountData:data=>{beans=data.beans;recipes=data.recipes;brews=data.brews;experiments=data.experiments;preferences=normalizeBrewPreferences(data.settings[0],DEFAULT_PREFERENCES)},
  getCloudSyncState:userId=>cloudSyncService.getState(userId),
  applyCloudSyncState:state=>{cloudWritePending=state.pendingWrites;cloudPersistenceWarning=state.persistenceWarning;cloudVolatilePendingCount=state.volatileOnlyPendingCount;cloudWriteError=state.error||state.persistenceWarning||(state.pendingCount?`${state.pendingCount} 筆修改尚未同步。`:'');lastCloudWriteAt=state.lastWriteAt},
  resetCloudSyncState:()=>{cloudWriteError='';cloudPersistenceWarning='';cloudVolatilePendingCount=0;cloudWritePending=0;lastCloudWriteAt=''},
  restoreLocalSnapshot,
  renderApplication:renderAll,
  renderSettings:()=>settingsController.render(),
  flushOutbox:flushCloudOutbox,
  formatCloudError:describeCloudLoadError,
  getVolatilePendingCount:userId=>cloudSyncService.getState(userId).volatileOnlyPendingCount,
  showToast,
  confirmDialog:message=>window.confirm(message),
  onError:(message,error)=>console.error(message,error),
  onReady:()=>showToast('已連接 Firebase，雲端資料載入完成'),
  onRender:updateAuthUI,
  getDemoImportState:()=>({user:currentUser,canImport:canImportDemoData,hydratedUid:authHydratedUid}),
  getStarterData:()=>({beans:initialBeans,recipes:initialRecipes,brews:initialBrews}),
  updateDemoPrompts,
  document
});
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
accountSessionController.initialize();
