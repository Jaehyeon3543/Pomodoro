<script setup>
import { ref, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { historyQuery } from '../services/history-query.js';
import { api, formatTime } from '../services/api.js';
import AppIcon from '../components/AppIcon.vue';
import AppButton from '../components/AppButton.vue';
import GoalTile from '../components/GoalTile.vue';
import EmptyState from '../components/EmptyState.vue';
const props = defineProps({ goals: Array, contexts: Object, goalId: [Number, String], revision: Number, busy: Boolean });
const emit = defineEmits(['filter', 'note', 'error']);
const items = ref([]), loading = ref(false), error = ref('');
const route = useRoute(), router = useRouter();
const options = computed(() => historyQuery(route.query));
const pagination = ref({ page: 1, total: 0, totalPages: 1 });
const pageNumbers = computed(() => {
  const current = pagination.value.page, last = pagination.value.totalPages;
  const first = Math.max(1, Math.min(current - 2, last - 4));
  return Array.from({ length: Math.min(5, last - first + 1) }, (_, i) => first + i);
});
function navigate(changes, reset = true) {
  const query = { ...route.query, ...changes };
  if (reset) delete query.page;
  for (const key of Object.keys(query)) if (!query[key]) delete query[key];
  return router.push({ name: 'history', query });
}
let requestNumber = 0;
const names = { IN_PROGRESS: '진행 중', COMPLETED: '완료', CANCELLED: '취소', EXPIRED: '만료' };
// Non-completed cards explain why they do not count, instead of staying blank.
const reasons = {
  IN_PROGRESS: '지금 진행 중인 집중이에요. 설정한 시간이 지나면 완료할 수 있어요.',
  CANCELLED: '중간에 취소한 집중이에요. 누적 집중 횟수에는 포함되지 않아요.',
  EXPIRED: '집중 시간 종료 후 30분 안에 완료를 누르지 않아 만료됐어요. 누적 집중 횟수에는 포함되지 않아요.',
};
function goalOf(id) { return props.goals.find(g => g.id === id); }
async function load() {
  const ticket = ++requestNumber; loading.value = true; error.value = '';
  try {
    const query = new URLSearchParams({ page: String(options.value.page), sort: options.value.sort });
    if (props.goalId) query.set('goalId', props.goalId);
    if (options.value.status) query.set('status', options.value.status);
    const result = await api('/history?' + query);
    if (ticket === requestNumber) {
      items.value = result.items;
      pagination.value = result;
      if (result.page !== options.value.page) router.replace({ name: 'history', query: { ...route.query, page: String(result.page) } });
    }
  } catch(e) { if (ticket === requestNumber) { error.value = e.message; if (e.status === 401) emit('error', e); } }
  finally { if (ticket === requestNumber) loading.value = false; }
}
watch(() => [props.goalId, props.revision, route.query.page, route.query.sort, route.query.status], load, { immediate: true });
</script>
<template>
  <div class="page-heading"><p class="eyebrow"><AppIcon name="history" :size="18" /> 나의 학습 공간</p><h1>학습 기록</h1><p class="muted">지난 집중을 돌아보고, 남겨둔 메모에서 다시 시작해요.</p></div>
  <div class="panel history-filter row spread wrap-row"><p class="muted">전체 {{ pagination.total }}개 · 페이지당 10개 · KST</p><label class="row">학습 목표<select :value="goalId" @change="$emit('filter', $event.target.value ? Number($event.target.value) : '')"><option value="">모든 목표</option><option v-for="g in goals" :key="g.id" :value="g.id">{{ g.title }}{{ g.status === 'ARCHIVED' ? ' (보관됨)' : '' }}</option></select></label>
    <label class="row">상태<select aria-label="상태" :value="options.status" @change="navigate({ status: $event.target.value })"><option value="">전체 상태</option><option v-for="(label, state) in names" :key="state" :value="state">{{ label }}</option></select></label>
    <label class="row">정렬<select aria-label="정렬" :value="options.sort" @change="navigate({ sort: $event.target.value })"><option value="newest">최신순</option><option value="oldest">오래된 순</option></select></label>
  </div>
  <p v-if="error" role="alert" class="alert">{{ error }} <button class="text-button" @click="load">다시 조회</button></p>
  <p v-if="loading" class="muted" role="status">학습 기록을 불러오는 중…</p>
  <div v-else-if="items.length" class="history-grid">
    <article v-for="s in items" :key="s.id" class="panel history-card">
      <div class="row"><GoalTile :id="s.goalId" /><div class="grow min-width"><h2 class="wrap">{{ goalOf(s.goalId)?.title }}</h2><p class="muted">{{ s.status === 'COMPLETED' ? formatTime(s.endedAt) : `${formatTime(s.startedAt)} 시작` }} · {{ (s.focusDurationSeconds || 1500) / 60 }}분 집중</p></div><span class="badge">{{ names[s.status] }}</span></div>
      <p v-if="reasons[s.status]" class="muted status-reason">{{ reasons[s.status] }}</p>
      <div v-if="s.status === 'COMPLETED'" class="note-box"><strong>다음에 할 일</strong><p class="wrap">{{ s.note?.content || '작성된 메모 없음' }}</p></div>
      <button v-if="s.status === 'COMPLETED' && contexts[s.goalId]?.latestCompletedSession?.id === s.id && goalOf(s.goalId)?.status === 'ACTIVE'" class="text-button" :disabled="busy" @click="$emit('note', { id: s.id, completedAt: s.endedAt, note: s.note })"><AppIcon name="edit" :size="16" />메모 {{ s.note ? '수정' : '작성' }}</button>
      <p v-else-if="s.status === 'COMPLETED'" class="muted read-only">이전 기록 또는 보관 목표 · 읽기 전용</p>
    </article>
  </div>
  <section v-else class="panel"><EmptyState title="조회 조건에 맞는 기록이 없어요" copy="목표나 상태 필터를 바꾸거나 새로운 집중을 시작해 보세요." /></section>
  <nav v-if="pagination.total > 0" class="pagination" aria-label="학습 기록 페이지">
    <AppButton variant="secondary" :disabled="loading || pagination.page === 1" @click="navigate({ page: '1' }, false)">처음</AppButton>
    <AppButton variant="secondary" :disabled="loading || pagination.page === 1" @click="navigate({ page: String(pagination.page - 1) }, false)">이전</AppButton>
    <button v-for="number in pageNumbers" :key="number" :class="['page-number', { selected: pagination.page === number }]" :aria-label="`${number}페이지`" :aria-current="pagination.page === number ? 'page' : undefined" :disabled="loading" @click="navigate({ page: String(number) }, false)">{{ number }}</button>
    <AppButton variant="secondary" :disabled="loading || pagination.page >= pagination.totalPages" @click="navigate({ page: String(pagination.page + 1) }, false)">다음</AppButton>
    <AppButton variant="secondary" :disabled="loading || pagination.page >= pagination.totalPages" @click="navigate({ page: String(pagination.totalPages) }, false)">마지막</AppButton>
    <span class="muted">{{ pagination.page }} / {{ pagination.totalPages }} 페이지</span>
  </nav>
</template>
