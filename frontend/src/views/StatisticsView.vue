<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, serverNow } from '../services/api.js';
import AppIcon from '../components/AppIcon.vue';
import AppButton from '../components/AppButton.vue';
const props = defineProps({ revision: Number });
const emit = defineEmits(['error']);
const route = useRoute(), router = useRouter();
const todayMonth = () => new Date(serverNow() + 9 * 3600000).toISOString().slice(0, 7);
const month = computed(() => typeof route.query.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(route.query.month) && Number(route.query.month.slice(0, 4)) >= 1970 ? route.query.month : todayMonth());
const data = ref(null), loading = ref(false), error = ref('');
let ticket = 0;
const maxCount = computed(() => Math.max(1, ...(data.value?.days.map(d => d.completedSessionCount) || [])));
const weekday = date => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(new Date(date + 'T00:00:00+09:00'));
function choose(value) { if (value) router.push({ name: 'statistics', query: { month: value } }); }
function step(amount) {
  const [year, m] = month.value.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 1 + amount, 1));
  choose(date.toISOString().slice(0, 7));
}
async function load() {
  const current = ++ticket; loading.value = true; error.value = '';
  const [year, m] = month.value.split('-').map(Number);
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  try {
    const result = await api(`/statistics?from=${month.value}-01&to=${month.value}-${last}`);
    if (current === ticket) data.value = result;
  } catch (e) { if (current === ticket) { error.value = e.message; if (e.status === 401) emit('error', e); } }
  finally { if (current === ticket) loading.value = false; }
}
watch(() => [month.value, props.revision], load, { immediate: true });
</script>
<template>
  <div class="page-heading"><p class="eyebrow"><AppIcon name="calendar" :size="18" /> 나의 학습 흐름</p><h1>학습 통계</h1><p class="muted">날짜별로 쌓인 집중을 돌아보세요. 완료한 집중 세션만 집계합니다.</p></div>
  <p v-if="error" class="alert" role="alert">{{ error }} <button class="text-button" @click="load">다시 조회</button></p>
  <p v-if="loading" role="status" class="muted">통계를 불러오는 중…</p>
  <template v-else-if="data">
    <section class="panel statistics-panel"><h2><AppIcon name="layers" /> 이번 주 학습</h2><p class="muted">{{ data.currentWeek.from }} ~ {{ data.currentWeek.to }} · 월요일 시작 · KST</p><dl class="statistics-stats"><div><dt>완료한 집중</dt><dd>{{ data.currentWeek.completedSessionCount }}<small> 회</small></dd></div><div><dt>기록된 집중 시간</dt><dd>{{ data.currentWeek.focusMinutes }}<small> 분</small></dd></div><div><dt>학습 활동일</dt><dd>{{ data.currentWeek.activeDays }}<small> 일</small></dd></div></dl></section>
    <section class="panel statistics-panel"><div class="section-heading wrap-row"><h2><AppIcon name="calendar" /> 날짜별 완료 기록</h2><div class="row wrap-row"><AppButton variant="secondary" aria-label="이전 달" @click="step(-1)">이전 달</AppButton><label class="sr-only" for="statistics-month">조회 월</label><input id="statistics-month" type="month" :value="month" min="1970-01" @change="choose($event.target.value)" /><AppButton variant="secondary" aria-label="다음 달" @click="step(1)">다음 달</AppButton></div></div>
      <p class="muted">{{ month }} · 완료 {{ data.period.completedSessionCount }}회 · {{ data.period.focusMinutes }}분 · 활동 {{ data.period.activeDays }}일</p>
      <p v-if="data.period.completedSessionCount === 0" class="info-box">이 달에는 완료 기록이 없어요. 기록이 없는 날도 정상적으로 표시됩니다.</p>
      <div class="daily-chart" role="list" aria-label="날짜별 완료 횟수"><div v-for="day in data.days" :key="day.date" :class="['daily-row', { today: day.date === data.today }]" role="listitem"><span>{{ day.date.slice(5) }} ({{ weekday(day.date) }})</span><meter min="0" :max="maxCount" :value="day.completedSessionCount" :aria-label="`${day.date} 완료 ${day.completedSessionCount}회`">{{ day.completedSessionCount }}</meter><strong>{{ day.completedSessionCount }}회</strong><span class="muted">{{ day.focusMinutes }}분</span></div></div>
      <p class="muted">취소·만료·진행 중은 제외하며 보관 목표의 완료 기록은 포함합니다. 시간은 각 완료 세션에 저장된 집중 시간의 합계입니다.</p>
    </section>
  </template>
</template>
