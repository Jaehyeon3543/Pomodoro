<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthView from './views/AuthView.vue';
import HistoryView from './views/HistoryView.vue';
import StatisticsView from './views/StatisticsView.vue';
import GuideView from './views/GuideView.vue';
import ReturnFeedback from './components/ReturnFeedback.vue';
import BrandMark from './components/BrandMark.vue';
import AppIcon from './components/AppIcon.vue';
import AppButton from './components/AppButton.vue';
import AppDialog from './components/AppDialog.vue';
import StudyTimer from './components/StudyTimer.vue';
import UserProfileDialog from './components/UserProfileDialog.vue';
import PreferencesDialog from './components/PreferencesDialog.vue';
import BreakReadyDialog from './components/BreakReadyDialog.vue';
import BreakStatus from './components/BreakStatus.vue';
import { usePreferences } from './composables/usePreferences.js';
import { breakIsPending, breakIsReady, breakStorageKey } from './services/break-state.js';
import { clockText, secondsUntil } from './services/timer-format.js';
import GoalCard from './components/GoalCard.vue';
import GoalTile from './components/GoalTile.vue';
import ReturnContext from './components/ReturnContext.vue';
import SummaryCard from './components/SummaryCard.vue';
import EmptyState from './components/EmptyState.vue';
import deskArt from './assets/desk.svg';
import { api, serverNow, formatDay, formatTime, formatClock } from './services/api.js';
import { prepareAlerts, alertReady, alertBreakReady } from './services/focus-alert.js';

const user = ref(null), loading = ref(true), busy = ref(false), error = ref(''), notice = ref('');
const goals = ref([]), contexts = ref({}), summary = ref(null), session = ref(null), selectedId = ref(null);
const route = useRoute(), router = useRouter();
const view = computed(() => route.name);
const tab = computed({
  get: () => route.query.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
  set: status => router.push({ name: 'goals', query: status === 'ARCHIVED' ? { status } : {} }),
});
const historyGoal = computed({
  get: () => typeof route.query.goalId === 'string' && /^[1-9]\d*$/.test(route.query.goalId) && Number.isSafeInteger(Number(route.query.goalId)) ? Number(route.query.goalId) : '',
  set: goalId => { const query = { ...route.query, goalId: goalId ? String(goalId) : undefined }; delete query.page; return router.push({ name: 'history', query }); },
});
const revision = ref(0);
const modal = ref(null), formText = ref(''), modalError = ref(''), now = ref(serverNow());
const heading = ref(null);
const returnFeedback = ref(null);
const { preferences, resetPreferences } = usePreferences();
const rest = ref(null), profileOpen = ref(false), settingsOpen = ref(false), pendingRestSessionId = ref(null);
const restReady = computed(() => breakIsReady(rest.value, now.value));
function rememberPendingRest(id) {
  pendingRestSessionId.value = id;
  if (!user.value) return;
  try { id ? localStorage.setItem(breakStorageKey(user.value.id), String(id)) : localStorage.removeItem(breakStorageKey(user.value.id)); } catch { /* retry cue is optional */ }
}
function restorePendingRest() {
  try { const value = Number(localStorage.getItem(breakStorageKey(user.value.id))); pendingRestSessionId.value = Number.isSafeInteger(value) && value > 0 ? value : null; } catch { pendingRestSessionId.value = null; }
}
let ticker, poller, lastExpiredId, refreshTicket = 0;
const activeGoals = computed(() => goals.value.filter(g => g.status === 'ACTIVE'));
const dashboardGoals = computed(() => [...activeGoals.value].sort((a, b) => b.id - a.id).slice(0, 4));
const archivedGoals = computed(() => goals.value.filter(g => g.status === 'ARCHIVED'));
const currentGoal = computed(() => goals.value.find(g => g.id === (session.value?.goalId || rest.value?.goalId || selectedId.value)) || activeGoals.value[0]);
const currentContext = computed(() => contexts.value[currentGoal.value?.id]);
// Completion-window state shared by the alert and the tab title.
const focusPhase = computed(() => {
  const s = session.value;
  if (!s) return 'idle';
  return now.value >= Date.parse(s.expiresAt) ? 'expired' : now.value >= Date.parse(s.completionOpensAt) ? 'ready' : 'running';
});
const baseTitle = document.title;
watch([focusPhase, now], () => {
  const s = session.value;
  if (rest.value) { document.title = restReady.value ? '휴식 완료 · 다음 집중을 선택해 주세요 · 이음' : `${clockText(secondsUntil(rest.value.endsAt, now.value))} 휴식 중 · 이음`; return; }
  if (focusPhase.value === 'running') {
    const left = Math.max(0, Math.ceil((Date.parse(s.completionOpensAt) - now.value) / 1000));
    document.title = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} 집중 중 · 이음`;
  } else document.title = focusPhase.value === 'ready' ? `완료를 눌러 주세요 (${formatClock(s.expiresAt)}까지) · 이음` : baseTitle;
});
// Alert only on a running -> ready transition seen by this page, never on reload of a ready session.
watch(() => session.value ? `${session.value.id}:${focusPhase.value}` : '', (next, prev) => {
  const id = session.value?.id;
  if (id && next === `${id}:ready` && prev === `${id}:running`) alertReady(currentGoal.value?.title, formatClock(session.value.expiresAt), session.value.focusDurationSeconds / 60);
});
watch(() => rest.value ? `${rest.value.id}:${restReady.value}` : '', (next, prev) => {
  if (rest.value && next === `${rest.value.id}:true` && prev === `${rest.value.id}:false`) alertBreakReady();
});
const nav = [{ view: 'home', icon: 'grid', label: '대시보드' }, { view: 'goals', icon: 'target', label: '학습 목표' }, { view: 'history', icon: 'history', label: '학습 기록' }, { view: 'statistics', icon: 'calendar', label: '학습 통계' }, { view: 'guide', icon: 'book', label: '사용 가이드' }];

// Remembers that this browser was signed in, so a later 401 on open can be
// explained as an expired login rather than shown as a blank login form.
const SIGNED_IN = 'pomodoro.signedIn';
function rememberSignedIn(on) { try { on ? localStorage.setItem(SIGNED_IN, '1') : localStorage.removeItem(SIGNED_IN); } catch { /* storage optional */ } }
function wasSignedIn() { try { return localStorage.getItem(SIGNED_IN) === '1'; } catch { return false; } }
function handleError(e) {
  error.value = e.message;
  if (e.status === 401) {
    rememberSignedIn(false); rest.value = null; pendingRestSessionId.value = null; profileOpen.value = false; settingsOpen.value = false; resetPreferences();
    user.value = null; session.value = null; goals.value = []; contexts.value = {}; summary.value = null; selectedId.value = null; returnFeedback.value = null; modal.value = null; refreshTicket++;
  }
}
// Return default: the ACTIVE goal studied most recently, so its next-step note is shown first.
function lastStudiedGoal(list, ctx) {
  const active = list.filter(g => g.status === 'ACTIVE');
  const at = g => Date.parse(ctx[g.id]?.latestCompletedSession?.completedAt || '') || 0;
  return active.reduce((best, g) => at(g) > at(best) ? g : best, active[0]);
}
async function refresh() {
  const ticket = ++refreshTicket;
  const previous = session.value;
  const [newGoals, newSummary, current, pending, savedPreferences, currentRest] = await Promise.all([api('/goals'), api('/summary'), api('/focus-sessions/current'), api('/return-feedback').catch(() => null), api('/account/preferences'), api('/breaks/current')]);
  const entries = await Promise.all(newGoals.map(async g => [g.id, await api(`/goals/${g.id}/context`)]));
  if (ticket !== refreshTicket || !user.value) return;
  preferences.value = savedPreferences; rest.value = currentRest.break;
  if (rest.value) rememberPendingRest(null);
  if (pending) returnFeedback.value = pending.feedback;
  goals.value = newGoals; summary.value = newSummary; contexts.value = Object.fromEntries(entries); session.value = current.session;
  if (!newGoals.some(g => g.id === selectedId.value && g.status === 'ACTIVE')) selectedId.value = lastStudiedGoal(newGoals, contexts.value)?.id || null;
  if (current.session) selectedId.value = current.session.goalId;
  if (previous && !current.session && serverNow() >= Date.parse(previous.expiresAt)) { notice.value = '완료 기한이 지났습니다. 이전 기록은 남아 있으며 새 집중을 시작할 수 있어요.'; markExpiredSeen(previous.id); }
  now.value = serverNow(); revision.value++;
}
// Expiry notice when the page was closed: remember (per user, per browser) the
// latest EXPIRED session already announced so it is shown only once.
const seenKey = () => `pomodoro.expiredSeen.${user.value?.id}`;
function markExpiredSeen(id) { try { localStorage.setItem(seenKey(), String(id)); } catch { /* storage optional */ } }
async function announceMissedExpiry() {
  let latest;
  try { [latest] = await api('/focus-sessions?limit=1'); } catch { return; } // optional notice; next refresh reports real errors
  if (latest?.status !== 'EXPIRED') return;
  let seen = null;
  try { seen = localStorage.getItem(seenKey()); } catch { /* storage optional */ }
  if (seen === String(latest.id)) return;
  markExpiredSeen(latest.id);
  const title = goals.value.find(g => g.id === latest.goalId)?.title;
  notice.value = `${formatTime(latest.startedAt)}에 시작한 집중${title ? `(${title})` : ''}은 집중 시간 종료 후 30분 안에 완료하지 않아 만료됐어요. 학습 기록에 남아 있으며 새 집중을 시작할 수 있어요.`;
}
async function resync() {
  if (!user.value || busy.value) return;
  try { await refresh(); } catch(e) { handleError(e); }
}
async function authenticate(payload, clearForm) {
  if (busy.value) return;
  busy.value = true; error.value = ''; notice.value = '';
  try {
    try { await api('/auth/me'); } catch(e) { if (e.status !== 401) throw e; }
    if (payload.signup) {
      await api('/auth/register', { method: 'POST', body: { username: payload.username, password: payload.password, passwordConfirm: payload.passwordConfirm } });
    }
    let result;
    try { result = await api('/auth/login', { method: 'POST', body: { username: payload.username, password: payload.password } }); }
    catch(e) {
      // Account exists even if the automatic sign-in after signup fails.
      if (payload.signup) { clearForm(); notice.value = '가입했습니다. 같은 아이디와 비밀번호로 로그인해 주세요.'; return; }
      throw e;
    }
    user.value = result.user; rememberSignedIn(true); restorePendingRest(); clearForm();
    if (payload.signup) notice.value = '가입을 마쳤어요. 집중하고 싶은 첫 학습 목표를 추가해 보세요.';
    await refresh(); await announceMissedExpiry();
  } catch(e) { handleError(e); }
  finally { busy.value = false; }
}
async function perform(work, message, success = () => {}) {
  if (busy.value) return;
  busy.value = true; error.value = ''; modalError.value = ''; notice.value = '';
  try {
    const result = await work();
    await success(result);
    notice.value = typeof message === 'function' ? message(result) : message;
    if (user.value) { try { await refresh(); } catch(e) { handleError(e); } }
  } catch(e) {
    modalError.value = e.message; handleError(e);
    // Reconcile after uncertain responses. Never automatically repeat a state change.
    if (user.value) { try { await refresh(); } catch(recheck) { handleError(recheck); } }
    if (e.code === 'CSRF_INVALID') { try { await api('/auth/me'); } catch { /* next login refreshes token */ } }
  } finally { busy.value = false; }
}
function go(next, query = {}) { return router.push({ name: next, query }); }
function showHistory(goal) { return go('history', goal?.id ? { goalId: String(goal.id) } : {}); }
watch(() => route.fullPath, async () => {
  notice.value = '';
  modal.value = null; profileOpen.value = false; settingsOpen.value = false;
  modalError.value = '';
  await nextTick();
  heading.value?.focus({ preventScroll: true });
});
function select(goal, focus = false) {
  if (busy.value || goal.status !== 'ACTIVE' || (session.value && session.value.goalId !== goal.id)) return;
  selectedId.value = goal.id;
  if (focus) go('focus');
}
function open(next) { modalError.value = ''; formText.value = next.type === 'goal' ? next.goal?.title || '' : next.type === 'note' ? next.record.note?.content || '' : ''; modal.value = next; }
async function manage(goal) {
  if (busy.value) return;
  busy.value = true; error.value = '';
  try { const history = await api(`/focus-sessions?goalId=${goal.id}&limit=1`); open({ type: 'manage', goal, hasHistory: history.length > 0 }); }
  catch(e) { handleError(e); } finally { busy.value = false; }
}
function saveGoal() {
  if ([...formText.value.trim()].length < 1 || [...formText.value.trim()].length > 100) { modalError.value = '목표명은 1~100자로 입력해 주세요.'; return; }
  const existing = modal.value.goal;
  perform(() => api(existing ? `/goals/${existing.id}` : '/goals', { method: existing ? 'PATCH' : 'POST', body: { title: formText.value } }), existing ? '목표 이름을 수정했습니다.' : '새 학습 목표를 추가했습니다.', result => { selectedId.value = result.id; modal.value = null; });
}
function goalAction(action) {
  const goal = modal.value.goal;
  perform(() => api(`/goals/${goal.id}${action === 'delete' ? '' : '/' + action}`, { method: action === 'delete' ? 'DELETE' : 'POST' }),
    result => result.result === 'DELETED' ? '목표를 삭제했습니다.' : result.status === 'ACTIVE' ? '목표를 다시 활성화했습니다.' : '목표를 보관했습니다. 학습 기록은 그대로 남아 있어요.', () => { modal.value = null; });
}
function start() {
  if (!currentGoal.value) return;
  prepareAlerts();
  perform(() => api('/focus-sessions', { method: 'POST', body: { goalId: currentGoal.value.id } }), result => `${result.focusDurationSeconds / 60}분 집중을 시작했습니다.`, result => { session.value = result; });
}
function finish(action) {
  const id = session.value?.id;
  if (!id) return;
  perform(async () => {
    try { return await api(`/focus-sessions/${id}/${action}`, { method: 'POST' }); }
    catch(e) {
      if (e.status === 0 || e.code === 'STATE_CONFLICT') {
        const confirmed = await api(`/focus-sessions/${id}`);
        if (confirmed.status === (action === 'complete' ? 'COMPLETED' : 'CANCELLED')) return confirmed;
      }
      throw e;
    }
  }, action === 'complete' ? '집중 완료 기록을 저장했습니다.' : '집중을 취소했습니다.', result => {
    session.value = null; modal.value = null;
    if (result.status === 'COMPLETED') { rememberPendingRest(result.id); open({ type: 'note', record: { id: result.id, completedAt: result.endedAt, note: null }, completed: true }); }
  });
}
async function beginRest(sid) {
  const result = await api(`/focus-sessions/${sid}/break`, { method: 'POST' });
  rest.value = breakIsPending(result) ? result : null;
  rememberPendingRest(null);
}
function retryRest() {
  const id = pendingRestSessionId.value;
  if (id) perform(() => beginRest(id), '휴식을 시작했습니다.');
}
function closeModal() {
  const completed = modal.value?.completed, id = modal.value?.record?.id;
  modal.value = null;
  if (completed && id) perform(() => beginRest(id), '완료 기록을 저장하고 휴식을 시작했습니다.');
}
function saveNote(remove = false) {
  const content = remove ? '' : formText.value;
  if (/[\r\n\u0085\u2028\u2029]/u.test(content) || [...content.trim()].length > 200) { modalError.value = '메모는 줄바꿈 없이 200자 이하로 입력해 주세요.'; return; }
  const id = modal.value.record.id, completed = modal.value.completed;
  perform(() => api(`/focus-sessions/${id}/note`, { method: 'PUT', body: { content } }), content.trim() ? '다음에 할 일을 저장했습니다.' : '메모를 삭제했습니다.', async () => { modal.value = null; if (completed) await beginRest(id); });
}
function saveSettings(value) {
  perform(() => api('/account/preferences', { method: 'PUT', body: value }), '개인설정을 저장했습니다. 시간 변경은 다음 타이머부터 적용됩니다.', result => { preferences.value = result; settingsOpen.value = false; });
}
function decideRest(action) {
  const id = rest.value?.id;
  if (!id) return;
  if (action === 'continue') prepareAlerts();
  perform(() => api(`/breaks/${id}/${action}`, { method: 'POST' }), action === 'continue' ? '다음 집중을 시작했습니다.' : '휴식을 마쳤습니다.', result => {
    rest.value = null; session.value = result.session;
    if (result.session) selectedId.value = result.session.goalId;
    if (action === 'stop') go('home');
  });
}
function acknowledgeReturn() {
  const id = returnFeedback.value?.sessionId;
  if (id) perform(() => api(`/return-feedback/${id}/acknowledge`, { method: 'POST' }), '', () => { returnFeedback.value = null; });
}
function logout() { perform(() => api('/auth/logout', { method: 'POST' }), '', () => { rememberSignedIn(false); rest.value = null; pendingRestSessionId.value = null; profileOpen.value = false; settingsOpen.value = false; resetPreferences(); user.value = null; goals.value = []; session.value = null; contexts.value = {}; summary.value = null; selectedId.value = null; returnFeedback.value = null; modal.value = null; }); }
function onVisibility() { if (!document.hidden) resync(); }
onMounted(async () => {
  try { user.value = await api('/auth/me'); rememberSignedIn(true); restorePendingRest(); await refresh(); await announceMissedExpiry(); }
  catch(e) {
    if (e.status !== 401) handleError(e);
    else if (wasSignedIn()) { rememberSignedIn(false); notice.value = '로그인 유지 시간이 지나 로그아웃되었어요. 다시 로그인하면 이어서 학습할 수 있어요.'; }
  }
  finally { loading.value = false; }
  ticker = setInterval(() => {
    now.value = serverNow();
    if (session.value && now.value >= Date.parse(session.value.expiresAt) && lastExpiredId !== session.value.id && !busy.value) {
      lastExpiredId = session.value.id; resync();
    }
  }, 500);
  poller = setInterval(() => { if ((session.value || rest.value) && !document.hidden) resync(); }, 30000);
  document.addEventListener('visibilitychange', onVisibility); window.addEventListener('focus', onVisibility); window.addEventListener('online', onVisibility);
});
onBeforeUnmount(() => { clearInterval(ticker); clearInterval(poller); document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('focus', onVisibility); window.removeEventListener('online', onVisibility); });
</script>

<template>
  <main v-if="loading" class="loading-screen" role="status"><BrandMark /><p>학습 공간을 불러오는 중…</p></main>
  <AuthView v-else-if="!user" :busy="busy" :error="error" :notice="notice" @submit="authenticate" @clear="error = ''; notice = ''" />
  <template v-else>
    <a href="#main" class="skip-link">본문으로 이동</a>
    <header class="topbar"><div class="header-inner"><BrandMark @click="go('home')" /><nav aria-label="주 메뉴"><button v-for="item in nav" :key="item.view" :class="['nav-item', { active: view === item.view }]" :aria-current="view === item.view ? 'page' : undefined" @click="item.view === 'history' ? showHistory() : go(item.view)"><AppIcon :name="item.icon" :size="17" />{{ item.label }}</button></nav><div class="user-menu"><button class="user-trigger" type="button" :disabled="busy" aria-label="사용자 정보 열기" aria-haspopup="dialog" @click="profileOpen = true"><span class="avatar">{{ user.username[0].toUpperCase() }}</span><strong class="truncate">{{ user.username }}님</strong></button><span class="divider" /><button class="icon-button" aria-label="로그아웃" title="로그아웃" :disabled="busy" @click="logout"><AppIcon name="log" :size="18" /></button></div></div></header>
    <main id="main" ref="heading" class="workspace" tabindex="-1">
      <div v-if="error" role="alert" class="alert row spread wrap-row"><span>{{ error }}</span><button class="text-button" :disabled="busy" @click="perform(refresh, '최신 상태를 확인했습니다.')">상태 다시 조회</button></div>
      <p v-if="notice" role="status" class="notice">{{ notice }}</p>
      <BreakStatus v-if="rest && view !== 'home' && view !== 'focus'" :rest="rest" :now="now" @open="go('focus')" />
      <div v-if="pendingRestSessionId && !rest && !session && !modal" class="notice row spread wrap-row"><span>완료한 집중의 휴식을 시작할 수 있어요.</span><div class="row"><button class="text-button" :disabled="busy" @click="retryRest">휴식 시작</button><button class="text-button" :disabled="busy" @click="rememberPendingRest(null)">나중에</button></div></div>
      <ReturnFeedback :feedback="returnFeedback" :busy="busy" @acknowledge="acknowledgeReturn" />
      <template v-if="view === 'home'">
        <section class="hero"><img class="desk-art" :src="deskArt" alt="" width="420" height="165" /><div class="hero-copy"><span class="date-chip"><AppIcon name="calendar" :size="15" />{{ formatDay(now) }}</span><h1>{{ user.username }}님, 다시 이어서 시작해요.</h1><p>지난 학습을 가볍게 돌아보고, 나만의 속도로 집중을 이어가세요.</p></div></section>
        <div class="dashboard-grid">
          <section class="panel goal-list"><div class="section-heading"><h2><AppIcon name="target" /> 학습 목표</h2><button class="add-button" :disabled="busy" @click="open({ type: 'goal' })"><AppIcon name="plus" :size="16" />추가</button></div><p class="muted">{{ session ? '집중하는 동안 목표는 바꿀 수 없어요.' : '집중할 목표를 선택해 주세요.' }}</p>
            <div v-if="activeGoals.length" class="goal-stack"><GoalCard v-for="g in dashboardGoals" :key="g.id" :goal="g" :context="contexts[g.id]" compact :selected="currentGoal?.id === g.id" :locked="busy || !!session && session.goalId !== g.id" @select="select" @manage="manage" /></div>
            <EmptyState v-else icon="target" title="아직 학습 목표가 없어요" copy="집중하고 싶은 과목이나 주제를 추가해 보세요." />
            <button v-if="activeGoals.length > 4" class="text-button wide" @click="go('goals')">더보기 · 전체 {{ activeGoals.length }}개 <AppIcon name="arrow" :size="16" /></button>
            <button class="archive-link" @click="go('goals', { status: 'ARCHIVED' })"><AppIcon name="archive" :size="17" />보관된 목표 <span class="count">{{ archivedGoals.length }}</span><AppIcon name="chevron" :size="16" /></button>
          </section>
          <StudyTimer class="dashboard-timer" :goal="currentGoal" :session="session" :rest="rest" :focus-minutes="preferences.focusMinutes" @stop-break="decideRest('stop')" @continue-break="decideRest('continue')" :now="now" :busy="busy" @start="start" @cancel="open({ type: 'cancel' })" @complete="finish('complete')" @expand="go('focus')" />
          <div class="dashboard-aside"><ReturnContext :goal="currentGoal" :context="currentContext" @history="showHistory" @note="record => open({ type: 'note', record })" /><SummaryCard :summary="summary" /></div>
        </div>
      </template>
      <template v-else-if="view === 'goals'">
        <div class="page-heading row spread wrap-row"><div><p class="eyebrow"><AppIcon name="target" :size="18" /> 나의 학습 공간</p><h1>학습 목표</h1><p class="muted">집중하고 싶은 주제를 정하고 이전 학습을 이어가세요.</p></div><AppButton :disabled="busy" @click="open({ type: 'goal' })"><AppIcon name="plus" :size="18" />새 목표 추가</AppButton></div>
        <div class="tabs" role="group" aria-label="목표 상태"><button v-for="s in ['ACTIVE', 'ARCHIVED']" :key="s" :class="{ selected: tab === s }" :aria-pressed="tab === s" @click="tab = s">{{ s === 'ACTIVE' ? '활성 목표' : '보관된 목표' }} <span class="count">{{ s === 'ACTIVE' ? activeGoals.length : archivedGoals.length }}</span></button></div>
        <p class="info-box"><AppIcon name="info" :size="19" />{{ tab === 'ACTIVE' ? '집중 이력이 없는 목표는 삭제할 수 있어요. 이력이 있는 목표는 기록 보존을 위해 보관돼요.' : '보관된 목표의 기록은 계속 볼 수 있어요. 새 집중을 시작하려면 다시 활성화해 주세요.' }}</p>
        <div v-if="(tab === 'ACTIVE' ? activeGoals : archivedGoals).length" class="goals-grid"><GoalCard v-for="g in (tab === 'ACTIVE' ? activeGoals : archivedGoals)" :key="g.id" :goal="g" :context="contexts[g.id]" :selected="currentGoal?.id === g.id" :locked="busy || g.status === 'ACTIVE' && !!session && session.goalId !== g.id" @select="g => select(g, true)" @manage="manage" @history="showHistory" /></div>
        <section v-else class="panel"><EmptyState :icon="tab === 'ACTIVE' ? 'target' : 'archive'" :title="tab === 'ACTIVE' ? '활성 목표가 없어요' : '보관된 목표가 없어요'" copy="필요할 때 나만의 속도로 학습을 이어가세요." /></section>
      </template>
      <StatisticsView v-else-if="view === 'statistics'" :revision="revision" @error="handleError" />
      <GuideView v-else-if="view === 'guide'" />
      <HistoryView v-else-if="view === 'history'" :goals="goals" :contexts="contexts" :goal-id="historyGoal" :revision="revision" :busy="busy" @filter="historyGoal = $event" @note="record => open({ type: 'note', record })" @error="handleError" />
      <div v-else class="focus-page"><button class="text-button back-link" @click="go('home')"><AppIcon name="arrow" :size="17" />대시보드로 돌아가기</button><h1 class="sr-only">집중 화면</h1><StudyTimer full :goal="currentGoal" :session="session" :rest="rest" :focus-minutes="preferences.focusMinutes" @stop-break="decideRest('stop')" @continue-break="decideRest('continue')" :now="now" :busy="busy" @start="start" @cancel="open({ type: 'cancel' })" @complete="finish('complete')" /></div>
      <footer><p>이음 <span>·</span> 나의 속도로 이어가는 학습</p></footer>
    </main>
    <UserProfileDialog v-if="profileOpen" @close="profileOpen = false" @settings="profileOpen = false; modalError = ''; settingsOpen = true" @error="handleError" />
    <PreferencesDialog v-if="settingsOpen" :preferences="preferences" :busy="busy" :error="modalError" @close="settingsOpen = false" @save="saveSettings" />
    <BreakReadyDialog v-if="restReady && !modal && !profileOpen && !settingsOpen" :rest="rest" :busy="busy" :error="error" :focus-minutes="preferences.focusMinutes" @continue="decideRest('continue')" @stop="decideRest('stop')" />
    <AppDialog v-if="modal" :title="modal.type === 'goal' ? modal.goal ? '목표 이름 수정' : '새 학습 목표' : modal.type === 'manage' ? '학습 목표 관리' : modal.type === 'cancel' ? '집중을 취소할까요?' : modal.completed ? '집중을 완료했어요' : '다음에 할 일'" :busy="busy" @close="closeModal">
      <template v-if="modal.type === 'goal'"><p class="muted">과목이나 집중하고 싶은 주제를 적어 주세요.</p><form class="form-stack" @submit.prevent="saveGoal"><label>목표명<input v-model="formText" autofocus :disabled="busy" placeholder="예: 운영체제 중간고사 준비" /></label><small class="align-right">{{ [...formText.trim()].length }}/100자</small><p v-if="modalError" class="alert" role="alert">{{ modalError }}</p><div class="actions"><AppButton variant="secondary" :disabled="busy" @click="modal = null">취소</AppButton><AppButton type="submit" :disabled="busy">저장</AppButton></div></form></template>
      <template v-else-if="modal.type === 'manage'">
        <div class="goal-context row"><GoalTile :id="modal.goal.id" /><strong class="wrap">{{ modal.goal.title }}</strong></div>
        <div class="row wrap-row"><AppButton v-if="modal.goal.status === 'ACTIVE'" variant="secondary" :disabled="busy" @click="open({ type: 'goal', goal: modal.goal })"><AppIcon name="edit" :size="16" />이름 수정</AppButton><AppButton variant="secondary" :disabled="busy" @click="showHistory(modal.goal); modal = null"><AppIcon name="history" :size="16" />학습 기록</AppButton></div>
        <p class="info-box">{{ session?.goalId === modal.goal.id ? '진행 중인 세션을 완료하거나 취소한 뒤 목표를 보관할 수 있습니다.' : modal.goal.status === 'ARCHIVED' ? '재활성화하면 이전 기록을 유지한 채 새 집중을 시작할 수 있어요.' : modal.hasHistory ? '집중 이력이 있어 삭제 대신 보관합니다. 이전 학습 기록은 유지됩니다.' : '이력이 없는 목표입니다. 삭제하면 되돌릴 수 없습니다.' }}</p>
        <p v-if="modalError" class="alert" role="alert">{{ modalError }}</p>
        <div class="actions wrap-row"><AppButton variant="secondary" :disabled="busy" @click="modal = null">닫기</AppButton><AppButton v-if="modal.goal.status === 'ARCHIVED'" :disabled="busy" @click="goalAction('reactivate')">다시 활성화</AppButton><template v-else><AppButton v-if="!modal.hasHistory" variant="secondary" :disabled="busy || session?.goalId === modal.goal.id" @click="goalAction('archive')">보관</AppButton><AppButton :variant="modal.hasHistory ? 'primary' : 'danger'" :disabled="busy || session?.goalId === modal.goal.id" @click="goalAction('delete')">{{ modal.hasHistory ? '목표 보관' : '목표 삭제' }}</AppButton></template></div>
      </template>
      <template v-else-if="modal.type === 'cancel'"><p class="muted">이번 세션은 완료 횟수에 포함되지 않아요. 준비되면 언제든 새로 시작할 수 있어요.</p><p v-if="modalError" class="alert" role="alert">{{ modalError }}</p><div class="actions"><AppButton variant="secondary" :disabled="busy" @click="modal = null">계속 집중</AppButton><AppButton variant="danger" :disabled="busy" @click="finish('cancel')">집중 취소</AppButton></div></template>
      <template v-else>
        <p class="info-box"><AppIcon name="check" />{{ formatTime(modal.record.completedAt) }} · 완료 기록은 메모 저장과 별도로 유지됩니다.</p>
        <form class="form-stack" @submit.prevent="saveNote(false)"><label>다음에 할 일 <span class="muted">(선택)</span><input v-model="formText" autofocus :disabled="busy" placeholder="예: 이진 탐색 트리의 삭제 연산 구현하기" /></label><small class="align-right">{{ [...formText.trim()].length }}/200자 · 한 줄</small><p v-if="modalError" class="alert" role="alert">{{ modalError }}</p><div class="actions wrap-row"><AppButton variant="secondary" :disabled="busy" @click="closeModal">{{ modal.completed ? '메모 없이 넘어가기' : '닫기' }}</AppButton><AppButton v-if="modal.record.note" variant="danger" :disabled="busy" @click="saveNote(true)">메모 삭제</AppButton><AppButton type="submit" :disabled="busy">메모 저장</AppButton></div></form>
      </template>
    </AppDialog>
  </template>
</template>
